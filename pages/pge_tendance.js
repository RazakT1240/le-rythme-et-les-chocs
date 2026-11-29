// ================================================================ T. PLUS DE DÉCÈS, MOINS DE RISQUE
RENDER.tendance = () => {
  app("tendance", head("tendance", "Plus de décès, mais un risque individuel en baisse", "D'où vient la hausse des décès depuis 2004 : taille de la population, vieillissement, ou risque ?"));
  if (!ok("T")){ app("tendance", `<div id="t-x"></div>`); miss("t-x", "Nécessite les résultats du projet (tendance) : relancer scripts/preparer_donnees.py."); return; }
  const T = D.T, k = T.k, d = T.decomp;
  app("tendance", kpis([["+" + nf(k.hausse_deces, 0) + " %", `de décès entre 2004 et 2025 (${nf(d.d04)} → ${nf(d.d25)})`, 1], [nf(k.baisse_risque, 0) + " %", "de risque individuel (taux standardisé, structure 2025)"],
    ["+" + nf(d.structure), "décès dus au seul vieillissement"], [nf(d.risque), "décès « évités » par la baisse du risque"]], KN.tendance) +
    `<div class="g g21">${card("t-casc", "D'où viennent les " + nf(d.var) + " décès supplémentaires ?", "Décomposition exacte de Das Gupta, 2004 → 2025, France métropolitaine (classes de 5 ans, par sexe)")}
    ${card("t-e0", "Espérance de vie à la naissance", "Table du moment, France métropolitaine ; 2025 provisoire", "ch", legend([[C.hiver,"Femmes"],[C.accent,"Hommes"]]))}</div>
    <div class="g g3 mt" style="grid-template-columns:minmax(0,1.4fr) minmax(0,1.4fr) minmax(0,1fr)">${card("t-dec", "Le nombre de décès monte…", "Décès annuels, France métropolitaine (Insee, T1DEC)")}
    ${card("t-std", "… mais le risque baisse", "Taux standardisé pour 1 000 (structure par âge et sexe de 2025) et taux brut ; 1997 exclu (fichier incomplet)", "ch")}
    ${card("t-jg", `Le risque de ${T.taux.an[T.taux.an.length - 1]} face à celui de 2004`, "Taux standardisé pour 1 000 ; trait : niveau de 2004", "gx-box")}</div><div class="mt">` +
    ins([`<b>Tendance :</b> les décès augmentent de <b>+${nf(k.hausse_deces, 0)} %</b> depuis 2004, mais à structure par âge égale le taux de mortalité <b>baisse de ${nf(-k.baisse_risque, 0)} %</b> (${nf(k.std04, 1)} → ${nf(k.std25, 1)} ‰).`,
      `[[hausse]]<b>Vieillissement :</b> l'arrivée des générations nombreuses aux grands âges ajoute <b>${nf(d.structure)}</b> décès ; la croissance de la population en ajoute <b>${nf(d.taille)}</b> ; la baisse du risque en retire <b>${nf(-d.risque)}</b>.`,
      `[[info]]<b>Robustesse :</b> le découpage des âges change l'effet de structure (${d.sens.map(x => nf(x.structure)).join(" à ")}), jamais le sens du résultat ; avec la structure de 2004 comme référence, la baisse du risque est de ${nf(-k.baisse_risque_ref2004, 0)} %.`,
      `Pour l'assureur : un nombre de sinistres en hausse ne signifie pas un risque en hausse. On tarife et on provisionne en <b>taux par âge</b>, jamais en nombre de décès.`]) + `</div>`);
  const base = [0, d.d04, d.d04 + d.taille, d.d04 + d.taille + d.structure, 0];
  const val = [d.d04, d.taille, d.structure, d.risque, d.d25];
  const lab = ["Décès 2004", "Taille de la population", "Vieillissement", "Baisse du risque", "Décès 2025"];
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
  plot("t-dec", [{x:L.an.slice(i0), y:L.n.slice(i0), type:"bar", marker:{color:L.an.slice(i0).map(a => a >= 2004 ? C.chaleur : "#c9c4bc")}, hovertemplate:"%{x} : %{y:,.0f} décès<extra></extra>"}],
    {yaxis:{title:T_("décès"), range:[480000, Math.max(...L.n.slice(i0)) * 1.04], tickformat:",.0f"}, bargap:.15});
  plot("t-e0", ["F", "H"].map((sx, i) => ({x:T.e0[sx].an, y:T.e0[sx].v, type:"scatter", mode:"lines", line:{color:[C.hiver, C.accent][i], width:2.2}, name:sx === "F" ? "Femmes" : "Hommes",
    hovertemplate:"%{x} : %{y:.1f} ans<extra>" + (sx === "F" ? "Femmes" : "Hommes") + "</extra>"})), {yaxis:{title:T_("années")}, showlegend:false, hovermode:"x unified"});
  { const tx = T.taux, v = tx.std[tx.std.length - 1], r04 = tx.std[tx.an.indexOf(2004)];
    jauge("t-jg", v, {min:0, max:Math.ceil(Math.max(v, r04) * 1.25), ref:r04, refCourt:"2004", refLab:"taux standardisé de 2004", fmt:x => nf(x, 1) + " ‰", lab:"décès pour 1 000, à âge égal", basEstMauvais:true, nom:"taux standardisé"}); }
};

