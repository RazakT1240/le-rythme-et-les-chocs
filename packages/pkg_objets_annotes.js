// ================================================================ OBJETS ANNOTÉS (cœur, virus, thermomètre)
// Un objet en relief dans un panneau clair, des étiquettes reliées par un trait à un point précis de l'objet, une
// mini-carte « pouls » en surimpression et un interrupteur qui change de jeu d'indicateurs. Tous les chiffres viennent
// de data.json (règle G1) ; l'objet illustre, l'étiquette informe.
//   o = {id, titre, sous, jeux:[{nom, media, tags:[{ax, ay, cote:"g"|"d", lab, val, col}], ecg:{lab, val, ys, col}}]}
//   ax, ay : point visé, en fraction de la boîte de l'objet (0 à 1).
const OA = {};
function objetAnnote(o){
  OA[o.id] = o;
  const j = o.jeux[0];
  return `<div class="card rv oa" id="${o.id}"><div class="oa-h"><div><h3>${o.titre}</h3><p class="s">${o.sous}</p></div>
    ${o.jeux.length > 1 ? `<div class="oa-sw" role="group" aria-label="Jeu d'indicateurs">${o.jeux.map((x, i) => `<button data-i="${i}" class="${i ? "" : "on"}" aria-pressed="${!i}">${x.nom}</button>`).join("")}</div>` : ""}</div>
    <div class="oa-sc"><svg class="oa-l" aria-hidden="true"></svg><div class="oa-m">${j.media}</div><div class="oa-tags"></div><div class="oa-ecg"></div></div></div>`;
}
// trace d'ECG : la série normalisée dans une petite boîte
function oaTrace(ys, w, h){
  const v = ys.filter(y => y != null), lo = Math.min(...v), hi = Math.max(...v), k = (hi - lo) || 1;
  return ys.map((y, i) => `${i ? "L" : "M"}${(i / (ys.length - 1) * w).toFixed(1)} ${(h - 2 - (y - lo) / k * (h - 4)).toFixed(1)}`).join(" ");
}
function oaJeu(sc, o, i){
  const j = o.jeux[i];
  $(".oa-m", sc).innerHTML = j.media; $(".oa-m", sc).classList.toggle("vec", /^\s*<svg/.test(j.media));
  $(".oa-tags", sc).innerHTML = j.tags.map(t => `<div class="oa-t ${t.cote === "d" ? "d" : "g"}" style="--c:${t.col || C.accent};--y:${t.ty}" data-ax="${t.ax}" data-ay="${t.ay}">
    <b>${t.val}</b><span>${t.lab}</span></div>`).join("");
  const e = j.ecg;
  $(".oa-ecg", sc).innerHTML = e ? `<div class="oa-ecg-h"><span>${e.lab}</span><b>${e.val}</b></div>
    <svg viewBox="0 0 180 44" preserveAspectRatio="none"><path d="${oaTrace(e.ys, 180, 44)}" fill="none" stroke="${e.col || cssv("--corail")}" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>` : "";
  $(".oa-ecg", sc).style.display = e ? "" : "none";
  requestAnimationFrame(() => oaLignes(sc));
}
// traits : du bord de l'étiquette au point visé, avec un coude horizontal
function oaLignes(sc){
  const svg = $(".oa-l", sc), m = $(".oa-m > *", sc); if (!svg || !m) return;
  const r0 = sc.getBoundingClientRect(), rm = m.getBoundingClientRect();
  svg.setAttribute("viewBox", `0 0 ${r0.width} ${r0.height}`);
  if (getComputedStyle($(".oa-tags", sc)).position === "static"){ svg.innerHTML = ""; return; }   // téléphone : liste sans traits
  svg.innerHTML = $$(".oa-t", sc).map(t => {
    const rt = t.getBoundingClientRect(), d = t.classList.contains("d");
    const x0 = (d ? rt.left : rt.right) - r0.left, y0 = rt.top + rt.height / 2 - r0.top;
    const x1 = rm.left - r0.left + (+t.dataset.ax) * rm.width, y1 = rm.top - r0.top + (+t.dataset.ay) * rm.height;
    const xc = x0 + (d ? -1 : 1) * Math.min(28, Math.abs(x1 - x0) / 3), c = t.style.getPropertyValue("--c");
    return `<polyline points="${x0.toFixed(1)},${y0.toFixed(1)} ${xc.toFixed(1)},${y0.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}" fill="none" stroke="${c}" stroke-width="1.3" opacity=".8"/>
      <circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="9" fill="${c}" opacity=".18" class="oa-halo"/><circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4" fill="${c}" stroke="#fff" stroke-width="1.6"/>`; }).join("");
}
function oaActiver(id){
  const sc = $("#" + id + " .oa-sc"), o = OA[id]; if (!sc || !o) return;
  oaJeu(sc, o, 0);
  $$("#" + id + " .oa-sw button").forEach(b => b.onclick = () => {
    $$("#" + id + " .oa-sw button").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
    sc.classList.add("chg"); setTimeout(() => { oaJeu(sc, o, +b.dataset.i); sc.classList.remove("chg"); }, 180); });
  const img = $(".oa-m img", sc); if (img && !img.complete) img.onload = () => oaLignes(sc);
  // la scène prend sa taille quand la page s'affiche : on retrace à chaque changement de taille
  if (window.ResizeObserver) new ResizeObserver(() => oaLignes(sc)).observe(sc);
  [700, 1800, 3200].forEach(t => setTimeout(() => oaLignes(sc), t));
}

// ---------------------------------------------------------------- les trois objets
// libellé d'épisode : traduit par la liste de mots en anglais (les noms d'épisodes viennent des données)
const oaLib = l => LANGUE === "en" ? libelleEN(l) : l;
const oaEp = t => EPS.filter(e => e.typ === t).sort((a, b) => b.exces - a.exces);
const oaHebdo = (d0, d1) => { const W = (D.B || {}).weekly; if (!W) return null;
  const ys = W.t.map((t, i) => t >= d0 && t <= d1 ? W.obs[i] : null).filter(v => v != null); return ys.length > 3 ? ys : null; };
// le cœur : le pouls de la France (synthèse)
function coeurAnnote(){
  if (!PHOTOS.coeur3d || !ok("A") || !ok("B")) return "";
  const A = D.A.k, B = D.B.k, h = oaEp("chaleur")[0], cv = oaEp("covid"), cvt = cv.reduce((s, e) => s + e.exces, 0);
  const img = `<img src="${PHOTOS.coeur3d.src}" alt="Cœur humain, rendu médical en coupe">`;
  const fin = M.fin.slice(0, 4), ecg = oaHebdo((+fin - 2) + "-01-01", fin + "-12-31");
  const jeux = [
    {nom:"Le rythme", media:img, ecg:ecg && {lab:`Décès par semaine, ${+fin - 2}-${fin}`, val:nf(M.total / M.jours, 0) + " / jour", ys:ecg},
     tags:[{ax:.42, ay:.06, cote:"g", ty:.06, val:`${sgn(D.T.k.baisse_risque, 0)} %`, lab:"risque de décès à âge égal, 2004-2025", col:C.accent},
       {ax:.3, ay:.48, cote:"g", ty:.40, val:`+${nf(A.hiver, 1)} %`, lab:"pic d'hiver, au-dessus de la moyenne", col:C.hiver},
       {ax:.7, ay:.62, cote:"d", ty:.30, val:`× ${nf(A.amp, 2)}`, lab:"écart entre le mois le plus chargé et le plus calme", col:C.accent},
       {ax:.52, ay:.8, cote:"d", ty:.66, val:`−${nf(A.ete, 1)} %`, lab:"creux de fin d'été, sous la moyenne", col:C.chaleur}]},
    {nom:"Les chocs", media:img, ecg:ecg && {lab:`Décès par semaine, ${+fin - 2}-${fin}`, val:nf(M.total / M.jours, 0) + " / jour", ys:ecg},
     tags:[{ax:.42, ay:.06, cote:"g", ty:.06, val:nf(B.n), lab:`chocs de mortalité détectés depuis ${M.debut.slice(0, 4)}`, col:C.accent},
       {ax:.3, ay:.48, cote:"g", ty:.40, val:`${nf(B.part_hiver, 0)} %`, lab:"de l'excès vient des épidémies d'hiver", col:C.hiver},
       {ax:.7, ay:.62, cote:"d", ty:.30, val:h ? nf(h.exces) : "—", lab:h ? `décès en excès :<i> ${oaLib(h.lab)}</i>` : "Donnée indisponible", col:C.chaleur},
       {ax:.52, ay:.8, cote:"d", ty:.66, val:nf(cvt), lab:`décès en excès en ${cv.length} vagues de Covid-19`, col:C.covid}]}];
  return objetAnnote({id:"oa-coeur", titre:"Le pouls de la France", sous:`${nf(M.total)} décès quotidiens lus comme un électrocardiogramme, ${M.debut.slice(0, 4)}-${fin}`, jeux});
}
// le virus : Covid-19 et grippe (page Chocs)
function virusAnnote(){
  if (!EPS.length) return "";
  const jeu = (typ, nom, couronne, d0, d1) => { const e = oaEp(typ), tot = e.reduce((s, x) => s + x.exces, 0), col = C[typ], ys = oaHebdo(d0, d1);
    const pos = [[.22, .3, "g", .08], [.8, .3, "d", .08], [.2, .66, "g", .40]];
    return {nom, media:virus3d(col, couronne), ecg:ys && {lab:`Décès par semaine, ${d0.slice(0, 4)}-${d1.slice(0, 4)}`, val:nf(tot) + " en excès", ys, col},
      tags:e.slice(0, 3).map((x, i) => ({ax:pos[i][0], ay:pos[i][1], cote:pos[i][2], ty:pos[i][3], val:nf(x.exces), lab:`${oaLib(x.lab)}<i> · +${nf(x.pct, 0)}\u00a0%</i>`, col}))
        .concat([{ax:.72, ay:.72, cote:"d", ty:.52, val:nf(e.length), lab:`épisodes de ce type depuis ${M.debut.slice(0, 4)}`, col:C.ink2}])}; };
  return objetAnnote({id:"oa-virus", titre:"Deux virus, deux profils de choc", sous:"Les trois plus gros épisodes de chaque type, en décès en excès ; la courbe suit les décès hebdomadaires",
    jeux:[jeu("covid", "Covid-19", true, "2020-01-01", "2022-12-31"), jeu("hiver", "Épidémies d'hiver", false, "2014-07-01", "2017-06-30")]});
}
// le thermomètre : exposition et vulnérabilité (page Été)
function thermoAnnote(){
  const F = D.F; if (!ok("F") || !F.temp) return "";
  const T = F.temp, P = T.periodes, p0 = P[0], p1 = P[P.length - 1], ys = T.jours.v;
  const ecg = {lab:`Jours de chaleur extrême par an, ${T.jours.an[0]}-${T.jours.an[T.jours.an.length - 1]}`, val:`${nf(T.j_apres, 1)} j depuis 2004`, ys, col:C.chaleur};
  return objetAnnote({id:"oa-thermo", titre:"La chaleur, en un thermomètre", sous:"Seuil de chaleur extrême, exposition et vulnérabilité ; chiffres de cette page",
    jeux:[{nom:"Exposition", media:thermo3d(C.chaleur), ecg, tags:[
        {ax:.62, ay:.2, cote:"d", ty:.08, val:`${nf(T.seuil, 1)} °C`, lab:"seuil de chaleur extrême (99e centile estival 1968-1997)", col:C.chaleur},
        {ax:.42, ay:.45, cote:"g", ty:.30, val:`${nf(T.j_apres, 1)} j`, lab:`de chaleur extrême par an depuis 2004, contre ${nf(T.j_avant, 1)} avant`, col:C.chaleur},
        {ax:.6, ay:.6, cote:"d", ty:.50, val:`${sgn(T.tendance, 2)} °C`, lab:"réchauffement de l'été moyen par décennie", col:C.accent}]},
      {nom:"Vulnérabilité", media:thermo3d(C.chaleur), ecg, tags:[
        {ax:.62, ay:.2, cote:"d", ty:.08, val:`${nf(p0.rr, 1)} %`, lab:`de décès en plus par degré au-dessus du seuil, ${p0.p}`, col:C.chaleur},
        {ax:.42, ay:.45, cote:"g", ty:.30, val:`${nf(p1.rr, 1)} %`, lab:`par degré, ${p1.p} : l'adaptation est réelle`, col:C.accent},
        {ax:.6, ay:.6, cote:"d", ty:.50, val:`÷ ${nf(p0.rr / p1.rr, 1)}`, lab:"baisse de l'effet d'un degré entre les deux périodes", col:C.ink2}]}]});
}
