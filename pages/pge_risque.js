// valeurs externes (config/references.yaml, règle G8)
const RF = Object.fromEntries(Object.entries(D.refs || {}).map(([k, v]) => [k, v.valeur]));
// ================================================================ GESTION DES RISQUES : simulateur Monte-Carlo
RENDER.risque = () => {
  const Mp = D.M;
  app("risque", head("risque", "Simulateur de risque de mortalité : du choc au capital", "Décrivez un portefeuille, l'outil simule 20 000 années et calcule le capital, l'effet de la réassurance et de la prévention."));
  if (!ok("M")){ app("risque", `<div id="m-x"></div>`); miss("m-x", "Nécessite le fichier des décès et le modèle des chocs."); return; }
  const deps = Object.keys(Mp.smr || {}).sort((a, b) => (Mp.noms[a] || a).localeCompare(Mp.noms[b] || b));
  const opt = (arr, sel) => arr.map(([v, l]) => `<option value="${v}" ${v == sel ? "selected" : ""}>${l}</option>`).join("");
  const rng = (id, min, max, step, val, fmt) => `<div class="rg"><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><output id="${id}-o"></output></div>`;
  app("risque", `<div class="simw"><div class="card ctl rv noprint">
      <div class="sec">Portefeuille</div>
      <div class="f"><label>Profil d'assurés</label><select id="s-prof">${opt([["pop","Population française, tous âges"],["prev","Prévoyance collective, 25-64 ans"],["empr","Assurance emprunteur, 30-69 ans"],["sen","Obsèques et seniors, 60 ans et plus"]], "prev")}</select></div>
      <div class="f"><label>Mortalité de base</label><select id="s-base">${opt([["pop","Population générale (2015-2019)"]].concat(D.M && D.M.q_tab ? [["tab","Tables réglementaires TH/TF 00-02"]] : []), "pop")}</select></div>
      <div class="f"><label>Nombre d'assurés</label><select id="s-n">${opt([[10000,"10 000"],[50000,"50 000"],[100000,"100 000"],[500000,"500 000"],[1000000,"1 million"],[5000000,"5 millions"]], 500000)}</select></div>
      <div class="f"><label>Capital décès moyen</label><select id="s-cap">${opt([[10000,"10 000 €"],[30000,"30 000 €"],[50000,"50 000 €"],[100000,"100 000 €"],[200000,"200 000 €"]], 50000)}</select></div>
      <div class="f"><label>Implantation</label><select id="s-dep" disabled><option value="">France entière</option></select>
        <div class="hint">Pas de modulation par département. Les SMR départementaux sont calculés par département de <b>décès</b> et reflètent en partie l'implantation des hôpitaux ${D.G && D.G.ind && D.G.ind.smr ? `(Territoire de Belfort ${nf(D.G.ind.smr["90"], 0)}, Yvelines ${nf(D.G.ind.smr["78"], 0)})` : ""} : ils ne mesurent pas le risque des habitants d'un territoire.</div></div>
      <div class="sec">Scénario</div>
      <div class="f"><label>Fréquence des chocs (climat, épidémies)</label>${rng("s-clim", 1, 2, .25, 1)}<div class="hint">× 1 : fréquence observée depuis 1968 ; × 1,5 : un choc sur deux de plus.</div></div>
      <div class="f"><label>Prévention (alerte canicule, vaccination)</label>${rng("s-prev", 0, 50, 10, 0)}<div class="hint">Réduction de la sévérité des chocs. ${D.H && D.H.temp && D.H.temp.reduc ? `Depuis 2004, l'effet d'un degré de chaleur a baissé d'environ ${nf(D.H.temp.reduc, 0)} % (Plan canicule, climatisation, soins).` : ""}</div></div>
      <div class="sec">Réassurance</div>
      <div class="f"><label>Traité</label><select id="s-re">${opt([["none","Aucune"],["qp20","Quote-part 20 %"],["qp50","Quote-part 50 %"],["sl1","Stop-loss : priorité 110 %, portée 40 %"],["sl2","Stop-loss : priorité 120 %, portée 100 %"]], "none")}</select>
        <div class="hint">Chargement du réassureur : ${nf(RF.chargement_reassureur)} % de la prime pure (hypothèse) ; coût du capital : ${nf(RF.cout_capital)} % (marge de risque Solvabilité II).</div></div>
      <button class="btn pri runb" id="s-run"><svg class="ic" viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z" fill="currentColor"/></svg>Lancer la simulation</button>
      <div class="runst" id="s-state"></div>
      <div id="s-verdict"></div>
    </div>
    <div>
      <div class="kp" id="s-kpi"></div>
      <div class="g g2">${card("s-hist", "Distribution de la charge annuelle des sinistres décès", "20 000 années simulées ; traits : moyenne et VaR à 99,5 %", "ch")}
        ${card("s-ret", "Courbe de période de retour", "Charge annuelle atteinte ou dépassée une fois tous les T ans", "ch")}</div>
      <div class="g g2 mt">${card("s-cap-c", "Capital requis : modèle interne et formule standard", "M€ ; formule standard = mortalité (+15 %) et catastrophe (+0,15 pt), corrélation 0,25", "ch")}
        <div class="card rv"><h3>Tests de résistance : et si l'histoire se répétait ?</h3><p class="s">Chocs historiques rejoués sur votre portefeuille (en plus de la sinistralité attendue)</p><div id="s-stress"></div></div></div>
      <div class="mt" id="s-ins"></div>
    </div></div>`);
  // ---- moteur
  const ages = Mp.ages, q = Mp.q, pop = Mp.pop, v = Mp.v, g = Mp.gpd, m100k = Mp.m100k;
  const PROF = {pop:[0, 95], prev:[25, 60], empr:[30, 65], sen:[60, 95]};
  function rand(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const NS = 20000;
  function simulate(P){
    const [a0, a1] = PROF[P.prof], idx = ages.map((a, i) => a >= a0 && a <= a1 ? i : -1).filter(i => i >= 0);
    const wt = idx.reduce((s_, i) => s_ + pop[i], 0), smr = 1;  // v4 : SMR par département de décès non appliqués à un portefeuille (effet hôpital)
    let B = 0, V = 0; const qb = P.base === "tab" && Mp.q_tab ? Mp.q_tab : q;
    idx.forEach(i => { const n = P.n * pop[i] / wt; B += n * qb[i] * smr; V += n * qb[i] * smr * v[i]; });
    const U = rand(20261204), gauss = () => { let u = 0, w = 0; while (!u) u = U(); while (!w) w = U(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * w); };
    const pois = lam => { if (lam > 40) return Math.max(0, Math.round(lam + Math.sqrt(lam) * gauss())); let k = 0, p_ = 1, L_ = Math.exp(-lam); do { k++; p_ *= U(); } while (p_ > L_); return k - 1; };
    const L = new Float64Array(NS), lam = g.lam * P.clim, red = 1 - P.prev / 100;
    for (let s_ = 0; s_ < NS; s_++){
      let X = 0; const k = pois(lam);
      for (let j = 0; j < k; j++){ const u = U(); X += g.u + g.sigma / g.xi * (Math.pow(1 - u, -g.xi) - 1); }
      const r = X * red / m100k;                        // surmortalité relative de la population
      L[s_] = pois(B + r * V) * P.cap;                  // décès du portefeuille × capital
    }
    const sorted = Float64Array.from(L).sort(), mean = L.reduce((a, b) => a + b, 0) / NS, q_ = p => sorted[Math.min(NS - 1, Math.floor(p * NS))];
    // réassurance
    const exp_ = B * P.cap;
    const ced = x => P.re === "qp20" ? .2 * x : P.re === "qp50" ? .5 * x : P.re === "sl1" ? Math.min(Math.max(x - 1.1 * exp_, 0), .4 * exp_) : P.re === "sl2" ? Math.min(Math.max(x - 1.2 * exp_, 0), 1.0 * exp_) : 0;
    const C = Float64Array.from(L, ced), Ln = Float64Array.from(L, (x, i) => x - C[i]), cm = C.reduce((a, b) => a + b, 0) / NS;
    const sn = Float64Array.from(Ln).sort(), mn = Ln.reduce((a, b) => a + b, 0) / NS;
    const var995 = q_(.995), varN = sn[Math.floor(.995 * NS)];
    const nTot = P.n, sf_m = RF.choc_mortalite / 100 * exp_, sf_c = RF.choc_cat_vie / 100 * nTot * P.cap, sf = Math.sqrt(sf_m ** 2 + sf_c ** 2 + 2 * RF.corr_mortalite_cat * sf_m * sf_c);
    return {B, V, L, sorted, mean, var995, tvar:sorted.slice(Math.floor(.995 * NS)).reduce((a, b) => a + b, 0) / (NS - Math.floor(.995 * NS)),
      scr:var995 - mean, scrN:varN - mn, cm, marge:RF.chargement_reassureur / 100 * cm, sf_m, sf_c, sf, q_, exp_};
  }
  const M_ = x => nf(x / 1e6, x < 1e7 ? 2 : 1) + " M€";
  function run(){
    const P = {base:$("#s-base").value, prof:$("#s-prof").value, n:+$("#s-n").value, cap:+$("#s-cap").value, dep:$("#s-dep").value, clim:+$("#s-clim").value, prev:+$("#s-prev").value, re:$("#s-re").value};
    labels(); const tt = performance.now();
    const S = simulate(P);
    $("#s-kpi").innerHTML = [[nf(S.B, 0), "décès attendus par an dans le portefeuille"], [M_(S.mean), "charge annuelle moyenne (sinistres décès)"],
      [M_(S.var995), "VaR à 99,5 % : la pire année sur 200", 1], [M_(S.scr), `capital du modèle interne (formule standard : ${M_(S.sf)})`]]
      .map(([a, b, c]) => `<div class="kpi ${c ? "ac" : ""}"><b>${a}</b><span>${b}</span></div>`).join("");
    // histogramme
    const lo = S.sorted[Math.floor(.0005 * NS)], hi = S.q_(.999), nb = 60, w = (hi - lo) / nb, h = new Array(nb).fill(0);
    S.L.forEach(x => { const k = Math.min(nb - 1, Math.max(0, Math.floor((x - lo) / w))); h[k]++; });
    Plotly.react("s-hist", [{x:h.map((_, k) => (lo + (k + .5) * w) / 1e6), y:h.map(c => c / NS), type:"bar", marker:{color:h.map((_, k) => lo + k * w >= S.var995 ? C.accent : "#c9c4bc")},
      hovertemplate:"%{x:.2f} M€ : %{y:.2%}<extra></extra>"}], LAY({bargap:.04, margin:{l:50,r:12,t:24,b:40}, xaxis:{title:T_("charge annuelle (M€)")}, yaxis:{tickformat:".1%"},
      shapes:[{type:"line", x0:S.mean / 1e6, x1:S.mean / 1e6, yref:"paper", y0:0, y1:1, line:{color:C.ink, dash:"dot"}}, {type:"line", x0:S.var995 / 1e6, x1:S.var995 / 1e6, yref:"paper", y0:0, y1:1, line:{color:C.accent, width:2}}],
      annotations:[{x:S.mean / 1e6, y:1, yref:"paper", text:"moyenne", showarrow:false, yanchor:"bottom", font:{size:10.5}}, {x:S.var995 / 1e6, y:1, yref:"paper", text:"VaR 99,5 %", showarrow:false, yanchor:"bottom", font:{size:10.5, color:C.accent}}]}), CFG);
    const T = [2, 5, 10, 20, 50, 100, 200, 500, 1000];
    Plotly.react("s-ret", [{x:T, y:T.map(t => S.q_(1 - 1 / t) / 1e6), type:"scatter", mode:"lines+markers", line:{color:C.accent, width:2.4}, marker:{size:6},
      hovertemplate:"1 année sur %{x} : %{y:.2f} M€<extra></extra>"}], LAY({xaxis:{type:"log", title:T_("période de retour (années, échelle log)"), tickvals:T},
      yaxis:{title:T_("charge annuelle (M€)")}, shapes:[{type:"line", x0:200, x1:200, yref:"paper", y0:0, y1:1, line:{color:C.muted, dash:"dot"}}]}), CFG);
    Plotly.react("s-cap-c", [{x:["Formule<br>standard", "Modèle interne<br>brut", "Modèle interne<br>net de réassurance"], y:[S.sf, S.scr, S.scrN].map(x => x / 1e6), type:"bar",
      marker:{color:["#9a958d", C.accent, "#1f5f6b"]}, text:[S.sf, S.scr, S.scrN].map(M_), textposition:"outside", cliponaxis:false, hovertemplate:"%{x} : %{y:.2f} M€<extra></extra>"}],
      LAY({yaxis:{title:T_("M€"), range:[0, Math.max(S.sf, S.scr) / 1e6 * 1.22]}, xaxis:{tickangle:0}, bargap:.35, margin:{l:46,r:10,t:16,b:50}}), CFG);
    $("#s-stress").innerHTML = `<table class="t"><thead><tr><th>Choc rejoué</th><th class="r">Décès en plus</th><th class="r">Coût</th><th class="r">vs capital standard</th></tr></thead><tbody>${Mp.evs.map(e => {
      const d = e.x * (1 - P.prev / 100) / m100k * (e.plat ? S.B : S.V) /* 1918 : tous les âges touchés */, c = d * P.cap, pc = 100 * c / S.sf;
      return `<tr><td><i class="chip" style="background:${C[e.typ] || C.autre}"></i>${e.lab}</td><td class="r">${nf(d, 0)}</td><td class="r" style="white-space:nowrap">${M_(c)}</td><td class="r" style="color:${pc > 100 ? C.bad : "inherit"};font-weight:${pc > 100 ? 700 : 400}">${nf(pc, 0)} %</td></tr>`; }).join("")}</tbody></table>`;
    // verdict réassurance : économie de capital × 6 % contre marge du réassureur
    const gain = RF.cout_capital / 100 * (S.scr - S.scrN), cost = S.marge;
    $("#s-verdict").innerHTML = P.re === "none" ? `<div class="verdict mid">${icon("info")}<div>Choisissez un traité pour mesurer s'il est rentable : l'économie de capital (au coût de 6 %) est comparée à la marge du réassureur.</div></div>`
      : `<div class="verdict ${gain > cost ? "good" : "bad"}">${icon(gain > cost ? "check" : "warn")}<div><b>${gain > cost ? "Réassurance rentable" : "Réassurance coûteuse"}</b> : elle libère ${M_(S.scr - S.scrN)} de capital, soit ${M_(gain)} par an au coût du capital, pour une marge versée de ${M_(cost)} par an.</div></div>`;
    const prof = $("#s-prof").selectedOptions[0].text, ratio = S.scr / S.sf;
    $("#s-ins").innerHTML = ins([
      `[[info]]Votre portefeuille compte ${nf(P.n)} assurés (${prof.toLowerCase()}), capital moyen ${nf(P.cap)} € ; ${nf(S.B, 0)} décès attendus par an, soit ${M_(S.mean)} de sinistres en moyenne.`,
      `[[regle]]${P.base === "tab" ? "Mortalité de base : tables réglementaires TH/TF 00-02, comme un tarif décès prudent ; la population générale meurt nettement moins (page Tables réglementaires), ce qui gonfle la charge attendue et le choc de mortalité." : "Mortalité de base : population générale 2015-2019. Un tarif réglementaire partirait de TH/TF 00-02 (choix ci-dessus) ; un portefeuille réel, de sa propre table d'expérience."}`,
      `[[${ratio < 1 ? "baisse" : "hausse"}]]Le modèle interne demande ${M_(S.scr)}, soit ${nf(100 * ratio, 0)} % de la formule standard (${M_(S.sf)}, dont ${M_(S.sf_c)} pour le choc catastrophe). ${ratio < 1 ? "Calibrée sur les chocs français depuis 1968, sans pandémie de type 1918, la sinistralité extrême paraît moins lourde que le choc réglementaire : voir la grippe de 1918 dans les tests de résistance." : "Le portefeuille est plus exposé que ce que suppose la formule standard."} Ce « modèle interne » est calibré sur la population générale (pas sur des assurés), sur 58 ans d'historique, sans risque de tendance ni incertitude sur ses paramètres ; il n'a pas valeur de modèle interne au sens de Solvabilité II et ne montre pas que la formule standard est surdimensionnée.`,
      `[[alerte]]${P.prof === "sen" ? "Un portefeuille âgé concentre le risque de choc : les 85 ans et plus subissent " + nf(Mp.vgrp["85+"], 2) + " fois la surmortalité moyenne pendant un choc." : "Les assurés de moins de 65 ans ne subissent que " + nf(Mp.vgrp["0-64"], 2) + " fois la surmortalité moyenne d'un choc : le risque principal est ici la volatilité, pas la catastrophe."}`,
      `[[regle]]Rejouer le Covid 2020-2022 coûterait ${M_(Mp.evs[0].x * (1 - P.prev / 100) / m100k * S.V * P.cap)} au portefeuille, à comparer au capital standard de ${M_(S.sf)}.`,
      P.prev > 0 && `[[baisse]]Réduire de ${P.prev} % la sévérité des chocs diminue la VaR à 99,5 % ; c'est le levier « Plan canicule » appliqué au bilan de l'assureur.`,
      `[[assur]]${P.re === "none" ? "Testez un stop-loss : il coupe la queue de distribution, là où se calcule le capital, pour un coût faible si la priorité est élevée." : (gain > cost ? "le traité choisi crée de la valeur : il libère plus de capital qu'il ne coûte." : "le traité choisi coûte plus que le capital qu'il libère ; préférez une priorité plus haute ou un stop-loss à une quote-part.")}`]);
  }
  plot("s-hist", [{x:[0], y:[0], type:"bar"}], {}, {static:true}); plot("s-ret", [{x:[1], y:[0], type:"scatter"}], {}, {static:true}); plot("s-cap-c", [{x:["a"], y:[0], type:"bar"}], {}, {static:true});
  function labels(){ const c = +$("#s-clim").value, p = +$("#s-prev").value; $("#s-clim-o").textContent = "× " + nf(c, 2); $("#s-prev-o").textContent = p ? "−" + p + " %" : "0 %"; }
  const outs = () => ["#s-kpi", "#s-verdict", "#s-ins"].concat(["s-hist","s-ret","s-cap-c"].map(i => "#" + i), ["#s-stress"]).map(q => $(q)).filter(Boolean);
  const go_ = () => { const b = $("#s-run"); b.disabled = true; b.classList.remove("dirty"); b.lastChild.textContent = "Calcul en cours…"; $("#s-state").textContent = "Simulation de 20 000 années…";
    setTimeout(() => { const t = performance.now(); run(); const ms = performance.now() - t; outs().forEach(e => e.classList.remove("stale"));
      b.disabled = false; b.lastChild.textContent = "Relancer la simulation"; $("#s-state").textContent = `Résultats à jour · 20 000 années simulées en ${nf(ms/1000, 1)} s`; }, 40); };
  ["s-base","s-prof","s-n","s-cap","s-dep","s-clim","s-prev","s-re"].forEach(id => $("#" + id).addEventListener("input", () => { labels(); $("#s-run").classList.add("dirty"); $("#s-run").lastChild.textContent = "Lancer la simulation";
    $("#s-state").textContent = "Paramètres modifiés : cliquez pour recalculer"; outs().forEach(e => e.classList.add("stale")); }));
  $("#s-run").onclick = go_;
  run(); $("#s-state").textContent = "Paramètres par défaut · réglez puis lancez la simulation";
};

