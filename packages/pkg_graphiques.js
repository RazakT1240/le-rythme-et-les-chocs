// ================================================================ GRAPHIQUES SPÉCIAUX : densités, nuage de mots, tableau à barres
const rgba = (c, a) => { try { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; } catch(e) { return c; } };
function kde(v, n=120, lo, hi){
  v = v.filter(x => x != null && isFinite(x)); const m = v.reduce((a, b) => a + b, 0) / v.length, sd = Math.sqrt(v.reduce((a, b) => a + (b - m)**2, 0) / Math.max(1, v.length - 1)) || 1;
  const s = [...v].sort((a, b) => a - b), iqr = (s[Math.floor(.75*(s.length-1))] - s[Math.floor(.25*(s.length-1))]) || sd, bw = .9 * Math.min(sd, iqr/1.34) * Math.pow(v.length, -.2) || 1;
  lo = lo ?? s[0] - 2*bw; hi = hi ?? s[s.length-1] + 2*bw;
  const x = Array.from({length:n}, (_, i) => lo + (hi - lo) * i / (n - 1));
  return {x, y:x.map(t => v.reduce((a, u) => a + Math.exp(-.5*((t - u)/bw)**2), 0) / (v.length * bw * 2.5066))};
}
const quant = (v, p) => { const s = [...v].sort((a, b) => a - b), i = p*(s.length-1), f = Math.floor(i); return s[f] + (s[Math.min(f+1, s.length-1)] - s[f])*(i - f); };
// Nuage de mots : spirale d'Archimède, mots triés par poids, aucun chevauchement
function wordCloud(el, words){
  el = typeof el === "string" ? document.getElementById(el) : el; if (!el) return;
  el.classList.add("wc"); const cnv = document.createElement("canvas").getContext("2d");
  const draw = () => {
    const W = el.clientWidth, H = el.clientHeight; if (!W) return; if (el._w === W) return; el._w = W;
    const ws = [...words].sort((a, b) => b.w - a.w), mx = ws[0].w, mn = ws[ws.length-1].w, ar = W / H;
    let fmax = Math.min(44, W/8), out = [];
    for (let pass = 0; pass < 9; pass++){
      const fmin = Math.max(9, fmax * .26), boxes = []; out = [];
      ws.forEach((d, i) => {
        const fs = fmin + (fmax - fmin) * Math.sqrt((d.w - mn) / ((mx - mn) || 1)); cnv.font = `${d.b ? 700 : 600} ${fs}px Segoe UI, system-ui, sans-serif`;
        const w = cnv.measureText(d.t).width + 5, h = fs * 1.02;
        for (let k = 0; k < 9000; k++){
          const a = k * .08, r = .9 * a, x = W/2 + r*Math.cos(a) * Math.sqrt(ar) - w/2, y = H/2 + r*Math.sin(a) / Math.sqrt(ar) - h/2;
          if (r > W) break;
          if (x < 2 || y < 2 || x + w > W - 2 || y + h > H - 2) continue;
          if (boxes.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1])) continue;
          boxes.push([x, y, w, h]); out.push(`<span title="${d.tip || d.t}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;font-size:${fs.toFixed(1)}px;font-weight:${d.b ? 700 : 600};color:${d.c};animation-delay:${(i*25)}ms">${d.t}</span>`); break;
        }
      });
      if (out.length >= .95 * ws.length) break; fmax *= .88;
    }
    el.innerHTML = out.join("");
  };
  draw(); new ResizeObserver(() => { el._w = 0; draw(); }).observe(el);
}
// Cellule à barre de données (tableaux façon « style pandas »)
const dbar = (v, mx, col, txt) => `<td class="db"><i style="width:${Math.max(2, 100*Math.abs(v)/mx).toFixed(1)}%;background:${rgba(col, .28)};border-right:3px solid ${col}"></i><span>${txt}</span></td>`;
// Mini boîte à moustaches en SVG (min, Q1, médiane, Q3, max sur une échelle commune 0-1)
const miniBox = (v, col) => { const s = [...v].sort((a, b) => a - b), lo = s[0], hi = s[s.length-1], f = x => 4 + 110*(x - lo)/((hi - lo) || 1), q1 = quant(s, .25), q2 = quant(s, .5), q3 = quant(s, .75);
  return `<svg width="118" height="20" viewBox="0 0 118 20"><line x1="4" x2="114" y1="10" y2="10" stroke="${C.muted}" stroke-width="1"/>${s.map(x => `<circle cx="${f(x).toFixed(1)}" cy="10" r="1.4" fill="${rgba(col, .35)}"/>`).join("")}<rect x="${f(q1)}" y="3" width="${Math.max(2, f(q3) - f(q1))}" height="14" rx="3" fill="${rgba(col, .25)}" stroke="${col}" stroke-width="1.2"/><line x1="${f(q2)}" x2="${f(q2)}" y1="2" y2="18" stroke="${col}" stroke-width="2.4"/></svg>`; };


// ================================================================ GRAPHIQUES « RISQUE ROUTIER » (SVG maison, aucun poids ajouté)
// Chaque graphique garde ses données dans el._rows (série, x, y) pour le menu ⋯ (voir les données, exporter en CSV).
const svgNS = (w, h, inner, cls = "") => `<svg class="gx ${cls}" viewBox="0 0 ${w} ${h}" role="img" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
// annotations directes d'une courbe : départ, arrivée, pic et creux (au lieu d'une légende)
function annoter(xs, ys, fmt, opt = {}){
  const ok_ = ys.map((v, i) => typeof v === "number" && isFinite(v) ? i : -1).filter(i => i >= 0); if (!ok_.length) return [];
  const i0 = ok_[0], i1 = ok_[ok_.length - 1], imax = ok_.reduce((a, i) => ys[i] > ys[a] ? i : a, i0), imin = ok_.reduce((a, i) => ys[i] < ys[a] ? i : a, i0), pts = new Map();
  pts.set(i0, "début"); pts.set(i1, "fin");
  if (imax !== i0 && imax !== i1) pts.set(imax, "Pic"); if (imin !== i0 && imin !== i1) pts.set(imin, "Creux");
  return [...pts.entries()].map(([i, k]) => ({x:xs[i], y:ys[i], text:(k === "Pic" || k === "Creux" ? `<b>${k}</b> ` : "") + fmt(ys[i]) + (k === "début" || k === "fin" ? ` <span style="color:${C.muted}">(${xs[i]})</span>` : ""),
    showarrow:true, arrowhead:0, arrowwidth:1, arrowcolor:C.muted, ax:k === "début" ? 18 : k === "fin" ? -18 : 0, ay:k === "Creux" ? 26 : -26,
    font:{size:11.5, color:opt.color || C.ink}, bgcolor:rgba(C.surface, .9), borderpad:2}));
}
// rose des mois : un pétale par mois, rayon proportionnel à la valeur, le mois le plus fort en accent
function rose(el, vals, opt = {}){
  el = typeof el === "string" ? document.getElementById(el) : el; if (!el) return;
  const W = 300, R = 118, cx = W / 2, cy = W / 2 + 4, mx = Math.max(...vals), mn = opt.zero ? 0 : Math.min(...vals) * .9, top = vals.indexOf(mx);
  const r = v => 14 + (R - 14) * (v - mn) / ((mx - mn) || 1), a = i => (i / 12) * 2 * Math.PI - Math.PI / 2, P = (ang, rr) => [cx + rr * Math.cos(ang), cy + rr * Math.sin(ang)];
  let s = [.5, 1].map(f => `<circle cx="${cx}" cy="${cy}" r="${(14 + (R - 14) * f).toFixed(1)}" fill="none" stroke="${C.line}" stroke-dasharray="2 3"/>`).join("");
  vals.forEach((v, i) => { const a0 = a(i) + .04, a1 = a(i + 1) - .04, rr = r(v), [x0, y0] = P(a0, rr), [x1, y1] = P(a1, rr), [u0, w0] = P(a0, 12), [u1, w1] = P(a1, 12);
    s += `<path d="M${u0.toFixed(1)},${w0.toFixed(1)} L${x0.toFixed(1)},${y0.toFixed(1)} A${rr.toFixed(1)},${rr.toFixed(1)} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)} L${u1.toFixed(1)},${w1.toFixed(1)} A12,12 0 0 0 ${u0.toFixed(1)},${w0.toFixed(1)}Z"
      fill="${i === top ? (opt.accent || C.accent) : (opt.base || C.muted)}" fill-opacity="${i === top ? .95 : .55}" stroke="${C.surface}" stroke-width="1"><title>${MO[i]} : ${opt.fmt ? opt.fmt(v) : nf(v, 2)}</title></path>`;
    const [lx, ly] = P(a(i + .5), R + 14); s += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" font-size="10.5" fill="${i === top ? C.ink : C.muted}" ${i === top ? 'font-weight="600"' : ""}>${MO[i]}</text>`; });
  el.innerHTML = svgNS(W, W + 8, s, "rose") + (opt.legende ? `<div class="gx-cap">${opt.legende}</div>` : "");
  el._rows = vals.map((v, i) => [opt.nom || "valeur", MO[i], v]); menuGraphique(el);
}
// radar : une forme par groupe, chaque axe ramené au maximum des groupes ; valeurs exactes au survol
function radar(el, axes, groupes){
  el = typeof el === "string" ? document.getElementById(el) : el; if (!el) return;
  const W = 340, R = 120, cx = W / 2, cy = W / 2 - 2, n = axes.length, a = i => (i / n) * 2 * Math.PI - Math.PI / 2, P = (i, f) => [cx + R * f * Math.cos(a(i)), cy + R * f * Math.sin(a(i))];
  const mx = axes.map((_, j) => Math.max(...groupes.map(g => Math.abs(g.v[j]))) || 1);
  let s = [.33, .66, 1].map(f => `<polygon points="${axes.map((_, i) => P(i, f).map(v => v.toFixed(1)).join(",")).join(" ")}" fill="none" stroke="${C.line}"/>`).join("");
  s += axes.map((ax, i) => { const [x, y] = P(i, 1), [lx, ly] = P(i, 1.16); return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${C.line}"/><text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" font-size="11" fill="${C.ink2}">${esc(ax.t)}</text>`; }).join("");
  s += groupes.map(g => `<polygon points="${g.v.map((v, i) => P(i, Math.max(.04, Math.abs(v) / mx[i])).map(u => u.toFixed(1)).join(",")).join(" ")}" fill="${g.c}" fill-opacity=".16" stroke="${g.c}" stroke-width="2">
    <title>${esc(g.nom)} : ${axes.map((ax, i) => `${ax.t} ${ax.f(g.v[i])}`).join(" · ")}</title></polygon>`).join("");
  el.innerHTML = svgNS(W, W - 10, s, "radar") + `<div class="gx-leg">${groupes.map(g => `<span><i style="background:${g.c}"></i>${esc(g.nom)}${g.n != null ? ` <em>${g.n} épisodes</em>` : ""}</span>`).join("")}</div>`;
  el._rows = groupes.flatMap(g => axes.map((ax, i) => [g.nom, ax.t, g.v[i]])); menuGraphique(el);
}
// treemap : rectangles proportionnels (découpage « en tranches » alterné), étiquettes dans les cases assez grandes
function treemap(el, items, opt = {}){
  el = typeof el === "string" ? document.getElementById(el) : el; if (!el) return;
  // dessiné à la taille réelle de la carte : le texte garde sa taille
  const W = Math.max(260, Math.round(el.clientWidth || 520)), H = Math.round(Math.min(300, Math.max(200, W * .62))), tot = items.reduce((s, x) => s + x.v, 0), it = [...items].sort((a, b) => b.v - a.v), out = [];
  (function cut(list, x, y, w, h, vertical){
    if (!list.length) return; if (list.length === 1){ out.push({...list[0], x, y, w, h}); return; }
    const s = list.reduce((a, b) => a + b.v, 0); let acc = 0, k = 0; while (k < list.length - 1 && (acc + list[k].v) <= s / 2) acc += list[k++].v; if (k === 0){ acc = list[0].v; k = 1; }
    const f = acc / s;
    if (vertical){ cut(list.slice(0, k), x, y, w * f, h, !vertical); cut(list.slice(k), x + w * f, y, w * (1 - f), h, !vertical); }
    else { cut(list.slice(0, k), x, y, w, h * f, !vertical); cut(list.slice(k), x, y + h * f, w, h * (1 - f), !vertical); }
  })(it, 0, 0, W, H, true);
  const s = out.map((r, i) => { const pct = 100 * r.v / tot, big = r.h > 38 && r.w - 16 > 6.6 * Math.max(r.l.length, 12);
    return `<g><rect x="${(r.x + 1).toFixed(1)}" y="${(r.y + 1).toFixed(1)}" width="${Math.max(0, r.w - 2).toFixed(1)}" height="${Math.max(0, r.h - 2).toFixed(1)}" rx="6" fill="${r.c || (i === 0 ? C.accent : C.muted)}" fill-opacity="${i === 0 ? .9 : .32 + .4 * (1 - i / out.length)}"><title>${esc(r.l)} : ${opt.fmt ? opt.fmt(r.v) : nf(r.v)} (${nf(pct, 0)} %)</title></rect>
      ${big ? `<text x="${(r.x + 10).toFixed(1)}" y="${(r.y + 22).toFixed(1)}" font-size="12.5" font-weight="600" fill="${i === 0 ? "#fff" : C.ink}">${esc(r.l)}</text><text x="${(r.x + 10).toFixed(1)}" y="${(r.y + 38).toFixed(1)}" font-size="11.5" fill="${i === 0 ? "rgba(255,255,255,.85)" : C.ink2}">${opt.fmt ? opt.fmt(r.v) : nf(r.v)} · ${nf(pct, 0)} %</text>` : ""}</g>`; }).join("");
  el.innerHTML = svgNS(W, H, s, "treemap");
  el._rows = it.map(x => [opt.nom || "valeur", x.l, x.v]); menuGraphique(el);
}

// deux roses des mois côte à côte, même échelle, dans un seul SVG (comparaison de deux saisonnalités)
function roses(el, series, opt = {}){
  el = typeof el === "string" ? document.getElementById(el) : el; if (!el) return;
  const W = 300, R = 112, all = series.flatMap(x => x.vals), mx = Math.max(...all), mn = Math.min(...all) * .9;
  const part = (S, ox) => { const cx = ox + W / 2, cy = W / 2 + 18, top = S.vals.indexOf(Math.max(...S.vals));
    const r = v => 14 + (R - 14) * (v - mn) / ((mx - mn) || 1), a = i => (i / 12) * 2 * Math.PI - Math.PI / 2, P = (ang, rr) => [cx + rr * Math.cos(ang), cy + rr * Math.sin(ang)];
    let s = `<text x="${cx}" y="14" text-anchor="middle" font-size="13" font-weight="600" fill="${C.ink}">${esc(S.titre)}</text>`;
    s += [r(1)].map(rr => `<circle cx="${cx}" cy="${cy}" r="${rr.toFixed(1)}" fill="none" stroke="${C.ink2}" stroke-dasharray="3 3" stroke-opacity=".6"><title>Moyenne de l'année (× 1)</title></circle>`).join("");
    S.vals.forEach((v, i) => { const a0 = a(i) + .04, a1 = a(i + 1) - .04, rr = r(v), [x0, y0] = P(a0, rr), [x1, y1] = P(a1, rr), [u0, w0] = P(a0, 12), [u1, w1] = P(a1, 12);
      s += `<path d="M${u0.toFixed(1)},${w0.toFixed(1)} L${x0.toFixed(1)},${y0.toFixed(1)} A${rr.toFixed(1)},${rr.toFixed(1)} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)} L${u1.toFixed(1)},${w1.toFixed(1)} A12,12 0 0 0 ${u0.toFixed(1)},${w0.toFixed(1)}Z"
        fill="${i === top ? S.accent : C.muted}" fill-opacity="${i === top ? .95 : .5}" stroke="${C.surface}" stroke-width="1"><title>${esc(S.titre)}, ${MO[i]} : × ${nf(v, 2)}</title></path>`;
      const [lx, ly] = P(a(i + .5), R + 13); s += `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" font-size="10.5" fill="${i === top ? C.ink : C.muted}" ${i === top ? 'font-weight="600"' : ""}>${MO[i]}</text>`; });
    return s; };
  el.innerHTML = svgNS(W * series.length, W + 30, series.map((S, k) => part(S, k * W)).join(""), "rose") + (opt.legende ? `<div class="gx-cap">${opt.legende}</div>` : "");
  el._rows = series.flatMap(S => S.vals.map((v, i) => [S.titre, MO[i], v])); menuGraphique(el);
}
