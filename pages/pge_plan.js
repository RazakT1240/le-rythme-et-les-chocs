// ================================================================ H. PLAN CANICULE
RENDER.plan = () => {
  const H = D.H;
  app("plan", head("plan", "Depuis 2004, chaque degré de chaleur tue moins", "Le Plan canicule, lancé après 2003, a-t-il réduit les décès dus à la chaleur ?"));
  if (!ok("H")){ app("plan", `<div id="h-x"></div>`); miss("h-x"); return; }
  const T = H.temp;
  app("plan", kpis([[nf(H.avant.moy), "décès en excès par épisode de chaleur, avant 2003"], [nf(H.apres.moy), "après 2004"],
    [T ? "−" + nf(T.reduc, 0) + " %" : sgn(100*(H.apres.moy/H.avant.moy - 1), 0) + " %", T ? "effet d'un degré de chaleur, après 2004" : "bilan moyen par épisode", 1],
    [T ? nf(T.evites) : "–", `décès évités 2004-${AN_OFF} au plus (borne haute)`]], KN.plan) +
    `<div class="g g2">${card("h-its", "Surmortalité d'été, avant et après 2004", "Décès en excès de chaque été (2003 exclu) et tendance de chaque période (séries interrompues)", "ch lg")}
    ${card("h-rr", "Effet d'un degré de chaleur, avant et après 2004", T ? `% de décès en plus par °C au-dessus de ${nf(T.seuil, 1)} °C (température moyenne nationale) ; même modèle que la page « Été »` : "", "ch lg")}</div><div class="mt">` +
    ins([`Le bilan moyen d'un épisode de chaleur passe de ${nf(H.avant.moy)} à ${nf(H.apres.moy)} décès en excès.`,
      `En comparant les tendances avant et après 2004 (séries interrompues), la surmortalité d'été change de ${sgn(H.saut, 0)} décès par été (p = ${nf(H.saut_p, 2)}) : sans tenir compte de la température, l'écart n'est pas significatif.`,
      T && `Une fois la température prise en compte, chaque degré au-dessus de ${nf(T.seuil, 1)} °C ajoutait ${nf(T.rr_av, 1)} % de décès avant 2004 (1968-2002), et ${nf(T.rr_ap, 1)} % depuis : une baisse de ${nf(T.reduc, 0)} % (${T.p < .001 ? "p < 0,001" : "p = " + nf(T.p, 3)}). C'est le même modèle que la page « Été », qui détaille trois périodes.`,
      T && `[[info]]Si toute cette baisse venait de l'action publique, elle aurait évité de l'ordre de ${nf(T.evites)} décès depuis 2004. C'est un maximum : on ne peut pas séparer le Plan de la climatisation ni des progrès des soins.`,
      `Climatisation, progrès des soins et information du public jouent aussi. Ce chiffre est une borne haute de l'effet du dispositif.`,
      `Pour l'assureur : la prévention réduit le coût d'un épisode de chaleur ; un scénario ORSA peut en tenir compte, mais en prenant cet effet comme une borne haute, jamais comme acquis.`]) + `</div>`);
  const pre = H.an.map((a, i) => a < 2004 ? i : -1).filter(i => i >= 0), post = H.an.map((a, i) => a >= 2004 ? i : -1).filter(i => i >= 0);
  plot("h-its", [{x:H.an, y:H.v, type:"scatter", mode:"markers", marker:{color:H.an.map(a => a >= 2004 ? C.chaleur : "#c9c4bc"), size:8}, hovertemplate:"%{x} : %{y:+,.0f}<extra></extra>"},
    {x:pre.map(i => H.an[i]), y:pre.map(i => H.fit[i]), type:"scatter", mode:"lines", line:{color:C.ink, width:2}, hoverinfo:"skip"},
    {x:post.map(i => H.an[i]), y:post.map(i => H.fit[i]), type:"scatter", mode:"lines", line:{color:C.accent, width:2}, hoverinfo:"skip"}],
    {yaxis:{tickformat:",.0f"}, shapes:[{type:"line", x0:2003.5, x1:2003.5, yref:"paper", y0:0, y1:1, line:{color:C.ink, dash:"dot"}}]});
  if (T) plot("h-rr", [{x:["Avant 2004", "Après 2004"], y:[T.rr_av, T.rr_ap], type:"bar", width:.45, marker:{color:["#c9c4bc", C.accent]}, text:[T.rr_av, T.rr_ap].map(v => "+" + nf(v, 1) + " %"),
    textposition:"outside", cliponaxis:false, hovertemplate:"%{x} : +%{y:.1f} % par °C<extra></extra>"}], {yaxis:{ticksuffix:" %", range:[0, T.rr_av*1.25]}});
  else miss("h-rr", "Nécessite la température quotidienne.");
};

