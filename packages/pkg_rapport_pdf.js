// ================================================================ RAPPORT PDF : couverture, sommaire, puis chaque partie
function printFront(){
  const c03 = EPS.find(e => e.lab === "Canicule d'août 2003"), today = new Date().toLocaleDateString("fr-FR", {day:"numeric", month:"long", year:"numeric"});
  $("#print-cover").innerHTML = `<div class="pk">Challenge Data Visualisation en Actuariat 2026 · Institut des Actuaires</div>
    <h1>Le rythme <em>et les chocs</em></h1>
    <p class="pq">La mortalité française suit un rythme prévisible, brisé par des chocs : pourquoi ces chocs surviennent-ils, qui frappent-ils, et que coûtent-ils à la société, aux assureurs et au régulateur&nbsp;?</p>
    <div class="pt"><b>${MARQUE.nom}</b> : Deselie, Razak, Serges, Nils</div>
    <div class="pfig">${[[nf(M.total/1e6, 1) + " M", `décès quotidiens analysés, ${PERIODE}${PROV}`], [nf(M.n_ep), "chocs détectés"],
      [c03 ? "+" + nf(c03.pct, 0) + " %" : "–", "de décès en trois semaines, août 2003"], [ok("I") ? nf(D.I.cum.pt_max_an, 2) + " pt" : "–", "pire année Covid, face au choc SII annuel de 0,15 pt"]]
      .map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join("")}</div>
    <p style="margin-top:26px;font-size:12px;color:var(--muted)">Rapport généré le ${today} à partir du tableau de bord interactif. Sources : Insee (base 9053719, population, fichier des décès, Filosofi), Réseau Sentinelles, Copernicus ERA5, Géorisques (GASPAR), Eurostat (SHA), ONISR (BAAC).</p>`;
  $("#print-toc").innerHTML = `<h2>Sommaire</h2><ol>${PARTS.map(([t, ids]) => `<li><b>${t}</b><span>${ids.map(id => PG(id).t).join(" · ")}</span></li>`).join("")}</ol>
    <div class="ins" style="margin-top:20px;--gc:var(--accent)"><h4>Comment lire ce rapport</h4><ul>
    <li>Chaque page s'ouvre sur sa <b>note de lecture</b> (question, données, modèle, lecture), suivie des indicateurs clés, des graphiques et d'un encadré <b>« À retenir »</b>.</li>
    <li>Les formules des modèles sont regroupées en <b>annexe</b> ; la version interactive (fichier HTML) permet de survoler chaque graphique et de filtrer les cartes.</li>
    <li>Fil rouge : <b>le rythme se tarife, les chocs se provisionnent, la chaleur doit entrer dans nos modèles.</b></li></ul></div>`;
}
function exportPDF(){
  NOANIM = true; document.body.classList.add("printing"); printFront();
  const cur = CUR;
  PARTS.flatMap(([, ids]) => ids).forEach(id => { if (!DONE[id]){ DONE[id] = true; P(id).classList.add("on"); try { RENDER[id](); } catch(e){ console.error(e); } } });
  Object.keys(REG).forEach(id => { (REG[id] || []).forEach(p => { if (p.fade) p.el.style.opacity = 1; else Plotly.react(p.el, p.tr, p.L, CFG); }); REG[id] = []; });
  $$(".page").forEach(p => p.classList.add("on", "shown"));
  $$(".needle").forEach(n => n.style.transform = `rotate(${+n.dataset.t*180 - 90}deg)`);
  $$(".gauge .val").forEach(v => { if (v.dataset.v !== "") v.textContent = v.dataset.fmt.replace("{v}", nf(+v.dataset.v, +v.dataset.dec)); });
  setTimeout(() => {
    $$(".js-plotly-plot").forEach(g => Plotly.Plots.resize(g));
    setTimeout(() => {
      window.print();
      document.body.classList.remove("printing"); NOANIM = false;
      $$(".page").forEach(p => p.classList.toggle("on", p.id === "p-" + cur));
      setTimeout(() => $$(".page.on .js-plotly-plot").forEach(g => Plotly.Plots.resize(g)), 100);
    }, 500);
  }, 300);
}
$("#pdf1").onclick = () => dl("rapport"); if ($("#pdf3")) $("#pdf3").onclick = () => dl("note");
// un bouton de téléchargement n'apparaît que si son document existe (le rapport retombe sur l'export PDF du navigateur)
