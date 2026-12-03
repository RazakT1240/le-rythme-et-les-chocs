// ================================================================ G. TERRITOIRES ET NIVEAU DE VIE
const QCOL = ["#8f3a34","#c0645a","#d8b4a6","#8fb0cf","#3e6aa8"], QLAB = ["Q1 modestes","Q2","Q3","Q4","Q5 aisés"];
RENDER.territoires = () => {
  const G = D.G, Rr = ok("R") ? D.R : null;
  // titre calculé (G3) : gradient nord-sud (latitude) et social (pauvreté), chacun affirmé seulement s'il est significatif
  const NS = (D.G && D.G.nord_sud) || {}, PV = (D.G && D.G.cor && D.G.cor.pauv) || {};
  const ns = NS.p < .05 && NS.rho > 0, so = PV.p < .05 && PV.rho > 0;
  const TT = ns && so ? "La géographie de la mortalité : un gradient nord-sud et social" : ns ? "La géographie de la mortalité : un gradient nord-sud"
    : so ? "La géographie de la mortalité suit d'abord le niveau social" : "La mortalité varie d'un département à l'autre, sans gradient simple";
  app("territoires", head("territoires", TT, "À âge égal, où meurt-on davantage ? Le niveau de vie l'explique-t-il, et protège-t-il des chocs ?"));
  app("territoires", `<div class="miss" style="border-style:solid"><b>À lire avant les SMR</b>Les décès sont comptés dans le département où ils surviennent, pas dans celui du domicile : une partie des écarts de SMR reflète l'implantation des hôpitaux. On lit donc ces cartes comme des contrastes indicatifs, et les excès pendant les chocs (écart à la mortalité habituelle du même département) comme le signal le plus fiable.</div>`);
  if (!ok("G")){ app("territoires", `<div id="g-x"></div>`); miss("g-x"); return; }
  const cor = G.cor || {}, Q = Rr && Rr.quint, cs = Rr && Rr.cor;
  app("territoires", kpis([[G.smr ? nf(G.k.smr_max, 0) : "–", "mortalité à âge égal la plus haute (100 = France ; SMR) : " + G.k.dep_max, 1], [G.smr ? nf(G.k.smr_min, 0) : "–", "la plus basse : " + G.k.dep_min],
    [Rr ? sgn(Rr.ecart, 1) + " pts" : "–", Rr ? `d'écart de mortalité à âge égal entre les 20 % de départements les plus modestes et les 20 % les plus aisés (${sgn(Rr.ecart_cov, 1)} pendant le Covid)` : "écart selon le niveau de vie"],
    [nf(G.moran.I, 2), `les départements voisins se ressemblent (indice de Moran, de 0 à 1 ; p = ${nf(G.moran.p, 3)})`]], KN.territoires) +
    balanceAnnote() + `<div class="card rv"><h3>Carte interactive des départements</h3><p class="s">Choisissez un thème puis un indicateur ; survolez un département pour le détail</p><div id="g-map"></div></div>
    <div class="g g2 mt">${card("g-cor", "Qu'est-ce qui accompagne la surmortalité ?", "Lien de chaque facteur avec la mortalité à âge égal (corrélation de rang, de −1 à 1), 96 départements", "ch")}
    ${card("r-q", "Mortalité à âge égal selon le niveau de vie", "SMR moyen par quintile de niveau de vie médian (± erreur-type)", "ch", legend([["#c9c4bc","2015-2019"],[C.accent,"Covid 2020-2022"]]))}</div>
    <div class="g g2 mt">${card("r-cor", "Le niveau de vie face à chaque choc", "Lien entre pauvreté et surmortalité, choc par choc (corrélation de rang, de −1 à 1)", "ch")}
    ${card("g-reg", "Tous les facteurs ensemble", "Régression multiple : coefficients standardisés (points de SMR pour +1 écart-type, IC à 95 %)", "ch")}</div>
    <div class="mt" id="g-ins"></div>` + annexe(`${card("g-pipe", "Les 96 départements classés", "SMR 2015-2019 du plus élevé au plus bas ; couleur : quintile de niveau de vie médian", "ch lg", legend(QCOL.map((c, i) => [c, QLAB[i]])))}
    ${Rr ? `<div class="mt">${card("r-vio", "Tous les départements, quintile par quintile", "Diagramme en violon (répartition) : à gauche mortalité à âge égal 2015-2019, à droite pendant le Covid ; un point = un département", "ch lg", legend([["#9a958d","2015-2019"],[C.accent,"Covid 2020-2022"]]))}</div>` : ""}
    <div class="card rv mt"><h3>Statistiques descriptives des indicateurs départementaux</h3><p class="s">96 départements (n = 96 pour chaque indicateur) ; dernière colonne : distribution (points), boîte interquartile et médiane</p><div id="g-desc" style="overflow-x:auto"></div></div>`));
  mapWidget($("#g-map"), G.smr ? "smr" : "p75");
  const lab = {niv:"Niveau de vie médian", pauv:"Taux de pauvreté", dens:"Densité (log)", p75:"Part des 75 ans et plus", tete:"Température estivale"};
  const ck = Object.keys(cor).filter(k => lab[k]).sort((a, b) => cor[a].rho - cor[b].rho);
  oaActiver("oa-balance");
  if (ck.length) plot("g-cor", [{y:ck.map(k => lab[k]), x:ck.map(k => cor[k].rho), type:"bar", orientation:"h", marker:{color:ck.map(k => cor[k].p < .05 ? (cor[k].rho > 0 ? C.accent : C.hiver) : "#d9d5ce")},
    customdata:ck.map(k => cor[k].p), hovertemplate:"%{y} : ρ = %{x:.2f} (p = %{customdata:.3f})<extra></extra>"}], {xaxis:{range:[-.5, .5], zeroline:true, zerolinecolor:"#9aa3ae"}, margin:{l:10,r:12,t:6,b:30}});
  else miss("g-cor");
  if (G.reg){ const R = [...G.reg.coef].sort((a, b) => a.b - b.b);
    plot("g-reg", [{y:R.map(c => c.v), x:R.map(c => c.b), type:"scatter", mode:"markers", marker:{color:R.map(c => c.p < .05 ? C.accent : "#b9b4ac"), size:11},
      error_x:{type:"data", symmetric:false, array:R.map(c => c.hi - c.b), arrayminus:R.map(c => c.b - c.lo), color:"#9aa3ae", thickness:1.5}, customdata:R.map(c => c.p), hovertemplate:"%{y} : %{x:+.1f} (p = %{customdata})<extra></extra>"}],
      {xaxis:{zeroline:true, zerolinecolor:"#9aa3ae"}, margin:{l:10,r:12,t:6,b:30}});
  } else miss("g-reg");
  if (Rr){
    plot("r-q", [{x:QLAB, y:Q.smr.m, type:"bar", name:"2015-2019", marker:{color:"#c9c4bc"}, error_y:{type:"data", array:Q.smr.se, color:C.muted, thickness:1.2, width:5}, hovertemplate:"%{x} : SMR %{y:.1f}<extra>2015-2019</extra>"},
      {x:QLAB, y:Q.smr_cov.m, type:"bar", name:"Covid", marker:{color:C.accent}, error_y:{type:"data", array:Q.smr_cov.se, color:C.muted, thickness:1.2, width:5}, hovertemplate:"%{x} : SMR %{y:.1f}<extra>Covid 2020-2022</extra>"}],
      {barmode:"group", yaxis:{range:[85, 110], title:T_("SMR (100 = France)")}, shapes:[{type:"line", xref:"paper", x0:0, x1:1, y0:100, y1:100, line:{color:C.muted, dash:"dot"}}], bargap:.25});
    const rk = Object.keys(cs).reverse();
    plot("r-cor", [{y:rk.map(k => cs[k].lab.replace("Excès : ", "")), x:rk.map(k => cs[k].pauv.rho), type:"bar", orientation:"h",
      marker:{color:rk.map(k => cs[k].pauv.p < .05 ? (cs[k].pauv.rho > 0 ? C.accent : C.hiver) : "#d9d5ce")}, customdata:rk.map(k => cs[k].pauv.p), hovertemplate:"%{y} : ρ = %{x:.2f} (p = %{customdata:.3f})<extra></extra>"}],
      {xaxis:{range:[-.4, .4], zeroline:true, zerolinecolor:C.muted, title:T_("ρ avec le taux de pauvreté")}, margin:{l:10,r:12,t:6,b:40}});
    const P = Rr.pts, qi = v => { const i = Rr.bornes.findIndex(b => v <= b[1]); return i < 0 ? 4 : i; }, sc = G.ind && G.ind.smr_cov;
    const vt = (y, side, col, nm) => ({type:"violin", x:P.dep.map((_, i) => QLAB[qi(P.niv[i])]), y, side, name:nm, scalegroup:nm, spanmode:"hard", line:{color:col, width:1.4}, fillcolor:rgba(col, .35),
      meanline:{visible:true, color:col, width:2}, box:{visible:false}, points:"all", pointpos:side === "negative" ? -.45 : .45, jitter:.25, marker:{size:4.5, color:col, opacity:.7, line:{color:C.surface, width:.6}},
      text:P.noms || P.dep, hovertemplate:"%{text} : SMR %{y:.0f}<extra>" + nm + "</extra>"});
    plot("r-vio", [vt(P.smr, "negative", "#9a958d", "2015-2019")].concat(sc ? [vt(P.dep.map(k => sc[k]), "positive", C.accent, "Covid 2020-2022")] : []),
      {violinmode:"overlay", violingap:.15, xaxis:{categoryorder:"array", categoryarray:QLAB}, yaxis:{title:T_("SMR (100 = France)"), zeroline:false},
       shapes:[{type:"line", xref:"paper", x0:0, x1:1, y0:100, y1:100, line:{color:C.muted, width:1, dash:"dot"}}]});
  } else { miss("r-q", "Nécessite le niveau de vie et la pauvreté (Insee)."); miss("r-cor", "Nécessite le niveau de vie et la pauvreté (Insee)."); }
  if (G.ind.smr){ const ks = Object.keys(G.ind.smr).sort((a, b) => G.ind.smr[b] - G.ind.smr[a]), B = Rr && Rr.bornes;
    const qi = k => { const v = G.ind.niv && G.ind.niv[k]; if (v == null || !B) return 2; let i = B.findIndex(b => v <= b[1]); return i < 0 ? 4 : i; };
    plot("g-pipe", [{x:ks, y:ks.map(k => G.ind.smr[k]), text:ks.map(k => G.noms[k]), customdata:ks.map(k => QLAB[qi(k)]), type:"bar", marker:{color:ks.map(k => QCOL[qi(k)]), line:{color:C.surface, width:1}},
      hovertemplate:"<b>%{text}</b> (%{x})<br>SMR %{y:.0f} · niveau de vie %{customdata}<extra></extra>"}],
      {bargap:.12, xaxis:{type:"category", tickangle:-90, tickfont:{size:8.5, color:C.ink2}}, yaxis:{range:[60, 145], title:T_("SMR (100 = France)")}, margin:{l:50,r:10,t:10,b:44},
       shapes:[{type:"line", xref:"paper", x0:0, x1:1, y0:100, y1:100, line:{color:C.ink, width:1.2, dash:"dot"}}],
       annotations:[{xref:"paper", x:1, y:100, text:"moyenne France", showarrow:false, xanchor:"right", yanchor:"bottom", font:{size:10.5, color:C.ink2}}]});
    const IND = [["smr","SMR 2015-19",0],["smr_cov","SMR Covid",0],["niv","Niveau de vie (€)",0],["pauv","Pauvreté (%)",1],["p75","75 ans et + (%)",1],["dens","Densité (hab./km²)",0],["tete","T° estivale (°C)",1]].filter(r => G.ind[r[0]]);
    const ic = [C.accent, C.accent, "#357a57", "#8f3a34", "#6b55b5", "#7d828b", C.chaleur];
    $("#g-desc").innerHTML = `<table class="t st"><thead><tr><th>Indicateur</th><th>Moyenne</th><th>Écart-type</th><th>Min</th><th>Q1</th><th>Médiane</th><th>Q3</th><th>Max</th><th style="text-align:center">Distribution</th></tr></thead><tbody>${IND.map(([k, l, dd], i) => {
      const v = Object.values(G.ind[k]).filter(x => x != null && isFinite(x)), m = v.reduce((a, b) => a + b, 0)/v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m)**2, 0)/(v.length - 1));
      return `<tr><td><i class="chip" style="background:${ic[i % ic.length]}"></i>${l}</td><td><b>${nf(m, dd)}</b></td><td>${nf(sd, dd)}</td><td>${nf(Math.min(...v), dd)}</td><td>${nf(quant(v, .25), dd)}</td><td>${nf(quant(v, .5), dd)}</td><td>${nf(quant(v, .75), dd)}</td><td>${nf(Math.max(...v), dd)}</td><td class="mb">${miniBox(v, ic[i % ic.length])}</td></tr>`; }).join("")}</tbody></table>`;
  } else { miss("g-pipe"); }
  $("#g-ins").innerHTML = ins([
    NS.rho != null && `Plus on va vers le nord, plus la mortalité à âge égal augmente (corrélation de rang ρ = ${nf(NS.rho, 2)}, p = ${nf(NS.p, 3)}) : SMR moyen de ${nf(NS.smr_nord, 1)} dans la moitié nord des départements, ${nf(NS.smr_sud, 1)} dans la moitié sud.`,
    G.smr && `À âge et sexe égaux, le SMR va de ${nf(G.k.smr_min, 0)} (${G.k.dep_min}) à ${nf(G.k.smr_max, 0)} (${G.k.dep_max}). Les valeurs isolées peuvent refléter un grand hôpital, les décès étant comptés au lieu de décès.`,
    `Les départements voisins se ressemblent (indice de Moran : ${nf(G.moran.I, 2)}, p = ${nf(G.moran.p, 3)}). ${G.moran.p < .05 ? "La surmortalité forme des grappes régionales (Nord et Hauts-de-France au-dessus, Ouest francilien et Alpes en dessous) : voir la carte des grappes (LISA)." : ""}`,
    Rr && `Les 20 % de départements les plus modestes (niveau de vie médian ≤ ${nf(Rr.bornes[0][1], 0)} €) ont un SMR de ${nf(Q.smr.m[0], 0)}, contre ${nf(Q.smr.m[4], 0)} pour les 20 % les plus aisés : <b>${nf(Rr.ecart, 1)} points d'écart</b>. Le lien avec la pauvreté (ρ = ${nf(cs.smr.pauv.rho, 2)}, p = ${nf(cs.smr.pauv.p, 3)}) se renforce pendant le Covid (ρ = ${nf(cs.smr_cov.pauv.rho, 2)}).`,
    Rr && cs.cov1 && `[[carte]]Face aux chocs, le niveau de vie compte peu. Pendant la 1re vague de Covid, l'excès est plus fort dans les départements <b>aisés</b> (ρ niveau de vie = ${nf(cs.cov1.niv.rho, 2)}) : c'est l'effet de la densité (Île-de-France, Grand Est), pas de la richesse.${cs.c22 ? ` Pendant les canicules, aucun gradient (ρ = ${nf(cs.c22.pauv.rho, 2)} en 2022) : la vulnérabilité à la chaleur se joue à l'échelle du logement et de l'isolement.` : ""}`,
    cor.tete && `[[info]]Les départements plus chauds en été ont une mortalité structurelle plus <b>basse</b> (ρ = ${nf(cor.tete.rho, 2)}) : le gradient nord-sud domine, la chaleur tue lors des chocs mais pas « en moyenne ».`,
    G.reg && `[[info]]Ensemble, ces facteurs n'expliquent que ${nf(100 * G.reg.r2, 0)} % des écarts entre départements (R² de la régression multiple). Niveau de vie et pauvreté sont corrélés entre eux : la lecture facteur par facteur est plus robuste que les coefficients isolés.`,
    `[[assur]]<b>Pour l'assureur :</b> le territoire et son niveau de vie renseignent la mortalité de base d'un portefeuille (un portefeuille concentré sur les départements modestes du Nord meurt plus), mais pas son exposition aux chocs : ce sont alors l'âge et la densité qui comptent.`]);
};
