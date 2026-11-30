// ================================================================ I. SOLVABILITÉ II
RENDER.solva = () => {
  const I = D.I;
  app("solva", head("solva", ok("I") && I.g1918 && I.g1918.pt > I.seuil && I.top[0].pt < I.seuil ? "Depuis 1968, aucun choc n'atteint le choc catastrophe ; une pandémie comme celle de 1918 le dépasserait"
    : "Aucun choc observé n'atteint le choc catastrophe annuel ; ce qui dure relève du risque de mortalité", "Solvabilité II, modèle collectif des chocs, scénario ORSA « canicule 2003 en 2026 » et lien vie / non-vie."));
  if (!ok("I")){ app("solva", `<div id="i-x"></div>`); miss("i-x"); return; }
  const g = I.gpd, O = I.orsa;
  app("solva", kpis([[nf(I.deces_choc), "décès représentés par le choc SII de 0,15 pt (population 2025)"], [nf(g.var995, 0), `décès pour 100 000 la pire année sur 200 (VaR 99,5 %), intervalle à ${nf(g.niv_ic, 0)} % : ${nf(g.var_lo, 0)} à ${nf(g.var_hi, 0)}`],
    [nf(I.cum.pt_max_an, 2) + " pt", `Covid-19, pire année (2020-2022) : ${(I.cum.pt_max_an < I.seuil ? "sous le" : "au-dessus du")} choc annuel de 0,15 pt`, 1], [nf(O.s2), "décès : canicule 2003 rejouée en 2026 (avec vieillissement)"]], KN.solva) +
    `<div class="g g2">${card("i-sii", "Chocs observés et choc catastrophe Solvabilité II", "Décès en excès en points de taux de mortalité", "ch lg", legend([[C.hiver,"Hiver"],[C.chaleur,"Chaleur"],[C.covid,"Covid-19"]]))}
    ${card("i-gpd", "Charge annuelle des chocs, simulée (nombre : loi de Poisson ; taille : loi de Pareto)", "200 000 années simulées ; trait rouge : choc SII (150 / 100 000)", "ch lg")}</div>${bouclierAnnote()}
    <div class="g g2 mt"><div class="card rv"><h3>Scénario ORSA « canicule 2003 en 2026 »</h3><p class="s">Réglez votre portefeuille : le coût se recalcule</p>
        <div id="i-orsa" class="ch sm"></div>
        <div class="sel noprint" style="margin-top:6px"><label style="font-size:12.5px">Assurés (part de la population)&nbsp;<select id="o-part"><option value="0.01">1 %</option><option value="0.05" selected>5 %</option><option value="0.1">10 %</option><option value="0.2">20 %</option></select></label>
        <label style="font-size:12.5px">Capital décès moyen&nbsp;<select id="o-cap"><option>10000</option><option selected>30000</option><option>50000</option><option>100000</option></select> €</label></div>
        <div id="o-res" style="font-size:13.5px;margin-top:6px;color:var(--ink2)"></div></div>
      ${card("i-cat", "Vie et non-vie : sécheresse et surmortalité estivale", "Reconnaissances communales de sécheresse (CatNat) et décès en excès de l'été, par année", "ch lg")}</div>
    <div class="card rv mt assures"><h3>Des Français aux assurés : ce que ces chiffres ne disent pas</h3>
      <p class="s">Toute cette étude porte sur la population générale. Un portefeuille d'assurés en diffère, et l'actuaire doit corriger avant d'utiliser nos résultats.</p>
      <ul class="lst">
        <li><b>Les assurés meurent moins.</b> Sélection médicale à l'adhésion, revenus plus élevés : les assureurs appliquent des abattements aux tables réglementaires (TH/TF 00-02 en décès, TGH05/TGF05 en rentes) ou bâtissent leurs propres tables d'expérience.</li>
        <li><b>Les chocs ne les frappent pas de la même façon.</b> Un choc concentré sur les très grands âges pèse peu sur un contrat emprunteur et beaucoup sur un contrat obsèques (voir le simulateur, qui en tient compte par âge).</li>
        <li><b>Le risque de base.</b> Un portefeuille régional ou social s'écarte de la moyenne nationale (voir Territoires et Niveau de vie).</li>
        <li><b>Comment s'en servir.</b> Reprendre nos écarts <b>relatifs</b> (en % de l'attendu, par âge) et les appliquer à la mortalité attendue du portefeuille, plutôt que nos niveaux.</li></ul></div><div class="mt">` +
    ins([`Le pire choc observé (${I.top[0].lab}, ${nf(I.top[0].pt, 3)} pt) représente ${nf(100*I.top[0].pt/I.seuil, 0)} % du choc réglementaire ; la canicule de 2003, ${nf(100*I.c03.pt/I.seuil, 0)} %.`,
      `Année par année, le Covid-19 reste ${(I.cum.pt_max_an < I.seuil ? "sous le" : "au-dessus du")} choc catastrophe (${I.cum.annees.map(a => a.an + " : " + nf(a.pt, 2) + " pt").join(" ; ")}) ; cumulé sur 2020-2022, il atteint ${nf(I.cum.ex)} décès (${nf(I.cum.pt, 2)} pt). Un choc qui dure n'est pas un choc catastrophe : il relève du sous-module mortalité (art. 137 : +${nf(I.mort15.pct, 0)} % permanent des taux).`,
      I.mort15 && `[[regle]]Ce choc de +${nf(I.mort15.pct, 0)} % vaut environ ${nf(I.mort15.pt[2021], 2)} pt de taux chaque année, soit ${nf(3 * I.mort15.pt[2021], 2)} pt sur trois ans. Le Covid-19 (${nf(I.cum.pt, 2)} pt sur trois ans) en représente moins de la moitié : la formule standard, ses deux chocs réunis, couvre largement la pandémie.`,
      `Le modèle collectif compte ${nf(g.lam, 2)} chocs par an au-delà du seuil, dont la taille suit une loi de Pareto (paramètre de queue ξ = ${nf(g.xi, 2)} : plus il est grand, plus les très gros chocs sont probables). La pire année sur 200 (VaR 99,5 %) vaut ${nf(g.var995, 0)} décès pour 100 000, sous les 150 du choc SII ; un choc unique de 0,15 pt reviendrait environ tous les ${nf(g.rp_sii, 0)} ans, celui de 2003 tous les ${nf(g.rp_2003, 0)} ans.`,
      g.sens && `[[alerte]]<b>Ce résultat est fragile.</b> Avec 58 ans de données, l'intervalle de la VaR va de ${nf(g.var_lo, 0)} à ${nf(g.var_hi, 0)} : ${nf(g.p_sii_ic, 0)} % des tirages dépassent le choc réglementaire. Il dépend aussi du seuil retenu pour la loi de Pareto : de ${nf(Math.min(...g.sens.map(x => x.var995)), 0)} à ${nf(Math.max(...g.sens.map(x => x.var995)), 0)} décès pour 100 000 selon le seuil (${g.sens.map(x => `${x.n} chocs : ${nf(x.var995, 0)}`).join(" ; ")}). Les périodes de retour sont des ordres de grandeur.`,
      I.g1918 && `[[alerte]]<b>La grippe espagnole de 1918</b>, hors de notre série quotidienne, ajoutait ${nf(I.g1918.rel, 0)} % de décès à l'année. Rejouée dans la même proportion sur la mortalité de ${I.g1918.an_ref}, elle ferait ${nf(I.g1918.rejoue)} décès, soit ${nf(I.g1918.pt, 2)} pt : ${I.g1918.pt > I.seuil ? "au-dessus" : "en dessous"} du choc catastrophe. C'est ce type de pandémie qui a servi à calibrer le choc réglementaire ; nos 58 ans n'en contiennent aucune. (Les décès de 1918 comptent aussi des décès liés à la guerre : c'est un majorant.)`,
      `Pour l'assureur : ${I.top[0].pt < I.seuil ? "le choc catastrophe de la formule standard couvre les pires chocs ponctuels observés depuis 1968" : "le pire choc ponctuel observé dépasse le choc catastrophe de la formule standard"}, pas une pandémie de type 1918 ; c'est la <b>persistance</b> d'un choc, comme le Covid-19, qu'il faut tester dans l'ORSA.`,
      `Rejouée en août 2026, une canicule de l'intensité de 2003 ferait ≈ ${nf(O.s1)} décès, ${nf(O.s2)} en tenant compte de la croissance des 85 ans et plus (×${nf(O.p85, 2)} depuis 2003), ${nf(O.s3)} avec l'effet du Plan canicule (${O.reduc_src}).`,
      I.catnat && `Entre sécheresse CatNat et surmortalité d'été, la corrélation de rang vaut ρ = ${nf(I.catnat.rho, 2)} (p = ${nf(I.catnat.p, 2)}). ${I.catnat.p < .05 && I.catnat.rho > 0 ? "La même chaleur frappe les deux bilans." : `Au niveau annuel national, l'hypothèse de corrélation nulle de la formule standard n'est pas contredite (${I.catnat.an[0]}-${I.catnat.an[I.catnat.an.length - 1]}). La sécheresse suit pourtant la chaleur de l'été${D.N && D.N.temp ? ` (ρ = ${nf(D.N.temp.rho, 2)})` : ""} : le lien passe par les années extrêmes (voir « CatNat et non-vie »).`}`]) + `</div>`);
  const it = [...I.top].reverse();
  oaActiver("oa-bouclier");
  plot("i-sii", [{type:"bar", orientation:"h", y:it.map(e => e.lab), x:it.map(e => e.pt), marker:{color:it.map(e => C[e.typ])}, customdata:it.map(e => e.ex), hovertemplate:"%{y}<br>%{x:.3f} pt · %{customdata:,.0f} décès<extra></extra>"},
    ...I.cum.annees.map(a => ({type:"bar", orientation:"h", y:["Covid-19, année " + a.an], x:[a.pt], marker:{color:C.covid}, customdata:[a.ex], hovertemplate:"%{y}<br>%{x:.3f} pt · %{customdata:,.0f} décès<extra></extra>", showlegend:false})),
    {type:"bar", orientation:"h", y:["Covid-19 cumulé 2020-2022 (3 ans)"], x:[I.cum.pt], marker:{color:"rgba(27,175,122,.3)", line:{color:C.covid, width:1.5}}, customdata:[I.cum.ex], hovertemplate:"%{y}<br>%{x:.3f} pt · %{customdata:,.0f} décès<extra></extra>"}],
    {shapes:[{type:"line", x0:I.seuil, x1:I.seuil, yref:"paper", y0:0, y1:1, line:{color:C.accent, width:2}}], annotations:[{x:I.seuil, y:1, yref:"paper", text:"Choc CAT SII : 0,15 pt", showarrow:false, xanchor:"left", yanchor:"bottom", font:{size:11, color:C.accent}}],
     xaxis:{tickformat:".2f", title:T_("points de taux de mortalité"), range:[0, Math.max(I.cum.pt, .15)*1.1]}, yaxis:{automargin:true}, margin:{l:10,r:16,t:22,b:40}, bargap:.3});
  plot("i-gpd", [{x:g.hist.x, y:g.hist.y, type:"bar", marker:{color:g.hist.x.map(x => x >= g.var995 ? C.ink : "#cfcac2")}, hovertemplate:"%{x:.0f} décès / 100 000 : %{y:.2%}<extra></extra>"}],
    {bargap:.05, xaxis:{title:T_("décès en excès dus aux chocs, pour 100 000 habitants, sur un an")}, yaxis:{tickformat:".1%"},
     shapes:[{type:"line", x0:150, x1:150, yref:"paper", y0:0, y1:1, line:{color:C.accent, width:2}}, {type:"line", x0:g.var995, x1:g.var995, yref:"paper", y0:0, y1:1, line:{color:C.ink, width:1.5, dash:"dash"}}],
     annotations:[{x:150, y:.95, yref:"paper", text:"SII", showarrow:false, xanchor:"left", font:{color:C.accent, size:11}}, {x:g.var995, y:.85, yref:"paper", text:"VaR 99,5 %", showarrow:false, xanchor:"right", font:{color:C.ink, size:11}}]});
  plot("i-orsa", [{x:["2003 rejouée", "+ vieillissement", "+ Plan canicule"], y:[O.s1, O.s2, O.s3], type:"bar", marker:{color:["#f6c9b3", C.chaleur, "#7d828b"]}, text:[O.s1, O.s2, O.s3].map(v => nf(v)),
    textposition:"outside", cliponaxis:false, hovertemplate:"%{x} : %{y:,.0f} décès<extra></extra>"}], {yaxis:{tickformat:",.0f", range:[0, O.s2*1.25]}, margin:{l:46,r:8,t:16,b:30}});
  const upd = () => { const p = +$("#o-part").value, cap = +$("#o-cap").value;
    $("#o-res").innerHTML = `Portefeuille de <b>${nf(p*I.pop25/1e6, 1)} M</b> d'assurés : ${nf(O.s2*p)} décès supplémentaires, soit <b>${nf(O.s2*p*cap/1e6, 1)} M€</b> de capitaux décès (avec vieillissement), à comparer à ${nf(I.deces_choc*p*cap/1e6, 0)} M€ pour le choc SII.`; };
  $("#o-part").onchange = upd; $("#o-cap").onchange = upd; upd();
  if (I.catnat){ const K = I.catnat, notable = new Set([1976, 1989, 2003, 2011, 2018, 2019, 2020, 2022]);
    plot("i-cat", [{x:K.seche, y:K.ete, text:K.an, texttemplate:K.an.map(a => notable.has(a) ? String(a) : ""), type:"scatter", mode:"markers+text", textposition:"top center", textfont:{size:10, color:C.ink2},
      marker:{color:K.an.map(a => a >= 2004 ? C.chaleur : "#f6c9b3"), size:9, line:{color:"#fff", width:1}}, hovertemplate:"%{text} : %{x:,.0f} communes en sécheresse<br>%{y:+,.0f} décès en excès l'été<extra></extra>"}],
      {xaxis:{title:T_("communes reconnues en sécheresse (année de l'événement)"), tickformat:",.0f"}, yaxis:{title:T_("décès en excès juin-sept."), tickformat:",.0f"}});
  } else miss("i-cat", "Nécessite les arrêtés CatNat.");
};

