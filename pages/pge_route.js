// ================================================================ J. ROUTE
RENDER.route = () => {
  const J = D.J;
  app("route", head("route", "La route tue l'été, la maladie tue l'hiver", "Contrepoint de l'assurance automobile : tendance, saisonnalité, profils de victimes, confinements."));
  if (!ok("J")){ app("route", `<div id="j-x"></div>`); miss("j-x"); return; }
  const cmp = J.comparaison;
  app("route", kpis([[nf(J.n_last), `tués sur la route en ${J.last}`], [sgn(J.baisse, 0) + " %", `depuis ${J.an[0]}`, 1], [sgn(J.tend, 1) + " %", "tendance annuelle (GLM)"], [sgn(J.conf, 0) + " %", "pendant le premier confinement"]]) +
    `<div class="g g2">${card("j-an", "Tués sur la route par an", "France, accidents corporels (BAAC)")}
    ${card("j-sais", "Deux saisonnalités opposées", "Indice mensuel (1 = moyenne) : route (GLM) et mortalité générale (T80DEC)", "ch", legend([[C.chaleur,"Route"],[C.ink,"Toutes causes"]]))}</div>
    <div class="g g2 mt">${card("j-age", "Âge des tués (cinq dernières années)", "Les 18-24 ans et les 75 ans et plus ressortent", "ch")}${card("j-cmp", "Ordres de grandeur", "Décès par an ou par épisode", "ch")}</div><div class="mt">` +
    ins([`<b>Tendance :</b> ${nf(J.n_last)} tués en ${J.last}, ${sgn(J.baisse, 0)} % depuis ${J.an[0]} (${sgn(J.tend, 1)} % par an).`,
      `<b>Saison :</b> la route culmine en <b>été</b> (×${nf(Math.max(...J.saison), 2)} en juillet) quand la mortalité générale est au plus bas : pour un assureur multirisque, les deux risques se compensent en partie dans l'année.`,
      `<b>Confinement :</b> ${sgn(J.conf, 0)} % de tués en mars-mai 2020 (p < 0,001) : la fréquence suit l'exposition kilométrique, argument pour la tarification à l'usage.`,
      J.chaud != null && `<b>Chaleur :</b> les jours d'été les plus chauds comptent ${sgn(J.chaud, 0)} % de tués par rapport à un jour d'été moyen.`,
      `<b>Ordre de grandeur :</b> la canicule de 2003 a tué en trois semaines ${nf(cmp.c03/cmp.route_an, 1)} fois plus que la route en un an.`,
      `Pour l'assureur : vie et automobile ne culminent pas à la même saison ; un portefeuille multirisque bénéficie d'une diversification naturelle dans l'année.`]) + `</div>`);
  plot("j-an", [{x:J.an, y:J.v, type:"bar", marker:{color:J.an.map(a => a === 2020 ? "#f6c9b3" : C.chaleur)}, hovertemplate:"%{x} : %{y:,.0f} tués<extra></extra>"}], {yaxis:{tickformat:",.0f"}, bargap:.2});
  plot("j-sais", [{x:MO, y:J.saison, type:"scatter", mode:"lines+markers", line:{color:C.chaleur, width:2.4}, hovertemplate:"route, %{x} : ×%{y:.2f}<extra></extra>"},
    {x:MO, y:J.saison_tot, type:"scatter", mode:"lines+markers", line:{color:C.ink, width:2.4}, hovertemplate:"toutes causes, %{x} : ×%{y:.2f}<extra></extra>"}],
    {yaxis:{tickformat:".2f"}, shapes:[{type:"line", x0:-.5, x1:11.5, y0:1, y1:1, line:{color:"#cfcac2", dash:"dot"}}], hovermode:"x unified"});
  if (J.age){ const ages = Object.keys(J.age);
    plot("j-age", [{x:ages, y:ages.map(a => J.age[a]), type:"bar", marker:{color:ages.map(a => a === "18-24" || a === "75+" ? C.chaleur : "#e4dfd7")}, hovertemplate:"%{x} ans : %{y:,.0f}<extra></extra>"}], {yaxis:{tickformat:",.0f"}});
  } else miss("j-age");
  plot("j-cmp", [{x:["Route (an moyen)", "Épidémies d'hiver (an moyen)", "Canicule 2003 (3 semaines)"], y:[cmp.route_an, cmp.grippe_moy, cmp.c03], type:"bar", marker:{color:[C.chaleur, C.hiver, C.accent]},
    text:[cmp.route_an, cmp.grippe_moy, cmp.c03].map(v => nf(v)), textposition:"outside", cliponaxis:false, hovertemplate:"%{x} : %{y:,.0f}<extra></extra>"}], {yaxis:{tickformat:",.0f", range:[0, Math.max(cmp.route_an, cmp.grippe_moy, cmp.c03)*1.2]}, bargap:.35});
};

