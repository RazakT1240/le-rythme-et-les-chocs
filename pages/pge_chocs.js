// ================================================================ B. CHOCS ET CAUSES
RENDER.chocs = () => {
  const B = D.B;
  app("chocs", head("chocs", "Des chocs identifiables, et attribuables à leurs causes", "Tout écart durable à la mortalité attendue est un choc ; un modèle sépare ensuite la part de la température, de la grippe et du Covid-19."));
  if (!ok("B")){ app("chocs", `<div id="b-x"></div>`); miss("b-x"); return; }
  const c03 = EPS.find(e => e.lab === "Canicule d'août 2003"), At = B.attrib || {}, T = At.total || {}, tot = Object.values(T).reduce((a, b) => a + b, 0) || 1;
  // Pareto : combien de chocs font 80 % de l'excès (titre calculé depuis les données)
  const PARETO = (() => { const s = [...EPS].sort((a, b) => b.t100k - a.t100k), tot = s.reduce((a, e) => a + e.t100k, 0) || 1; let c = 0;
    const cum = s.map(e => (c += e.t100k, 100 * c / tot)), k80 = cum.findIndex(v => v >= 80) + 1;
    return {s, cum, k80, titre:`${k80} chocs sur ${s.length} font 80 % de l'excès de mortalité`}; })();
  app("chocs", kpis([[nf(B.k.n), `chocs détectés, ${PERIODE}${PROV}`, 1], [nf(B.k.part_hiver, 0) + " %", "de l'excès dû aux épidémies d'hiver"],
    [T.grippe ? nf(100*T.grippe/tot, 0) + " %" : "–", "des décès attribuables liés à la grippe (1985-2025)"], [B.dlnm ? "×" + nf(B.dlnm.rr_h5, 2) : "–", "risque de décès un jour d'été 5 °C au-dessus de la normale"]], KN.chocs) +
    bandeCauses() + virusAnnote() + `<div class="card rv mt"><h3>Décès hebdomadaires observés et attendus, ${PERIODE}</h3><p class="s">Vue 2001-2025 par défaut : faites glisser la barre du bas pour remonter jusqu'en 1968. Bandes : chocs majeurs.</p>
      ${legend([[C.ink,"Observé"],["#c9c4bc","Attendu (référence)"],[C.hiver,"Hiver"],[C.chaleur,"Chaleur"],[C.covid,"Covid-19"]])}<div id="b-week" class="ch lg"></div></div>${veilleCarte()}
    <div class="g g2 mt">${card("b-attr", "Attribution annuelle de la surmortalité", "Décès attribuables par cause et par an", "ch lg", `<div id="b-leg"></div>`)}
    ${card("b-rr", "Chaleur et froid : écart à la normale et mortalité", "Par combien le risque de décès est multiplié selon l'écart à la température normale, effet des jours suivants compris (été : 0-5 jours ; hiver : 0-21 jours) ; intervalle à 95 %", "ch lg", legend([[C.chaleur,"Été (mai-septembre)"],[C.hiver,"Hiver (octobre-avril)"]]))}</div>
    <div class="g g2 mt">${card("b-hmm", "Calme, tension, crise : la part de chaque année dans chaque régime", "Modèle à régimes cachés (chaîne de Markov) ; moyenne annuelle des probabilités", "ch", legend([["#e4e1db","Calme"],["#f0a37f","Tension"],[C.accent,"Crise"]]))}
    <div class="card rv"><h3>Les dix plus grands chocs, à population égale</h3><p class="s">Décès en excès de l'épisode pour 100 000 habitants (population de l'année) : les époques se comparent à population égale</p><div id="b-top"></div></div></div>
    <div class="g g2 mt">${card("b-par", PARETO.titre, "Pareto : épisodes triés du plus lourd au plus léger ; en bas, part cumulée de l'excès total. Couleur = type de choc", "ch lg", legend([[C.hiver,"Hiver"],[C.chaleur,"Chaleur"],[C.covid,"Covid-19"],[C.autre,"Été, autre cause"]]))}
    ${card("b-dec", "Qui pèse dans les chocs, décennie par décennie ?", "Part des décès en excès par type de choc (empilé à 100 %)", "ch", legend([[C.hiver,"Hiver"],[C.chaleur,"Chaleur"],[C.covid,"Covid-19"],[C.autre,"Été, autre cause"]]))}</div><div class="mt">` +
    ins([`<b>${nf(B.k.n)} épisodes</b> en 58 ans (${B.k.n_h} hivernaux, ${B.k.n_c} de chaleur avérée, ${B.k.n_v} Covid, ${B.k.n_a} estivaux sans chaleur marquée). La canicule de 2003 est le plus <b>violent</b> (+${nf(c03 && c03.pct, 0)} % en ${c03 && c03.duree} jours), la grippe de 1969-70 et le Covid-19 les plus <b>lourds</b>.`,
      At.total && `Entre 1985 et 2025, les décès attribuables se partagent ainsi : ${Object.entries(T).map(([k, v]) => `${k} ${nf(100*v/tot, 0)} %`).join(", ")}. Ces causes expliquent ${nf(At.dev, 0)} % des écarts à l'attendu (part de la déviance).`,
      B.dlnm && `Un été 5 °C au-dessus de la normale multiplie le risque de décès par ${nf(B.dlnm.rr_h5, 2)} ; un hiver 5 °C en dessous, par ${nf(B.dlnm.rr_c5, 2)}. Début août 2003, l'écart atteignait +${nf(B.dlnm.a03, 1)} °C ; la vague de froid de février 2012, ${nf(B.dlnm.a12, 1)} °C.`,
      `La grippe est attribuée par rapport à une incidence nulle (la référence est estimée hors épidémies), la température par rapport à la normale saisonnière. La canicule de 2003, hors norme, dépasse ce que le modèle sait expliquer : une partie de son excès reste « non expliquée ».`,
      `L'état de crise (+${nf(B.hmm.mu[2], 0)} % de décès) dure ${nf(B.hmm.duree[2], 1)} semaines en moyenne ; il occupe ${nf(B.hmm.crise_recent, 0)} % des semaines des cinq dernières années contre ${nf(B.hmm.crise_70s, 0)} % en 1968-1977.`,
      `Pour l'assureur : un choc n'est pas un aléa sans cause ; attribué à la grippe, au froid, à la chaleur ou au Covid-19, il devient un <b>scénario</b> que l'on peut chiffrer et provisionner à l'avance.`]) + `</div>`);
  const W = B.weekly, big = EPS.filter(e => e.t100k >= ((D.E && D.E.seuils) ? D.E.seuils.majeur : 0));
  const AN = [["Grippe de Hong Kong 1969-70",.97,"center"],["Canicule d'août 2003",.97,"center"],["Grippe 2016-17",.9,"center"],["Covid-19, 1re vague",.99,"right"],["Covid-19, 2e vague",.89,"left"],["Canicules 2022",.79,"right"],["Triple épidémie 2022-23",.69,"left"]];
  oaActiver("oa-virus");
  plot("b-week", [{x:W.t, y:W.att, type:"scatter", mode:"lines", line:{color:"#cfcac2", width:3}, hovertemplate:"Attendu : %{y:,.0f}<extra></extra>"},
    {x:W.t, y:W.obs, type:"scatter", mode:"lines", line:{color:C.ink, width:1.2}, hovertemplate:"Semaine du %{x|%d/%m/%Y}<br>Observé : %{y:,.0f}<extra></extra>"}],
    {hovermode:"x unified", margin:{l:52,r:12,t:20,b:20}, shapes:big.map(e => ({type:"rect", yref:"paper", x0:e.debut, x1:e.fin, y0:0, y1:1, fillcolor:C[e.typ], opacity:.15, line:{width:0}})),
     annotations:AN.map(([l, y, xa]) => { const e = EPS.find(x => x.lab === l); return e && {x:e.picd, y, yref:"paper", xanchor:xa, text:l, showarrow:false, font:{size:10.5, color:C.ink}, bgcolor:rgba(C.surface, .85), borderpad:2}; }).filter(Boolean),
     xaxis:{type:"date", range:["2001-06-01", W.t[W.t.length-1]], rangeslider:{thickness:.08, bgcolor:C.bg, range:[W.t[0], W.t[W.t.length-1]]}}, yaxis:{tickformat:",.0f", title:T_("décès / semaine")}}, {static:true});
  veilleDessin();
  const top = [...EPS].sort((a, b) => b.t100k - a.t100k).slice(0, 10);
  const mxE = top[0].t100k, mxP = Math.max(...top.map(e => e.pct)), mxD = Math.max(...top.map(e => e.duree));
  $("#b-top").innerHTML = `<table class="t"><thead><tr><th>Épisode</th><th style="width:15%">Jours</th><th style="width:24%">Excès pour 100 000</th><th style="width:19%">vs attendu</th></tr></thead><tbody>${top.map(e =>
    `<tr><td style="white-space:nowrap"><i class="chip" style="background:${C[e.typ]}"></i><b style="font-weight:600">${e.lab}</b><div style="font-size:11px;color:var(--muted);padding-left:16px">${sD(e.debut)} → ${sD(e.fin)}</div></td>${dbar(e.duree, mxD, "#7d828b", e.duree)}${dbar(e.t100k, mxE, C[e.typ], nf(e.t100k, 1))}${dbar(e.pct, mxP, C.accent, "+" + nf(e.pct, 0) + " %")}</tr>`).join("")}</tbody></table>`;
  { const {s, cum, k80} = PARETO, rk = s.map((_, i) => i + 1);
    plot("b-par", [{x:rk, y:s.map(e => e.t100k), customdata:s.map(e => e.exces), type:"bar", marker:{color:s.map((e, i) => i < k80 ? C[e.typ] : rgba(C[e.typ], .3))}, text:s.map(e => e.lab), name:"excès",
        hovertemplate:"<b>%{text}</b><br>rang %{x} : %{y:.1f} pour 100 000 (%{customdata:,.0f} décès)<extra></extra>"},
      {x:rk, y:cum, type:"scatter", mode:"lines", line:{color:C.ink, width:2}, yaxis:"y2", name:"part cumulée", hovertemplate:"%{x} premiers chocs : %{y:.0f} % de l'excès<extra></extra>"}],
      {bargap:.15, showlegend:false, xaxis:{title:T_("rang du choc (du plus lourd au plus léger)"), anchor:"y2"}, yaxis:{domain:[.42, 1], title:T_("excès pour 100 000"), tickformat:",.0f"},
       yaxis2:{domain:[0, .34], range:[0, 102], ticksuffix:" %", title:T_("cumul"), anchor:"x"},
       shapes:[{type:"line", xref:"x", yref:"y2", x0:.5, x1:s.length + .5, y0:80, y1:80, line:{color:C.muted, dash:"dot", width:1}},
               {type:"line", xref:"x", yref:"paper", x0:k80 + .5, x1:k80 + .5, y0:0, y1:1, line:{color:C.accent, dash:"dot", width:1.5}}],
       annotations:[{x:k80 + .5, y:80, xref:"x", yref:"y2", text:`<b>${k80} chocs</b> = 80 %`, showarrow:true, arrowhead:0, ax:40, ay:-18, font:{size:11.5, color:C.ink}, bgcolor:rgba(C.surface, .9)}]}); }
  { const dec = [...new Set(EPS.map(e => Math.floor(+e.debut.slice(0, 4)/10)*10))].sort(), ty = ["hiver","chaleur","covid","autre"];
    plot("b-dec", ty.map(t => ({x:dec.map(d => d + "s"), y:dec.map(d => EPS.filter(e => e.typ === t && Math.floor(+e.debut.slice(0, 4)/10)*10 === d).reduce((a, e) => a + e.t100k, 0)), type:"bar", name:TYP[t],
      marker:{color:C[t], line:{color:C.surface, width:2}}, hovertemplate:`%{x} · ${TYP[t]} : %{y:.0f} %<extra></extra>`})), {barmode:"stack", barnorm:"percent", bargap:.25, yaxis:{ticksuffix:" %", range:[0, 100]}}); }
  const H = B.hmm, yrs = [...new Set(H.t.map(x => x.slice(0, 4)))];
  const annP = k => yrs.map(y => { const ix = H.t.map((x, i) => x.startsWith(y) ? i : -1).filter(i => i >= 0); return ix.reduce((s, i) => s + H.p[k][i], 0) / ix.length; });
  plot("b-hmm", [0, 1, 2].map(k => ({x:yrs, y:annP(k), type:"bar", marker:{color:["#e4e1db","#f0a37f",C.accent][k]}, hovertemplate:`${["Calme","Tension","Crise"][k]} : %{y:.0%}<extra></extra>`})),
    {barmode:"stack", bargap:.1, yaxis:{tickformat:".0%", range:[0, 1]}, hovermode:"x unified"});
  if (B.attrib){ const ks = ["chaleur","froid","grippe","covid"].filter(k => At[k]), cc = {chaleur:C.chaleur, froid:C.froid, grippe:C.grippe, covid:C.covid};
    $("#b-leg").innerHTML = legend(ks.map(k => [cc[k], k[0].toUpperCase() + k.slice(1)]).concat([[C.autre, "Non expliqué"], [C.ink, "Excès total"]]));
    plot("b-attr", ks.map(k => ({x:At.an, y:At[k], type:"bar", marker:{color:cc[k]}, hovertemplate:`${k} : %{y:,.0f}<extra></extra>`}))
      .concat([{x:At.an, y:At.autre, type:"bar", marker:{color:C.autre}, hovertemplate:"non expliqué : %{y:,.0f}<extra></extra>"},
               {x:At.an, y:At.exces, type:"scatter", mode:"lines+markers", line:{color:C.ink, width:1.5}, marker:{size:4}, hovertemplate:"excès total : %{y:,.0f}<extra></extra>"}]),
      {barmode:"relative", hovermode:"x unified", yaxis:{tickformat:",.0f", title:T_("décès")}, bargap:.15}); } else miss("b-attr");
  if (B.dlnm){ const R = B.dlnm, band = (x, lo, hi, c) => ({x:x.concat([...x].reverse()), y:hi.concat([...lo].reverse()), fill:"toself", fillcolor:c, line:{width:0}, hoverinfo:"skip", type:"scatter"});
    plot("b-rr", [band(R.gh, R.lh, R.hh, "rgba(235,104,52,.14)"), band(R.gc, R.lc, R.hc, "rgba(42,120,214,.14)"),
      {x:R.gh, y:R.rh, type:"scatter", mode:"lines", line:{color:C.chaleur, width:2.4}, hovertemplate:"Été, écart %{x:+.1f} °C : RR %{y:.3f}<extra></extra>"},
      {x:R.gc, y:R.rc, type:"scatter", mode:"lines", line:{color:C.hiver, width:2.4}, hovertemplate:"Hiver, écart %{x:+.1f} °C : RR %{y:.3f}<extra></extra>"}],
      {margin:{l:50,r:12,t:10,b:40}, xaxis:{title:T_("écart à la température normale de la saison (°C)"), zeroline:true, zerolinecolor:C.muted}, yaxis:{title:T_("risque multiplié par"), tickformat:".2f"},
       shapes:[{type:"line", xref:"paper", x0:0, x1:1, y0:1, y1:1, line:{color:C.muted, dash:"dot", width:1}}]});
  } else miss("b-rr", "La relation température-mortalité nécessite la série de température.");
};

