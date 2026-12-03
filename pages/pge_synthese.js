// ================================================================ SYNTHÈSE
const ONE = {
  T: () => ok("T") && `Décès +${nf(D.T.k.hausse_deces, 0)} % depuis ${D.T.an0}, mais risque à âge égal ${sgn(D.T.k.baisse_risque, 0).replace("-", "−")} % : c'est le vieillissement.`,
  A: () => ok("A") && `Hiver +${nf(D.A.k.hiver, 0)} %, fin d'été −${nf(D.A.k.ete, 0)} % par rapport à la moyenne.`,
  B: () => ok("B") && `${nf(D.B.k.n)} chocs ; les épidémies d'hiver pèsent ${nf(D.B.k.part_hiver, 0)} % de l'excès.`,
  C: () => ok("C") && `${D.C.k} signatures distinctes, retrouvées sans connaître la cause.`,
  D: () => ok("D") && (D.D.med.chaleur < 0 ? "Après une canicule, les décès sont rarement rattrapés : surtout des années de vie perdues." : "Une partie des décès de chaleur n'est qu'avancée."),
  E: () => ok("E") && D.E.majeurs && `${D.E.majeurs.k > 1.1 ? "Le risque d'un choc majeur remonte avec le temps" : "Pas de rythme net"} (Weibull k = ${nf(D.E.majeurs.k, 2)}) : ${D.E.majeurs.k > 1.1 ? "le risque se reconstitue après chaque choc" : D.E.majeurs.k < .9 ? "chocs en grappes" : "chocs au hasard"}.`,
  F: () => ok("F") && (D.F.temp ? `${nf(D.F.temp.j_apres, 1)} jours de chaleur extrême par an depuis 2004, contre ${nf(D.F.temp.j_avant, 1)} avant.` : `La chaleur pèse ${nf(D.F.share[D.F.share.length-1], 0)} % des chocs récents.`),
  G: () => ok("G") && `Départements voisins semblables (indice de Moran ${nf(D.G.moran.I, 2)}) : ${D.G.moran.p < .05 ? "la surmortalité forme des grappes régionales" : "pas de structure spatiale nette"}.`,
  H: () => ok("H") && `Bilan moyen d'un épisode de chaleur : ${nf(D.H.avant.moy)} décès avant 2003, ${nf(D.H.apres.moy)} après 2004.`,
  I: () => ok("I") && `Pire choc annuel : ${nf(100*D.I.top[0].pt/D.I.seuil, 0)} % du choc réglementaire.`,
  I2: () => ok("I") && `Le Covid : ${nf(D.I.cum.pt_max_an, 2)} pt sur sa pire année, ${(D.I.cum.pt_max_an < D.I.seuil ? "sous" : "au-dessus de")} 0,15 pt ; ${nf(D.I.cum.pt, 2)} pt sur trois ans, moins de la moitié du choc de mortalité de +${nf(D.I.mort15 ? D.I.mort15.pct : 0, 0)} % : un choc qui dure relève du risque de mortalité (art. 137).`,
  R: () => ok("R") && `SMR de ${nf(D.R.quint.smr.m[0], 0)} chez les 20 % de départements les plus modestes, ${nf(D.R.quint.smr.m[4], 0)} chez les plus aisés.`,
  TR: () => ok("TR") && `La population meurt ${nf(100 - D.TR.k.ae_th, 0)} % de moins que la table des contrats décès TH 00-02, mais ${nf(D.TR.k.ae_tgh - 100, 0)} % de plus que la table des rentes TGH05.`,
  N: () => ok("N") && D.N.temp && `La sécheresse reconnue suit la chaleur de l'été (ρ = ${nf(D.N.temp.rho, 2)}), pas la mortalité (ρ = ${nf(D.N.mort.rho, 2)}).`,
  S: () => ok("S") && `${nf(D.S.k.tot, 0)} Md€ de dépense de santé en ${D.S.last} ; ${nf(D.S.k.pib, 1)} % du PIB.`,
  J: () => ok("J") && `${nf(D.J.n_last)} tués en ${D.J.last} ; la route culmine en été.`,
};
// tuile de synthèse : grand chiffre, libellé, mini-courbe si une série existe, phrase ; rangées dans l'ordre du récit
function spark(ys, col){
  ys = (ys || []).filter(v => v != null && !isNaN(v)); if (ys.length < 3) return "";
  const W = 220, H = 38, lo = Math.min(...ys), hi = Math.max(...ys), x = i => (2 + i*(W - 4)/(ys.length - 1)).toFixed(1), y = v => (H - 3 - (v - lo)/((hi - lo) || 1)*(H - 8)).toFixed(1);
  const pts = ys.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  return `<svg class="spk" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polygon points="2,${H} ${pts} ${W - 2},${H}" fill="${rgba(col, .12)}"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linejoin="round"/><circle cx="${x(ys.length - 1)}" cy="${y(ys[ys.length - 1])}" r="2.8" fill="${col}"/></svg>`;
}
const SPARK = {
  T: () => ok("T") && D.T.taux.std, A: () => ok("A") && D.A.amp_dec.v,
  B: () => ok("B") && D.B.weekly && D.B.weekly.obs.map((o, i) => o / D.B.weekly.att[i]).slice(-260),
  F: () => ok("F") && D.F.temp && D.F.temp.jours && D.F.temp.jours.v, H: () => ok("H") && D.H.v,
  S: () => ok("S") && D.S.tot, J: () => ok("J") && D.J.v,
};
// tuiles en compteur : parts et rapports à une référence (le trait), pour varier la lecture de la synthèse
const pc_ = v => nf(v, 0) + " %";
const JAUGES = {
  C: () => ({min:0, max:100, fmt:pc_}),
  E: () => ({min:0, max:100, fmt:pc_, ref:D.E && D.E.majeurs ? D.E.majeurs.p12_poisson : null, refCourt:"hasard", refLab:"même probabilité si les chocs tombaient au hasard (Poisson)"}),
  H: () => ({min:0, max:100, fmt:pc_}),
  I: () => ({min:0, max:150, fmt:pc_, ref:100, refCourt:"choc SII", refLab:"choc catastrophe de Solvabilité II"}),
  I2: () => ({min:0, max:150, fmt:pc_, ref:100, refCourt:"choc SII", refLab:"choc catastrophe de Solvabilité II"}),
  N: () => ({min:-1, max:1, fmt:v => "ρ " + nf(v, 2), ref:0, refCourt:"0", refLab:"aucun lien"}),
  TR: () => ({min:0, max:150, fmt:pc_, ref:100, refCourt:"table", refLab:"la table colle à la mortalité observée"}),
};
function dessinerJauges(){ Object.keys(JAUGES).forEach(k => { const g = (D.synth || {})[k], el = document.getElementById("tj-" + k); if (!g || !el) return;
  const o = JAUGES[k](); jauge(el, g.v, Object.assign(o, {lab:g.lab, nom:g.lab, col:(PG((el.closest(".tcard") || {}).dataset ? el.closest(".tcard").dataset.p : "") || {}).gc})); }); }
// nuage de mots en forme de France : les chocs, taille = décès en excès, couleur = type ; les mots restent dans la silhouette
function nuageFrance(el, words){
  el = typeof el === "string" ? document.getElementById(el) : el; if (!el || !D.carte) return;
  const K = D.carte, W = Math.min(el.clientWidth || 600, 760), H = Math.round(W * K.h / K.w), sc = W / K.w;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const cx = cv.getContext("2d");
  cx.setTransform(sc, 0, 0, sc, 0, 0); cx.fillStyle = "#000"; Object.values(K.p).forEach(d => cx.fill(new Path2D(d)));
  const mask = cx.getImageData(0, 0, W, H).data, inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[(Math.floor(y) * W + Math.floor(x)) * 4 + 3] > 0;
  const meas = document.createElement("canvas").getContext("2d"), ws = [...words].sort((a, b) => b.w - a.w), mx = ws[0].w, mn = ws[ws.length - 1].w, boxes = [], out = [];
  const fmax = W / 15, fmin = 9;
  ws.forEach((d, i) => { const fs = fmin + (fmax - fmin) * Math.sqrt((d.w - mn) / ((mx - mn) || 1)); meas.font = `600 ${fs}px Segoe UI, system-ui, sans-serif`;
    const w = meas.measureText(d.t).width + 4, h = fs * 1.05;
    for (let k = 0; k < 6000; k++){ const a = k * .1, r = 1.4 * a, x = W * .52 + r * Math.cos(a) - w / 2, y = H * .5 + r * Math.sin(a) * .9 - h / 2;
      if (r > W) break;
      const pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h], [x + w / 2, y + h / 2], [x + w / 2, y], [x + w / 2, y + h]];
      if (!pts.every(([u, v]) => inside(u, v))) continue;
      if (boxes.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1])) continue;
      boxes.push([x, y, w, h]); out.push(`<span title="${esc(d.tip)}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;font-size:${fs.toFixed(1)}px;color:${d.c}">${esc(d.t)}</span>`); break; } });
  el.style.height = H + "px";
  el.innerHTML = `<svg class="nf-fond" viewBox="0 0 ${K.w} ${K.h}" width="${W}" height="${H}">${Object.values(K.p).map(d => `<path d="${d}"/>`).join("")}</svg><div class="nf-mots" style="width:${W}px;height:${H}px">${out.join("")}</div>`;
  el._rows = words.map(w => ["choc", w.t, w.w]); menuGraphique(el);
}
function tile(k, pid, nom){
  const g = (D.synth || {})[k], p = PG(pid), col = p.gc || C.accent;
  const dec = g ? (g.dec != null ? g.dec : (Math.abs(g.v) < 10 && g.v % 1 ? (Math.abs(g.v) < 1 ? 2 : 1) : 0)) : 0;
  const val = g && g.v != null ? (g.fmt || "{v}").replace("{v}", (g.v > 0 && k === "R" ? "+" : "") + nf(g.v, dec)) : "–";
  const over = g && g.seuil != null && g.v > g.seuil;
  const v2 = val.replace(/^-(?=\d)/, "−");
  if (g && JAUGES[k]) return `<div class="card tcard rv tj-card" data-p="${pid}" style="--gc:${col}"><div class="gt"><i>${icon(p.ic)}</i>${nom}${p.ap ? `<em class="apt">+</em>` : ""}</div>
    <div class="tj" id="tj-${k}"></div><div class="one">${(ONE[k] && ONE[k]()) || ""}</div></div>`;
  return `<div class="card tcard rv" data-p="${pid}" style="--gc:${col}"><div class="gt"><i>${icon(p.ic)}</i>${nom}${p.ap ? `<em class="apt">+</em>` : ""}</div>
    <div class="tv${over ? " over" : ""}">${v2}</div><div class="tl">${g ? g.lab : "Données à collecter"}</div>
    ${(SPARK[k] && spark(SPARK[k](), col)) || ""}<div class="one">${(ONE[k] && ONE[k]()) || ""}</div></div>`;
}
RENDER.synthese = () => {
  const S = D.synth = D.synth || {};
  if (ok("T") && !S.T) S.T = {v:D.T.k.baisse_risque, fmt:"{v} %", dec:0, lab:`Risque de décès à âge égal, ${D.T.an0} → ${D.T.an1} (taux standardisé)`};
  const PARTIES = [["1. Plus de décès, moins de risque", [["T","tendance","Tendance"]]],
    ["2. Le rythme", [["A","rythme","Rythme saisonnier"]]],
    ["3. Les chocs", [["B","chocs","Chocs et causes"],["C","signature","Signature des chocs"],["D","moisson","Effet moisson"],["E","recurrence","Rythme des chocs"]]],
    ["4. Qui, où, avec quoi", [["G","territoires","Territoires"],["F","ete","Déplacement vers l'été"],["H","plan","Plan canicule"],["R","niveau","Niveau de vie"],["J","route","Route"]]],
    ["5. Ce que ça coûte, et à qui", [["I","solva","Solvabilité II"],["I2","solva","Choc persistant"],["TR","tables","Tables réglementaires"],["N","catnat","CatNat"],["S","sante","Santé"]]]];
  app("synthese", simpleHead("synthese", "Les chiffres clés, dans l'ordre du récit", "Un chiffre par axe, rangé dans les cinq parties de l'étude ; cliquez sur une tuile pour ouvrir l'analyse détaillée.") +
    coeurAnnote() + `<div class="tparts mt">${(() => { const part = ([t, ks]) => `<div class="tpart" style="--n:${Math.min(ks.length, 4)};--c:${ks.length}"><h3>${t}</h3><div class="tgrid">${ks.map(([k, pid, nom]) => tile(k, pid, nom)).join("")}</div></div>`;
      const lien = `<div class="tlien rv" aria-hidden="false"><svg viewBox="0 0 300 64" preserveAspectRatio="none" aria-hidden="true"><path d="M0,40 H70 L82,40 L92,14 L104,58 L116,6 L128,40 H180 L190,40 L198,24 L208,52 L216,40 H300"/></svg>
        <p>${(typeof PONTS !== "undefined" && PONTS.tendance) || ""}</p><span class="fl" aria-hidden="true">→</span></div>`;
      return `<div class="tpair">${part(PARTIES[0])}${lien}${part(PARTIES[1])}</div>` + PARTIES.slice(2).map(part).join(""); })()}</div>` + `
    <div class="card rv mt"><h3>Cinquante-huit ans de chocs, une seule carte</h3><p class="s">Chaque nom est un choc de mortalité depuis 1968 ; taille = décès en excès pour 100 000 habitants ; couleur = type (hiver, chaleur, Covid-19). Survolez un nom pour le détail</p>
      ${legend([[C.hiver,"Épidémie d'hiver"],[C.chaleur,"Chaleur"],[C.covid,"Covid-19"],[C.ink2,"Autre"]])}<div id="s-nuage" class="nf"></div></div>
    <div class="g g3 mt">${card("s-pie1", "D'où vient la surmortalité ?", "Décès attribuables par cause, 1985-2025", "ch sm")}
      ${card("s-pie2", "Quels chocs ?", `Excès pour 100 000 habitants, par type d'épisode, ${PERIODE}${PROV}`, "ch sm")}
      ${card("s-pie3", "Où va la dépense de santé ?", `Dépense courante par fonction, ${ok("S") ? D.S.last : ""}`, "ch sm")}</div>
    <div class="card rv mt"><h3>Carte de synthèse des risques par département</h3><p class="s">Filtrez par thème puis par indicateur : mortalité, chocs, exposition, socio-économie, climat, non-vie, route</p><div id="s-map"></div></div>`);
  $$(".tcard", P("synthese")).forEach(el => el.onclick = () => go(el.dataset.p));
  dessinerJauges(); oaActiver("oa-coeur");
  $$(".tcard", P("synthese")).forEach(t => { if (!t.querySelector(".spk, .tj")) t.insertAdjacentHTML("beforeend", `<span class="kpic" aria-hidden="true">${icon((PG(t.dataset.p) || {}).ic || "pulse")}</span>`); });
  nuageFrance("s-nuage", EPS.map(e => ({t:e.lab, w:e.t100k, c:e.typ === "autre" ? C.ink2 : C[e.typ], tip:`${e.lab} : ${nf(e.t100k, 1)} décès en excès pour 100 000 (${nf(e.exces)} décès), +${nf(e.pct, 0)} %`})));
  const pc = {chaleur:C.chaleur, froid:C.froid, grippe:C.grippe, covid:C.covid}, nm = k => k[0].toUpperCase() + k.slice(1);
  // part de chaque catégorie, en barres classées avec étiquettes directes (plus lisible qu'un anneau à 4-5 parts)
  const pie = (id, labels, values, colors) => { const tot = values.reduce((a, b) => a + Math.max(0, b), 0) || 1, o = labels.map((l, i) => i).sort((a, b) => values[a] - values[b]);
    plot(id, [{type:"bar", orientation:"h", y:o.map(i => labels[i]), x:o.map(i => 100 * Math.max(0, values[i]) / tot), marker:{color:o.map(i => colors[i])},
      text:o.map(i => nf(100 * Math.max(0, values[i]) / tot, 0) + " %"), textposition:"outside", cliponaxis:false, customdata:o.map(i => values[i]),
      hovertemplate:"%{y} : %{customdata:,.0f} (%{x:.0f} %)<extra></extra>"}], {xaxis:{visible:false, range:[0, 112]}, yaxis:{automargin:true}, bargap:.35, margin:{l:8,r:16,t:6,b:6}}); };
  if (ok("B") && D.B.attrib){ const T = D.B.attrib.total, ks = Object.keys(T); pie("s-pie1", ks.map(nm), ks.map(k => T[k]), ks.map(k => pc[k])); } else miss("s-pie1");
  if (EPS.length){ const ty = ["hiver","chaleur","covid","autre"]; pie("s-pie2", ty.map(t => TYP[t]), ty.map(t => EPS.filter(e => e.typ === t).reduce((s, e) => s + e.t100k, 0)), ty.map(t => C[t])); }
  if (ok("S")){ const st = D.S.struct, short = {"Soins curatifs":"Curatif","Soins de réadaptation":"Réadaptation","Soins de longue durée (santé)":"Longue durée (santé)",
      "Soins de longue durée (social)":"Longue durée (social)","Services auxiliaires (non spécifiés par fonction)":"Services auxiliaires","Biens médicaux (non spécifiés par fonction)":"Biens médicaux",
      "Soins préventifs":"Prévention","Gouvernance et administration des systèmes de santé et du financement":"Gouvernance"}, ks = Object.keys(st);
    treemap("s-pie3", ks.map(k => ({l:short[k] || k, v:st[k]})), {fmt:v => nf(v, 0) + " Md€", nom:"dépense (Md€)"}); } else miss("s-pie3");
  mapWidget($("#s-map"), D.G && D.G.smr ? "smr" : "p75");
};

