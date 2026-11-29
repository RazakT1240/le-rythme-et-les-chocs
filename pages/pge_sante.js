// ================================================================ S. SANTÉ
RENDER.sante = () => {
  const S = D.S;
  app("sante", head("sante", "Un choc de mortalité est aussi un choc de dépense", "Dépense courante de santé, surcoût du Covid-19, grand âge et coût sociétal des chocs."));
  if (!ok("S")){ app("sante", `<div id="s-x"></div>`); miss("s-x", "Nécessite les comptes de la santé Eurostat."); return; }
  const k = S.k, lt = S.ltc;
  app("sante", kpis([[nf(k.tot, 0) + " Md€", `dépense courante de santé en ${S.last} (${nf(k.pib, 1)} % du PIB)`], [nf(k.exc_cov, 0) + " Md€", "surcoût 2020-2022 par rapport à la tendance 2006-2019", 1],
    [nf(k.par_deces, 0) + " k€", "de dépense supplémentaire par décès en excès du Covid"], [lt ? nf(lt.part, 0) + " %" : "–", "de la dépense consacrée aux soins de longue durée"]], KN.sante) +
    `<div class="g g21">${card("h-tot", "Dépense courante de santé et tendance d'avant-crise", "Md€ courants ; l'aire colorée est l'écart à la tendance log-linéaire 2006-2019", "ch lg", legend([[C.ink,"Dépense observée"],["#9a958d","Tendance 2006-2019"],[C.accent,"Surcoût"]]))}
    ${card("h-pib", "Poids dans l'économie", "Dépense courante de santé en % du PIB", "ch lg")}</div>${croixAnnote()}
    <div class="g g3 mt">${card("h-prev", "La signature budgétaire d'une épidémie", "Prévention : vaccination, dépistage, surveillance (Md€)", "ch")}
    ${card("h-ltc", "Grand âge et soins de longue durée", "Indices base 100 en " + (lt ? lt.an[0] : ""), "ch", legend([[C.accent,"Soins de longue durée"],[C.ink,"Personnes de 85 ans et plus"],["#9a958d","Dépense totale"]]))}
    ${card("h-con", "Qu'est-ce qui a fait croître la dépense ?", `Hausse par fonction, ${S.first}-${S.last} (Md€)`, "ch")}</div>
    <div class="g g2 mt">${card("h-vvs", "Coût sociétal des chocs", "Valeur statistique de la vie (3 M€, Quinet 2013) et dépense de santé annuelle, en Md€", "ch")}<div id="h-ins" class="rv"></div></div>`);
  $("#h-ins").innerHTML = ins([
    `[[hausse]]<b>Tendance :</b> hors crise, la dépense croît de ${nf(k.cagr, 1)} % par an (tendance 2006-2019) ; elle atteint ${nf(k.tot, 0)} Md€ en ${S.last}, soit ${nf(k.hab, 0)} € par habitant en ${k.hab_an}.`,
    `<b>Choc Covid :</b> la dépense dépasse sa tendance de ${nf(k.exc_cov, 0)} Md€ sur 2020-2022 (dont ${nf(k.exc21, 0)} Md€ en 2021) et passe de ${nf(k.pib19, 1)} % à ${nf(k.pib21, 1)} % du PIB. Rapporté aux ${nf(k.deaths_cov)} décès en excès, cela fait ≈ ${nf(k.par_deces, 0)} k€ par décès en excès.`,
    k.prev21 && `<b>Signature :</b> la prévention passe de ${nf(k.prev19, 1)} Md€ en 2019 à ${nf(k.prev21, 1)} Md€ en 2021 (dépistage et vaccination) : la trace comptable d'un choc épidémique.`,
    lt && `<b>Grand âge :</b> élasticité de ${nf(lt.elast, 2)} de la dépense de longue durée au nombre de personnes de 85 ans et plus (≈ ${nf(lt.per85/1000, 0)} k€ par personne de 85 ans et plus et par an). ${lt.elast > 1 ? "Elle croît plus vite que le grand âge lui-même." : ""}`,
    `<b>Coût sociétal :</b> en valeur statistique de la vie, la canicule de 2003 représente ≈ ${nf(k.c03, 0)} Md€ (${nf(k.pct03, 0)} % de la dépense de santé ${S.last}) et le Covid 2020-2022 ≈ ${nf(k.ccov, 0)} Md€ : la perte de vies dépasse de loin le surcoût sanitaire.`,
    `<b>Pour l'assureur santé et prévoyance :</b> un choc de mortalité s'accompagne d'un choc de frais de soins ; les deux doivent être scénarisés ensemble dans l'ORSA.`]);
  const an = S.an, up = S.tot.map((v, i) => Math.max(v, S.trend[i]));
  oaActiver("oa-croix");
  plot("h-tot", [{x:an, y:S.trend, type:"scatter", mode:"lines", line:{color:"#9a958d", width:2, dash:"dash"}, hovertemplate:"Tendance : %{y:.0f} Md€<extra></extra>"},
    {x:an, y:up, type:"scatter", mode:"lines", fill:"tonexty", fillcolor:"rgba(180,35,24,.16)", line:{width:0}, hoverinfo:"skip"},
    {x:an, y:S.tot, type:"scatter", mode:"lines+markers", line:{color:C.ink, width:2.2}, marker:{size:5}, hovertemplate:"%{x} : %{y:.0f} Md€<extra></extra>"}],
    {yaxis:{title:T_("Md€"), tickformat:".0f"}, hovermode:"x unified"}, {static:true});
  plot("h-pib", [{x:S.pib.an, y:S.pib.v, type:"bar", marker:{color:S.pib.an.map(a => a >= 2020 && a <= 2022 ? C.accent : "#cfcac2")}, hovertemplate:"%{x} : %{y:.2f} % du PIB<extra></extra>"}],
    {yaxis:{ticksuffix:" %", range:[9.5, Math.max(...S.pib.v) + .5]}, bargap:.2});
  const pk = Object.keys(S.prev).filter(k => /vaccination|dépistage|Surveillance|catastrophes/.test(k)), pc = ["#1baf7a","#2a78d6","#6250d6","#eb6834"];
  const short = k => k.replace("Programmes de ", "").replace("Programmes d'", "").replace(" et programmes de contrôle des risques et des maladies", "").replace(" et d'intervention d'urgence", "").replace(" précoce des maladies", "");
  plot("h-prev", pk.map((k, i) => ({x:S.prev[k].an, y:S.prev[k].v, type:"bar", name:short(k), marker:{color:pc[i]}, hovertemplate:`${short(k)} : %{y:.2f} Md€<extra></extra>`})),
    {barmode:"stack", showlegend:true, legend:{orientation:"h", y:-.2, font:{size:10.5}}, yaxis:{title:T_("Md€")}, margin:{l:46,r:8,t:6,b:30}, hovermode:"x unified"});
  if (lt) plot("h-ltc", [{x:lt.an, y:lt.idx_ltc, type:"scatter", mode:"lines", line:{color:C.accent, width:2.4}, hovertemplate:"Longue durée : %{y:.0f}<extra></extra>"},
    {x:lt.an, y:lt.idx_85, type:"scatter", mode:"lines", line:{color:C.ink, width:2.2}, hovertemplate:"85 ans et plus : %{y:.0f}<extra></extra>"},
    {x:lt.an, y:lt.idx_tot, type:"scatter", mode:"lines", line:{color:"#9a958d", width:2, dash:"dot"}, hovertemplate:"Dépense totale : %{y:.0f}<extra></extra>"}], {hovermode:"x unified"});
  else miss("h-ltc");
  const shortF = {"Soins curatifs":"Curatif","Soins de réadaptation":"Réadaptation","Soins de longue durée (santé)":"Longue durée (santé)","Soins de longue durée (social)":"Longue durée (social)",
    "Services auxiliaires (non spécifiés par fonction)":"Services auxiliaires","Biens médicaux (non spécifiés par fonction)":"Biens médicaux","Soins préventifs":"Prévention","Gouvernance et administration des systèmes de santé et du financement":"Gouvernance"};
  const ck = Object.keys(S.contrib).sort((a, b) => S.contrib[a] - S.contrib[b]);
  plot("h-con", [{y:ck.map(k => shortF[k] || k), x:ck.map(k => S.contrib[k]), type:"bar", orientation:"h", marker:{color:ck.map(k => /longue/.test(k) ? C.accent : "#9a958d")}, hovertemplate:"%{y} : +%{x:.1f} Md€<extra></extra>"}],
    {margin:{l:10,r:12,t:6,b:30}, xaxis:{title:T_("Md€")}});
  plot("h-vvs", [{x:["Canicule<br>2003", "Covid-19<br>2020-2022", `Dépense de<br>santé ${S.last}`, "Surcoût<br>santé Covid"], y:[k.c03, k.ccov, k.tot, k.exc_cov], type:"bar",
    marker:{color:[C.chaleur, C.covid, "#9a958d", C.accent]}, text:[k.c03, k.ccov, k.tot, k.exc_cov].map(v => nf(v, 0) + " Md€"), textposition:"outside", cliponaxis:false, hovertemplate:"%{x} : %{y:.0f} Md€<extra></extra>"}],
    {yaxis:{title:T_("Md€"), range:[0, Math.max(k.ccov, k.tot)*1.18]}, bargap:.35});
};

