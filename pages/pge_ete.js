// ================================================================ F. ÉTÉ
RENDER.ete = () => {
  const F = D.F;
  app("ete", head("ete", "Plus de jours de chaleur extrême, mais chaque degré tue moins", "Exposition et vulnérabilité à la chaleur depuis 1968."));
  if (!ok("F")){ app("ete", `<div id="f-x"></div>`); miss("f-x"); return; }
  const T = F.temp;
  app("ete", kpis([[nf(F.ete[F.an.indexOf(2003)]), "décès en excès de juin à septembre 2003", 1], [nf(F.ete[F.an.indexOf(2022)]), "en 2022"],
    [T ? nf(T.j_apres, 1) + " j" : "–", T ? `de chaleur extrême par an depuis 2004 (${nf(T.j_avant, 1)} avant)` : "jours de chaleur extrême"], [T ? sgn(T.tendance, 2) + " °C" : "–", "réchauffement de l'été moyen par décennie"]], KN.ete) +
    `<div class="g g21">${card("f-ete", "Surmortalité de juin à septembre, chaque année", "Somme des écarts à la référence ; couleur vive : après le Plan canicule", "ch lg")}
    ${card("f-share", "Part de la chaleur dans les chocs", "Excès des épisodes de chaleur / total, par décennie", "ch lg")}</div>${thermoAnnote()}
    <div class="g g2 mt">${card("f-days", "Jours de chaleur extrême par an", "Température nationale au-dessus du 99e centile estival 1968-1997", "ch")}
    ${card("f-rr", "Effet d'un degré de chaleur, par période", "% de décès en plus par °C au-dessus du seuil (IC à 95 %)", "ch")}</div><div class="mt">` +
    ins([T && `<b>Exposition :</b> l'été moyen se réchauffe de ${nf(T.tendance, 2)} °C par décennie ; ${nf(T.j_apres, 1)} jours par an dépassent ${nf(T.seuil, 1)} °C depuis 2004, contre ${nf(T.j_avant, 1)} avant.`,
      T && `<b>Vulnérabilité :</b> un degré au-dessus du seuil ajoute ${T.periodes.map(p => `${nf(p.rr, 1)} % (${p.p})`).join(", ")} de décès : l'adaptation est réelle.`,
      `<b>Bilan :</b> deux étés dominent, 2003 et 2022. Moins de décès par degré, mais davantage de degrés : la chaleur doit entrer dans les tables et les scénarios.`,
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

