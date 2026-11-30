// ================================================================ N. CATNAT
RENDER.catnat = () => {
  const N = D.N;
  app("catnat", head("catnat", "La chaleur frappe aussi l'assurance dommages, mais pas au même moment que la mortalité", "Arrêtés de catastrophe naturelle, chaleur et surmortalité : le lien vie / non-vie de Solvabilité II à l'épreuve des données."));
  if (!ok("N")){ app("catnat", `<div id="n-x"></div>`); miss("n-x", "Nécessite les arrêtés CatNat (base GASPAR)."); return; }
  const T = N.temp, an = N.an, sec = N.fam["Sécheresse"] || [];
  // années extrêmes communes : top 6 en sécheresse et top 6 en surmortalité estivale
  let common = [];
  if (T){ const topS = [...T.an].sort((a, b) => T.sec[T.an.indexOf(b)] - T.sec[T.an.indexOf(a)]).slice(0, 6), topE = [...T.an].sort((a, b) => T.ete[T.an.indexOf(b)] - T.ete[T.an.indexOf(a)]).slice(0, 6);
    common = topS.filter(a => topE.includes(a)); }
  app("catnat", kpis([[nf(N.n), "reconnaissances communales de catastrophe naturelle depuis 1982", 1], [nf(N.part_sec, 0) + " %", "des reconnaissances pour sécheresse"],
    [T ? "ρ = " + nf(T.rho, 2) : "–", T ? `lien sécheresse - chaleur estivale (${T.p < .01 ? "p < 0,01" : "p = " + nf(T.p, 2)})` : ""], ["ρ = " + nf(N.mort.rho, 2), `lien sécheresse - surmortalité estivale, ${N.mort.debut}-${N.mort.fin} (${N.mort.p < .05 ? "significatif" : "non significatif"})`]], KN.catnat) +
    `<div class="card rv"><h3>Reconnaissances communales de catastrophe naturelle, par année et par péril</h3><p class="s">Année de l'événement ; base GASPAR (Géorisques)</p><div id="n-an" class="ch lg"></div></div>
    <div class="g g3 mt">${card("n-t", "Sécheresse et chaleur de l'été", "Un point par année : la sécheresse reconnue suit la température", "ch")}
    ${card("n-m", "Sécheresse et surmortalité estivale", "Un point par année : pas de lien systématique", "ch")}
    ${card("n-d", "Par département, été 2022", "Reconnaissances communales de sécheresse (2022) et excès de décès des canicules", "ch")}</div><div class="mt">` +
    ins([`On compte ${nf(N.n)} reconnaissances de catastrophe naturelle depuis 1982, dont ${nf(N.part_sec, 0)} % pour sécheresse (retrait-gonflement des argiles) ; l'année record pour la sécheresse est ${N.top_an["Sécheresse"]}.`,
      T && `[[hausse]]Les étés chauds produisent davantage de sécheresses reconnues (ρ = ${nf(T.rho, 2)}, p = ${nf(T.p, 3)}). La chaleur est donc bien un facteur commun aux deux bilans.`,
      `[[regle]]<b>Mais au niveau annuel,</b> sécheresse et surmortalité estivale ne vont pas ensemble (ρ = ${nf(N.mort.rho, 2)}, p = ${nf(N.mort.p, 2)}) : la mortalité réagit aux <b>pics</b> de chaleur de quelques jours, la sécheresse au <b>déficit d'eau</b> de toute une saison.`,
      common.length && `[[alerte]]Dans les extrêmes, ${common.join(" et ")} figure${common.length > 1 ? "nt" : ""} à la fois parmi les six pires années de sécheresse et les six pires étés de surmortalité. La dépendance apparaît dans les extrêmes, là où se calibre la VaR à 99,5 %.`,
      N.dep && N.dep.c22 && `[[carte]]<b>Par département,</b> aucun lien en 2022 (ρ = ${nf(N.dep.c22.rho, 2)}) : les sécheresses touchent les sols argileux, la surmortalité les populations âgées et urbaines.`,
      `[[assur]]<b>Pour l'assureur et le régulateur :</b> la corrélation nulle vie / non-vie de la formule standard tient en moyenne, mais un scénario ORSA « été 2003 » doit cumuler choc de mortalité et sinistralité sécheresse.`]) + `</div>`);
  const fc = {"Sécheresse":C.chaleur, "Inondation":C.hiver, "Mouvement de terrain":"#8a6d4b", "Tempête, grêle, neige":"#6250d6", "Autre":"#c9c4bc"};
  plot("n-an", Object.keys(N.fam).map(f => ({x:an, y:N.fam[f], type:"bar", name:f, marker:{color:fc[f] || "#c9c4bc"}, hovertemplate:`${f} : %{y:,.0f}<extra></extra>`})),
    {barmode:"stack", showlegend:true, legend:{orientation:"h", y:1.08, x:0}, yaxis:{tickformat:",.0f", title:T_("communes reconnues")}, hovermode:"x unified", bargap:.15, margin:{l:56,r:12,t:30,b:30}});
  const notable = new Set([1976, 1989, 2003, 2011, 2018, 2019, 2022]);
  if (T){
    plot("n-t", [{x:T.sec, y:T.t, text:T.an, texttemplate:T.an.map(a => notable.has(a) ? String(a) : ""), type:"scatter", mode:"markers+text", textposition:"top center", textfont:{size:10, color:C.ink2},
      marker:{color:T.an.map(a => a >= 2004 ? C.chaleur : "#f6c9b3"), size:9, line:{color:C.surface, width:1}}, hovertemplate:"%{text} : %{x:,.0f} communes · été %{y:.1f} °C<extra></extra>"}],
      {xaxis:{title:T_("communes en sécheresse"), tickformat:",.0f"}, yaxis:{title:T_("température moyenne de l'été (°C)")}});
    plot("n-m", [{x:T.sec, y:T.ete, text:T.an, texttemplate:T.an.map(a => notable.has(a) ? String(a) : ""), type:"scatter", mode:"markers+text", textposition:"top center", textfont:{size:10, color:C.ink2},
      marker:{color:T.an.map(a => a >= 2004 ? C.accent : "#e8b4ad"), size:9, line:{color:C.surface, width:1}}, hovertemplate:"%{text} : %{x:,.0f} communes · %{y:+,.0f} décès l'été<extra></extra>"}],
      {xaxis:{title:T_("communes en sécheresse"), tickformat:",.0f"}, yaxis:{title:T_("décès en excès juin-sept."), tickformat:",.0f"}});
  } else { miss("n-t"); miss("n-m"); }
  if (N.pts22) plot("n-d", [{x:N.pts22.x, y:N.pts22.y, text:N.pts22.noms, type:"scatter", mode:"markers", marker:{color:C.chaleur, size:8, opacity:.75, line:{color:C.surface, width:1}},
    hovertemplate:"%{text}<br>%{x} communes en sécheresse<br>excès %{y:+.0f} %<extra></extra>"}], {xaxis:{title:T_("communes reconnues en sécheresse, 2022")}, yaxis:{title:T_("excès de décès, canicules 2022 (%)")}});
  else miss("n-d", "Nécessite le fichier des décès par département.");
};

