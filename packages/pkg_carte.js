// ================================================================ CARTES : zoom, déplacement (inspiration « Risque routier »)
// Livrable entièrement hors ligne (règlement du concours) : aucun fond de carte en ligne.
const carteCtrl = () => `<div class="mctrl noprint"><button data-z="in" title="Zoomer" aria-label="Zoomer">+</button><button data-z="out" title="Dézoomer" aria-label="Dézoomer">−</button>
  <button data-z="reset" title="Recentrer" aria-label="Recentrer">${icon("repeat")}</button></div>
`;
function tuiles(svg){   // hors ligne : pas de fond de carte, seulement les départements
  const g = svg.querySelector(".tuiles"); if (g) g.innerHTML = ""; svg.classList.remove("fond");
}
function carteInteractive(el){
  const svg = el.querySelector("svg"), K = D.carte; if (!svg) return;
  const vb0 = [-2, -2, K.w + 4, K.h + 4]; let vb = [...vb0], att;
  const set = () => { svg.setAttribute("viewBox", vb.map(v => v.toFixed(2)).join(" ")); clearTimeout(att); att = setTimeout(() => tuiles(svg), 120); };
  const zoom = (k, cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2) => { const w = Math.min(vb0[2], Math.max(vb0[2] / 12, vb[2] / k)), h = w * vb0[3] / vb0[2];
    vb = [cx - (cx - vb[0]) * w / vb[2], cy - (cy - vb[1]) * h / vb[3], w, h]; set(); };
  el.querySelectorAll(".mctrl button").forEach(bt => bt.onclick = () => { const z = bt.dataset.z;
    if (z === "in") zoom(1.6); else if (z === "out") zoom(1 / 1.6); else if (z === "reset"){ vb = [...vb0]; set(); }
  });
  const pt = ev => { const r = svg.getBoundingClientRect(); return [vb[0] + (ev.clientX - r.left) / r.width * vb[2], vb[1] + (ev.clientY - r.top) / r.height * vb[3]]; };
  svg.addEventListener("wheel", ev => { if (!ev.ctrlKey && !el.matches(":hover")) return; ev.preventDefault(); const [x, y] = pt(ev); zoom(ev.deltaY < 0 ? 1.25 : 1 / 1.25, x, y); }, {passive:false});
  let drag = null;
  svg.addEventListener("pointerdown", ev => { if (vb[2] >= vb0[2] - .01) return; drag = {x:ev.clientX, y:ev.clientY, v:[...vb]}; svg.setPointerCapture(ev.pointerId); svg.classList.add("drag"); });
  svg.addEventListener("pointermove", ev => { if (!drag) return; const r = svg.getBoundingClientRect(); vb[0] = drag.v[0] - (ev.clientX - drag.x) / r.width * vb[2]; vb[1] = drag.v[1] - (ev.clientY - drag.y) / r.height * vb[3]; set(); });
  svg.addEventListener("pointerup", () => { drag = null; svg.classList.remove("drag"); });
  tuiles(svg);
}
