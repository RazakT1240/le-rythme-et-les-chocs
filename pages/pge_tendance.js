// ================================================================ T. PLUS DE DÉCÈS, MOINS DE RISQUE
// Veille : l'année en cours jusqu'à la dernière date publiée (fichier des personnes décédées, provisoire)
const moisFR = s => { const [a, m] = s.split("-"); return ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."][+m - 1] + " " + a; };
const dateFR = s => { const [a, m, j] = s.split("-"); return `${+j} ${["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"][+m - 1]} ${a}`; };
function veilleCarte(){
  const V = D.V; if (!V || !V.dispo) return "";
  const sens = V.exces >= 0 ? "au-dessus" : "en dessous";
  return `<div class="card rv mt veille"><div class="vh"><div><span class="vlive" aria-hidden="true"></span><h3>${V.an} à ce jour : ${sgn(V.pct, 1)} % de décès par rapport à l'attendu</h3>
    <p class="s">Décès par semaine jusqu'au ${dateFR(V.dernier)} (dernière publication de l'Insee, provisoire). Les ${nf(V.delai)} derniers jours, pas encore complets, sont en pointillé et hors des totaux.</p></div>
    <div class="vk"><div><b>${nf(V.deces)}</b><span>décès du 1er janvier au ${dateFR(V.conso)}</span></div>
      <div><b>${sgn(V.exces)}</b><span>par rapport à l'attendu (${sgn(V.pct, 1)} %), soit ${sgn(V.ex100k, 1)} pour 100 000 habitants</span></div>
      <div><b>${sgn(V.var_prec, 1)} %</b><span>par rapport à la même période de ${V.an - 1}</span></div></div></div>
    <div id="t-veille" class="ch"></div><div id="t-vmois" class="vmois"></div></div>`;
}
function veilleDessin(){
  const V = D.V; if (!V || !V.dispo || !$("#t-veille")) return;
  const S = V.sem, c = S.conso, last = c.lastIndexOf(true);
  const ok_ = (a, f) => a.map((v, i) => f(i) ? v : null);
  plot("t-veille", [
    {x:V.ctx.t.concat(S.t), y:V.ctx.att.concat(S.att), type:"scatter", mode:"lines", name:"Attendu", line:{color:C.muted, width:1.6, dash:"dot"}, hovertemplate:"Attendu : %{y:,.0f}<extra></extra>"},
    {x:V.ctx.t, y:V.ctx.obs, type:"scatter", mode:"lines", name:`${V.an - 1} (définitif)`, line:{color:C.ink2, width:1.6}, hovertemplate:"%{x|%d/%m/%Y} : %{y:,.0f}<extra></extra>"},
    {x:S.t, y:ok_(S.obs, i => c[i]), type:"scatter", mode:"lines", name:`${V.an} (provisoire)`, line:{color:C.accent, width:2.6}, hovertemplate:"%{x|%d/%m/%Y} : %{y:,.0f}<extra></extra>"},
    {x:S.t, y:ok_(S.obs, i => i >= last), type:"scatter", mode:"lines", name:"À consolider", line:{color:C.accent, width:2, dash:"dot"}, hovertemplate:"%{x|%d/%m/%Y} : %{y:,.0f} (incomplet)<extra></extra>"}],
    {yaxis:{tickformat:",.0f", title:"décès par semaine"}, legend:{orientation:"h", y:1.12}, margin:{l:56, r:12, t:30, b:36}});
  const M = V.mois, mx = Math.max(...M.pct.map(Math.abs)) || 1;
  $("#t-vmois").innerHTML = M.m.map((m, i) => `<div class="vm ${M.pct[i] >= 0 ? "up" : "dn"}" title="${moisFR(m)} : ${nf(M.obs[i])} décès, attendu ${nf(M.att[i])}">
    <i style="--h:${(Math.abs(M.pct[i]) / mx * 100).toFixed(0)}%"></i><b>${sgn(M.pct[i], 0)} %</b><span>${moisFR(m)}</span></div>`).join("");
}
RENDER.tendance = () => {
  app("tendance", head("tendance", "Plus de décès, mais un risque individuel en baisse", "D'où vient la hausse des décès depuis 2004 : taille de la population, vieillissement, ou risque ?"));
  if (!ok("T")){ app("tendance", `<div id="t-x"></div>`); miss("t-x", "Nécessite les résultats du projet (tendance) : relancer scripts/preparer_donnees.py."); return; }
  const T = D.T, k = T.k, d = T.decomp;
  app("tendance", kpis([["+" + nf(k.hausse_deces, 0) + " %", `de décès entre 2004 et 2025 (${nf(d.d04)} → ${nf(d.d25)})`, 1], [nf(k.baisse_risque, 0) + " %", "de risque individuel (taux standardisé, structure 2025)"],
    ["+" + nf(d.structure), "décès dus au seul vieillissement"], [nf(d.risque), "décès « évités » par la baisse du risque"]], KN.tendance) +
    veilleCarte() + `<div class="g g21 mt">${card("t-casc", "D'où viennent les " + nf(d.var) + " décès supplémentaires ?", "Décomposition exacte de Das Gupta, 2004 → 2025, France métropolitaine (classes de 5 ans, par sexe)")}
    ${card("t-e0", "Espérance de vie à la naissance", "Table du moment, France métropolitaine ; 2025 provisoire", "ch", legend([[C.hiver,"Femmes"],[C.accent,"Hommes"]]))}</div>
    <div class="g g3 mt" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1.4fr) minmax(0,1fr)">${card("t-dec", "Le nombre de décès monte…", "Décès annuels, France métropolitaine (Insee, T1DEC)")}
    ${card("t-std", "… mais le risque baisse", "Taux standardisé pour 1 000 (structure par âge et sexe de 2025) et taux brut ; 1997 exclu (fichier incomplet)", "ch")}
    ${card("t-jg", `Le risque de ${T.taux.an[T.taux.an.length - 1]} face à celui de 2004`, "Taux standardisé pour 1 000 ; trait : niveau de 2004", "gx-box")}</div><div class="mt">` +
    ins([`Les décès augmentent de <b>+${nf(k.hausse_deces, 0)} %</b> depuis 2004, mais à structure par âge égale le taux de mortalité <b>baisse de ${nf(-k.baisse_risque, 0)} %</b> (${nf(k.std04, 1)} → ${nf(k.std25, 1)} ‰).`,
      `[[hausse]]L'arrivée des générations nombreuses aux grands âges ajoute <b>${nf(d.structure)}</b> décès ; la croissance de la population en ajoute <b>${nf(d.taille)}</b> ; la baisse du risque en retire <b>${nf(-d.risque)}</b>.`,
      `[[info]]Changer le découpage des âges fait varier l'effet de structure (de ${nf(Math.min(...d.sens.map(x => x.structure)))} à ${nf(Math.max(...d.sens.map(x => x.structure)))} décès), jamais le sens du résultat ; avec la structure de 2004 comme référence, la baisse du risque est de ${nf(-k.baisse_risque_ref2004, 0)} %.`,
      k.amelio_an && `[[regle]]<b>Le revers : le risque de longévité.</b> À âge égal, le risque de décès baisse d'environ ${nf(k.amelio_an, 1)} % par an. Pour un assureur qui verse des rentes à vie, chaque année gagnée se paie. Solvabilité II teste ce risque par une baisse permanente de ${nf(k.choc_long, 0)} % des taux de mortalité (art. 138) : c'est à peu près ${nf(k.ans_choc_long, 0)} ans de la baisse observée depuis 2004.`,
      D.TR && D.TR.k && `[[assur]]<b>Face aux tables des assureurs :</b> en ${D.TR.k.an}, les hommes de ${D.TR.k.ages_mom} ans meurent ${nf(100 - D.TR.k.ae_th, 0)} % de moins que ne le prévoit la table réglementaire TH 00-02, construite sur 2000-2002 (voir <a href="#" onclick="go('tables');return false">Tables réglementaires</a>).`,
      `Pour l'assureur : un nombre de sinistres en hausse ne signifie pas un risque en hausse. On tarife et on provisionne en <b>taux par âge</b>, jamais en nombre de décès.`]) + `</div>`);
  const base = [0, d.d04, d.d04 + d.taille, d.d04 + d.taille + d.structure, 0];
  const val = [d.d04, d.taille, d.structure, d.risque, d.d25];
  const lab = ["Décès 2004", "Taille de la population", "Vieillissement", "Baisse du risque", "Décès 2025"];
  veilleDessin();
  plot("t-casc", [{type:"bar", x:lab, y:val.map(Math.abs), base:val.map((v, i) => i === 0 || i === 4 ? 0 : (v < 0 ? base[i] + v : base[i])),
    marker:{color:[C.muted, "#9a958d", C.chaleur, C.hiver, C.ink2]}, text:val.map((v, i) => (i === 0 || i === 4 ? "" : (v > 0 ? "+" : "")) + nf(v)),
    textposition:"outside", cliponaxis:false, hovertemplate:"%{x} : %{text}<extra></extra>"}],
    {yaxis:{range:[Math.min(d.d04, d.d25) * 0.85, (d.d04 + d.taille + d.structure) * 1.05], title:T_("décès")}, bargap:.35, margin:{l:60,r:10,t:10,b:40}});
  const std = T.taux;
  plot("t-std", [{x:std.an, y:std.std, type:"scatter", mode:"lines+markers", marker:{size:4}, line:{color:C.accent, width:2.4}, name:"standardisé", hovertemplate:"%{x} : %{y:.2f} ‰<extra>standardisé</extra>"},
    {x:std.an, y:std.brut, type:"scatter", mode:"lines", line:{color:"#9a958d", width:1.6, dash:"dot"}, name:"brut", hovertemplate:"%{x} : %{y:.2f} ‰<extra>brut</extra>"}],
    {yaxis:{title:T_("pour 1 000"), rangemode:"tozero"}, showlegend:false, hovermode:"x unified",
     annotations:annoter(std.an, std.std, v => nf(v, 1) + " ‰", {color:C.accent}).concat([{x:std.an[0], y:std.brut[0], text:"taux brut", showarrow:false, xanchor:"left", yanchor:"top", yshift:-4, font:{size:11, color:C.muted}}])});
  const L = T.long, i0 = L.an.indexOf(1990);
  const V = D.V && D.V.dispo ? D.V : null, trDec = [{x:L.an.slice(i0), y:L.n.slice(i0), type:"bar", name:"Décès", marker:{color:L.an.slice(i0).map(a => a >= 2004 ? C.chaleur : "#c9c4bc")}, hovertemplate:"%{x} : %{y:,.0f} décès<extra></extra>"}];
  if (V && !L.an.includes(V.an)) trDec.push(
    {x:[V.an], y:[V.deces], type:"bar", name:`${V.an} : observé`, marker:{color:C.chaleur, opacity:.75}, hovertemplate:`${V.an}, observé jusqu'au ${V.conso.split("-").reverse().join("/")} : %{y:,.0f}<extra></extra>`},
    {x:[V.an], y:[V.reste], base:[V.deces], type:"bar", name:`${V.an} : estimé`, marker:{color:"rgba(0,0,0,0)", line:{color:C.chaleur, width:1.4}, pattern:{shape:"/", fgcolor:C.chaleur, size:6}},
     hovertemplate:`${V.an}, reste de l'année estimé (référence) : %{y:,.0f}<br>total estimé : ${nf(V.estime)}<extra></extra>`});
  plot("t-dec", trDec, {barmode:"overlay", showlegend:false, yaxis:{title:T_("décès"), range:[480000, Math.max(...L.n.slice(i0), V ? V.estime : 0) * 1.04], tickformat:",.0f"}, bargap:.15,
    annotations:V && !L.an.includes(V.an) ? [{x:V.an, y:V.estime, text:`${V.an} estimé`, showarrow:false, yanchor:"bottom", xanchor:"right", font:{size:10.5, color:C.ink2}}] : []});
  plot("t-e0", ["F", "H"].map((sx, i) => ({x:T.e0[sx].an, y:T.e0[sx].v, type:"scatter", mode:"lines", line:{color:[C.hiver, C.accent][i], width:2.2}, name:sx === "F" ? "Femmes" : "Hommes",
    hovertemplate:"%{x} : %{y:.1f} ans<extra>" + (sx === "F" ? "Femmes" : "Hommes") + "</extra>"})), {yaxis:{title:T_("années")}, showlegend:false, hovermode:"x unified"});
  { const tx = T.taux, v = tx.std[tx.std.length - 1], r04 = tx.std[tx.an.indexOf(2004)];
    jauge("t-jg", v, {min:0, max:Math.ceil(Math.max(v, r04) * 1.25), ref:r04, refCourt:"2004", refLab:"taux standardisé de 2004", fmt:x => nf(x, 1) + " ‰", lab:"décès pour 1 000, à âge égal", basEstMauvais:true, nom:"taux standardisé"}); }
};

