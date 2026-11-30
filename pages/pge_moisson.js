// ================================================================ D. MOISSON
RENDER.moisson = () => {
  const Dd = D.D;
  app("moisson", head("moisson", "Après une canicule, les décès ne sont pas « rattrapés »", "Effet moisson : décès avancés de quelques semaines, ou années de vie réellement perdues ?"));
  if (!ok("D")){ app("moisson", `<div id="d-x"></div>`); miss("d-x"); return; }
  const a22 = Dd.ages && Dd.ages.ev["Canicules 2022"];
  // âge des décès : habituels (anneau, 3 parts) et en excès (flux type de choc -> âge), titres calculés
  const AGEF = (() => { const ag = Dd.ages || {}, ref = ag.ref || {}, ev = ag.ev || {};
    const p85 = ref["85+"] || 0, p75 = (ref["75-84"] || 0), pj = 100 - p85 - p75;
    const liens = [], TY = {hiver:"Épidémie d'hiver", chaleur:"Canicule", covid:"Covid-19", autre:"Autre"};
    Object.entries(ev).forEach(([lab, pct]) => { const es = EPS.filter(x => x.lab === lab); if (!es.length) return; const e = {typ:es[0].typ, exces:es.reduce((t, x) => t + x.exces, 0)};   // plusieurs épisodes peuvent porter le même nom
      Object.entries(pct).forEach(([a, v]) => { const age = a === "85+" ? "85 ans et plus" : a === "75-84" ? "75-84 ans" : "Moins de 75 ans";
        const l = liens.find(x => x.a === TY[e.typ] && x.b === age); const val = e.exces * v / 100; if (l) l.v += val; else liens.push({a:TY[e.typ], b:age, v:val, c:C[e.typ], fort:age === "85 ans et plus"}); }); });
    const tot = liens.reduce((t, l) => t + l.v, 0) || 1, f85 = 100 * liens.filter(l => l.b === "85 ans et plus").reduce((t, l) => t + l.v, 0) / tot;
    const ordre = ["Moins de 75 ans", "75-84 ans", "85 ans et plus"]; liens.sort((x, y) => ordre.indexOf(x.b) - ordre.indexOf(y.b));
    return {p85, p75, pj, liens, f85,
      titreA:`${nf(p85, 0)} % des décès habituels ont 85 ans ou plus`,
      titreF:`Les 85 ans et plus portent ${nf(f85, 0)} % de l'excès des grands chocs`}; })();
  app("moisson", kpis([[sgn(Dd.med.chaleur, 0) + " %", "compensation médiane à 90 jours, chaleur", 1], [sgn(Dd.med.hiver, 0) + " %", "épidémies d'hiver"],
    [Dd.med.covid != null ? sgn(Dd.med.covid, 0) + " %" : "–", "Covid-19"], [a22 ? nf(a22["85+"], 0) + " %" : "–", "des décès en excès des canicules de 2022 chez les 85 ans et plus"]], KN.moisson) +
    `<div class="g g2">${card("d-cum", "Décès en excès cumulés, de l'épisode à J+90", "Le point marque la fin de l'épisode", "ch lg", `<div id="d-leg"></div>`)}
    ${card("d-box", "Compensation à 90 jours, par type de choc", "Part de l'excès « rendue » ensuite (négatif : la surmortalité continue)", "ch lg")}</div>${sablierAnnote()}
    <div class="g g12 mt">${card("d-ann", AGEF.titreA, "Décès habituels par âge (fichier des décès, 2015-2025) : la référence des chocs", "gx-box")}
    ${card("d-flux", AGEF.titreF, "Décès en excès des cinq grands chocs étudiés : du type de choc à l'âge des personnes décédées", "gx-box")}</div>
    <div class="g g2 mt">${card("d-age", "Qui meurt pendant les chocs ?", "Répartition par âge des décès en excès (fichier des décès, 2015-2025)", "ch")}<div class="rv" id="d-ins"></div></div>`);
  $("#d-ins").innerHTML = ins([`La compensation médiane à 90 jours est de ${nf(Dd.med.chaleur, 0)} % pour la chaleur, ${nf(Dd.med.hiver, 0)} % pour l'hiver. ${Dd.med.chaleur < 0 ? "Après une canicule, la surmortalité <b>se poursuit</b> au lieu de se résorber." : ""}`,
    D.V && D.V.ete && D.V.ete.ete_complet && D.V.ete.reste < 0 && `[[info]]Exception récente : après la ${D.V.ete.lab.toLowerCase()}, le reste de l'été est passé sous l'attendu (${sgn(D.V.ete.reste)} décès), soit environ ${nf(D.V.ete.compens, 0)} % de l'excès compensé. La règle générale tient (la plupart des décès de chaleur ne sont pas rattrapés), mais une part peut n'être qu'avancée.`,
    a22 && `Pendant les canicules de 2022, ${nf(a22["85+"], 0)} % des décès en excès concernent les 85 ans et plus, contre ${nf(Dd.ages.ref["85+"], 0)} % des décès habituels.`,
    `<b>Pour l'assureur :</b> ces décès sont une perte définitive de capitaux sous risque, pas un simple décalage de trésorerie ; les rentes viagères en sont allégées d'autant.`]);
  const ks = Object.keys(Dd.curves), cc = {"Canicule d'août 2003":C.chaleur, "Canicules 2022":"#f0a37f", "Canicules 2019":"#f6c9b3", "Covid-19, 1re vague":C.covid, "Grippe 2016-17":C.hiver, "Grippe de Hong Kong 1969-70":"#9cc0ea"};
  $("#d-leg").innerHTML = legend(ks.map(k => [cc[k] || C.autre, k]));
  oaActiver("oa-sablier");
  plot("d-cum", ks.flatMap(k => { const c = Dd.curves[k]; return [{x:c.c.map((_, i) => i), y:c.c, type:"scatter", mode:"lines", line:{color:cc[k] || C.autre, width:2}, hovertemplate:`${k}<br>J+%{x} : %{y:,.0f}<extra></extra>`},
    {x:[c.fin - 1], y:[c.c[c.fin - 1]], type:"scatter", mode:"markers", marker:{color:cc[k] || C.autre, size:9, line:{color:"#fff", width:1.5}}, hoverinfo:"skip"}]; }),
    {xaxis:{title:T_("jours depuis le début de l'épisode")}, yaxis:{title:T_("décès en excès cumulés"), tickformat:",.0f"}});
  plot("d-box", ["hiver","chaleur","covid","autre"].map(t => { const R = Dd.rows.filter(x => x.typ === t && x.ex > 3000); return {y:R.map(x => x.c90), text:R.map(x => x.lab), type:"box", name:TYP[t], boxpoints:"all", jitter:.4, pointpos:0,
    marker:{color:C[t], size:6}, line:{color:C[t]}, fillcolor:"rgba(0,0,0,0)", hovertemplate:"%{text} : %{y:.0f} %<extra></extra>"}; }), {yaxis:{title:T_("compensation à 90 j (%)"), zeroline:true, zerolinecolor:"#9aa3ae", range:[-150, 100]}});
  if (Dd.ages){ const ev = Dd.ages.ev, k2 = Object.keys(ev), ga = ["0-64","65-74","75-84","85+"], gc = ["#ebe8e3","#c9c4bc","#7d828b",C.accent];
    plot("d-age", ga.map((g, i) => ({y:["Décès habituels"].concat(k2), x:[Dd.ages.ref[g]].concat(k2.map(k => ev[k][g])), type:"bar", orientation:"h", name:g + " ans", marker:{color:gc[i]},
      hovertemplate:`${g} ans : %{x:.0f} %<extra></extra>`})), {barmode:"stack", showlegend:true, legend:{orientation:"h", y:-.15}, xaxis:{ticksuffix:" %", range:[0, 100]}, margin:{l:10,r:10,t:6,b:30}});
  } else miss("d-age", "Nécessite le fichier des personnes décédées.");
  anneau("d-ann", [{l:"85 ans et plus", v:AGEF.p85, c:C.accent}, {l:"75-84 ans", v:AGEF.p75, c:rgba(C.accent, .45)}, {l:"Moins de 75 ans", v:AGEF.pj, c:C.line}], {centre:"ont 85 ans ou plus", nom:"part des décès (%)"});
  flux("d-flux", AGEF.liens, {fort:"85 ans et plus", couleurs:{"Épidémie d'hiver":C.hiver, "Canicule":C.chaleur, "Covid-19":C.covid}, fmt:v => nf(v) + " décès"});
};

