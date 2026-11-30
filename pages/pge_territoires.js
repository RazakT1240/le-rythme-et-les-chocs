// ================================================================ G. TERRITOIRES
const QCOL = ["#8f3a34","#c0645a","#d8b4a6","#8fb0cf","#3e6aa8"], QLAB = ["Q1 modestes","Q2","Q3","Q4","Q5 aisés"];
RENDER.territoires = () => {
  const G = D.G;
  // titre calculé (G3) : gradient nord-sud (latitude) et social (pauvreté), chacun affirmé seulement s'il est significatif
  const NS = (D.G && D.G.nord_sud) || {}, PV = (D.G && D.G.cor && D.G.cor.pauv) || {};
  const ns = NS.p < .05 && NS.rho > 0, so = PV.p < .05 && PV.rho > 0;
  const TT = ns && so ? "La géographie de la mortalité : un gradient nord-sud et social" : ns ? "La géographie de la mortalité : un gradient nord-sud"
    : so ? "La géographie de la mortalité suit d'abord le niveau social" : "La mortalité varie d'un département à l'autre, sans gradient simple";
  app("territoires", head("territoires", TT, "À âge égal, où meurt-on davantage, et pourquoi ?"));
  app("territoires", `<div class="miss" style="border-style:solid"><b>À lire avant les SMR</b>Les décès sont comptés dans le département où ils surviennent, pas dans celui du domicile : une partie des écarts de SMR reflète l'implantation des hôpitaux. On lit donc ces cartes comme des contrastes indicatifs, et les excès pendant les chocs (écart à la mortalité habituelle du même département) comme le signal le plus fiable.</div>`);
  if (!ok("G")){ app("territoires", `<div id="g-x"></div>`); miss("g-x"); return; }
  const cor = G.cor || {};
  app("territoires", kpis([[G.smr ? nf(G.k.smr_max, 0) : "–", "mortalité à âge égal la plus haute (100 = France ; SMR) : " + G.k.dep_max, 1], [G.smr ? nf(G.k.smr_min, 0) : "–", "la plus basse : " + G.k.dep_min],
    [nf(G.moran.I, 2), `les départements voisins se ressemblent (indice de Moran, de 0 à 1 ; p = ${nf(G.moran.p, 3)})`], [cor.pauv ? "ρ = " + nf(cor.pauv.rho, 2) : "–", "lien entre pauvreté et mortalité à âge égal (corrélation, de −1 à 1)"]], KN.territoires) +
    balanceAnnote() + `<div class="card rv"><h3>Carte interactive des départements</h3><p class="s">Choisissez un thème puis un indicateur ; survolez un département pour le détail</p><div id="g-map"></div></div>
    <div class="g g3 mt">${card("g-cor", "Qu'est-ce qui accompagne la surmortalité ?", "Lien de chaque facteur avec la mortalité à âge égal (corrélation de rang, de −1 à 1), 96 départements", "ch")}
    ${card("g-sc", "Pauvreté et surmortalité", "Chaque point est un département ; couleur : température estivale", "ch")}
    ${card("g-reg", "Régression multiple", "Coefficients standardisés (points de SMR pour +1 écart-type, IC à 95 %)", "ch")}</div>
    <div class="mt" id="g-ins"></div>` + annexe(`${card("g-pipe", "Les 96 départements classés", "SMR 2015-2019 du plus élevé au plus bas ; couleur : quintile de niveau de vie médian", "ch lg", legend(QCOL.map((c, i) => [c, QLAB[i]])))}
    <div class="g g12 mt"><div class="card rv"><h3>Nuage des départements</h3><p class="s">Taille = écart à la moyenne nationale ; rouge : surmortalité, bleu : sous-mortalité</p><div id="g-wc"></div></div>
    <div class="card rv"><h3>Statistiques descriptives des indicateurs départementaux</h3><p class="s">96 départements (n = 96 pour chaque indicateur) ; dernière colonne : distribution (points), boîte interquartile et médiane</p><div id="g-desc" style="overflow-x:auto"></div></div></div>`));
  mapWidget($("#g-map"), G.smr ? "smr" : "p75");
  const lab = {niv:"Niveau de vie médian", pauv:"Taux de pauvreté", dens:"Densité (log)", p75:"Part des 75 ans et plus", tete:"Température estivale", route:"Mortalité routière"};
  const ck = Object.keys(cor).sort((a, b) => cor[a].rho - cor[b].rho);
  oaActiver("oa-balance");
  if (ck.length) plot("g-cor", [{y:ck.map(k => lab[k]), x:ck.map(k => cor[k].rho), type:"bar", orientation:"h", marker:{color:ck.map(k => cor[k].p < .05 ? (cor[k].rho > 0 ? C.accent : C.hiver) : "#d9d5ce")},
    customdata:ck.map(k => cor[k].p), hovertemplate:"%{y} : ρ = %{x:.2f} (p = %{customdata:.3f})<extra></extra>"}], {xaxis:{range:[-.5, .5], zeroline:true, zerolinecolor:"#9aa3ae"}, margin:{l:10,r:12,t:6,b:30}});
  else miss("g-cor");
  if (G.ind.pauv && G.ind.smr){ const ks = Object.keys(G.ind.smr).filter(k => G.ind.pauv[k] != null);
  plot("g-sc", [{x:ks.map(k => G.ind.pauv[k]), y:ks.map(k => G.ind.smr[k]), text:ks.map(k => G.noms[k]), type:"scatter", mode:"markers",
      marker:{color:ks.map(k => G.ind.tete ? G.ind.tete[k] : 0), colorscale:[[0,"#2a78d6"],[.5,"#ebe8e3"],[1,"#b42318"]], size:9, line:{color:"#fff", width:1}, colorbar:{thickness:8, title:{text:"°C", font:{size:10}}}},
      hovertemplate:"%{text}<br>pauvreté %{x:.1f} %<br>SMR %{y:.0f}<extra></extra>"}], {xaxis:{title:T_("taux de pauvreté (%)")}, yaxis:{title:T_("SMR")}});
  } else miss("g-sc", "Nécessite le SMR et la pauvreté.");
  if (G.reg){ const R = [...G.reg.coef].sort((a, b) => a.b - b.b);
    plot("g-reg", [{y:R.map(c => c.v), x:R.map(c => c.b), type:"scatter", mode:"markers", marker:{color:R.map(c => c.p < .05 ? C.accent : "#b9b4ac"), size:11},
      error_x:{type:"data", symmetric:false, array:R.map(c => c.hi - c.b), arrayminus:R.map(c => c.b - c.lo), color:"#9aa3ae", thickness:1.5}, customdata:R.map(c => c.p), hovertemplate:"%{y} : %{x:+.1f} (p = %{customdata})<extra></extra>"}],
      {xaxis:{zeroline:true, zerolinecolor:"#9aa3ae"}, margin:{l:10,r:12,t:6,b:30}});
  } else miss("g-reg");
  if (G.ind.smr){ const ks = Object.keys(G.ind.smr).sort((a, b) => G.ind.smr[b] - G.ind.smr[a]), B = D.R && D.R.bornes;
    const qi = k => { const v = G.ind.niv && G.ind.niv[k]; if (v == null || !B) return 2; let i = B.findIndex(b => v <= b[1]); return i < 0 ? 4 : i; };
    plot("g-pipe", [{x:ks, y:ks.map(k => G.ind.smr[k]), text:ks.map(k => G.noms[k]), customdata:ks.map(k => QLAB[qi(k)]), type:"bar", marker:{color:ks.map(k => QCOL[qi(k)]), line:{color:C.surface, width:1}},
      hovertemplate:"<b>%{text}</b> (%{x})<br>SMR %{y:.0f} · niveau de vie %{customdata}<extra></extra>"}],
      {bargap:.12, xaxis:{type:"category", tickangle:-90, tickfont:{size:8.5, color:C.ink2}}, yaxis:{range:[60, 145], title:T_("SMR (100 = France)")}, margin:{l:50,r:10,t:10,b:44},
       shapes:[{type:"line", xref:"paper", x0:0, x1:1, y0:100, y1:100, line:{color:C.ink, width:1.2, dash:"dot"}}],
       annotations:[{xref:"paper", x:1, y:100, text:"moyenne France", showarrow:false, xanchor:"right", yanchor:"bottom", font:{size:10.5, color:C.ink2}}]});
    wordCloud("g-wc", ks.map(k => ({t:G.noms[k], w:Math.abs(G.ind.smr[k] - 100) + .5, c:G.ind.smr[k] >= 100 ? C.accent : C.hiver, b:Math.abs(G.ind.smr[k] - 100) > 15, tip:`${G.noms[k]} : SMR ${nf(G.ind.smr[k], 0)}`})));
    const IND = [["smr","SMR 2015-19",0],["smr_cov","SMR Covid",0],["niv","Niveau de vie (€)",0],["pauv","Pauvreté (%)",1],["p75","75 ans et + (%)",1],["dens","Densité (hab./km²)",0],["tete","T° estivale (°C)",1],["route","Tués route /100k",1],["catnat","Arrêtés CatNat",0]].filter(r => G.ind[r[0]]);
    const ic = [C.accent, C.accent, "#357a57", "#8f3a34", "#6b55b5", "#7d828b", C.chaleur, "#c98500", C.hiver];
    $("#g-desc").innerHTML = `<table class="t st"><thead><tr><th>Indicateur</th><th>Moyenne</th><th>Écart-type</th><th>Min</th><th>Q1</th><th>Médiane</th><th>Q3</th><th>Max</th><th style="text-align:center">Distribution</th></tr></thead><tbody>${IND.map(([k, l, dd], i) => {
      const v = Object.values(G.ind[k]).filter(x => x != null && isFinite(x)), m = v.reduce((a, b) => a + b, 0)/v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m)**2, 0)/(v.length - 1));
      return `<tr><td><i class="chip" style="background:${ic[i % ic.length]}"></i>${l}</td><td><b>${nf(m, dd)}</b></td><td>${nf(sd, dd)}</td><td>${nf(Math.min(...v), dd)}</td><td>${nf(quant(v, .25), dd)}</td><td>${nf(quant(v, .5), dd)}</td><td>${nf(quant(v, .75), dd)}</td><td>${nf(Math.max(...v), dd)}</td><td class="mb">${miniBox(v, ic[i % ic.length])}</td></tr>`; }).join("")}</tbody></table>`;
  } else { miss("g-pipe"); }
  const q = G.quartiles;
  $("#g-ins").innerHTML = ins([
    NS.rho != null && `Plus on va vers le nord, plus la mortalité à âge égal augmente (corrélation de rang ρ = ${nf(NS.rho, 2)}, p = ${nf(NS.p, 3)}) : SMR moyen de ${nf(NS.smr_nord, 1)} dans la moitié nord des départements, ${nf(NS.smr_sud, 1)} dans la moitié sud.`,
    G.smr && `À âge et sexe égaux, le SMR va de ${nf(G.k.smr_min, 0)} (${G.k.dep_min}) à ${nf(G.k.smr_max, 0)} (${G.k.dep_max}). Les valeurs isolées peuvent refléter un grand hôpital, les décès étant comptés au lieu de décès.`,
    `Les départements voisins se ressemblent (indice de Moran : ${nf(G.moran.I, 2)}, p = ${nf(G.moran.p, 3)}). ${G.moran.p < .05 ? "La surmortalité forme des grappes régionales (Nord et Hauts-de-France au-dessus, Ouest francilien et Alpes en dessous) : voir la carte des grappes (LISA)." : ""}`,
    cor.pauv && `Le SMR croît avec le taux de pauvreté (ρ = ${nf(cor.pauv.rho, 2)}, p = ${nf(cor.pauv.p, 3)})${D.R && D.R.quint ? ` ; SMR moyen de ${nf(D.R.quint.smr.m[0], 0)} dans les 20 % de départements les plus modestes contre ${nf(D.R.quint.smr.m[4], 0)} dans les 20 % les plus aisés (page « Niveau de vie »)` : ""}.`,
    cor.tete && `[[info]]Les départements plus chauds en été ont une mortalité structurelle plus <b>basse</b> (ρ = ${nf(cor.tete.rho, 2)}) : le gradient nord-sud domine, la chaleur tue lors des chocs mais pas « en moyenne ».`,
    G.reg && `Ensemble, ces facteurs n'expliquent que ${nf(100 * G.reg.r2, 0)} % des écarts entre départements (R² de la régression multiple). Les facteurs sont corrélés entre eux (niveau de vie et pauvreté) : la lecture bivariée est plus robuste que les coefficients isolés.`,
    `<b>Pour l'assureur :</b> la concentration d'un portefeuille sur les départements modestes du Nord cumule surmortalité structurelle et exposition aux épidémies d'hiver.`]);
};

