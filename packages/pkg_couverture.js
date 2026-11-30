// ================================================================ COUVERTURE (écran d'ouverture)
// Inspiration : la couverture de « The World of Peaches » (Gus Bavia, Power BI World Champion 2026) :
// photo plein écran, titre révélé par un flou, puis le pouls réel de la France qui se trace et les chocs qui s'allument.
function splashInit(){
  const sp = $("#splash"), ph = PHOTOS.ouverture;
  if (ph){ sp.querySelector(".cv-photo").style.setProperty("--photo", `url('${ph.src}')`); $("#cv-credit").textContent = `Photo : ${ph.auteur}, ${ph.licence}`; }

  // le pouls : rapport observé / attendu, semaine par semaine, 1968-2025
  const W = D.B && D.B.weekly;
  if (W){
    const r = W.obs.map((o, i) => o / W.att[i]), n = r.length, lo = .85, hi = 1.75, H = 100;
    const X = i => (1000 * i / (n - 1)).toFixed(1), Y = v => (H - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * H).toFixed(1);
    const d = r.map((v, i) => `${i ? "L" : "M"}${X(i)},${Y(v)}`).join("");
    $("#cv-svg").innerHTML = `<defs><linearGradient id="cv-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${cssv("--corail") || C.accent}" stop-opacity=".35"/><stop offset="1" stop-color="${cssv("--corail") || C.accent}" stop-opacity="0"/></linearGradient></defs>
      <path class="area" d="${d}L1000,${H}L0,${H}Z"/><path class="base" d="M0,${Y(1)}H1000"/><path d="${d}"/>`;
    // les grands chocs s'allument quand le tracé passe sur eux
    const t0 = new Date(W.t[0]).getTime(), t1 = new Date(W.t[n - 1]).getTime(), tr = 6000, delay = 1600;
    // les plus gros chocs, assez espacés pour que leurs étiquettes se lisent ; deux voisins proches (les vagues de Covid) s'empilent
    // la plus forte grippe du XXIe siècle est toujours montrée (repère récent pour le lecteur), quitte à empiler son étiquette
    // et le plus gros choc de l'année en cours (provisoire), pour montrer l'actualité
    const big = [], fl = EPS.filter(e => e.typ === "hiver" && e.picd >= "2000").sort((a, b) => b.t100k - a.t100k)[0];
    const cur = AN_FIN > AN_OFF ? EPS.filter(e => +e.picd.slice(0, 4) === AN_FIN).sort((a, b) => b.t100k - a.t100k)[0] : null;
    const cand = [...EPS].sort((a, b) => b.t100k - a.t100k).slice(0, 10), prio = [cur, fl].filter(Boolean);
    [...prio, ...cand.filter(e => !prio.includes(e))].forEach(e => {
      e._f = (new Date(e.picd).getTime() - t0) / (t1 - t0); e._dy = 0;
      const v = big.filter(b => Math.abs(b._f - e._f) < .07);
      if (!v.length) big.push(e);
      else if (v.length === 1 && !v[0]._dy && (e.typ === v[0].typ || prio.includes(v[0]))) { e._dy = 56; big.push(e); }
    });
    big.splice(8); big.sort((a, b) => a._f - b._f);
    if ($("#h-foot-t")) $("#h-foot-t").textContent = `Tracé en fond : rapport entre décès hebdomadaires observés et attendus, France métropolitaine, ${PERIODE}${PROV} (Insee).`;
    if ($("#cv-per")) $("#cv-per").textContent = `${M.debut.slice(0, 4)} → ${AN_FIN}${AN_FIN > AN_OFF ? " (provisoire)" : ""}`;
    $("#cv-mks").innerHTML = big.map(e => {
      const f = e._f, i = Math.round(f * (n - 1)), ax = f < .1 ? 12 : f > .9 ? 88 : 50;   // bords : l'étiquette s'ancre vers l'intérieur
      const yv = Math.max(lo, Math.min(hi, Math.max(...r.slice(Math.max(0, i - 3), i + 4))));
      return `<div class="cv-mk" style="left:${(100 * f).toFixed(2)}%;top:${(100 * (1 - (yv - lo) / (hi - lo))).toFixed(1)}%;--c:${C[e.typ] || C.accent};transition-delay:${Math.round(delay + f * tr)}ms;--ax:-${ax}%;--ix:${ax}%;--dy:${e._dy}px">
        <b>${e.lab}</b><span title="${nf(e.exces)} décès en excès">${nf(e.t100k, e.t100k < 20 ? 1 : 0)} pour 100 000</span><em></em><i></i></div>`; }).join("");
    $("#cv-years").innerHTML = [1968, 1980, 1990, 2000, 2010, 2020, AN_FIN].map(a => `<span>${a}</span>`).join("");
  }

  // chiffres clés, qui apparaissent quand le tracé est fini
  const c03 = EPS.find(e => e.lab === "Canicule d'août 2003");
  $("#sp-kpi").innerHTML = [[nf(M.total / 1e6, 1) + " M", `décès analysés, ${PERIODE}${PROV}`], [nf(M.n_ep), "chocs de mortalité détectés"],
    [c03 ? "+" + nf(c03.pct, 0) + " %" : "–", "de décès pendant la canicule d'août 2003"],
    [ok("I") ? nf(D.I.cum.pt_max_an, 2) + " pt" : "–", ok("I") ? `pire année Covid, ${D.I.cum.pt_max_an < .15 ? "sous le" : "au-dessus du"} choc Solvabilité II de 0,15 pt` : "Covid et choc SII"]]
    .map(([a, b], k) => `<div class="cv-st" style="transition-delay:${7600 + k * 180}ms"><b>${a}</b><span>${b}</span></div>`).join("");

  requestAnimationFrame(() => requestAnimationFrame(() => sp.classList.add("go")));
  const go_ = () => { sp.classList.add("out"); setTimeout(() => sp.classList.add("hidden"), 700); };
  $("#start").onclick = go_; if ($("#sp-guide")) $("#sp-guide").onclick = () => dl("guide");
  addEventListener("keydown", e => { if (e.key === "Enter" && !/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) && !sp.classList.contains("hidden")) go_(); });
}
