// ================================================================ E. RÉCURRENCE
RENDER.recurrence = () => {
  const E = D.E;
  app("recurrence", head("recurrence", "Les chocs majeurs ne tombent pas au hasard", "Les chocs majeurs arrivent-ils au hasard, ou le risque remonte-t-il après chacun ?"));
  if (!ok("E") || !E.majeurs){ app("recurrence", `<div id="e-x"></div>`); miss("e-x"); return; }
  const m = E.majeurs;
  app("recurrence", kpis([[nf(1/m.lam, 1) + " ans", "entre deux chocs majeurs, en moyenne", 1], ["k = " + nf(m.k, 2), "au-dessus de 1 : le risque remonte avec le temps depuis le dernier choc (loi de Weibull)"], [nf(m.p12_weibull, 0) + " %", "probabilité d'un choc majeur dans les 12 mois"],
    [nf(m.since, 1) + " ans", "depuis le dernier choc majeur (" + fmtD(m.dernier) + ")"]], KN.recurrence) +
    `<div class="g g3">${card("e-surv", "Durée entre deux chocs majeurs", "Part des accalmies qui durent au moins x ans : observé, hasard pur (exponentielle) et loi de Weibull", "ch", legend([[C.ink,"Empirique"],[C.accent,"Weibull"],["#c9c4bc","Exponentielle"]]))}
    ${card("e-haz", "Le risque d'un nouveau choc, selon le temps écoulé", "Loi de Weibull (le risque remonte) contre hasard pur (risque constant)", "ch")}
    ${card("e-dec", "Nombre de chocs par décennie", "Par type d'épisode", "ch")}</div><div class="mt">` +
    ins([`<b>${m.n} chocs majeurs</b> (au moins ${nf(D.E.seuils.majeur)} décès en excès pour 100 000 habitants) depuis 1968, un tous les ${nf(1/m.lam, 1)} ans en moyenne.`,
      `La loi de Weibull (k = ${nf(m.k, 2)}) ${m.p_lr < .05 ? "s'ajuste significativement mieux" : "ne s'ajuste pas significativement mieux"} que l'exponentielle (p = ${nf(m.p_lr, 3)}, AIC ${nf(m.aic_w, 1)} contre ${nf(m.aic_e, 1)}). ${m.k > 1 ? "Juste après un choc, le risque d'un nouveau choc est faible, puis il remonte : la population fragile se reconstitue." : ""}`,
      m.saison && `[[info]]Ce n'est pas un simple effet du calendrier (au plus un hiver par an) : en tirant les années au hasard avec les mêmes dates dans l'année, on obtient k ≈ ${nf(m.saison.k_med, 2)}, et ${nf(m.saison.k_hi, 2)} au plus dans 95 % des cas. Le k observé (${nf(m.k, 2)}) dépasse ce hasard saisonnier (p = ${nf(m.saison.p, 3)}).`,
      `Sachant le temps écoulé depuis le dernier choc, la probabilité d'un nouveau choc majeur dans les 12 mois est de <b>${nf(m.p12_weibull, 0)} %</b> (${nf(m.p12_poisson, 0)} % sous l'hypothèse de hasard pur) : une information directement utile au provisionnement.`,
      `Pour l'assureur : la probabilité d'un choc majeur dans l'année dépend du temps écoulé depuis le dernier ; elle peut moduler chaque année la provision pour sinistres exceptionnels au lieu d'un montant fixe.`]) + `</div>`);
  plot("e-surv", [{x:m.surv_emp.x, y:m.surv_emp.y, type:"scatter", mode:"lines", line:{shape:"hv", color:C.ink, width:2}, hovertemplate:"%{x:.1f} ans : %{y:.0%}<extra>empirique</extra>"},
    {x:m.grid, y:m.surv_w, type:"scatter", mode:"lines", line:{color:C.accent, width:2.2}, hovertemplate:"%{x:.1f} ans : %{y:.0%}<extra>Weibull</extra>"},
    {x:m.grid, y:m.surv_e, type:"scatter", mode:"lines", line:{color:"#c9c4bc", width:2, dash:"dash"}, hovertemplate:"%{x:.1f} ans : %{y:.0%}<extra>exponentielle</extra>"}],
    {xaxis:{title:T_("années depuis le choc majeur précédent")}, yaxis:{tickformat:".0%", title:T_("P(intervalle > x)")}});
  plot("e-haz", [{x:m.grid, y:m.haz_w, type:"scatter", mode:"lines", line:{color:C.accent, width:2.4}, hovertemplate:"%{x:.1f} ans : %{y:.2f} / an<extra>Weibull</extra>"},
    {x:m.grid, y:m.grid.map(() => m.haz_e), type:"scatter", mode:"lines", line:{color:"#c9c4bc", width:2, dash:"dash"}, hovertemplate:"%{y:.2f} / an<extra>exponentielle</extra>"}],
    {xaxis:{title:T_("années depuis le dernier choc")}, yaxis:{title:T_("chocs par an"), rangemode:"tozero"}});
  const dc = E.dec; plot("e-dec", ["hiver","chaleur","covid","autre"].filter(t => dc[t]).map(t => ({x:dc.dec.map(String), y:dc[t], type:"bar", marker:{color:C[t]}, hovertemplate:`${TYP[t]} : %{y}<extra></extra>`})),
    {barmode:"stack", hovermode:"x unified", showlegend:false});
};

