// ================================================================ MENU ⋯ DES GRAPHIQUES (inspiration « Risque routier »)
// Ajouté automatiquement à toute carte qui contient un graphique Plotly : agrandir, télécharger l'image, voir les données.
const slug = s => String(s || "graphique").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 60).toLowerCase();
const titreCarte = card => { const h = card.querySelector("h3"); return h ? h.textContent.trim() : "Graphique"; };

function menuGraphique(gd){
  const card = gd.closest(".card"); if (!card) return; card._gd = gd; if (card.querySelector(".cmenu")) return;
  card.classList.add("has-menu");
  card.insertAdjacentHTML("afterbegin", `<div class="cmenu noprint"><button class="cm-btn" aria-label="Actions sur le graphique" aria-haspopup="true">${icon("dots")}</button>
    <div class="cm-list" role="menu" hidden>
      <button role="menuitem" data-a="zoom">${icon("expand")}Agrandir</button>
      <button role="menuitem" data-a="png">${icon("dl")}Télécharger l'image</button>
      <button role="menuitem" data-a="data">${icon("table")}Voir les données</button></div></div>`);
}
// ouverture / fermeture du menu, actions
document.addEventListener("click", e => {
  const btn = e.target.closest(".cm-btn"), item = e.target.closest(".cm-list button");
  $$(".cm-list").forEach(l => { if (!btn || l !== btn.nextElementSibling) l.hidden = true; });
  if (btn){ const l = btn.nextElementSibling; l.hidden = !l.hidden; e.stopPropagation(); return; }
  if (!item) return;
  const card = item.closest(".card"), gd = card._gd || card.querySelector(".js-plotly-plot"); item.parentElement.hidden = true;
  if (item.dataset.a === "zoom") agrandir(card);
  if (item.dataset.a === "png" && gd) imagePNG(gd, titreCarte(card));
  if (item.dataset.a === "data" && gd) voirDonnees(gd, titreCarte(card));
});
function agrandir(card){
  const on = !card.classList.contains("full");
  // la carte sort de la page pendant l'agrandissement (un parent transformé fausserait la position fixe), puis revient à sa place
  if (on){ card._place = document.createComment("carte"); card.before(card._place); document.body.appendChild(card); }
  else if (card._place){ card._place.replaceWith(card); card._place = null; }
  card.classList.toggle("full", on); document.body.classList.toggle("has-full", on);
  if (on && !card.querySelector(".cm-close")) card.insertAdjacentHTML("afterbegin", `<button class="cm-close" aria-label="Fermer">${icon("x")}Fermer</button>`);
  if (!on) card.querySelector(".cm-close") && card.querySelector(".cm-close").remove();
  setTimeout(() => $$(".js-plotly-plot", card).forEach(g => Plotly.Plots.resize(g)), 60);
}
document.addEventListener("click", e => { const c = e.target.closest(".cm-close"); if (c) agrandir(c.closest(".card")); });
document.addEventListener("keydown", e => { if (e.key === "Escape"){ const f = $(".card.full"); if (f) agrandir(f); const m = $("#dmodal:not([hidden])"); if (m) m.hidden = true; } });
function imagePNG(gd, titre){
  if (!gd.data){   // graphique SVG maison : on le dessine sur un canevas
    const svg = gd.querySelector("svg"); if (!svg) return;
    const vb = svg.viewBox.baseVal, k = 2, cv = document.createElement("canvas"); cv.width = vb.width * k; cv.height = vb.height * k;
    const img = new Image(), src = new XMLSerializer().serializeToString(svg).replace("<svg", `<svg xmlns="http://www.w3.org/2000/svg" width="${vb.width}" height="${vb.height}"`);
    img.onload = () => { const x = cv.getContext("2d"); x.fillStyle = C.surface; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height);
      const a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = slug(titre) + ".png"; document.body.appendChild(a); a.click(); a.remove(); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src); return;
  }
  // fond plein pour que l'image reste lisible hors du tableau de bord
  const bg = gd.layout.paper_bgcolor;
  Plotly.relayout(gd, {paper_bgcolor:C.surface}).then(() => Plotly.downloadImage(gd, {format:"png", filename:slug(titre), scale:2, width:gd.clientWidth, height:gd.clientHeight}))
    .finally(() => Plotly.relayout(gd, {paper_bgcolor:bg}));
}
function tableDonnees(gd){
  // une ligne par point : série, x, y (ou valeur pour les cartes de chaleur)
  if (!gd.data) return (gd._rows || []).map(r => [r[0], r[1], r[2], ""]);
  const rows = [];
  gd.data.forEach((t, k) => {
    // nom de la série : son nom, sinon celui de son infobulle (« chaleur : … » ou <extra>…</extra>)
    const ht = String(t.hovertemplate || ""), ex = ht.match(/<extra>([^<]+)<\/extra>/), pre = ht.match(/^([^:%<{]{2,40}?) :/);
    const nom = (t.name || (ex && ex[1].trim()) || (pre && pre[1].trim()) || (gd.data.length > 1 ? `série ${k + 1}` : "valeur")).replace(/<[^>]+>/g, "");
    if (t.type === "heatmap" && t.z){ t.z.forEach((r, i) => r.forEach((v, j) => rows.push([nom, t.y ? t.y[i] : i, t.x ? t.x[j] : j, v]))); return; }
    const xs = t.x || [], ys = t.y || [], n = Math.max(xs.length || 0, ys.length || 0);
    for (let i = 0; i < n; i++) if (t.hoverinfo !== "skip") rows.push([nom, xs[i], ys[i], ""]);
  });
  return rows;
}
function voirDonnees(gd, titre){
  const rows = tableDonnees(gd), hm = !!gd.data && gd.data.some(t => t.type === "heatmap");
  const head = hm ? ["Série", "Ligne", "Colonne", "Valeur"] : ["Série", "x", "y"];
  const cell = v => typeof v === "number" ? (Number.isInteger(v) && v >= 1800 && v <= 2200 ? String(v) : nf(v, Math.abs(v) < 10 && v % 1 ? 3 : (v % 1 ? 1 : 0))) : (v == null ? "–" : String(v));
  let m = $("#dmodal");
  if (!m){ document.body.insertAdjacentHTML("beforeend", `<div id="dmodal" hidden><div class="dm-box" role="dialog" aria-modal="true"><div class="dm-h"><b></b>
    <span><button class="btn sec" id="dm-csv">${icon("dl")}Exporter en CSV</button><button class="cm-x" aria-label="Fermer">${icon("x")}</button></span></div><div class="dm-b"></div></div></div>`);
    m = $("#dmodal"); m.addEventListener("click", e => { if (e.target === m || e.target.closest(".cm-x")) m.hidden = true; }); }
  $(".dm-h b", m).textContent = titre;
  const R = rows.slice(0, 2000);
  $(".dm-b", m).innerHTML = `<table class="t"><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${R.map(r =>
    `<tr>${r.slice(0, head.length).map(v => `<td>${cell(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>` +
    (rows.length > R.length ? `<p class="s">${nf(rows.length)} lignes : les 2 000 premières sont affichées, l'export CSV contient tout.</p>` : "");
  $("#dm-csv").onclick = () => {
    const esc = v => { const s = v == null ? "" : String(v); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const csv = "﻿" + [head].concat(rows.map(r => r.slice(0, head.length))).map(r => r.map(esc).join(";")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], {type:"text/csv;charset=utf-8"})); a.download = slug(titre) + ".csv";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  m.hidden = false;
}
