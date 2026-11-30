// ================================================================ F. ÉTÉ
// focus sur la vague de chaleur de l'été en cours (données provisoires, référence ajustée sur les années complètes)
function eteEnCours(){
  const E = D.V && D.V.ete; if (!E) return "";
  const dmy = s => s.split("-").reverse().join("/"), ag = E.ages || {}, vieux = (ag["75-84"] || 0) + (ag["85+"] || 0);
  return `<div class="card rv mt e26"><div class="e26-h"><span class="vlive" aria-hidden="true"></span><h3>${E.lab} : ${nf(E.exces)} décès en excès (${nf(E.t100k, 1)} pour 100 000), ${E.rang_pic === 1 ? "le pic le plus haut" : `le ${E.rang_pic}e pic le plus haut`} depuis ${M.debut.slice(0, 4)}</h3></div>
    <p class="s">${E.majeur ? `Un choc majeur (au moins ${nf(E.seuil_majeur)} décès en excès pour 100 000 habitants).` : `Juste sous le seuil de choc majeur (${nf(E.seuil_majeur)} décès en excès pour 100 000 habitants) : il n'entre pas dans la récurrence des chocs majeurs.`}${E.ete_complet && E.reste < 0 ? ` Le reste de l'été est ensuite passé sous l'attendu (${sgn(E.reste)} décès) : environ ${nf(E.compens, 0)} % des décès de la canicule n'ont été qu'avancés de quelques semaines.` : ""}</p>
    <p class="s">Du ${dmy(E.debut)} au ${dmy(E.fin)} ; décès ${E.ete.an} provisoires (fichier des personnes décédées), comparés à la référence ajustée sur ${M.debut.slice(0, 4)}-${AN_OFF}.</p>
    <div class="e26-g"><div class="e26-k"><b>+${nf(E.pic, 0)} %</b><span>de décès au plus fort, le ${dmy(E.picd)}</span></div>
      <div class="e26-k"><b>${nf(E.ete.v)}</b><span>décès en excès sur l'été ${E.ete.an} : ${E.ete.rang === 1 ? "le plus lourd" : `${E.ete.rang}e été le plus lourd`} depuis ${M.debut.slice(0, 4)}</span></div>
      <div class="e26-k"><b>${nf(ag["85+"] || 0, 0)} %</b><span>des décès en excès après 85 ans (${nf(vieux, 0)} % après 75 ans)</span></div>
      ${E.spf ? `<div class="e26-k"><b>${nf(E.spf)}</b><span>estimation de Santé publique France (fenêtre plus courte, autre référence)</span></div>` : ""}</div>
    <div class="e26-d"><h4>Départements les plus touchés</h4>${E.deps.map(d => `<div class="e26-r"><span>${d.nom}</span><i style="--w:${(100 * d.v / E.deps[0].v).toFixed(0)}%"></i><b>+${nf(d.v, 0)} %</b></div>`).join("")}</div></div>`;
}
RENDER.ete = () => {
  const F = D.F;
  app("ete", head("ete", "Plus de jours de chaleur extrême, mais chaque degré tue moins", "Exposition et vulnérabilité à la chaleur depuis 1968."));
  if (!ok("F")){ app("ete", `<div id="f-x"></div>`); miss("f-x"); return; }
  const T = F.temp;
  app("ete", kpis([[nf(F.ete[F.an.indexOf(2003)]), "décès en excès de juin à septembre 2003", 1], [nf(F.ete[F.an.indexOf(2022)]), "en 2022"],
    [T ? nf(T.j_apres, 1) + " j" : "–", T ? `de chaleur extrême par an depuis 2004 (${nf(T.j_avant, 1)} avant)` : "jours de chaleur extrême"], [T ? sgn(T.tendance, 2) + " °C" : "–", "réchauffement de l'été moyen par décennie"]], KN.ete) +
    `<div class="g g21">${card("f-ete", "Surmortalité de juin à septembre, chaque année", "Somme des écarts à la référence ; couleur vive : après le Plan canicule", "ch lg")}
    ${card("f-share", "Part de la chaleur dans les chocs", "Excès des épisodes de chaleur / total, par décennie", "ch lg")}</div>${eteEnCours()}${thermoAnnote()}
    <div class="g g2 mt">${card("f-days", "Jours de chaleur extrême par an", "Température nationale au-dessus du 99e centile estival 1968-1997", "ch")}
    ${card("f-rr", "Effet d'un degré de chaleur, par période", T ? `% de décès en plus par °C au-dessus de ${nf(T.seuil_effet, 1)} °C (température moyenne nationale), juin-septembre ; IC à 95 %` : "", "ch")}</div><div class="mt">` +
    ins([T && `L'été moyen se réchauffe de ${nf(T.tendance, 2)} °C par décennie ; ${nf(T.j_apres, 1)} jours par an dépassent ${nf(T.seuil, 1)} °C depuis 2004, contre ${nf(T.j_avant, 1)} avant.`,
      T && `Pourtant, chaque degré au-dessus de ${nf(T.seuil_effet, 1)} °C ajoute de moins en moins de décès : ${T.periodes.map(p => `${nf(p.rr, 1)} % (${p.p})`).join(", ")}. L'adaptation est réelle ; la page « Plan canicule » compare avant et après 2004 avec ce même modèle.`,
      (() => { const t = F.an.map((a, i) => [F.ete[i], a]).sort((x, y) => y[0] - x[0]).slice(0, 2).map(x => x[1]);
        return `Deux étés dominent, ${t[0]} et ${t[1]}. Moins de décès par degré, mais davantage de degrés : la chaleur doit entrer dans les tables et les scénarios.`; })(),
      `Pour l'assureur : l'été n'est plus la saison creuse ; un scénario de canicule doit figurer dans les tests de résistance, à côté de l'épidémie d'hiver.`]) + `</div>`);
  oaActiver("oa-thermo");
  plot("f-ete", [{x:F.an, y:F.ete, type:"bar", marker:{color:F.ete.map((v, i) => v > 0 ? (F.an[i] >= 2004 ? C.chaleur : "#f6c9b3") : "#dcd8d1")}, hovertemplate:"Été %{x} : %{y:+,.0f} décès<extra></extra>"}],
    {annotations:[2003, 1976, 1983, 2006, 2015, 2019, 2022].filter(a => F.an.includes(a)).map(a => ({x:a, y:F.ete[F.an.indexOf(a)], text:String(a), showarrow:false, yanchor:"bottom", font:{size:10.5}})),
     shapes:[{type:"line", x0:2003.5, x1:2003.5, yref:"paper", y0:0, y1:1, line:{color:C.ink, dash:"dot"}}], yaxis:{tickformat:",.0f", zeroline:true, zerolinecolor:"#cfcac2"}, bargap:.2});
  plot("f-share", [{x:F.dec.map(d => d + "s"), y:F.share, type:"bar", marker:{color:F.dec.map(d => d >= 2000 ? C.chaleur : "#f6c9b3")}, text:F.share.map(v => nf(v, 0) + " %"), textposition:"outside", cliponaxis:false,
    hovertemplate:"%{x} : %{y:.0f} %<extra></extra>"}], {yaxis:{ticksuffix:" %", range:[0, Math.max(...F.share)*1.25]}});
  if (T){ plot("f-days", [{x:T.jours.an, y:T.jours.v, type:"bar", marker:{color:T.jours.an.map(a => a >= 2004 ? C.chaleur : "#f6c9b3")}, hovertemplate:"%{x} : %{y} jours<extra></extra>"}], {bargap:.2});
    plot("f-rr", [{x:T.periodes.map(p => p.p), y:T.periodes.map(p => p.rr), type:"bar", marker:{color:["#f6c9b3","#f0a37f",C.chaleur]}, width:.45,
      error_y:{type:"data", symmetric:false, array:T.periodes.map(p => p.hi - p.rr), arrayminus:T.periodes.map(p => p.rr - p.lo), color:C.ink, thickness:1.5, width:8},
      hovertemplate:"%{x} : +%{y:.2f} % par °C<extra></extra>"}], {yaxis:{ticksuffix:" %", rangemode:"tozero"}});
  } else { miss("f-days", "Nécessite la température quotidienne."); miss("f-rr", "Nécessite la température quotidienne."); }
};

