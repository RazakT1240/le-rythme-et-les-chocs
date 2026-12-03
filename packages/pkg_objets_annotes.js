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
  $(".oa-m", sc).innerHTML = j.media; $(".oa-m", sc).classList.toggle("vec", /^\s*<svg/.test(j.media)); $(".oa-m", sc).classList.toggle("vign", /class="obj cadre"/.test(j.media));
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
const oaImg = (k, alt, h, cadre) => PHOTOS[k] ? `<img class="obj${cadre ? " cadre" : ""}" src="${PHOTOS[k].src}" alt="${alt}" style="--h:${h || 100}">` : "";
// ---------------------------------------------------------------- les objets
// libellé d'épisode : traduit par la liste de mots en anglais (les noms d'épisodes viennent des données)
const oaLib = l => LANGUE === "en" ? libelleEN(l) : l;
const dateFR_ = s => { const [a, m] = s.split("-"); return ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."][+m - 1] + " " + a; };
const oaEp = t => EPS.filter(e => e.typ === t).sort((a, b) => b.t100k - a.t100k);   // classés en taux (G5)
const oaHebdo = (d0, d1) => { const W = (D.B || {}).weekly; if (!W) return null;
  const ys = W.t.map((t, i) => t >= d0 && t <= d1 ? W.obs[i] : null).filter(v => v != null); return ys.length > 3 ? ys : null; };
// le cœur : le rythme et les chocs (synthèse)
function coeurAnnote(){
  if (!PHOTOS.coeur3d || !ok("A") || !ok("B")) return "";
  const A = D.A.k, B = D.B.k, h = oaEp("chaleur")[0], cv = oaEp("covid"), cvt = cv.reduce((s, e) => s + e.exces, 0);
  const img = `<img src="${PHOTOS.coeur3d.src}" alt="Cœur humain, rendu médical en coupe">`;
  // la série hebdomadaire contient déjà l'année en cours (jusqu'à la date consolidée)
  const fin = String(AN_OFF), V = D.V && D.V.dispo ? D.V : null;
  const ecg = oaHebdo((+fin - 1) + "-01-01", M.fin);
  const debE = V ? +fin - 1 : +fin - 2, finE = V ? dateFR_(V.conso) : fin;
  const jeux = [
    {nom:"Le rythme", media:img, ecg:ecg && {lab:`Décès par semaine, ${debE} → ${finE}`, val:nf(M.total / M.jours, 0) + " / jour", ys:ecg},
     tags:[{ax:.42, ay:.06, cote:"g", ty:.06, val:`${sgn(D.T.k.baisse_risque, 0)} %`, lab:`risque de décès à âge égal, ${D.T.an0}-${D.T.an1}`, col:C.accent},
       {ax:.3, ay:.48, cote:"g", ty:.40, val:`+${nf(A.hiver, 1)} %`, lab:"pic d'hiver, au-dessus de la moyenne", col:C.hiver},
       {ax:.7, ay:.62, cote:"d", ty:.30, val:`× ${nf(A.amp, 2)}`, lab:"écart entre le mois le plus chargé et le plus calme", col:C.accent},
       {ax:.52, ay:.8, cote:"d", ty:.66, val:`−${nf(A.ete, 1)} %`, lab:"creux de fin d'été, sous la moyenne", col:C.chaleur}]},
    {nom:"Les chocs", media:oaImg("obj_moniteur", "Un moniteur cardiaque", 62) || img, ecg:ecg && {lab:`Décès par semaine, ${debE} → ${finE}`, val:nf(M.total / M.jours, 0) + " / jour", ys:ecg},
     tags:[{ax:.2, ay:.3, cote:"g", ty:.06, val:nf(B.n), lab:`chocs de mortalité détectés depuis ${M.debut.slice(0, 4)}`, col:C.accent},
       {ax:.3, ay:.58, cote:"g", ty:.40, val:`${nf(B.part_hiver, 0)} %`, lab:"de l'excès vient des épidémies d'hiver", col:C.hiver},
       {ax:.6, ay:.32, cote:"d", ty:.30, val:h ? `${nf(h.t100k, 0)} / 100 000` : "—", lab:h ? `décès en excès :<i> ${oaLib(h.lab)} (${nf(h.exces)} décès)</i>` : "Donnée indisponible", col:C.chaleur},
       {ax:.78, ay:.62, cote:"d", ty:.66, val:nf(cvt), lab:`décès en excès en ${cv.length} vagues de Covid-19`, col:C.covid}]}];
  return objetAnnote({id:"oa-coeur", titre:"Le rythme et les chocs", sous:`${nf(M.total)} décès quotidiens lus comme un électrocardiogramme, ${PERIODE}${PROV}`, jeux});
}
// le virus : Covid-19 et grippe (page Chocs)
function virusAnnote(){
  if (!EPS.length) return "";
  const jeu = (typ, nom, couronne, d0, d1) => { const e = oaEp(typ), tot = e.reduce((s, x) => s + x.exces, 0), col = C[typ], ys = oaHebdo(d0, d1);
    const pos = couronne ? [[.2, .3, "g", .08], [.8, .28, "d", .08], [.2, .7, "g", .40], [.75, .74]] : [[.28, .28, "g", .08], [.82, .3, "d", .08], [.3, .62, "g", .40], [.72, .7]];
    const media = oaImg(couronne ? "obj_covid" : "obj_grippe", couronne ? "Le coronavirus SARS-CoV-2" : "Le virus de la grippe", 82) || virus3d(col, couronne);
    return {nom, media, ecg:ys && {lab:`Décès par semaine, ${d0.slice(0, 4)}-${d1.slice(0, 4)}`, val:nf(tot) + " en excès", ys, col},
      tags:e.slice(0, 3).map((x, i) => ({ax:pos[i][0], ay:pos[i][1], cote:pos[i][2], ty:pos[i][3], val:`${nf(x.t100k, 0)} / 100 000`, lab:`${oaLib(x.lab)}<i> · ${nf(x.exces)} décès · +${nf(x.pct, 0)}\u00a0%</i>`, col}))
        .concat([{ax:pos[3][0], ay:pos[3][1], cote:"d", ty:.52, val:nf(e.length), lab:`épisodes de ce type depuis ${M.debut.slice(0, 4)}`, col:C.ink2}])}; };
  return objetAnnote({id:"oa-virus", titre:"Covid-19 et grippe : les plus gros épisodes", sous:"Les trois plus gros épisodes de chaque type, en décès en excès pour 100 000 habitants ; la courbe suit les décès hebdomadaires",
    jeux:[jeu("covid", "Covid-19", true, "2020-01-01", "2022-12-31"), jeu("hiver", "Épidémies d'hiver", false, "2014-07-01", "2017-06-30")]});
}
// le thermomètre : exposition et vulnérabilité (page Été)
function thermoAnnote(){
  const F = D.F; if (!ok("F") || !F.temp) return "";
  const T = F.temp, P = T.periodes, p0 = P[0], p1 = P[P.length - 1], ys = T.jours.v;
  const ecg = {lab:`Jours de chaleur extrême par an, ${T.jours.an[0]}-${T.jours.an[T.jours.an.length - 1]}`, val:`${nf(T.j_apres, 1)} j depuis 2004`, ys, col:C.chaleur};
  return objetAnnote({id:"oa-thermo", titre:"Exposition à la chaleur et adaptation", sous:"Seuil de chaleur extrême, exposition et vulnérabilité ; chiffres de cette page",
    jeux:[{nom:"Exposition", media:oaImg("obj_thermo_ext", "Un thermomètre d'extérieur", 72) || thermo3d(C.chaleur), ecg, tags:[
        {ax:.62, ay:.18, cote:"d", ty:.08, val:`${nf(T.seuil, 1)} °C`, lab:"seuil de chaleur extrême (99e centile estival 1968-1997)", col:C.chaleur},
        {ax:.33, ay:.62, cote:"g", ty:.30, val:`${nf(T.j_apres, 1)} j`, lab:`de chaleur extrême par an depuis 2004, contre ${nf(T.j_avant, 1)} avant`, col:C.chaleur},
        {ax:.66, ay:.52, cote:"d", ty:.50, val:`${sgn(T.tendance, 2)} °C`, lab:"réchauffement de l'été moyen par décennie", col:C.accent}]},
      {nom:"Vulnérabilité", media:oaImg("obj_ventilateur", "Un ventilateur", 84) || thermo3d(C.chaleur), ecg, tags:[
        {ax:.62, ay:.12, cote:"d", ty:.08, val:`${nf(p0.rr, 1)} %`, lab:`de décès en plus par degré au-dessus du seuil, ${p0.p}`, col:C.chaleur},
        {ax:.4, ay:.32, cote:"g", ty:.30, val:`${nf(p1.rr, 1)} %`, lab:`par degré, ${p1.p} : l'adaptation est réelle`, col:C.accent},
        {ax:.55, ay:.72, cote:"d", ty:.50, val:`÷ ${nf(p0.rr / p1.rr, 1)}`, lab:"baisse de l'effet d'un degré entre les deux périodes", col:C.ink2}]}]});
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
  return objetAnnote({id:"oa-bouclier", titre:"Le choc réglementaire face aux chocs observés", sous:`Choc catastrophe vie de la formule standard : hausse instantanée de ${nf(I.seuil, 2)} point du taux de mortalité`,
    jeux:[{nom:"Choc ponctuel", media:oaImg("obj_eclair", "Un éclair", 74, true) || bouclier3d(col), ecg:{lab:"Charge annuelle simulée des chocs (densité)", val:`VaR ${nf(g.var995, 0)} / 100 000`, ys:g.hist.y.slice(0, 45), col},
        tags:[oaT(.52, .1, "g", .06, nf(I.deces_choc), `décès couverts par le choc de ${nf(I.seuil, 2)} pt (population ${AN_OFF})`, col),
          oaT(.46, .5, "g", .36, `${nf(100 * I.c03.pt / I.seuil, 0)} %`, "du choc réglementaire : la canicule de 2003", C.chaleur),
          I.g1918 ? oaT(.58, .32, "d", .08, `${nf(I.g1918.pt, 2)} pt`, `grippe de 1918 rejouée aujourd'hui : ${I.g1918.pt > I.seuil ? "au-dessus" : "en dessous"} du choc réglementaire`, C.hiver)
            : oaT(.58, .32, "d", .08, `${nf(g.rp_sii)} ans`, "période de retour d'un choc aussi fort que le choc réglementaire", col),
          oaT(.5, .86, "d", .5, nf(g.var995, 0), `décès pour 100 000 la pire année sur 200 (VaR 99,5 %), incertaine : ${nf(g.var_lo, 0)} à ${nf(g.var_hi, 0)}`, C.ink2)].filter(Boolean)},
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
  return objetAnnote({id:"oa-voiture", titre:"Tués sur la route : tendance et saison", sous:"Tués sur la route (BAAC, ONISR) : tendance, saison et profil",
    jeux:[{nom:"Tendance", media:oaImg("obj_voiture", "Une voiture", 56, true) || voiture3d(col), ecg:{lab:`Tués par an, ${J.an[0]}-${J.last}`, val:`${nf(J.n_last)} en ${J.last}`, ys:J.v, col},
        tags:[oaT(.5, .2, "g", .06, nf(J.n_last), `tués sur la route en ${J.last}`, col),
          oaT(.17, .74, "g", .36, `${sgn(J.baisse, 0)} %`, `depuis ${J.an[0]}`, C.ok),
          oaT(.9, .52, "d", .08, `${sgn(J.tend, 1)} %`, "par an, tendance du modèle de Poisson", C.ink2),
          oaT(.73, .8, "d", .5, `${sgn(J.conf, 0)} %`, "de tués pendant le premier confinement", C.covid)]},
      {nom:"Saison", media:oaImg("obj_vacances", "Une voiture chargée pour les vacances", 58, true) || voiture3d(col), ecg:{lab:"Indice mensuel des tués, janvier à décembre", val:`× ${nf(J.saison[mr], 2)} en ${MOIS_OA[mr]}`, ys:J.saison, col:C.chaleur},
        tags:[oaT(.45, .1, "g", .06, `× ${nf(J.saison[mr], 2)}`, `pic de la route en ${MOIS_OA[mr]}`, C.chaleur),
          oaT(.22, .72, "g", .36, `× ${nf(J.saison_tot[mt], 2)}`, `pic de la mortalité générale en ${MOIS_OA[mt]} : les deux risques se compensent`, C.hiver),
          oaT(.86, .55, "d", .08, `× ${nf(J.dow[jr], 2)}`, `le ${JOURS_OA[jr]}, jour le plus meurtrier`, col),
          oaT(.72, .74, "d", .5, am ? nf(ag[am]) : "—", am ? `tués de ${am} ans sur cinq ans, le groupe le plus touché` : "Donnée indisponible", C.ink2)]}]});
}
// tranche d'âge lue dans la clé des données (« 75-84 », « 85+ »)
const trancheOA = k => /\+$/.test(k) ? `à ${k.slice(0, -1)} ans et plus` : `de ${k.split("-")[0]} à ${k.split("-")[1]} ans`;
const POS_AGE = [[.5, .3, "g", .06], [.5, .5, "g", .36], [.9, .3, "d", .08], [.5, .82, "d", .5]];
const POS_CANNE = [[.45, .06, "g", .06], [.5, .45, "g", .36], [.62, .2, "d", .08], [.5, .9, "d", .5]];
// le sablier : effet moisson
function sablierAnnote(){
  if (!ok("D")) return "";
  const Dd = D.D, ref = (Dd.ages || {}).ref || {}, ages = Object.keys(ref).reverse().slice(0, 4), col = C.chaleur, cv = Dd.curves["Canicule d'août 2003"];
  const ecg = cv && {lab:"Excès cumulé, canicule de 2003, jusqu'à J+90", val:`${nf(cv.c[cv.c.length - 1])} décès`, ys:cv.c, col};
  return objetAnnote({id:"oa-sablier", titre:"Compensation après un choc et âge des décès", sous:"Après un choc, les décès en excès sont-ils compensés dans les 90 jours qui suivent ?",
    jeux:[{nom:"Compensation", media:oaImg("obj_sablier", "Un sablier en bois", 96) || sablier3d(col), ecg, tags:[
        oaT(.5, .3, "g", .06, `${sgn(Dd.med.chaleur, 0)} %`, "compensation médiane à 90 jours, chaleur : rien n'est rendu", C.chaleur),
        oaT(.5, .5, "g", .36, `${sgn(Dd.med.hiver, 0)} %`, "épidémies d'hiver", C.hiver),
        oaT(.9, .3, "d", .08, Dd.med.covid != null ? `${sgn(Dd.med.covid, 0)} %` : "—", "Covid-19", C.covid),
        oaT(.5, .8, "d", .5, `${nf(Dd.part_comp, 0)} %`, "des chocs suivis d'une compensation", C.ink2)]},
      {nom:"Âges", media:oaImg("obj_canne", "Une canne", 94) || sablier3d(col), ecg, tags:ages.map((a, n) => oaT(...POS_CANNE[n], `${nf(ref[a] || 0, 0)} %`, `des décès habituels ${trancheOA(a)}`, n ? C.ink2 : C.accent))}]});
}
// la croix : santé, dépense et coût sociétal
function croixAnnote(){
  if (!ok("S")) return "";
  const S = D.S, k = S.k, col = C.ok;
  return objetAnnote({id:"oa-croix", titre:"Le coût des chocs pour la santé", sous:"Comptes de la santé (Eurostat) et valeur statistique de la vie",
    jeux:[{nom:"Dépense", media:oaImg("obj_lit", "Un lit d'hôpital", 64, true) || croix3d(col), ecg:{lab:`Écart à la tendance, ${S.first}-${S.last} (Md€)`, val:`${nf(k.exc_cov, 0)} Md€ de surcoût`, ys:S.exc, col:C.accent},
        tags:[oaT(.35, .3, "g", .06, `${nf(k.tot, 0)} Md€`, `dépense courante de santé en ${S.last}`, col),
          oaT(.15, .62, "g", .36, `${nf(k.pib, 1)} %`, "du PIB", C.ink2),
          oaT(.82, .32, "d", .08, `${nf(k.exc_cov, 0)} Md€`, "de surcoût 2020-2022 par rapport à la tendance", C.covid)]},
      {nom:"Coût sociétal", media:oaImg("obj_euros", "Des billets en euros", 90) || croix3d(col), ecg:{lab:`Écart à la tendance, ${S.first}-${S.last} (Md€)`, val:`${nf(k.exc_cov, 0)} Md€ de surcoût`, ys:S.exc, col:C.accent},
        tags:[oaT(.4, .1, "g", .06, `${nf(k.c03, 1)} Md€`, `canicule de 2003 en valeur statistique de la vie (${nf(k.pct03, 1)} % de la dépense)`, C.chaleur),
          oaT(.2, .5, "g", .36, `${nf(k.ccov, 0)} Md€`, `Covid-19 en valeur statistique de la vie (${nf(k.pctcov, 0)} %)`, C.covid),
          oaT(.8, .3, "d", .08, `${nf(k.vvs / 1e6, 0)} M€`, "valeur statistique d'une vie (Quinet)", C.ink2),
          oaT(.6, .88, "d", .5, `${nf(k.prev19, 1)} → ${nf(k.prev21, 1)} Md€`, "dépense de prévention, 2019 → 2021", col)]}]});
}

// la balance : les inégalités (territoires et niveau de vie)
function balanceAnnote(){
  const G = D.G, R = D.R; if (!G || !G.ind || !G.ind.smr) return "";
  const NS = G.nord_sud || {}, col = C.accent, img = oaImg("obj_balance", "Une balance à plateaux", 82);
  if (!img) return "";
  const F3 = franceRelief(G.ind.smr), code = nom => Object.keys(G.noms || {}).find(k => G.noms[k] === nom), cM = F3 && F3.ctr(code(G.k.dep_max)), cm = F3 && F3.ctr(code(G.k.dep_min));
  const jeux = [{nom:"Territoires", media:F3 ? F3.svg : img, tags:[
      oaT(...(cM || [.3, .16]), "d", .08, nf(G.k.smr_max, 0), `SMR le plus élevé : ${G.k.dep_max} (100 = France)`, C.bad || col),
      oaT(...(cm || [.72, .2]), "g", .06, nf(G.k.smr_min, 0), `SMR le plus bas : ${G.k.dep_min}`, C.hiver),
      NS.smr_nord != null ? oaT(.5, .22, "g", .4, `${nf(NS.smr_nord, 1)} / ${nf(NS.smr_sud, 1)}`, "SMR moyen de la moitié nord / de la moitié sud", col) : null,
      oaT(.55, .78, "d", .5, nf(G.moran.I, 2), `I de Moran : ${G.moran.p < .05 ? "des grappes régionales" : "pas de grappe nette"}`, C.ink2)].filter(Boolean)}];
  if (R && R.quint && R.quint.smr) jeux.push({nom:"Niveau de vie", media:img, tags:[
      oaT(.3, .16, "g", .06, nf(R.quint.smr.m[0], 0), "SMR des départements les plus modestes", C.bad || col),
      oaT(.72, .2, "d", .08, nf(R.quint.smr.m[4], 0), "SMR des départements les plus aisés", C.hiver),
      oaT(.3, .62, "g", .4, `${sgn(R.ecart, 1)} pts`, "d'écart de mortalité à âge égal", col),
      R.cor && R.cor.smr && R.cor.smr.pauv ? oaT(.58, .74, "d", .5, `ρ = ${nf(R.cor.smr.pauv.rho, 2)}`, "corrélation entre pauvreté et mortalité", C.ink2) : null].filter(Boolean)});
  return objetAnnote({id:"oa-balance", titre:"Mortalité selon le territoire et le niveau de vie", sous:"Mortalité à âge et sexe égaux (SMR), du département le plus exposé au moins exposé", jeux});
}
// le marteau du juge : ce que les chiffres demandent au régulateur et à l'assureur
function marteauAnnote(){
  const I = D.I, A = D.A, H = D.H, V = D.V; if (!I || !I.dispo) return "";
  const img = oaImg("obj_marteau", "Le marteau d'un juge", 80); if (!img) return "";
  const E = V && V.ete, col = C.accent;
  return objetAnnote({id:"oa-marteau", titre:"Les chiffres derrière les recommandations", sous:"Les faits sur lesquels reposent les recommandations",
    jeux:[{nom:"Régulateur", media:img, tags:[
        oaT(.62, .2, "g", .06, `${nf(I.seuil, 2)} pt`, "choc catastrophe annuel de la formule standard", C.ink2),
        oaT(.25, .55, "g", .4, `${nf(I.cum.pt, 3)} pt`, `Covid-19 cumulé sur trois ans : ${I.cum.pt > I.seuil ? "au-dessus" : "en dessous"} du choc catastrophe, mais sous le choc de mortalité (+${nf(I.mort15 ? I.mort15.pct : 0, 0)} % des taux)`, C.covid),
        oaT(.62, .42, "d", .08, `ρ = ${nf(I.catnat ? I.catnat.rho_mort ?? I.catnat.rho ?? 0 : 0, 2)}`, "sécheresse et surmortalité d'été, année par année", C.hiver),
        I.g1918 ? oaT(.62, .78, "d", .5, `${nf(I.g1918.pt, 2)} pt`, `pandémie de type 1918 rejouée : ${I.g1918.pt > I.seuil ? "au-dessus" : "en dessous"} du choc catastrophe`, C.hiver)
          : E ? oaT(.62, .78, "d", .5, nf(E.exces), `décès en excès : ${E.lab} (provisoire)`, C.chaleur) : null].filter(Boolean)},
      {nom:"Assureurs", media:oaImg("obj_parapluie", "Un parapluie", 66, true) || img, tags:[
        oaT(.55, .12, "g", .06, `× ${nf(A.k.amp, 2)}`, "écart entre le mois le plus chargé et le plus calme : saisonnaliser", col),
        H && H.temp ? oaT(.25, .5, "g", .4, `−${nf(H.temp.reduc, 0)} %`, "effet d'un degré de chaleur depuis le Plan canicule : la prévention paie", C.ok) : null,
        oaT(.78, .38, "d", .08, `${nf(I.gpd.var995, 0)}`, `décès pour 100 000 la pire année sur 200, incertaine (${nf(I.gpd.var_lo, 0)} à ${nf(I.gpd.var_hi, 0)})`, C.ink2),
        E ? oaT(.6, .82, "d", .5, `+${nf(E.pic, 0)} %`, `pic de décès de l'été ${E.ete.an} : la chaleur dans les scénarios`, C.chaleur) : null].filter(Boolean)}]});
}
// les quatre saisons : médaillons et part des décès de l'année
function saisonsCarte(sp, sn){
  const K = ["saison_hiver", "saison_printemps", "saison_ete", "saison_automne"]; if (!K.every(k => PHOTOS[k])) return "";
  const mx = sp.indexOf(Math.max(...sp));
  return `<div class="card rv mt saisons"><h3>Part des décès par saison</h3><p class="s">Part des décès de l'année par saison, 2015-2025 (25 % = part égale)</p>
    <div class="sz-row">${K.map((k, i) => `<figure class="sz${i === mx ? " fort" : ""}"><img src="${PHOTOS[k].src}" alt="${PHOTOS[k].sujet}"><figcaption><b>${nf(sp[i], 1)} %</b><span>${sn[i]}</span>
      <em>${sgn(sp[i] - 25, 1)} pt</em></figcaption></figure>`).join("")}</div></div>`;
}

// carte de France en relief : un département = une pièce colorée selon son SMR, posée sur une tranche sombre
function franceRelief(vals){
  const K = D.carte; if (!K || !K.p) return null;
  const v = Object.values(vals).filter(x => x != null), lo = Math.min(...v), hi = Math.max(...v);
  const col = x => x == null ? C.line : x >= 100 ? mixHex(C.surface, C.accent, Math.min(1, (x - 100) / Math.max(1, hi - 100))) : mixHex(C.surface, C.hiver, Math.min(1, (100 - x) / Math.max(1, 100 - lo)));
  const ctrs = {};
  Object.entries(K.p).forEach(([c, d]) => { const n = (d.match(/-?\d+(\.\d+)?/g) || []).map(Number); let sx = 0, sy = 0, k = 0;
    for (let i = 0; i + 1 < n.length; i += 2){ sx += n[i]; sy += n[i + 1]; k++; } if (k) ctrs[c] = [sx / k / K.w, sy / k / K.h]; });
  const tr = Object.values(K.p).map(d => `<path d="${d}"/>`).join("");
  const svg = `<svg class="o3 f3d" viewBox="-6 -6 ${K.w + 18} ${K.h + 22}" role="img" aria-label="Carte de France des SMR">
    <g transform="translate(9 12)" fill="${mixHex(C.ink, C.surface, .35)}" stroke="${mixHex(C.ink, C.surface, .35)}" stroke-width="1.4">${tr}</g>
    <g transform="translate(4.5 6)" fill="${mixHex(C.ink, C.surface, .6)}">${tr}</g>
    <g stroke="${C.surface}" stroke-width=".6">${Object.entries(K.p).map(([c, d]) => `<path d="${d}" fill="${col(vals[c])}"><title>${(D.G.noms || {})[c] || c} : SMR ${nf(vals[c], 0)}</title></path>`).join("")}</g></svg>`;
  return {svg, ctr:c => ctrs[c] ? [(ctrs[c][0] * K.w + 6) / (K.w + 18), (ctrs[c][1] * K.h + 6) / (K.h + 22)] : null};
}
