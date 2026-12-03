// ================================================================ A. RYTHME
RENDER.rythme = () => {
  const A = D.A;
  app("rythme", head("rythme", "Un rythme régulier : on meurt plus l'hiver, et ce battement se ré-accentue", "La mortalité attendue chaque jour de l'année, et son calendrier depuis 1946."));
  if (!ok("A")){ app("rythme", `<div id="a-x"></div>`); miss("a-x"); return; }
  app("rythme", kpis([["+" + nf(A.k.hiver, 0) + " %", "mortalité attendue en plein hiver (2025)", 1], ["−" + nf(A.k.ete, 0) + " %", "en fin d'été"],
    ["×" + nf(A.k.amp, 2), `amplitude hiver/été en 2025 (×${nf(A.k.ampmin, 2)} au plus bas)`], [nf(A.hiver_part, 0) + " %", "des décès en décembre-février (2015-2025)"]], KN.rythme) +
    `<div class="mt">${card("a-prof", "Profil saisonnier de la mortalité attendue", "Facteur multiplicatif par jour de l'année (1 = moyenne annuelle)", "ch lg", legend([["#c9c4bc","1970"],["#7d828b","1995"],[C.accent,"2025"]]))}</div>
    <div class="mt">${card("a-heat", "Calendrier de la mortalité, 1946-2025", "Décès moyens par jour selon le mois, rapportés à la moyenne de l'année (T80DEC) ; les cases qui sortent du rythme sont les chocs de la partie suivante", "ch lg")}</div><div class="mt">` +
    ins([`L'amplitude hiver/été est passée de <b>×${nf(A.k.amp50, 2)}</b> dans les années 1950 à <b>×${nf(A.k.ampmin, 2)}</b> (chauffage, vaccination antigrippale) ; elle remonte depuis à <b>×${nf(A.k.amp20, 2)}</b>.`,
      `Le pic d'hiver arrive plus tôt : jour ${A.k.pic70} de l'année en 1970, jour ${A.k.pic25} en 2025.`,
      `Pour l'assureur : une table annuelle lisse masque un risque concentré sur <b>décembre-février</b> ; tarification et provisions gagnent à être saisonnalisées.`]) + `</div>`);
  const S = A.prof, days = Array.from({length:365}, (_, i) => i + 1);
  plot("a-prof", ["1970","1995","2025"].map((y, i) => ({x:days, y:S[y], type:"scatter", mode:"lines", line:{color:["#c9c4bc","#7d828b",C.accent][i], width:2.2}, hovertemplate:`${y}, jour %{x} : ×%{y:.3f}<extra></extra>`})),
    {xaxis:{tickvals:[1,32,60,91,121,152,182,213,244,274,305,335], ticktext:MO}, yaxis:{tickformat:".2f"}, hovermode:"x unified", shapes:[{type:"line", x0:1, x1:365, y0:1, y1:1, line:{color:"#cfcac2", dash:"dot", width:1}}]});
  plot("a-heat", [{type:"heatmap", z:A.heat.z, x:MO, y:A.heat.an, colorscale:[[0,"#2a78d6"],[.5,"#f6f5f2"],[1,"#b42318"]], zmid:1, zmin:.8, zmax:1.3,
    colorbar:{thickness:10, len:.8, tickformat:".1f", title:{text:"× moyenne", font:{size:10}}}, hovertemplate:"%{y}, %{x} : ×%{z:.2f}<extra></extra>"}], {yaxis:{autorange:"reversed", dtick:10}, margin:{l:44,r:10,t:6,b:30}});
};
