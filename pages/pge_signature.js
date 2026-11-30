// ================================================================ C. SIGNATURE
const PAL = ["#2a78d6","#eb6834","#1baf7a","#6250d6","#c98500","#0e7490"];
RENDER.signature = () => {
  const Cc = D.C;
  app("signature", head("signature", "La forme d'un choc trahit sa cause", "Typologie automatique des épisodes par mélange gaussien, sans lui donner la cause."));
  if (!ok("C")){ app("signature", `<div id="c-x"></div>`); miss("c-x"); return; }
  const big = [...Cc.prof].sort((a, b) => b.total - a.total)[0];
  app("signature", kpis([[Cc.k, "familles de chocs trouvées par le modèle (critère BIC)", 1], [nf(Cc.purete, 0) + " %", "d'accord avec les causes connues"], [nf(M.n_ep), "épisodes classés"], [big.n, `épisodes dans le groupe le plus lourd`]], KN.signature) +
    `<div class="g g21">${card("c-sc", "Carte des signatures", "Chaque bulle est un épisode ; couleur = groupe trouvé par le modèle ; taille = décès en excès", "ch lg", `<div id="c-leg"></div>`)}
    <div class="card rv"><h3>Profil des groupes</h3><p class="s">Valeurs médianes ; chaque axe est rapporté au groupe le plus élevé. Survolez une forme pour les valeurs</p><div id="c-tab"></div><div id="c-bic" class="ch sm" style="height:180px"></div></div></div>
    <div class="mt">${card("c-kp", "Intensité du pic, par type de choc", "Répartition lissée : % de décès au-dessus de l'attendu au plus fort de l'épisode", "ch", `<div class="cleg"></div>`)}</div><div class="mt">` +
    ins([`Le modèle trouve de lui-même <b>${Cc.k} familles</b> de chocs (critère BIC). Elles recoupent à <b>${nf(Cc.purete, 0)} %</b> les causes connues (hiver, chaleur, Covid) alors que le modèle ne les connaît pas : la durée, le pic et la saison suffisent à reconnaître un choc.`,
      `Les chocs d'été sont <b>brefs et pointus</b> ; ceux d'hiver <b>longs et étalés</b>. La réponse n'est pas la même : alerte et rafraîchissement d'un côté, capacité hospitalière de l'autre.`,
      `Pour l'assureur : un choc reconnu dès ses premiers jours permet d'en anticiper la durée, donc la charge finale à provisionner.`]) + `</div>` +
    annexe(card("c-kd", "Durée des épisodes, par type de choc", "Répartition lissée (estimation par noyau) ; jours, échelle logarithmique", "ch", `<div class="cleg"></div>`)));
  const mx = Math.max(...Cc.pts.map(p => p.ex));
  $("#c-leg").innerHTML = legend(Cc.prof.map(p => [PAL[p.c], p.nom]));
  plot("c-sc", Cc.prof.map(p => { const pts = Cc.pts.filter(q => q.c === p.c);
    return {x:pts.map(q => q.d), y:pts.map(q => q.pic), text:pts.map(q => q.lab), customdata:pts.map(q => [q.ex, Math.round(q.p*100)]), type:"scatter", mode:"markers",
      marker:{color:PAL[p.c], size:pts.map(q => 6 + 30*Math.sqrt(q.ex/mx)), opacity:.82, line:{color:"#fff", width:1}},
      hovertemplate:"<b>%{text}</b><br>%{x} jours · pic +%{y:.0f} %<br>%{customdata[0]:,.0f} décès · appartenance %{customdata[1]} %<extra>" + p.nom + "</extra>"}; }),
    {xaxis:{type:"log", title:T_("durée (jours, échelle log)"), tickvals:[5,10,20,50,100]}, yaxis:{title:T_("pic : % au-dessus de l'attendu")}});
  radar("c-tab", [{t:"Durée", f:v => nf(v, 0) + " j"}, {t:"Pic", f:v => "+" + nf(v, 0) + " %"}, {t:"Excès", f:v => nf(v) + " décès"}, {t:"Part d'été", f:v => nf(v, 0) + " %"}],
    Cc.prof.map(p => ({nom:p.nom, c:PAL[p.c], n:p.n, v:[p.duree, p.pic, p.exces, p.ete]})));
  { const ty = ["hiver","chaleur","autre","covid"].filter(t => EPS.filter(e => e.typ === t).length >= 4);
    $$("#p-signature .cleg").forEach(x => x.innerHTML = legend(ty.map(t => [C[t], TYP[t]])));
    const dens = (f, lo, hi, tx) => ty.map(t => { const k = kde(EPS.filter(e => e.typ === t).map(f), 140, lo, hi);
      return {x:tx ? k.x.map(tx) : k.x, y:k.y, type:"scatter", mode:"lines", fill:"tozeroy", fillcolor:rgba(C[t], .32), line:{color:C[t], width:2, shape:"spline"}, hovertemplate:`${TYP[t]} · %{x:.0f} : densité %{y:.3f}<extra></extra>`}; });
    plot("c-kp", dens(e => e.pic, 0, 70), {xaxis:{title:T_("pic : % au-dessus de l'attendu"), ticksuffix:" %"}, yaxis:{title:T_("densité"), showticklabels:false}});
    plot("c-kd", dens(e => Math.log10(e.duree), .5, 2.3, x => 10**x), {xaxis:{type:"log", title:T_("durée (jours)"), tickvals:[5,10,20,50,100]}, yaxis:{title:T_("densité"), showticklabels:false}}); }
  const kb = Object.keys(Cc.bic);
  plot("c-bic", [{x:kb.map(k => k + " groupes"), y:kb.map(k => Cc.bic[k]), type:"bar", marker:{color:kb.map(k => +k === Cc.k ? C.accent : "#d9d5ce")}, hovertemplate:"%{x} : BIC %{y:,.0f}<extra></extra>"}],
    {yaxis:{title:T_("BIC (plus bas = mieux)"), tickformat:",.0f", range:[Math.min(...Object.values(Cc.bic))*.97, Math.max(...Object.values(Cc.bic))*1.01]}, margin:{l:56,r:8,t:6,b:26}});
};

