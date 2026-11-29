// ================================================================ D. MOISSON
RENDER.moisson = () => {
  const Dd = D.D;
  app("moisson", head("moisson", "Après une canicule, les décès ne sont pas « rattrapés »", "Effet moisson : décès avancés de quelques semaines, ou années de vie réellement perdues ?"));
  if (!ok("D")){ app("moisson", `<div id="d-x"></div>`); miss("d-x"); return; }
  const a22 = Dd.ages && Dd.ages.ev["Canicules 2022"];
  app("moisson", kpis([[sgn(Dd.med.chaleur, 0) + " %", "compensation médiane à 90 jours, chaleur", 1], [sgn(Dd.med.hiver, 0) + " %", "épidémies d'hiver"],
    [Dd.med.covid != null ? sgn(Dd.med.covid, 0) + " %" : "–", "Covid-19"], [a22 ? nf(a22["85+"], 0) + " %" : "–", "des décès en excès de l'été 2022 chez les 85 ans et plus"]]) +
    `<div class="g g2">${card("d-cum", "Décès en excès cumulés, de l'épisode à J+90", "Le point marque la fin de l'épisode", "ch lg", `<div id="d-leg"></div>`)}
    ${card("d-box", "Compensation à 90 jours, par type de choc", "Part de l'excès « rendue » ensuite (négatif : la surmortalité continue)", "ch lg")}</div>
    <div class="g g2 mt">${card("d-age", "Qui meurt pendant les chocs ?", "Répartition par âge des décès en excès (fichier des décès, 2015-2025)", "ch")}<div class="rv" id="d-ins"></div></div>`);
  $("#d-ins").innerHTML = ins([`<b>Compensation :</b> médiane à 90 jours de ${nf(Dd.med.chaleur, 0)} % pour la chaleur, ${nf(Dd.med.hiver, 0)} % pour l'hiver. ${Dd.med.chaleur < 0 ? "Après une canicule, la surmortalité <b>se poursuit</b> au lieu de se résorber." : ""}`,
    a22 && `<b>Âge :</b> pendant les canicules de 2022, ${nf(a22["85+"], 0)} % des décès en excès concernent les 85 ans et plus, contre ${nf(Dd.ages.ref["85+"], 0)} % des décès habituels.`,
    `<b>Pour l'assureur :</b> ces décès sont une perte définitive de capitaux sous risque, pas un simple décalage de trésorerie ; les rentes viagères en sont allégées d'autant.`]);
  const ks = Object.keys(Dd.curves), cc = {"Canicule d'août 2003":C.chaleur, "Canicules 2022":"#f0a37f", "Canicules 2019":"#f6c9b3", "Covid-19, 1re vague":C.covid, "Grippe 2016-17":C.hiver, "Grippe de Hong Kong 1969-70":"#9cc0ea"};
  $("#d-leg").innerHTML = legend(ks.map(k => [cc[k] || C.autre, k]));
  plot("d-cum", ks.flatMap(k => { const c = Dd.curves[k]; return [{x:c.c.map((_, i) => i), y:c.c, type:"scatter", mode:"lines", line:{color:cc[k] || C.autre, width:2}, hovertemplate:`${k}<br>J+%{x} : %{y:,.0f}<extra></extra>`},
    {x:[c.fin - 1], y:[c.c[c.fin - 1]], type:"scatter", mode:"markers", marker:{color:cc[k] || C.autre, size:9, line:{color:"#fff", width:1.5}}, hoverinfo:"skip"}]; }),
    {xaxis:{title:T_("jours depuis le début de l'épisode")}, yaxis:{title:T_("décès en excès cumulés"), tickformat:",.0f"}});
  plot("d-box", ["hiver","chaleur","covid","autre"].map(t => { const R = Dd.rows.filter(x => x.typ === t && x.ex > 3000); return {y:R.map(x => x.c90), text:R.map(x => x.lab), type:"box", name:TYP[t], boxpoints:"all", jitter:.4, pointpos:0,
    marker:{color:C[t], size:6}, line:{color:C[t]}, fillcolor:"rgba(0,0,0,0)", hovertemplate:"%{text} : %{y:.0f} %<extra></extra>"}; }), {yaxis:{title:T_("compensation à 90 j (%)"), zeroline:true, zerolinecolor:"#9aa3ae", range:[-150, 100]}});
  if (Dd.ages){ const ev = Dd.ages.ev, k2 = Object.keys(ev), ga = ["0-64","65-74","75-84","85+"], gc = ["#ebe8e3","#c9c4bc","#7d828b",C.accent];
    plot("d-age", ga.map((g, i) => ({y:["Décès habituels"].concat(k2), x:[Dd.ages.ref[g]].concat(k2.map(k => ev[k][g])), type:"bar", orientation:"h", name:g + " ans", marker:{color:gc[i]},
      hovertemplate:`${g} ans : %{x:.0f} %<extra></extra>`})), {barmode:"stack", showlegend:true, legend:{orientation:"h", y:-.15}, xaxis:{ticksuffix:" %", range:[0, 100]}, margin:{l:10,r:10,t:6,b:30}});
  } else miss("d-age", "Nécessite le fichier des personnes décédées.");
};

