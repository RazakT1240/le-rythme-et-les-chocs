// ================================================================ SYNTHÈSE
const ONE = {
  T: () => ok("T") && `Décès +${nf(D.T.k.hausse_deces, 0)} % depuis 2004, mais risque à âge égal ${sgn(D.T.k.baisse_risque, 0).replace("-", "−")} % : c'est le vieillissement.`,
  A: () => ok("A") && `Hiver +${nf(D.A.k.hiver, 0)} %, fin d'été −${nf(D.A.k.ete, 0)} % par rapport à la moyenne.`,
  B: () => ok("B") && `${nf(D.B.k.n)} chocs ; les épidémies d'hiver pèsent ${nf(D.B.k.part_hiver, 0)} % de l'excès.`,
  C: () => ok("C") && `${D.C.k} signatures distinctes, retrouvées sans connaître la cause.`,
  D: () => ok("D") && (D.D.med.chaleur < 0 ? "Après une canicule, pas de compensation : des années de vie perdues." : "Une partie des décès de chaleur n'est qu'avancée."),
  E: () => ok("E") && D.E.majeurs && `Weibull k = ${nf(D.E.majeurs.k, 2)} : ${D.E.majeurs.k > 1.1 ? "le risque se reconstitue après chaque choc" : D.E.majeurs.k < .9 ? "chocs en grappes" : "chocs au hasard"}.`,
  F: () => ok("F") && (D.F.temp ? `${nf(D.F.temp.j_apres, 1)} jours de chaleur extrême par an depuis 2004, contre ${nf(D.F.temp.j_avant, 1)} avant.` : `La chaleur pèse ${nf(D.F.share[D.F.share.length-1], 0)} % des chocs récents.`),
  G: () => ok("G") && `I de Moran ${nf(D.G.moran.I, 2)} : ${D.G.moran.p < .05 ? "la surmortalité forme des grappes régionales" : "pas de structure spatiale nette"}.`,
  H: () => ok("H") && `Bilan moyen d'un épisode de chaleur : ${nf(D.H.avant.moy)} décès avant 2003, ${nf(D.H.apres.moy)} après 2004.`,
  I: () => ok("I") && `Pire choc annuel : ${nf(100*D.I.top[0].pt/D.I.seuil, 0)} % du choc réglementaire.`,
  I2: () => ok("I") && `Le Covid : ${nf(D.I.cum.pt_max_an, 2)} pt sur sa pire année, ${(D.I.cum.pt_max_an < .15 ? "sous" : "au-dessus de")} 0,15 pt ; ${nf(D.I.cum.pt, 2)} pt sur trois ans : un choc qui dure relève du risque de mortalité (art. 137).`,
  R: () => ok("R") && `SMR de ${nf(D.R.quint.smr.m[0], 0)} chez les 20 % de départements les plus modestes, ${nf(D.R.quint.smr.m[4], 0)} chez les plus aisés.`,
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
function tile(k, pid, nom){
  const g = (D.synth || {})[k], p = PG(pid), col = p.gc || C.accent;
  const dec = g ? (g.dec != null ? g.dec : (Math.abs(g.v) < 10 && g.v % 1 ? (Math.abs(g.v) < 1 ? 2 : 1) : 0)) : 0;
  const val = g && g.v != null ? (g.fmt || "{v}").replace("{v}", (g.v > 0 && k === "R" ? "+" : "") + nf(g.v, dec)) : "–";
  const over = g && g.seuil != null && g.v > g.seuil;
  const v2 = val.replace(/^-(?=\d)/, "−");
  return `<div class="card tcard rv" data-p="${pid}" style="--gc:${col}"><div class="gt"><i>${icon(p.ic)}</i>${nom}${p.ap ? `<em class="apt">+</em>` : ""}</div>
    <div class="tv${over ? " over" : ""}">${v2}</div><div class="tl">${g ? g.lab : "Données à collecter"}</div>
    ${(SPARK[k] && spark(SPARK[k](), col)) || ""}<div class="one">${(ONE[k] && ONE[k]()) || ""}</div></div>`;
}
RENDER.synthese = () => {
  const S = D.synth = D.synth || {};
  if (ok("T") && !S.T) S.T = {v:D.T.k.baisse_risque, fmt:"{v} %", dec:0, lab:"Risque de décès à âge égal, 2004 → 2025 (taux standardisé)"};
  const PARTIES = [["1. Plus de décès, moins de risque", [["T","tendance","Tendance"]]],
    ["2. Le rythme", [["A","rythme","Rythme saisonnier"]]],
    ["3. Les chocs", [["B","chocs","Chocs et causes"],["C","signature","Signature des chocs"],["D","moisson","Effet moisson"],["E","recurrence","Rythme des chocs"]]],
    ["4. Qui, où, avec quoi", [["G","territoires","Territoires"],["F","ete","Déplacement vers l'été"],["H","plan","Plan canicule"],["R","niveau","Niveau de vie"],["J","route","Route"]]],
    ["5. Ce que ça coûte, et à qui", [["I","solva","Solvabilité II"],["I2","solva","Choc persistant"],["N","catnat","CatNat"],["S","sante","Santé"]]]];
  app("synthese", simpleHead("synthese", "Les chiffres clés, dans l'ordre du récit", "Un chiffre par axe, rangé dans les cinq parties de l'étude ; cliquez sur une tuile pour ouvrir l'analyse détaillée.") +
    `<div class="tparts">${PARTIES.map(([t, ks]) => { const n = Math.min(ks.length, 4);
      return `<div class="tpart" style="--n:${n}"><h3>${t}</h3><div class="tgrid">${ks.map(([k, pid, nom]) => tile(k, pid, nom)).join("")}</div></div>`; }).join("")}</div>` + `
    <div class="g g3 mt">${card("s-pie1", "D'où vient la surmortalité ?", "Décès attribuables par cause, 1985-2025", "ch sm")}
      ${card("s-pie2", "Quels chocs ?", "Décès en excès par type d'épisode, 1968-2025", "ch sm")}
      ${card("s-pie3", "Où va la dépense de santé ?", `Dépense courante par fonction, ${ok("S") ? D.S.last : ""}`, "ch sm")}</div>
    <div class="card rv mt"><h3>Carte de synthèse des risques par département</h3><p class="s">Filtrez par thème puis par indicateur : mortalité, chocs, exposition, socio-économie, climat, non-vie, route</p><div id="s-map"></div></div>`);
  $$(".tcard", P("synthese")).forEach(el => el.onclick = () => go(el.dataset.p));
  const pc = {chaleur:C.chaleur, froid:C.froid, grippe:C.grippe, covid:C.covid}, nm = k => k[0].toUpperCase() + k.slice(1);
  // part de chaque catégorie, en barres classées avec étiquettes directes (plus lisible qu'un anneau à 4-5 parts)
  const pie = (id, labels, values, colors) => { const tot = values.reduce((a, b) => a + Math.max(0, b), 0) || 1, o = labels.map((l, i) => i).sort((a, b) => values[a] - values[b]);
    plot(id, [{type:"bar", orientation:"h", y:o.map(i => labels[i]), x:o.map(i => 100 * Math.max(0, values[i]) / tot), marker:{color:o.map(i => colors[i])},
      text:o.map(i => nf(100 * Math.max(0, values[i]) / tot, 0) + " %"), textposition:"outside", cliponaxis:false, customdata:o.map(i => values[i]),
      hovertemplate:"%{y} : %{customdata:,.0f} (%{x:.0f} %)<extra></extra>"}], {xaxis:{visible:false, range:[0, 112]}, yaxis:{automargin:true}, bargap:.35, margin:{l:8,r:16,t:6,b:6}}); };
  if (ok("B") && D.B.attrib){ const T = D.B.attrib.total, ks = Object.keys(T); pie("s-pie1", ks.map(nm), ks.map(k => T[k]), ks.map(k => pc[k])); } else miss("s-pie1");
  if (EPS.length){ const ty = ["hiver","chaleur","covid","autre"]; pie("s-pie2", ty.map(t => TYP[t]), ty.map(t => EPS.filter(e => e.typ === t).reduce((s, e) => s + e.exces, 0)), ty.map(t => C[t])); }
  if (ok("S")){ const st = D.S.struct, short = {"Soins curatifs":"Curatif","Soins de réadaptation":"Réadaptation","Soins de longue durée (santé)":"Longue durée (santé)",
      "Soins de longue durée (social)":"Longue durée (social)","Services auxiliaires (non spécifiés par fonction)":"Services auxiliaires","Biens médicaux (non spécifiés par fonction)":"Biens médicaux",
      "Soins préventifs":"Prévention","Gouvernance et administration des systèmes de santé et du financement":"Gouvernance"}, ks = Object.keys(st);
    treemap("s-pie3", ks.map(k => ({l:short[k] || k, v:st[k]})), {fmt:v => nf(v, 0) + " Md€", nom:"dépense (Md€)"}); } else miss("s-pie3");
  mapWidget($("#s-map"), D.G && D.G.smr ? "smr" : "p75");
};

