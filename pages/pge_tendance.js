// ================================================================ T. PLUS DE DÉCÈS, MOINS DE RISQUE
// Veille : l'année en cours jusqu'à la dernière date publiée (fichier des personnes décédées, provisoire)
const moisFR = s => { const [a, m] = s.split("-"); return ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."][+m - 1] + " " + a; };
const dateFR = s => { const [a, m, j] = s.split("-"); return `${+j} ${["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"][+m - 1]} ${a}`; };
function veilleCarte(){
  const V = D.V; if (!V || !V.dispo) return "";
  const sens = V.exces >= 0 ? "au-dessus" : "en dessous";
  return `<div class="card rv mt veille"><div class="vh"><div><span class="vlive" aria-hidden="true"></span><h3>${V.an} à ce jour : ${sgn(V.pct, 1)} % de décès par rapport à l'attendu</h3>
    <p class="s">Décès par semaine jusqu'au ${dateFR(V.dernier)} (dernière publication de l'Insee, provisoire). Les ${nf(V.delai)} derniers jours, pas encore complets, sont en pointillé et hors des totaux.</p></div>
    <div class="vk"><div><b>${nf(V.deces)}</b><span>décès du 1er janvier au ${dateFR(V.conso)}</span></div>
      <div><b>${sgn(V.exces)}</b><span>par rapport à l'attendu (${sgn(V.pct, 1)} %), soit ${sgn(V.ex100k, 1)} pour 100 000 habitants</span></div>
      <div><b>${sgn(V.var_prec, 1)} %</b><span>par rapport à la même période de ${V.an - 1}</span></div></div></div>
    <div id="t-veille" class="ch"></div><div id="t-vmois" class="vmois"></div></div>`;
}
function veilleDessin(){
  const V = D.V; if (!V || !V.dispo || !$("#t-veille")) return;
  const S = V.sem, c = S.conso, last = c.lastIndexOf(true);
  const ok_ = (a, f) => a.map((v, i) => f(i) ? v : null);
  plot("t-veille", [
    {x:V.ctx.t.concat(S.t), y:V.ctx.att.concat(S.att), type:"scatter", mode:"lines", name:"Attendu", line:{color:C.muted, width:1.6, dash:"dot"}, hovertemplate:"Attendu : %{y:,.0f}<extra></extra>"},
    {x:V.ctx.t, y:V.ctx.obs, type:"scatter", mode:"lines", name:`${V.an - 1} (définitif)`, line:{color:C.ink2, width:1.6}, hovertemplate:"%{x|%d/%m/%Y} : %{y:,.0f}<extra></extra>"},
    {x:S.t, y:ok_(S.obs, i => c[i]), type:"scatter", mode:"lines", name:`${V.an} (provisoire)`, line:{color:C.accent, width:2.6}, hovertemplate:"%{x|%d/%m/%Y} : %{y:,.0f}<extra></extra>"},
    {x:S.t, y:ok_(S.obs, i => i >= last), type:"scatter", mode:"lines", name:"À consolider", line:{color:C.accent, width:2, dash:"dot"}, hovertemplate:"%{x|%d/%m/%Y} : %{y:,.0f} (incomplet)<extra></extra>"}],
    {yaxis:{tickformat:",.0f", title:"décès par semaine"}, legend:{orientation:"h", y:1.12}, margin:{l:56, r:12, t:30, b:36}});
  const M = V.mois, mx = Math.max(...M.pct.map(Math.abs)) || 1;
  $("#t-vmois").innerHTML = M.m.map((m, i) => `<div class="vm ${M.pct[i] >= 0 ? "up" : "dn"}" title="${moisFR(m)} : ${nf(M.obs[i])} décès, attendu ${nf(M.att[i])}">
    <i style="--h:${(Math.abs(M.pct[i]) / mx * 100).toFixed(0)}%"></i><b>${sgn(M.pct[i], 0)} %</b><span>${moisFR(m)}</span></div>`).join("");
}
RENDER.tendance = () => {
  app("tendance", head("tendance", "Plus de décès, mais un risque individuel en baisse", "D'où vient la hausse des décès : taille de la population, vieillissement, ou risque ?"));
  if (!ok("T")){ app("tendance", `<div id="t-x"></div>`); miss("t-x", "Nécessite les résultats du projet (tendance) : relancer scripts/preparer_donnees.py."); return; }
  const T = D.T, k = T.k, d = T.decomp, R = T.rythme || [];
  const ralentit = R.length > 1 && R[R.length - 1].v < Math.max(...R.map(x => x.v));
  const autres = (T.sens_per || []).filter(x => !(x.debut === T.an0 && x.fin === T.an1)).sort((a, b) => (b.fin - a.fin) || (a.debut - b.debut));
  app("tendance", kpis([["+" + nf(k.hausse_deces, 0) + " %", `de décès entre ${T.an0} et ${T.an1} (${nf(d.d0)} → ${nf(d.d25)})`, 1], [nf(k.baisse_risque, 0) + " %", "de risque individuel (taux standardisé, structure 2025)"],
    ["+" + nf(d.structure), "décès dus au seul vieillissement"], [nf(d.risque), "décès « évités » par la baisse du risque"]], KN.tendance) +
    `<div class="mt">${card("t-idx", "Les décès montent, le risque baisse", `Base 100 en ${T.an0} : nombre de décès et taux à âge égal (structure par âge et sexe de 2025) ; 1997 exclu (fichier incomplet)`, "ch lg", legend([[C.chaleur,"Nombre de décès"],[C.accent,"Risque à âge égal"]]))}</div>
    <div class="g g2 mt">${card("t-casc", "D'où viennent les " + nf(d.var) + " décès supplémentaires ?", `Décomposition exacte de Das Gupta, ${T.an0} → ${T.an1}, France métropolitaine` + " (classes d'âge de cinq ans, par sexe)")}
    ${card("t-ry", ralentit ? "La baisse du risque ralentit" : "La baisse du risque se poursuit", "Baisse moyenne par an du taux standardisé, par période (%)", "ch")}</div><div class="mt">` +
    ins([`Les décès augmentent de <b>+${nf(k.hausse_deces, 0)} %</b> depuis ${T.an0}, mais à structure par âge égale le taux de mortalité <b>baisse de ${nf(-k.baisse_risque, 0)} %</b> (${nf(k.std0, 1)} → ${nf(k.std25, 1)} ‰). ${T.an0} est la première année où l'on connaît les décès et la population par âge.`,
      `[[hausse]]L'arrivée des générations nombreuses aux grands âges ajoute <b>${nf(d.structure)}</b> décès ; la croissance de la population en ajoute <b>${nf(d.taille)}</b> ; la baisse du risque en retire <b>${nf(-d.risque)}</b>.`,
      autres.length && `[[info]]<b>Le résultat est robuste.</b> Autre période de départ ou de fin, autre découpage des âges, autre population de référence : le sens ne change jamais (${autres.map(x => `${x.debut === T.an0 ? `${x.debut}-${x.fin}` : x.fin === T.an1 ? `depuis ${x.debut}` : `${x.debut}-${x.fin}`} : ${sgn(x.risque, 0)} % de risque`).join(" ; ")}). Détail en méthodologie.`,
      k.amelio_an && `[[regle]]<b>Le revers : le risque de longévité.</b> À âge égal, le risque de décès baisse d'environ ${nf(k.amelio_an, 1)} % par an depuis ${T.an0}${ralentit ? `, mais de ${nf(k.amelio_recent, 1)} % seulement depuis ${k.recent_de}` : ""}. Pour un assureur qui verse des rentes à vie, chaque année gagnée se paie. Solvabilité II teste ce risque par une baisse permanente de ${nf(k.choc_long, 0)} % des taux de mortalité (art. 138) : c'est à peu près ${nf(k.ans_choc_long, 0)} ans de la baisse moyenne observée${ralentit ? `, ${nf(k.ans_choc_long_recent, 0)} ans au rythme récent. La période retenue pour projeter la tendance change donc nettement le risque de longévité : c'est un choix à justifier dans l'ORSA` : ""}.`,
      `Pour l'assureur : un nombre de sinistres en hausse ne signifie pas un risque en hausse. On tarife et on provisionne en <b>taux par âge</b>, jamais en nombre de décès.`]) + `</div>`);
  const base = [0, d.d0, d.d0 + d.taille, d.d0 + d.taille + d.structure, 0];
  const val = [d.d0, d.taille, d.structure, d.risque, d.d25];
  const lab = [`Décès ${T.an0}`, "Taille de la population", "Vieillissement", "Baisse du risque", `Décès ${T.an1}`];
  plot("t-casc", [{type:"bar", x:lab, y:val.map(Math.abs), base:val.map((v, i) => i === 0 || i === 4 ? 0 : (v < 0 ? base[i] + v : base[i])),
    marker:{color:[C.muted, "#9a958d", C.chaleur, C.hiver, C.ink2]}, text:val.map((v, i) => (i === 0 || i === 4 ? "" : (v > 0 ? "+" : "")) + nf(v)),
    textposition:"outside", cliponaxis:false, hovertemplate:"%{x} : %{text}<extra></extra>"}],
    {yaxis:{range:[Math.min(d.d0, d.d25) * 0.85, (d.d0 + d.taille + d.structure) * 1.05], title:T_("décès")}, bargap:.35, margin:{l:60,r:10,t:10,b:40}});
  const X = T.indice;
  if (X) plot("t-idx", [
    {x:X.an, y:X.deces, type:"scatter", mode:"lines", line:{color:C.chaleur, width:2.4}, name:"Nombre de décès", hovertemplate:"%{x} : %{y:.0f}<extra>décès</extra>"},
    {x:X.an, y:X.risque, type:"scatter", mode:"lines", line:{color:C.accent, width:2.4}, name:"Risque à âge égal", hovertemplate:"%{x} : %{y:.0f}<extra>risque</extra>"}],
    {yaxis:{title:T_("base 100 en ") + T.an0}, showlegend:false, hovermode:"x unified",
     shapes:[{type:"line", xref:"paper", x0:0, x1:1, y0:100, y1:100, line:{color:"#cfcac2", dash:"dot", width:1}}],
     annotations:[{x:X.an[X.an.length - 1], y:X.deces[X.deces.length - 1], text:sgn(X.deces[X.deces.length - 1] - 100, 0) + " %", showarrow:false, xanchor:"left", xshift:6, font:{color:C.chaleur, size:12}},
                  {x:X.an[X.an.length - 1], y:X.risque[X.risque.length - 1], text:sgn(X.risque[X.risque.length - 1] - 100, 0) + " %", showarrow:false, xanchor:"left", xshift:6, font:{color:C.accent, size:12}}],
     margin:{l:56, r:48, t:10, b:36}});
  else miss("t-idx");
  if (R.length) plot("t-ry", [{type:"bar", x:R.map(x => `${x.de}-${x.a}`), y:R.map(x => x.v), width:.55,
    marker:{color:R.map((x, i) => i === R.length - 1 ? C.accent : C.muted)}, text:R.map(x => nf(x.v, 1) + " %"), textposition:"outside", cliponaxis:false,
    hovertemplate:"%{x} : le risque baisse de %{y:.2f} % par an<extra></extra>"}],
    {yaxis:{title:T_("% par an"), rangemode:"tozero"}, showlegend:false, bargap:.3, margin:{l:48, r:10, t:20, b:40}});
};

