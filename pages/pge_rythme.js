// ================================================================ A. RYTHME
RENDER.rythme = () => {
  const A = D.A;
  app("rythme", head("rythme", "Un rythme régulier : on meurt plus l'hiver, et ce battement se ré-accentue", "La mortalité attendue chaque jour de l'année, son amplitude et son calendrier depuis 1946."));
  if (!ok("A")){ app("rythme", `<div id="a-x"></div>`); miss("a-x"); return; }
  // trois graphiques ronds : mois, saisons, jours de la semaine (titres calculés depuis les données)
  const RONDS = (() => {
    const H = A.heat, rows = H.z.filter((_, i) => H.an[i] >= 2015), f = MO.map((_, m) => rows.reduce((t, r) => t + r[m], 0) / rows.length);
    const im = f.indexOf(Math.max(...f)), jm = f.indexOf(Math.min(...f)), nd = [31,28.25,31,30,31,30,31,31,30,31,30,31];
    const sm = [[11,0,1],[2,3,4],[5,6,7],[8,9,10]], sn = ["Hiver","Printemps","Été","Automne"], w = sm.map(ms => ms.reduce((t, m) => t + f[m] * nd[m], 0)), tw = w.reduce((a_, b_) => a_ + b_, 0);
    const sp = w.map(x => 100 * x / tw), is_ = sp.indexOf(Math.max(...sp)), JR = ["lun.","mar.","mer.","jeu.","ven.","sam.","dim."], dw = A.dow || [], ij = dw.indexOf(Math.max(...dw)), jj = dw.indexOf(Math.min(...dw));
    const MOL = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"], JL = ["le lundi","le mardi","le mercredi","le jeudi","le vendredi","le samedi","le dimanche"];
    return {f, sp, dw, JR, sn,
      mois:{titre:`${MOL[im][0].toUpperCase() + MOL[im].slice(1)} compte ${nf(f[im] / f[jm], 2)} fois plus de décès par jour qu'${/^[aeiou]/.test(MOL[jm]) ? "" : "e "}${MOL[jm]}`.replace("qu'e ", "que ")},
      sais:{titre:`${sn[is_] === "Été" ? "L'été" : sn[is_] === "Hiver" ? "L'hiver" : "Le " + sn[is_].toLowerCase()} pèse ${nf(sp[is_], 0)} % des décès de l'année`},
      jour:{titre:dw.length ? `On meurt ${nf(100 * (dw[ij] / dw[jj] - 1), 0)} % plus souvent ${JL[ij]} que ${JL[jj]}` : "Le jour de la semaine"}};
  })();
  app("rythme", kpis([["+" + nf(A.k.hiver, 0) + " %", "mortalité attendue en plein hiver (2025)", 1], ["−" + nf(A.k.ete, 0) + " %", "en fin d'été"],
    ["×" + nf(A.k.amp, 2), `amplitude hiver/été en 2025 (×${nf(A.k.ampmin, 2)} au plus bas)`], [nf(A.hiver_part, 0) + " %", "des décès en décembre-février (2015-2025)"]], KN.rythme) +
    saisonsCarte(RONDS.sp, RONDS.sn) + `<div class="g g21 mt">${card("a-prof", "Profil saisonnier de la mortalité attendue", "Facteur multiplicatif par jour de l'année (1 = moyenne annuelle)", "ch", legend([["#c9c4bc","1970"],["#7d828b","1995"],[C.accent,"2025"]]))}
    ${card("a-amp", "Amplitude hiver / été par décennie", "Mois le plus meurtrier ÷ mois le plus calme (T80DEC)")}</div>
    <div class="g g2 mt">${card("a-mois", RONDS.mois.titre, "Décès moyens par jour selon le mois, 2015-2025 ; pointillé = moyenne de l'année", "gx-box")}
    ${card("a-jour", RONDS.jour.titre, "Effet du jour de la semaine dans le modèle (1 = moyenne) ; il reflète en partie l'enregistrement à l'état civil", "gx-box")}</div>
    <div class="mt">${card("a-heat", "Calendrier de la mortalité, 1946-2025", "Décès moyens par jour selon le mois, rapportés à la moyenne de l'année (T80DEC)", "ch lg")}</div><div class="mt">` +
    ins([`L'amplitude hiver/été est passée de <b>×${nf(A.k.amp50, 2)}</b> dans les années 1950 à <b>×${nf(A.k.ampmin, 2)}</b> (chauffage, vaccination antigrippale) ; elle remonte depuis à <b>×${nf(A.k.amp20, 2)}</b>.`,
      `Le pic d'hiver arrive plus tôt : jour ${A.k.pic70} de l'année en 1970, jour ${A.k.pic25} en 2025.`,
      `Pour l'assureur : une table annuelle lisse masque un risque concentré sur <b>décembre-février</b> ; tarification et provisions gagnent à être saisonnalisées.`]) + `</div>`);
  const S = A.prof, days = Array.from({length:365}, (_, i) => i + 1);
  plot("a-prof", ["1970","1995","2025"].map((y, i) => ({x:days, y:S[y], type:"scatter", mode:"lines", line:{color:["#c9c4bc","#7d828b",C.accent][i], width:2.2}, hovertemplate:`${y}, jour %{x} : ×%{y:.3f}<extra></extra>`})),
    {xaxis:{tickvals:[1,32,60,91,121,152,182,213,244,274,305,335], ticktext:MO}, yaxis:{tickformat:".2f"}, hovermode:"x unified", shapes:[{type:"line", x0:1, x1:365, y0:1, y1:1, line:{color:"#cfcac2", dash:"dot", width:1}}]});
  plot("a-amp", [{x:A.amp_dec.dec.map(String), y:A.amp_dec.v, type:"bar", marker:{color:A.amp_dec.dec.map(d => d >= 1990 ? C.accent : "#c9c4bc")}, text:A.amp_dec.v.map(v => "×" + nf(v, 2)),
    textposition:"outside", cliponaxis:false, hovertemplate:"Années %{x} : ×%{y:.2f}<extra></extra>"}], {yaxis:{range:[1, 1.7], tickformat:".1f"}, bargap:.3});
  plot("a-heat", [{type:"heatmap", z:A.heat.z, x:MO, y:A.heat.an, colorscale:[[0,"#2a78d6"],[.5,"#f6f5f2"],[1,"#b42318"]], zmid:1, zmin:.8, zmax:1.3,
    colorbar:{thickness:10, len:.8, tickformat:".1f", title:{text:"× moyenne", font:{size:10}}}, hovertemplate:"%{y}, %{x} : ×%{z:.2f}<extra></extra>"}], {yaxis:{autorange:"reversed", dtick:10}, margin:{l:44,r:10,t:6,b:30}});
  rose("a-mois", RONDS.f, {nom:"facteur mensuel", fmt:v => "× " + nf(v, 2), ref:1, refLab:"moyenne de l'année", accent:C.hiver, zero:true});
  if (RONDS.dw.length) rose("a-jour", RONDS.dw, {labels:RONDS.JR, nom:"facteur du jour", fmt:v => "× " + nf(v, 3), ref:1, refLab:"moyenne", accent:C.accent, zero:true});
};

