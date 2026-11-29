// ================================================================ CARTES : fond en ligne, zoom, déplacement (inspiration « Risque routier »)
// Le fond (tuiles Esri « Light/Dark Gray Canvas », sans clé, attribution affichée) ne s'affiche qu'avec une connexion ; hors ligne, la carte reste la carte simple.
let FOND = true; try { FOND = localStorage.getItem("actuaviz_fond") !== "non"; } catch(e) {}
const carteCtrl = () => `<div class="mctrl noprint"><button data-z="in" title="Zoomer" aria-label="Zoomer">+</button><button data-z="out" title="Dézoomer" aria-label="Dézoomer">−</button>
  <button data-z="reset" title="Recentrer" aria-label="Recentrer">${icon("repeat")}</button><button data-z="fond" class="${FOND ? "on" : ""}" title="Fond de carte en ligne (Esri)" aria-label="Fond de carte">${icon("map")}</button></div>
  <div class="mattr">${FOND ? "Fond : Esri, HERE, Garmin, © OpenStreetMap" : ""}</div>`;
function tuiles(svg){
  const K = D.carte, b = K.b, g = svg.querySelector(".tuiles"); if (!g) return;
  svg.classList.toggle("fond", FOND && !!b);
  if (!FOND || !b){ g.innerHTML = ""; return; }
  const vb = svg.viewBox.baseVal, f = K.w / vb.width, z = f < 1.6 ? 6 : f < 3.2 ? 7 : f < 6.4 ? 8 : 9, n = 2 ** z, T = 2 * Math.PI / n;
  const mx0 = b.x0 + vb.x / b.s, mx1 = b.x0 + (vb.x + vb.width) / b.s, my0 = -(b.y0 + vb.y / b.s), my1 = -(b.y0 + (vb.y + vb.height) / b.s);
  const tx0 = Math.floor((mx0 + Math.PI) / T), tx1 = Math.floor((mx1 + Math.PI) / T), ty0 = Math.floor((Math.PI - my0) / T), ty1 = Math.floor((Math.PI - my1) / T);
  const style = THEME === "nuit" ? "World_Dark_Gray_Base" : "World_Light_Gray_Base"; let s = "";
  for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++){
    if (ty < 0 || ty >= n) continue;
    const x = (tx * T - Math.PI - b.x0) * b.s, y = (-(Math.PI - ty * T) - b.y0) * b.s, w = T * b.s;
    s += `<image href="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${style}/MapServer/tile/${z}/${ty}/${((tx % n) + n) % n}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(w + .3).toFixed(2)}" height="${(w + .3).toFixed(2)}" preserveAspectRatio="none" onerror="this.remove()"/>`; }
  g.innerHTML = s;
}
function carteInteractive(el){
  const svg = el.querySelector("svg"), K = D.carte; if (!svg) return;
  const vb0 = [-2, -2, K.w + 4, K.h + 4]; let vb = [...vb0], att;
  const set = () => { svg.setAttribute("viewBox", vb.map(v => v.toFixed(2)).join(" ")); clearTimeout(att); att = setTimeout(() => tuiles(svg), 120); };
  const zoom = (k, cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2) => { const w = Math.min(vb0[2], Math.max(vb0[2] / 12, vb[2] / k)), h = w * vb0[3] / vb0[2];
    vb = [cx - (cx - vb[0]) * w / vb[2], cy - (cy - vb[1]) * h / vb[3], w, h]; set(); };
  el.querySelectorAll(".mctrl button").forEach(bt => bt.onclick = () => { const z = bt.dataset.z;
    if (z === "in") zoom(1.6); else if (z === "out") zoom(1 / 1.6); else if (z === "reset"){ vb = [...vb0]; set(); }
    else { FOND = !FOND; try { localStorage.setItem("actuaviz_fond", FOND ? "oui" : "non"); } catch(e) {} bt.classList.toggle("on", FOND);
      const a = el.querySelector(".mattr"); if (a) a.textContent = FOND ? "Fond : Esri, HERE, Garmin, © OpenStreetMap" : ""; tuiles(svg); } });
  const pt = ev => { const r = svg.getBoundingClientRect(); return [vb[0] + (ev.clientX - r.left) / r.width * vb[2], vb[1] + (ev.clientY - r.top) / r.height * vb[3]]; };
  svg.addEventListener("wheel", ev => { if (!ev.ctrlKey && !el.matches(":hover")) return; ev.preventDefault(); const [x, y] = pt(ev); zoom(ev.deltaY < 0 ? 1.25 : 1 / 1.25, x, y); }, {passive:false});
  let drag = null;
  svg.addEventListener("pointerdown", ev => { if (vb[2] >= vb0[2] - .01) return; drag = {x:ev.clientX, y:ev.clientY, v:[...vb]}; svg.setPointerCapture(ev.pointerId); svg.classList.add("drag"); });
  svg.addEventListener("pointermove", ev => { if (!drag) return; const r = svg.getBoundingClientRect(); vb[0] = drag.v[0] - (ev.clientX - drag.x) / r.width * vb[2]; vb[1] = drag.v[1] - (ev.clientY - drag.y) / r.height * vb[3]; set(); });
  svg.addEventListener("pointerup", () => { drag = null; svg.classList.remove("drag"); });
  tuiles(svg);
}
