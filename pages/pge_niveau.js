// ================================================================ R. NIVEAU DE VIE
RENDER.niveau = () => {
  const Rr = D.R;
  app("niveau", head("niveau", "Le niveau de vie pèse sur la mortalité structurelle, moins sur les chocs", "Les départements les plus modestes meurent-ils davantage, à âge égal ? Et face aux chocs ?"));
  app("niveau", `<div class="miss" style="border-style:solid"><b>À lire avant les SMR</b>Les décès sont comptés dans le département où ils surviennent, pas dans celui du domicile : une partie des écarts de SMR reflète l'implantation des hôpitaux. On lit donc ces cartes comme des contrastes indicatifs, et les excès pendant les chocs (écart à la mortalité habituelle du même département) comme le signal le plus fiable.</div>`);
  if (!ok("R")){ app("niveau", `<div id="r-x"></div>`); miss("r-x", "Nécessite le niveau de vie et la pauvreté (Insee) et le fichier des décès."); return; }
  const Q = Rr.quint, cs = Rr.cor;
  app("niveau", kpis([[nf(Q.smr.m[0], 0), "mortalité à âge égal (100 = France ; SMR) des 20 % de départements les plus modestes", 1], [nf(Q.smr.m[4], 0), "même mesure, 20 % les plus aisés"],
    [sgn(Rr.ecart, 1) + " pts", "d'écart de mortalité à âge égal (+" + nf(Rr.ecart_cov, 1) + " pts pendant le Covid)"], ["ρ = " + nf(cs.smr.pauv.rho, 2), `lien entre pauvreté et mortalité à âge égal (corrélation de −1 à 1, p = ${nf(cs.smr.pauv.p, 3)})`]], KN.niveau) +
    `<div class="g g2">${card("r-q", "Mortalité à âge égal selon le niveau de vie", "SMR moyen par quintile de niveau de vie médian (± erreur-type)", "ch lg", legend([["#c9c4bc","2015-2019"],[C.accent,"Covid 2020-2022"]]))}
    ${card("r-sc", "Niveau de vie et surmortalité, département par département", "Taille : taux de pauvreté ; droite : tendance", "ch lg")}</div>
    <div class="g g2 mt">${card("r-cor", "Le niveau de vie face à chaque choc", "Lien entre pauvreté et surmortalité, choc par choc (corrélation de rang, de −1 à 1)", "ch")}
    ${card("r-reg", "La pauvreté, toutes choses égales par ailleurs", "Effet d'un écart-type de pauvreté (points), en contrôlant densité, âge et climat ; IC à 95 %", "ch")}</div>
    <div class="mt">` +
    ins([`À âge et sexe égaux, les 20 % de départements les plus modestes (niveau de vie médian ≤ ${nf(Rr.bornes[0][1], 0)} €) ont un SMR de ${nf(Q.smr.m[0], 0)}, contre ${nf(Q.smr.m[4], 0)} pour les 20 % les plus aisés (≥ ${nf(Rr.bornes[4][0], 0)} €) : <b>${nf(Rr.ecart, 1)} points d'écart</b>.`,
      `La corrélation entre pauvreté et SMR est positive et significative (ρ = ${nf(cs.smr.pauv.rho, 2)}, p = ${nf(cs.smr.pauv.p, 3)}) ; elle se renforce pendant le Covid (ρ = ${nf(cs.smr_cov.pauv.rho, 2)}, p = ${nf(cs.smr_cov.pauv.p, 3)}).`,
      Rr.regs.smr && `[[info]]À densité, âge et climat donnés, un écart-type de pauvreté ajoute ${nf(Rr.regs.smr.b, 1)} points de SMR (IC ${nf(Rr.regs.smr.lo, 1)} à ${nf(Rr.regs.smr.hi, 1)}, p = ${nf(Rr.regs.smr.p, 3)}) : un effet à la limite de la significativité, à présenter avec prudence.`,
      cs.cov1 && `[[carte]]Pendant la 1re vague de Covid, l'excès est plus fort dans les départements <b>aisés</b> (ρ niveau de vie = ${nf(cs.cov1.niv.rho, 2)}) : c'est l'effet de la densité (Île-de-France, Grand Est), pas de la richesse ; il disparaît une fois la densité prise en compte.`,
      cs.c22 && `[[info]]Pendant les canicules, aucun gradient de niveau de vie au niveau départemental (ρ = ${nf(cs.c22.pauv.rho, 2)} en 2022) ; la vulnérabilité à la chaleur se joue à l'échelle du logement et de l'isolement, plus fine que le département.`,
      `[[assur]]<b>Pour l'assureur :</b> le niveau de vie d'un territoire est un facteur de tarification de la mortalité de base, mais pas un bon indicateur d'exposition aux chocs ; ce sont l'âge et la densité qui comptent alors.`]) + `</div>` +
    annexe(card("r-vio", "Tous les départements, quintile par quintile", "Diagramme en violon (répartition) : à gauche mortalité à âge égal 2015-2019, à droite pendant le Covid ; un point = un département", "ch lg", legend([["#9a958d","2015-2019"],[C.accent,"Covid 2020-2022"]]))));
  const qx = ["Q1 modestes", "Q2", "Q3", "Q4", "Q5 aisés"];
  { const P = Rr.pts, qi = v => { const i = Rr.bornes.findIndex(b => v <= b[1]); return i < 0 ? 4 : i; }, sc = D.G && D.G.ind && D.G.ind.smr_cov;
    const tr = (y, side, col, nm) => ({type:"violin", x:P.dep.map((_, i) => qx[qi(P.niv[i])]), y, side, name:nm, scalegroup:nm, spanmode:"hard", line:{color:col, width:1.4}, fillcolor:rgba(col, .35),
      meanline:{visible:true, color:col, width:2}, box:{visible:false}, points:"all", pointpos:side === "negative" ? -.45 : .45, jitter:.25, marker:{size:4.5, color:col, opacity:.7, line:{color:C.surface, width:.6}},
      text:P.noms || P.dep, hovertemplate:"%{text} : SMR %{y:.0f}<extra>" + nm + "</extra>"});
    plot("r-vio", [tr(P.smr, "negative", "#9a958d", "2015-2019")].concat(sc ? [tr(P.dep.map(k => sc[k]), "positive", C.accent, "Covid 2020-2022")] : []),
      {violinmode:"overlay", violingap:.15, xaxis:{categoryorder:"array", categoryarray:qx}, yaxis:{title:T_("SMR (100 = France)"), zeroline:false},
       shapes:[{type:"line", xref:"paper", x0:0, x1:1, y0:100, y1:100, line:{color:C.muted, width:1, dash:"dot"}}]}); }
  plot("r-q", [{x:qx, y:Q.smr.m, type:"bar", name:"2015-2019", marker:{color:"#c9c4bc"}, error_y:{type:"data", array:Q.smr.se, color:C.muted, thickness:1.2, width:5}, hovertemplate:"%{x} : SMR %{y:.1f}<extra>2015-2019</extra>"},
    {x:qx, y:Q.smr_cov.m, type:"bar", name:"Covid", marker:{color:C.accent}, error_y:{type:"data", array:Q.smr_cov.se, color:C.muted, thickness:1.2, width:5}, hovertemplate:"%{x} : SMR %{y:.1f}<extra>Covid 2020-2022</extra>"}],
    {barmode:"group", yaxis:{range:[85, 110], title:T_("SMR (100 = France)")}, shapes:[{type:"line", xref:"paper", x0:0, x1:1, y0:100, y1:100, line:{color:C.muted, dash:"dot"}}], bargap:.25});
  const P_ = Rr.pts, ok_ = P_.niv.map((v, i) => v != null && P_.smr[i] != null ? i : -1).filter(i => i >= 0);
  const xs = ok_.map(i => P_.niv[i]), ys = ok_.map(i => P_.smr[i]), n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
  const sl = xs.reduce((s_, x, i) => s_ + (x - mx) * (ys[i] - my), 0) / xs.reduce((s_, x) => s_ + (x - mx) ** 2, 0), x0 = Math.min(...xs), x1 = Math.max(...xs);
  plot("r-sc", [{x:xs, y:ys, text:ok_.map(i => P_.noms[i]), customdata:ok_.map(i => P_.pauv[i]), type:"scatter", mode:"markers",
    marker:{size:ok_.map(i => 5 + (P_.pauv[i] || 10) * .7), color:ok_.map(i => P_.pauv[i]), colorscale:[[0,"#e3f4ea"],[.5,"#f0a37f"],[1,"#a63c14"]], line:{color:C.surface, width:1}, opacity:.9,
      colorbar:{thickness:8, title:{text:"pauvreté %", font:{size:10}}}}, hovertemplate:"%{text}<br>niveau de vie %{x:,.0f} €<br>pauvreté %{customdata:.1f} %<br>SMR %{y:.0f}<extra></extra>"},
    {x:[x0, x1], y:[my + sl * (x0 - mx), my + sl * (x1 - mx)], type:"scatter", mode:"lines", line:{color:C.ink, dash:"dash", width:1.5}, hoverinfo:"skip"}],
    {xaxis:{title:T_("niveau de vie médian (€ par an)"), tickformat:",.0f"}, yaxis:{title:T_("SMR 2015-2019")}});
  const ck = Object.keys(cs).reverse();
  plot("r-cor", [{y:ck.map(k => cs[k].lab.replace("Excès : ", "")), x:ck.map(k => cs[k].pauv.rho), type:"bar", orientation:"h",
    marker:{color:ck.map(k => cs[k].pauv.p < .05 ? (cs[k].pauv.rho > 0 ? C.accent : C.hiver) : "#d9d5ce")}, customdata:ck.map(k => cs[k].pauv.p), hovertemplate:"%{y} : ρ = %{x:.2f} (p = %{customdata:.3f})<extra></extra>"}],
    {xaxis:{range:[-.4, .4], zeroline:true, zerolinecolor:C.muted, title:T_("ρ avec le taux de pauvreté")}, margin:{l:10,r:12,t:6,b:40}});
  const rk = Object.keys(Rr.regs), rl = {smr:"SMR 2015-2019", cov1:"Covid, 1re vague", c22:"Canicules 2022"};
  plot("r-reg", [{y:rk.map(k => rl[k]), x:rk.map(k => Rr.regs[k].b), type:"scatter", mode:"markers", marker:{size:12, color:rk.map(k => Rr.regs[k].p < .05 ? C.accent : "#b9b4ac")},
    error_x:{type:"data", symmetric:false, array:rk.map(k => Rr.regs[k].hi - Rr.regs[k].b), arrayminus:rk.map(k => Rr.regs[k].b - Rr.regs[k].lo), color:C.muted, thickness:1.5},
    customdata:rk.map(k => [Rr.regs[k].p, Rr.regs[k].r2]), hovertemplate:"%{y} : %{x:+.2f} pts (p = %{customdata[0]}, R² = %{customdata[1]})<extra></extra>"}],
    {xaxis:{zeroline:true, zerolinecolor:C.muted, title:T_("points pour +1 écart-type de pauvreté")}, margin:{l:10,r:12,t:6,b:40}});
};

