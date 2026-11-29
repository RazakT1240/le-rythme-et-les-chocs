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

// photo d'un objet réel (fond blanc, fondue dans le panneau) ; h : hauteur en % de la scène
const oaImg = (k, alt, h) => PHOTOS[k] ? `<img class="obj" src="${PHOTOS[k].src}" alt="${alt}" style="--h:${h || 100}">` : "";
// ---------------------------------------------------------------- les objets
// libellé d'épisode : traduit par la liste de mots en anglais (les noms d'épisodes viennent des données)
const oaLib = l => LANGUE === "en" ? libelleEN(l) : l;
const dateFR_ = s => { const [a, m] = s.split("-"); return ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."][+m - 1] + " " + a; };
const oaEp = t => EPS.filter(e => e.typ === t).sort((a, b) => b.exces - a.exces);
const oaHebdo = (d0, d1) => { const W = (D.B || {}).weekly; if (!W) return null;
  const ys = W.t.map((t, i) => t >= d0 && t <= d1 ? W.obs[i] : null).filter(v => v != null); return ys.length > 3 ? ys : null; };
// le cœur : le pouls de la France (synthèse)
function coeurAnnote(){
  if (!PHOTOS.coeur3d || !ok("A") || !ok("B")) return "";
  const A = D.A.k, B = D.B.k, h = oaEp("chaleur")[0], cv = oaEp("covid"), cvt = cv.reduce((s, e) => s + e.exces, 0);
  const img = `<img src="${PHOTOS.coeur3d.src}" alt="Cœur humain, rendu médical en coupe">`;
  const fin = M.fin.slice(0, 4), V = D.V && D.V.dispo ? D.V : null;
  let ecg = oaHebdo((+fin - 1) + "-01-01", fin + "-12-31");
  if (ecg && V) ecg = ecg.concat(V.sem.obs.filter((v, i) => V.sem.conso[i] && v != null));
  const debE = V ? +fin - 1 : +fin - 2, finE = V ? dateFR_(V.conso) : fin;
  const jeux = [
    {nom:"Le rythme", media:img, ecg:ecg && {lab:`Décès par semaine, ${debE} → ${finE}`, val:nf(M.total / M.jours, 0) + " / jour", ys:ecg},
     tags:[{ax:.42, ay:.06, cote:"g", ty:.06, val:`${sgn(D.T.k.baisse_risque, 0)} %`, lab:"risque de décès à âge égal, 2004-2025", col:C.accent},
       {ax:.3, ay:.48, cote:"g", ty:.40, val:`+${nf(A.hiver, 1)} %`, lab:"pic d'hiver, au-dessus de la moyenne", col:C.hiver},
       {ax:.7, ay:.62, cote:"d", ty:.30, val:`× ${nf(A.amp, 2)}`, lab:"écart entre le mois le plus chargé et le plus calme", col:C.accent},
       {ax:.52, ay:.8, cote:"d", ty:.66, val:`−${nf(A.ete, 1)} %`, lab:"creux de fin d'été, sous la moyenne", col:C.chaleur}]},
    {nom:"Les chocs", media:img, ecg:ecg && {lab:`Décès par semaine, ${debE} → ${finE}`, val:nf(M.total / M.jours, 0) + " / jour", ys:ecg},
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
    const pos = couronne ? [[.2, .3, "g", .08], [.8, .28, "d", .08], [.2, .7, "g", .40], [.75, .74]] : [[.28, .28, "g", .08], [.82, .3, "d", .08], [.3, .62, "g", .40], [.72, .7]];
    const media = oaImg(couronne ? "obj_covid" : "obj_grippe", couronne ? "Le coronavirus SARS-CoV-2" : "Le virus de la grippe", 82) || virus3d(col, couronne);
    return {nom, media, ecg:ys && {lab:`Décès par semaine, ${d0.slice(0, 4)}-${d1.slice(0, 4)}`, val:nf(tot) + " en excès", ys, col},
      tags:e.slice(0, 3).map((x, i) => ({ax:pos[i][0], ay:pos[i][1], cote:pos[i][2], ty:pos[i][3], val:nf(x.exces), lab:`${oaLib(x.lab)}<i> · +${nf(x.pct, 0)}\u00a0%</i>`, col}))
        .concat([{ax:pos[3][0], ay:pos[3][1], cote:"d", ty:.52, val:nf(e.length), lab:`épisodes de ce type depuis ${M.debut.slice(0, 4)}`, col:C.ink2}])}; };
  return objetAnnote({id:"oa-virus", titre:"Deux virus, deux profils de choc", sous:"Les trois plus gros épisodes de chaque type, en décès en excès ; la courbe suit les décès hebdomadaires",
    jeux:[jeu("covid", "Covid-19", true, "2020-01-01", "2022-12-31"), jeu("hiver", "Épidémies d'hiver", false, "2014-07-01", "2017-06-30")]});
}
// le thermomètre : exposition et vulnérabilité (page Été)
function thermoAnnote(){
  const F = D.F; if (!ok("F") || !F.temp) return "";
  const T = F.temp, P = T.periodes, p0 = P[0], p1 = P[P.length - 1], ys = T.jours.v;
  const ecg = {lab:`Jours de chaleur extrême par an, ${T.jours.an[0]}-${T.jours.an[T.jours.an.length - 1]}`, val:`${nf(T.j_apres, 1)} j depuis 2004`, ys, col:C.chaleur};
  return objetAnnote({id:"oa-thermo", titre:"La chaleur, en un thermomètre", sous:"Seuil de chaleur extrême, exposition et vulnérabilité ; chiffres de cette page",
    jeux:[{nom:"Exposition", media:oaImg("obj_thermo", "Un thermomètre médical", 92) || thermo3d(C.chaleur), ecg, tags:[
        {ax:.52, ay:.14, cote:"d", ty:.08, val:`${nf(T.seuil, 1)} °C`, lab:"seuil de chaleur extrême (99e centile estival 1968-1997)", col:C.chaleur},
        {ax:.42, ay:.62, cote:"g", ty:.30, val:`${nf(T.j_apres, 1)} j`, lab:`de chaleur extrême par an depuis 2004, contre ${nf(T.j_avant, 1)} avant`, col:C.chaleur},
        {ax:.56, ay:.45, cote:"d", ty:.50, val:`${sgn(T.tendance, 2)} °C`, lab:"réchauffement de l'été moyen par décennie", col:C.accent}]},
      {nom:"Vulnérabilité", media:oaImg("obj_thermo", "Un thermomètre médical", 92) || thermo3d(C.chaleur), ecg, tags:[
        {ax:.52, ay:.14, cote:"d", ty:.08, val:`${nf(p0.rr, 1)} %`, lab:`de décès en plus par degré au-dessus du seuil, ${p0.p}`, col:C.chaleur},
        {ax:.42, ay:.62, cote:"g", ty:.30, val:`${nf(p1.rr, 1)} %`, lab:`par degré, ${p1.p} : l'adaptation est réelle`, col:C.accent},
        {ax:.56, ay:.45, cote:"d", ty:.50, val:`÷ ${nf(p0.rr / p1.rr, 1)}`, lab:"baisse de l'effet d'un degré entre les deux périodes", col:C.ink2}]}]});
}
// raccourci : une étiquette (point visé ax, ay ; côté ; hauteur ty ; valeur ; libellé ; couleur)
const oaT = (ax, ay, cote, ty, val, lab, col) => ({ax, ay, cote, ty, val, lab, col});
const MOIS_OA = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const JOURS_OA = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const oaMax = a => a.indexOf(Math.max(...a));
// le bouclier : Solvabilité II, choc ponctuel ou choc qui dure
function bouclierAnnote(){
  if (!ok("I")) return "";
  const I = D.I, g = I.gpd, cu = I.cum, col = C.accent, ys = oaHebdo("2020-01-01", "2022-12-31");
  const an = cu.annees.map(a => `${a.an} : ${nf(a.pt, 3)} pt`).join(" ; ");
  return objetAnnote({id:"oa-bouclier", titre:"Le capital réglementaire face aux chocs", sous:`Choc catastrophe vie de la formule standard : hausse instantanée de ${nf(I.seuil, 2)} point du taux de mortalité`,
    jeux:[{nom:"Choc ponctuel", media:oaImg("obj_coffre", "Un coffre-fort", 96) || bouclier3d(col), ecg:{lab:"Charge annuelle simulée des chocs (densité)", val:`VaR ${nf(g.var995, 0)} / 100 000`, ys:g.hist.y.slice(0, 45), col},
        tags:[oaT(.32, .17, "g", .06, nf(I.deces_choc), `décès couverts par le choc de ${nf(I.seuil, 2)} pt (population ${M.fin.slice(0, 4)})`, col),
          oaT(.3, .45, "g", .36, `${nf(100 * I.c03.pt / I.seuil, 0)} %`, "du choc réglementaire : la canicule de 2003", C.chaleur),
          oaT(.7, .47, "d", .08, `${nf(g.rp_sii)} ans`, "période de retour d'un choc aussi fort que le choc réglementaire", col),
          oaT(.3, .8, "d", .5, nf(g.var995, 0), `décès pour 100 000 : VaR 99,5 % du modèle collectif (IC ${nf(g.var_lo, 0)}-${nf(g.var_hi, 0)})`, C.ink2)]},
      {nom:"Choc qui dure", media:oaImg("obj_coffre", "Un coffre-fort", 96) || bouclier3d(col), ecg:ys && {lab:"Décès par semaine, 2020-2022", val:`${nf(cu.ex)} en excès`, ys, col:C.covid},
        tags:[oaT(.32, .17, "g", .06, `${nf(cu.pt_max_an, 3)} pt`, "pire année du Covid-19, sous le choc annuel", C.covid),
          oaT(.3, .45, "g", .36, `${nf(cu.pt, 3)} pt`, `cumul 2020-2022 : ${cu.pt > I.seuil ? "au-dessus" : "en dessous"} du choc réglementaire`, C.covid),
          oaT(.7, .47, "d", .08, nf(cu.ex), "décès en excès en trois ans de Covid-19", C.covid),
          oaT(.3, .8, "d", .5, nf(cu.annees.length), `années de choc d'affilée (${an})`, C.ink2)]}]});
}
// la voiture : la route, tendance et saison
function voitureAnnote(){
  if (!ok("J")) return "";
  const J = D.J, col = C.accent, mr = oaMax(J.saison), mt = oaMax(J.saison_tot), jr = oaMax(J.dow), ag = J.age || {}, ka = Object.keys(ag), am = ka[oaMax(ka.map(k => ag[k]))];
  return objetAnnote({id:"oa-voiture", titre:"La route, l'autre risque de mortalité", sous:"Tués sur la route (BAAC, ONISR) : tendance, saison et profil",
    jeux:[{nom:"Tendance", media:oaImg("obj_voiture", "Une voiture", 80) || voiture3d(col), ecg:{lab:`Tués par an, ${J.an[0]}-${J.last}`, val:`${nf(J.n_last)} en ${J.last}`, ys:J.v, col},
        tags:[oaT(.45, .3, "g", .06, nf(J.n_last), `tués sur la route en ${J.last}`, col),
          oaT(.2, .6, "g", .36, `${sgn(J.baisse, 0)} %`, `depuis ${J.an[0]}`, C.ok),
          oaT(.95, .68, "d", .08, `${sgn(J.tend, 1)} %`, "par an, tendance du modèle de Poisson", C.ink2),
          oaT(.63, .85, "d", .5, `${sgn(J.conf, 0)} %`, "de tués pendant le premier confinement", C.covid)]},
      {nom:"Saison", media:oaImg("obj_voiture", "Une voiture", 80) || voiture3d(col), ecg:{lab:"Indice mensuel des tués, janvier à décembre", val:`× ${nf(J.saison[mr], 2)} en ${MOIS_OA[mr]}`, ys:J.saison, col:C.chaleur},
        tags:[oaT(.45, .3, "g", .06, `× ${nf(J.saison[mr], 2)}`, `pic de la route en ${MOIS_OA[mr]}`, C.chaleur),
          oaT(.2, .6, "g", .36, `× ${nf(J.saison_tot[mt], 2)}`, `pic de la mortalité générale en ${MOIS_OA[mt]} : les deux risques se compensent`, C.hiver),
          oaT(.95, .68, "d", .08, `× ${nf(J.dow[jr], 2)}`, `le ${JOURS_OA[jr]}, jour le plus meurtrier`, col),
          oaT(.63, .85, "d", .5, am ? nf(ag[am]) : "—", am ? `tués de ${am} ans sur cinq ans, le groupe le plus touché` : "Donnée indisponible", C.ink2)]}]});
}
// tranche d'âge lue dans la clé des données (« 75-84 », « 85+ »)
const trancheOA = k => /\+$/.test(k) ? `à ${k.slice(0, -1)} ans et plus` : `de ${k.split("-")[0]} à ${k.split("-")[1]} ans`;
const POS_AGE = [[.5, .3, "g", .06], [.5, .5, "g", .36], [.9, .3, "d", .08], [.5, .82, "d", .5]];
// le sablier : effet moisson
function sablierAnnote(){
  if (!ok("D")) return "";
  const Dd = D.D, ref = (Dd.ages || {}).ref || {}, ages = Object.keys(ref).reverse().slice(0, 4), col = C.chaleur, cv = Dd.curves["Canicule d'août 2003"];
  const ecg = cv && {lab:"Excès cumulé, canicule de 2003, jusqu'à J+90", val:`${nf(cv.c[cv.c.length - 1])} décès`, ys:cv.c, col};
  return objetAnnote({id:"oa-sablier", titre:"Le temps rendu, ou perdu", sous:"Après un choc, les décès en excès sont-ils compensés dans les 90 jours qui suivent ?",
    jeux:[{nom:"Compensation", media:oaImg("obj_sablier", "Un sablier en bois", 96) || sablier3d(col), ecg, tags:[
        oaT(.5, .3, "g", .06, `${sgn(Dd.med.chaleur, 0)} %`, "compensation médiane à 90 jours, chaleur : rien n'est rendu", C.chaleur),
        oaT(.5, .5, "g", .36, `${sgn(Dd.med.hiver, 0)} %`, "épidémies d'hiver", C.hiver),
        oaT(.9, .3, "d", .08, Dd.med.covid != null ? `${sgn(Dd.med.covid, 0)} %` : "—", "Covid-19", C.covid),
        oaT(.5, .8, "d", .5, `${nf(Dd.part_comp, 0)} %`, "des chocs suivis d'une compensation", C.ink2)]},
      {nom:"Âges", media:oaImg("obj_sablier", "Un sablier en bois", 96) || sablier3d(col), ecg, tags:ages.map((a, n) => oaT(...POS_AGE[n], `${nf(ref[a] || 0, 0)} %`, `des décès habituels ${trancheOA(a)}`, n ? C.ink2 : C.accent))}]});
}
// la croix : santé, dépense et coût sociétal
function croixAnnote(){
  if (!ok("S")) return "";
  const S = D.S, k = S.k, col = C.ok;
  return objetAnnote({id:"oa-croix", titre:"Ce que les chocs coûtent à la santé", sous:"Comptes de la santé (Eurostat) et valeur statistique de la vie",
    jeux:[{nom:"Dépense", media:oaImg("obj_stetho", "Un stéthoscope", 90) || croix3d(col), ecg:{lab:`Écart à la tendance, ${S.first}-${S.last} (Md€)`, val:`${nf(k.exc_cov, 0)} Md€ de surcoût`, ys:S.exc, col:C.accent},
        tags:[oaT(.15, .07, "g", .06, `${nf(k.tot, 0)} Md€`, `dépense courante de santé en ${S.last}`, col),
          oaT(.12, .45, "g", .36, `${nf(k.pib, 1)} %`, "du PIB", C.ink2),
          oaT(.9, .5, "d", .08, `${nf(k.exc_cov, 0)} Md€`, "de surcoût 2020-2022 par rapport à la tendance", C.covid),
          oaT(.83, .88, "d", .5, `${nf(k.par_deces, 0)} k€`, "de dépense en plus par décès en excès du Covid-19", C.accent)]},
      {nom:"Coût sociétal", media:oaImg("obj_stetho", "Un stéthoscope", 90) || croix3d(col), ecg:{lab:`Écart à la tendance, ${S.first}-${S.last} (Md€)`, val:`${nf(k.exc_cov, 0)} Md€ de surcoût`, ys:S.exc, col:C.accent},
        tags:[oaT(.15, .07, "g", .06, `${nf(k.c03, 1)} Md€`, `canicule de 2003 en valeur statistique de la vie (${nf(k.pct03, 1)} % de la dépense)`, C.chaleur),
          oaT(.12, .45, "g", .36, `${nf(k.ccov, 0)} Md€`, `Covid-19 en valeur statistique de la vie (${nf(k.pctcov, 0)} %)`, C.covid),
          oaT(.9, .5, "d", .08, `${nf(k.vvs / 1e6, 0)} M€`, "valeur statistique d'une vie (Quinet)", C.ink2),
          oaT(.83, .88, "d", .5, `${nf(k.prev19, 1)} → ${nf(k.prev21, 1)} Md€`, "dépense de prévention, 2019 → 2021", col)]}]});
}
