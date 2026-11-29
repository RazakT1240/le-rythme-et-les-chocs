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

