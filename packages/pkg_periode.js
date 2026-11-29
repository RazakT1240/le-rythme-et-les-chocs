// ================================================================ FILTRE DE PÉRIODE (inspiration « Risque routier »)
// Recadre tous les graphiques temporels (axe des x en années ou en dates) sur la période choisie et réajuste l'axe des y.
// Les indicateurs (KPI) ne changent pas : une puce sur chaque carte recadrée dit ce qui est filtré.
const PERIODES = [["tout", "Toute la période"], ["1990", "Depuis 1990"], ["2004", "Depuis 2004"], ["2015", "Dix dernières années"]];
let PER = "tout"; try { PER = localStorage.getItem("actuaviz_periode") || "tout"; } catch(e) {}
if (!PERIODES.some(p => p[0] === PER)) PER = "tout";
const FIN_SERIE = 2025;
const estAn = v => typeof v === "number" && Number.isInteger(v) && v >= 1800 && v <= 2200;
const estDate = v => typeof v === "string" && /^\d{4}-\d\d(-\d\d)?/.test(v);
// une trace est temporelle si son axe des x est fait d'années ou de dates (les décennies « 1970s » et les cartes de chaleur sont exclues)
const estTemps = t => t && t.type !== "heatmap" && t.orientation !== "h" && Array.isArray(t.x) && t.x.length >= 6 && (t.x.every(estAn) || t.x.every(estDate));
function bornes(tr){
  if (PER === "tout" || !tr.some(estTemps)) return null;
  const d0 = +PER, dates = tr.some(t => estTemps(t) && estDate(t.x[0]));
  const x = dates ? [`${d0}-01-01`, `${FIN_SERIE}-12-31`] : [d0 - .5, FIN_SERIE + .5];
  // axe des y recalculé sur les points visibles
  let lo = Infinity, hi = -Infinity, barres = false;
  tr.filter(estTemps).forEach(t => t.x.forEach((xv, i) => {
    const an = dates ? +String(xv).slice(0, 4) : xv, y = Array.isArray(t.y) ? t.y[i] : null;
    if (an >= d0 && typeof y === "number" && isFinite(y)){ lo = Math.min(lo, y); hi = Math.max(hi, y); }
    if (t.type === "bar") barres = true; }));
  if (!isFinite(lo)) return {x};
  if (barres){ lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
  const pad = (hi - lo || Math.abs(hi) || 1) * .08;
  return {x, y:[barres && lo === 0 ? 0 : lo - pad, hi + pad]};
}
function pucePeriode(gd, on){
  const card = gd.closest(".card"); if (!card) return;
  let p = card.querySelector(".per-chip");
  if (!on){ if (p) p.remove(); return; }
  const lab = (PERIODES.find(x => x[0] === PER) || [, ""])[1];
  if (!p){ const s = card.querySelector(".s") || card.querySelector("h3"); if (!s) return; s.insertAdjacentHTML("afterend", `<span class="per-chip">${icon("calendar")}<span></span></span>`); p = card.querySelector(".per-chip"); }
  p.querySelector("span").textContent = `Période : ${lab.toLowerCase()} (${PER}–${FIN_SERIE})`;
}
// recadre un graphique sur la période courante (appelé après le dessin et son animation, et à chaque changement)
function appliquerPeriode(gd){
  if (!gd || !gd.data || !gd.data.some(estTemps)) return;
  const b = bornes(gd.data), r0 = gd._r0 || {};
  if (b) Plotly.relayout(gd, Object.assign({"xaxis.range":b.x}, b.y ? {"yaxis.range":b.y} : {"yaxis.autorange":true}));
  else if (gd._perOn) Plotly.relayout(gd, Object.assign(r0.x ? {"xaxis.range":r0.x} : {"xaxis.autorange":true}, r0.y ? {"yaxis.range":r0.y} : {"yaxis.autorange":true}));
  gd._perOn = !!b; pucePeriode(gd, !!b);
}
function setPeriode(v){
  PER = v; try { localStorage.setItem("actuaviz_periode", v); } catch(e) {}
  document.querySelectorAll(".js-plotly-plot").forEach(appliquerPeriode);
  document.querySelectorAll("#per select").forEach(s => s.value = v);
}
// sélecteur dans le menu latéral
(function(){
  const f = $(".sb-f"); if (!f) return;
  f.insertAdjacentHTML("afterbegin", `<label class="per" id="per"><span>${icon("calendar")}Période</span><select aria-label="Période des graphiques">${PERIODES.map(([k, l]) => `<option value="${k}" ${k === PER ? "selected" : ""}>${l}</option>`).join("")}</select></label>`);
  $("#per select").onchange = e => setPeriode(e.target.value);
})();
