"use strict";
const D = /*__DATA__*/null;
const METHODO_HTML = /*__METHODO__*/"";
const $ = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
// format unique des nombres : espace insécable pour les milliers (l'espace fine U+202F ne s'affiche pas dans toutes les polices),
// vrai signe moins, pas de « −0 »
const nf = (x, k=0) => { if (x == null || x === "" || isNaN(x)) return "–";
  const t = Number(x).toLocaleString("fr-FR", {minimumFractionDigits:k, maximumFractionDigits:k}).replace(/ /g, " ");
  return /^-0(,0*)?$/.test(t) ? t.slice(1) : t.replace(/^-/, "−"); };
const sgn = (x, k=0) => (x > 0 ? "+" : "") + nf(x, k);
const cssv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const C = {};
// aperçu intégré (iframe « about:srcdoc ») : l'historique y est interdit, on ignore alors l'erreur
function setHash(h){ try { if (location.protocol !== "about:") history.replaceState(null, "", h); } catch(e) {} }
const hex = s => [1,3,5].map(i => parseInt(s.trim().slice(i, i+2), 16));
function readTheme(){ ["ink","ink2","muted","line","grid","surface","bg","accent","hiver","chaleur","covid","froid","autre","grippe","ok","bad"].forEach(k => C[k] = cssv("--"+k)); }
const THEMES = [["ivoire","#a3271d","Ivoire et bordeaux"],["ardoise","#0f6e74","Ardoise et sarcelle"],["sauge","#2f6b4f","Sauge et forêt"],["nuit","#2b333e","Ardoise de nuit"]];
let THEME = "ivoire"; try { THEME = localStorage.getItem("actuaviz_theme_v3") || "ivoire"; } catch(e) {}
document.documentElement.dataset.theme = THEME; readTheme();
const TYP = {hiver:"Épidémie hivernale", chaleur:"Chaleur", covid:"Covid-19", autre:"Été, autre cause"};
const fmtD = s => new Date(s).toLocaleDateString("fr-FR", {day:"numeric", month:"short", year:"numeric"});
const sD = s => new Date(s).toLocaleDateString("fr-FR", {day:"2-digit", month:"2-digit", year:"2-digit"});
const M = D.meta, EPS = (D.B && D.B.episodes) || [];
// période des décès quotidiens : de 1968 à l'année en cours (provisoire après la dernière année officielle complète)
const AN_FIN = +M.fin.slice(0, 4), AN_OFF = M.an_complet || AN_FIN, PERIODE = `${M.debut.slice(0, 4)}-${AN_FIN}`,
  PROV = AN_FIN > AN_OFF ? ` (${AN_FIN} provisoire)` : "";
const ok = k => D[k] && D[k].dispo;
const MO = ["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."];

// ================================================================ ICÔNES (traits 24 × 24)
const IC = {
  help:"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.2a2.5 2.5 0 1 1 3.4 2.3c-.6.3-.9.8-.9 1.5V14M12 17.2h.01",
  db:"M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  eye:"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z",
  alert:"M12 3.5 2.5 20h19zM12 9.5v5M12 17.3h.01",
  gear:"M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12 2.5v3M12 18.5v3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M2.5 12h3M18.5 12h3M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1",
  bulb:"M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z",
  trend:"M3 17l6-6 4 4 8-8M15 7h6v6",
  pulse:"M3 12h4l2.5-6 4 13 3-9 1.5 2H21",
  home:"M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10",
  book:"M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5zM4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3",
  gauge:"M4.5 16a7.5 7.5 0 1 1 15 0M12 16l3.5-4.5M3 20h18",
  activity:"M3 12h4l3-8 4 16 3-8h4",
  calendar:"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h2M12 14h2M16 14h0",
  zap:"M13 2 4 14h7l-1 8 9-12h-7z",
  layers:"M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
  shapes:"M4 4h7v7H4zM17.5 4.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM16.5 13.5l4 7h-8z",
  hourglass:"M7 3h10M7 21h10M8 3c0 4.5 8 5 8 9s-8 4.5-8 9M16 3c0 4.5-8 5-8 9s8 4.5 8 9",
  repeat:"M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4",
  sun:"M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",
  thermo:"M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0zM12 9v7",
  shield:"M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6zM9 12l2 2 4-4",
  map:"M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14",
  pin:"M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 7.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z",
  landmark:"M3 21h18M5 21V10M19 21V10M9.5 21V10M14.5 21V10M2 10l10-6 10 6z",
  scale:"M12 3v18M6 21h12M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z",
  heart:"M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1L12 21.5l8.8-8.8a5 5 0 0 0 0-7.1zM3.5 12h4l1.8-2.6 2.6 5 1.8-2.4H20",
  car:"M3 16v-4l2.2-5h13.6L21 12v4zM3 16v2h3v-2M18 16v2h3v-2M7 12.5h.01M17 12.5h.01M5.5 12h13",
  sigma:"M18 4H6l6 8-6 8h12",
  up:"M7 17 17 7M9 7h8v8", down:"M7 7l10 10M17 9v8H9", warn:"M12 3 2 20h20zM12 10v4M12 17h.01", check:"M5 12l5 5 9-10",
  euro:"M17 6.5A6.5 6.5 0 1 0 17 17.5M4 10h9M4 14h9", clock:"M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v5l3 2",
  flag:"M5 21V4M5 4h11l-2 4 2 4H5",
  chev:"M9 6l6 6-6 6",
  menu:"M15 6l-6 6 6 6",
  dl:"M12 3v12M7 10l5 5 5-5M4 21h16",
  users:"M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 20v-2a4 4 0 0 0-3-3.87M16 2.13a4 4 0 0 1 0 7.75",
  dots:"M5 12h.01M12 12h.01M19 12h.01",
  expand:"M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7",
  table:"M3 5h18v14H3zM3 10h18M3 15h18M9 5v14",
  x:"M6 6l12 12M18 6 6 18",
  info:"M12 8h.01M11 12h1v5h1M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z",
};
const icon = (k, cls="ic") => `<svg class="${cls}" viewBox="0 0 24 24"><path d="${IC[k]}"/></svg>`;

// ================================================================ STRUCTURE
// Récit en 5 parties (v4) : les 13 axes de la v3 sont conservés, rangés derrière la question de chaque partie.
// ap:true = approfondissement (« pour aller plus loin »), hors du fil principal et de la vidéo.
const NAV = [
  {id:"intro", t:"Introduction", ic:"book"},
  {id:"synthese", t:"Synthèse", ic:"gauge"},
  {g:"1. Plus de décès, moins de risque", gc:"#1f4e79", ic:"up", items:[{id:"tendance", t:"Plus de décès, moins de risque", ic:"up", ax:"T"}]},
  {g:"2. Le rythme", gc:"#3566a8", ic:"activity", items:[{id:"rythme", t:"Rythme saisonnier", ic:"calendar", ax:"A"}]},
  {g:"3. Les chocs", gc:"#6b55b5", ic:"zap", items:[{id:"chocs", t:"Chocs et causes", ic:"zap", ax:"B"}, {id:"signature", t:"Signature des chocs", ic:"shapes", ax:"C", ap:true},
     {id:"moisson", t:"Effet moisson", ic:"hourglass", ax:"D", ap:true}, {id:"recurrence", t:"Rythme des chocs", ic:"repeat", ax:"E", ap:true}]},
  {g:"4. Qui, où, avec quoi", gc:"#357a57", ic:"map", items:[{id:"territoires", t:"Inégalités et territoires", ic:"pin", ax:"G"}, {id:"ete", t:"Déplacement vers l'été", ic:"thermo", ax:"F"},
     {id:"plan", t:"Plan canicule", ic:"shield", ax:"H", ap:true}, {id:"niveau", t:"Niveau de vie et pauvreté", ic:"euro", ax:"R", ap:true}, {id:"route", t:"Route et assurance auto", ic:"car", ax:"J", ap:true}]},
  {g:"5. Ce que ça coûte, et à qui", gc:"#8f3a34", ic:"landmark", items:[{id:"solva", t:"Solvabilité II et ORSA", ic:"scale", ax:"I"}, {id:"tables", t:"Tables réglementaires", ic:"sigma", ax:"TR"}, {id:"risque", t:"Simulateur de risque", ic:"shield"},
     {id:"catnat", t:"CatNat et non-vie", ic:"warn", ax:"N", ap:true}, {id:"sante", t:"Santé et coût sociétal", ic:"heart", ax:"S", ap:true}]},
  {sep:true},
  {id:"conclusion", t:"Recommandations", ic:"flag"},
  {id:"methodo", t:"Méthodologie", ic:"sigma"},
  {id:"equipe", t:"L'équipe", ic:"users"}];
const PAGES = NAV.flatMap(n => n.items ? n.items.map(i => Object.assign({grp:n.g, gc:n.gc}, i)) : (n.id ? [n] : []));
const PARTS = [["Introduction",["intro"]],["Synthèse",["synthese"]],["Plus de décès, moins de risque",["tendance"]],["Le rythme",["rythme"]],
  ["Les chocs",["chocs","signature","moisson","recurrence"]],["Qui, où, avec quoi",["territoires","ete","plan","niveau","route"]],
  ["Ce que ça coûte, et à qui",["solva","tables","risque","catnat","sante"]],["Recommandations",["conclusion"]],["Annexe : méthodologie",["methodo"]],["L'équipe",["equipe"]]];
const PART_OF = {}; PARTS.forEach(([t, ids], i) => ids.forEach((id, j) => PART_OF[id] = {n:i + 1, t, first:j === 0}));
const PG = id => PAGES.find(p => p.id === id);
const AXDESC = {tendance:"Décès en hausse, risque individuel en baisse", risque:"Portefeuille, capital, réassurance", rythme:"Saisonnalité, amplitude, calendrier", chocs:"Détection et attribution des causes", signature:"Typologie automatique des épisodes",
  moisson:"Décès avancés ou années perdues ?", recurrence:"Les chocs arrivent-ils au hasard ?", ete:"La chaleur, risque montant", plan:"L'effet du Plan canicule 2004",
  territoires:"Qui et où : âge, revenus, climat", niveau:"Les plus modestes meurent-ils plus ?", catnat:"La même chaleur, côté non-vie", solva:"Choc CAT, modèle collectif, ORSA", sante:"Dépense de santé et coût des chocs", route:"Le contrepoint estival"};

// logos : packages/pkg_identite.js
$("#toggle").innerHTML = icon("menu");
$("#go-home").innerHTML = icon("home") + "<span>Retour à l'accueil</span>";
$("#pdf1").innerHTML = icon("dl") + "<span>Rapport complet (PDF)</span>";
$("#pdf3").innerHTML = icon("dl") + "<span>Note de synthèse (PDF)</span>";
$("#nav").innerHTML = NAV.map(n => n.sep ? `<div class="sep"></div>` : n.items
  ? `<div class="gr"><button class="gh">${icon(n.ic)}<span>${n.g}</span>${icon("chev", "ic chev")}</button><div class="gs">${n.items.map(i => `<button class="ni${i.ap ? " ap" : ""}" data-p="${i.id}" title="${i.t}${i.ap ? " (approfondissement)" : ""}">${icon(i.ic)}<span>${i.t}</span>${i.ap ? `<em class="apt">+</em>` : ""}</button>`).join("")}</div></div>`
  : `<button class="ni" data-p="${n.id}" title="${n.t}">${icon(n.ic)}<span>${n.t}</span></button>`).join("");
$("#main").innerHTML = `<section id="print-cover" class="printonly"></section><section id="print-toc" class="printonly"></section>` +
  PARTS.flatMap(([, ids]) => ids).map(id => `<section class="page" id="p-${id}" ${PG(id).gc ? `style="--gc:${PG(id).gc}"` : ""}></section>`).join("");
$$(".gh").forEach(h => h.onclick = () => h.parentElement.classList.toggle("open"));
if (window.matchMedia && window.matchMedia("(max-width: 820px)").matches) $("#app").classList.add("mini");
$("#toggle").onclick = () => { $("#app").classList.toggle("mini"); setTimeout(() => $$(".page.on .js-plotly-plot").forEach(g => Plotly.Plots.resize(g)), 300); };

// ================================================================ THÈMES DE COULEUR
function themeButtons(){ ["#themes0", "#themes1", "#themes2"].forEach(sel => { const el = $(sel); $$("button", el).forEach(b => b.remove());
  THEMES.forEach(([k, c, lab]) => el.insertAdjacentHTML("beforeend", `<button title="${lab}" data-t="${k}" class="${k === THEME ? "on" : ""}" style="background:${c}"></button>`));
  $$("button", el).forEach(b => b.onclick = () => setTheme(b.dataset.t)); }); }
function setTheme(k){
  THEME = k; document.documentElement.dataset.theme = k; try { localStorage.setItem("actuaviz_theme_v3", k); } catch(e) {}
  readTheme(); themeButtons(); try { thumbs(); } catch(e) {}
  Object.keys(DONE).forEach(id => { DONE[id] = false; P(id).innerHTML = ""; REG[id] = []; });
  if (!$("#app").classList.contains("hidden") && CUR){ SEEN[CUR] = true; go(CUR); }
}


// ================================================================ DOCUMENTS EMBARQUÉS (rapport LaTeX, note Beamer, guide)
const PDFS = /*__PDFS__*/{};
// photos libres (Wikimedia Commons, NASA), intégrées par build.py ; une par page, plus l'ouverture et l'accueil
const PHOTOS = /*__PHOTOS__*/{};
// fiches de l'équipe (assets/equipe/equipe.json), avec leurs photos
const EQUIPE = /*__EQUIPE__*/[];
// typographie française : espace fine insécable avant ; : ? ! et à l'intérieur des guillemets (jamais de ponctuation seule en début de ligne)
const fineFR = t => typeof t === "string" ? t.replace(/ ([;:?!»])/g, "\u202f$1").replace(/« /g, "«\u202f") : t;
const PHOTO_REPLI = {tables:"methodo"};   // pages sans photo propre : une photo du même registre
const photoOf = id => PHOTOS[id] || PHOTOS[PHOTO_REPLI[id]];   // une photo par page (clé = identifiant de la page)
const heroAttr = id => { const p = photoOf(id); return p ? ` style="--photo:url('${p.src}')"` : ""; };
const DOCS = {rapport:["DSR_rapport_complet.pdf", "Rapport complet"], note:["DSR_note_de_synthese.pdf", "Note de synthèse"], guide:["ACTUAVIZ_DRS_guide_utilisation.pdf", "Guide d'utilisation"]};
function dl(k){
  if (!PDFS[k]){ if (k === "rapport") return exportPDF(); alert("Document non intégré à cette version."); return; }
  const bin = atob(PDFS[k]), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([u8], {type:"application/pdf"})), a = document.createElement("a");
  a.href = url; a.download = DOCS[k][0]; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
// bulles animées, partagées par l'ouverture, l'accueil et les pages
function drawBubbles(ctx, w, h, t, rgb, st, n){
  if (!st.b || st.w !== w || st.h !== h){ st.w = w; st.h = h; st.b = [];
    const k = n || Math.round(Math.min(40, 14 + w/55));
    for (let i = 0; i < k; i++) st.b.push({x:Math.random()*w, y:Math.random()*h, r:4 + Math.pow(Math.random(), 2)*54, v:6 + Math.random()*18, ph:Math.random()*6.28, f:.2 + Math.random()*.5}); }
  const dark = THEME === "nuit";
  st.b.forEach(b => {
    const y = ((b.y - t*b.v) % (h + 2*b.r) + h + 2*b.r) % (h + 2*b.r) - b.r, x = b.x + Math.sin(t*b.f + b.ph) * 24;
    const g = ctx.createRadialGradient(x - b.r*.35, y - b.r*.35, b.r*.1, x, y, b.r);
    g.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${dark ? .05 : .02})`); g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${dark ? .16 : .085})`);
    ctx.beginPath(); ctx.arc(x, y, b.r, 0, 6.29); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${dark ? .28 : .15})`; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.arc(x - b.r*.38, y - b.r*.38, Math.max(1, b.r*.14), 0, 6.29); ctx.fillStyle = `rgba(255,255,255,${dark ? .10 : .4})`; ctx.fill();
  });
}
// vignettes des résultats clés (SVG calculés sur les données)
function thumbs(){
  const W_ = 204, H_ = 104, sv = inner => `<svg viewBox="0 0 ${W_} ${H_}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;
  const mm = a => [Math.min(...a), Math.max(...a)];
  const line = (ys, col, sw=1.6, lo, hi) => { const [a, b] = lo != null ? [lo, hi] : mm(ys); return `<polyline fill="none" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round" points="${ys.map((y, i) => `${(4 + i*(W_-8)/(ys.length-1)).toFixed(1)},${(H_ - 6 - (y - a)/((b - a) || 1)*(H_ - 14)).toFixed(1)}`).join(" ")}"/>`; };
  const bars = (ys, cols, lo=0) => { const hi = Math.max(...ys), bw = (W_ - 8)/ys.length; return ys.map((y, i) => { const hh = Math.max(1, (y - lo)/((hi - lo) || 1)*(H_ - 12)); return `<rect x="${(4 + i*bw + bw*.12).toFixed(1)}" y="${(H_ - 4 - hh).toFixed(1)}" width="${(bw*.76).toFixed(1)}" height="${hh.toFixed(1)}" rx="${Math.min(3, bw*.2).toFixed(1)}" fill="${Array.isArray(cols) ? cols[i % cols.length] : cols}"/>`; }).join(""); };
  const donut = (vals, cols) => { const T = vals.reduce((a, b) => a + Math.max(0, b), 0) || 1, cx = 52, cy = 52, R = 44, r = 26; let a0 = -Math.PI/2;
    return vals.map((v, i) => { const a1 = a0 + Math.max(0, v)/T*2*Math.PI, lg = a1 - a0 > Math.PI ? 1 : 0, p = (a, rr) => `${(cx + rr*Math.cos(a)).toFixed(2)},${(cy + rr*Math.sin(a)).toFixed(2)}`;
      const d = `M${p(a0, R)}A${R},${R} 0 ${lg} 1 ${p(a1, R)}L${p(a1, r)}A${r},${r} 0 ${lg} 0 ${p(a0, r)}Z`; a0 = a1; return `<path d="${d}" fill="${cols[i]}" stroke="${C.surface}" stroke-width="1.5"/>`; }).join(""); };
  const mapT = (vals, colf) => { const K = D.carte; if (!K) return ""; const sc = Math.min((H_ - 4)/K.h, (W_ - 4)/K.w), ox = (W_ - K.w*sc)/2;
    return `<g transform="translate(${ox.toFixed(1)},2) scale(${sc.toFixed(4)})">${Object.entries(K.p).map(([c, d]) => `<path d="${d}" fill="${vals[c] != null ? colf(vals[c]) : C.line}" stroke="${C.surface}" stroke-width="${(0.6/sc).toFixed(2)}"/>`).join("")}</g>`; };
  const div = (v, lo, mid, hi) => { const t = v < mid ? Math.max(0, (mid - v)/(mid - lo)) : Math.max(0, (v - mid)/(hi - mid)), c = hex(v < mid ? C.hiver : C.chaleur), n = hex(C.surface), m = Math.min(1, t);
    return `rgb(${c.map((x, i) => Math.round(n[i] + (x - n[i])*m)).join(",")})`; };
  const T = [];
  if (D.B && D.B.attrib){ const At = D.B.attrib.total, ks = Object.keys(At), cc = {chaleur:C.chaleur, froid:C.froid, grippe:C.hiver, covid:C.covid}, tot = ks.reduce((a, k) => a + Math.max(0, At[k]), 0);
    T.push(["Causes des décès attribuables", sv(donut(ks.map(k => At[k]), ks.map(k => cc[k] || C.autre)) + ks.map((k, i) => `<g transform="translate(112,${14 + i*20})"><rect width="9" height="9" rx="2" fill="${cc[k] || C.autre}"/><text x="14" y="8.5" font-size="10" fill="${C.ink2}">${k} ${nf(100*Math.max(0, At[k])/tot, 0)} %</text></g>`).join("")), "Attribution 1985-2025"]); }
  if (D.G && D.G.ind && D.G.ind.smr) T.push(["Mortalité à âge égal (SMR)", sv(mapT(D.G.ind.smr, v => div(v, 80, 100, 125))), "Carte des 96 départements"]);
  if (D.B && D.B.weekly){ const W = D.B.weekly, r = W.obs.map((o, i) => o / W.att[i]).slice(-520); T.push(["Le cardiogramme : décès observés / attendus", sv(line(r, C.accent, 1.3) + `<line x1="4" x2="${W_-4}" y1="${(H_ - 6 - (1 - Math.min(...r))/(Math.max(...r) - Math.min(...r))*(H_ - 14)).toFixed(1)}" y2="${(H_ - 6 - (1 - Math.min(...r))/(Math.max(...r) - Math.min(...r))*(H_ - 14)).toFixed(1)}" stroke="${C.muted}" stroke-dasharray="3 3"/>`), "Décès hebdomadaires, 2016-2025"]); }
  if (D.E && D.E.dec){ const E = D.E.dec, ty = ["hiver","chaleur","covid","autre"], tot = E.dec.map((_, i) => ty.reduce((a, t) => a + E[t][i], 0)), mx = Math.max(...tot), bw = (W_ - 8)/E.dec.length;
    T.push(["Chocs par décennie", sv(E.dec.map((d, i) => { let y = H_ - 4; return ty.map(t => { const hh = E[t][i]/mx*(H_ - 12); y -= hh; return `<rect x="${(4 + i*bw + bw*.15).toFixed(1)}" y="${y.toFixed(1)}" width="${(bw*.7).toFixed(1)}" height="${hh.toFixed(1)}" fill="${C[t]}"/>`; }).join(""); }).join("")), "Diagramme empilé, 1960-2020"]); }
  if (D.A && D.A.amp_dec) T.push(["Amplitude hiver / été", sv(bars(D.A.amp_dec.v, D.A.amp_dec.dec.map(d => d >= 1990 ? C.accent : C.muted), 1)), `×${nf(D.A.k.amp50, 2)} → ×${nf(D.A.k.ampmin, 2)} → ×${nf(D.A.k.amp20, 2)}`]);
  if (D.F && D.F.temp && D.F.temp.jours) T.push(["Jours de chaleur extrême", sv(bars(D.F.temp.jours.v, D.F.temp.jours.an.map(a => a >= 2004 ? C.chaleur : C.muted))), "Par an, 1968-2025"]);
  if (D.A && D.A.heat){ const H = D.A.heat, z = H.z.slice(-40), cw = (W_ - 8)/12, ch = (H_ - 6)/z.length;
    T.push(["Calendrier de la mortalité", sv(z.map((row, j) => row.map((v, i) => `<rect x="${(4 + i*cw).toFixed(1)}" y="${(3 + j*ch).toFixed(1)}" width="${(cw + .3).toFixed(1)}" height="${(ch + .3).toFixed(1)}" fill="${div(v, .8, 1, 1.3)}"/>`).join("")).join("")), "Carte de chaleur mois × année"]); }
  if (D.G && D.G.ind && D.G.ind.smr){ const v = Object.values(D.G.ind.smr).sort((a, b) => b - a); T.push(["Les départements en tuyaux d'orgue", sv(bars(v, v.map(x => x >= 100 ? C.accent : C.hiver), 60)), "SMR classé, 96 départements"]); }
  if (D.N && D.N.fam){ const f = D.N.fam, ks = Object.keys(f), cs = [C.chaleur, C.hiver, "#8a6d3b", C.froid, C.muted];
    T.push(["Arrêtés CatNat par péril", sv(donut(ks.map(k => f[k].reduce((a, b) => a + b, 0)), cs) + ks.slice(0, 4).map((k, i) => `<g transform="translate(112,${14 + i*20})"><rect width="9" height="9" rx="2" fill="${cs[i]}"/><text x="14" y="8.5" font-size="10" fill="${C.ink2}">${k.split(",")[0]}</text></g>`).join("")), "Géorisques, 1982-2025"]); }
  if (D.R && D.R.quint) T.push(["SMR par quintile de niveau de vie", sv(bars(D.R.quint.smr.m, ["#8f3a34","#c0645a","#d8b4a6","#8fb0cf","#3e6aa8"], 90)), "Q1 modestes → Q5 aisés"]);
  if (D.S && D.S.tot) T.push(["Dépense de santé et tendance", sv(line(D.S.tot, C.accent, 2, Math.min(...D.S.trend, ...D.S.tot), Math.max(...D.S.tot)) + line(D.S.trend, C.muted, 1.4, Math.min(...D.S.trend, ...D.S.tot), Math.max(...D.S.tot))), `Excès 2020-2022 : ${nf(D.S.k && D.S.k.exc_cov, 0)} Md€`]);
  if (D.B && D.B.dlnm){ const R = D.B.dlnm, lo = Math.min(...R.rh, ...R.rc), hi = Math.max(...R.rh, ...R.rc);
    T.push(["Chaleur, froid et risque relatif", sv(line(R.rc, C.hiver, 2, lo, hi) + line(R.rh, C.chaleur, 2, lo, hi)), `Été ×${nf(R.rr_h5, 2)} à +5 °C · hiver ×${nf(R.rr_c5, 2)} à −5 °C`]); }
  if (D.G && D.G.ind && D.G.ind.pauv) T.push(["Taux de pauvreté", sv(mapT(D.G.ind.pauv, v => div(v, 9, 14, 25))), "Insee, par département"]);
  if (D.M && D.M.gpd){ const g = D.M.gpd, xs = Array.from({length:60}, (_, i) => 2 + i), ys = xs.map(T_ => g.u + g.sigma/g.xi*(Math.pow(g.lam*T_, g.xi) - 1));
    T.push(["Période de retour des chocs", sv(line(ys, C.accent, 2.2)), "Modèle Poisson × GPD"]); }
  const card = ([t, svg, s]) => `<div class="sp-th"><b>${t}</b>${svg}<span>${s}</span></div>`;
  const rows = [[], [], []]; T.forEach((x, i) => rows[i % 3].push(card(x)));
  if ($("#sp-rows")) $("#sp-rows").innerHTML = rows.map(r => `<div class="sp-row"><div class="sp-track">${r.join("")}${r.join("")}${r.join("")}${r.join("")}</div></div>`).join("");
}
// splashInit : voir packages/pkg_couverture.js

// ================================================================ ACCUEIL
if (PHOTOS.accueil){ $("#h-hero").style.setProperty("--photo", `url('${PHOTOS.accueil.src}')`); $("#h-credit").textContent = `Photo : ${PHOTOS.accueil.auteur}, ${PHOTOS.accueil.licence}`; }
(EQUIPE.length ? EQUIPE : ["Deselie", "Razak", "Serges", "Nils"].map(nom => ({nom}))).forEach(m => $("#members").insertAdjacentHTML("beforeend",
  `<button class="mb" onclick="enter('equipe')" title="${m.nom}${m.role ? " · " + m.role : ""}"><i>${m.src ? `<img src="${m.src}" alt="">` : m.nom[0]}</i>${m.nom.split(" ")[0]}</button>`));
{ let k = 0; const grps = NAV.filter(n => n.items);
  $("#home-axes").innerHTML = grps.map(g => `<div class="axgrp wide" style="--gc:${g.gc}"><div class="axgh"><i>${icon(g.ic)}</i><b>${g.g}</b><span>${g.items.filter(i => !i.ap).length} principal${g.items.filter(i => !i.ap).length > 1 ? "aux" : ""}${g.items.some(i => i.ap) ? ` · ${g.items.filter(i => i.ap).length} approf.` : ""}</span></div>
    <div class="axit">${g.items.map(i => `<button class="axi" data-p="${i.id}"><span class="n">${String(++k).padStart(2, "0")}</span><span class="tx"><b>${i.t}${i.ap ? ` <em class="apt" title="approfondissement">+</em>` : ""}</b><small>${AXDESC[i.id] || ""}</small></span><span class="go">${icon("chev")}</span></button>`).join("")}</div></div>`).join("");
  $("#ax-cnt").textContent = `${k} pages · ${grps.length} parties`;
  $("#go-synth").innerHTML = icon("gauge") + "Synthèse des résultats"; $("#go-meth").innerHTML = icon("sigma") + "Modèles et formules"; }
{ const c03 = EPS.find(e => e.lab === "Canicule d'août 2003");
  $("#home-k").innerHTML = [[nf(M.total/1e6, 1) + " M", "décès quotidiens analysés"], [nf(M.n_ep), "chocs détectés en 58 ans"],
    [c03 ? "+" + nf(c03.pct, 0) + " %" : "–", "de décès en trois semaines, août 2003"], [ok("I") ? nf(D.I.cum.pt_max_an, 2) + " pt" : "–", "pire année Covid, face au choc SII annuel de 0,15 pt"]]
    .map(([a, b]) => `<div><b>${a}</b><span>${b}</span></div>`).join(""); }
const HB = {};
(function bg(){
  const cv = $("#bg"), ctx = cv.getContext("2d");
  const W = D.B && D.B.weekly, series = W ? W.obs.map((v, i) => v / W.att[i]) : Array.from({length:3000}, (_, i) => 1 + .12*Math.sin(i/8.7));
  let w, h; const t0 = performance.now();
  const size = () => { const r = devicePixelRatio || 1; w = cv.clientWidth; h = cv.clientHeight; cv.width = w*r; cv.height = h*r; ctx.setTransform(r,0,0,r,0,0); };
  size(); addEventListener("resize", size);
  (function frame(now){
    if ($("#home").classList.contains("hidden")) { requestAnimationFrame(frame); return; }
    const t = (now - t0) / 1000; ctx.clearRect(0, 0, w, h);
    drawBubbles(ctx, w, h, t, hex(C.accent), HB);
    const span = 460, off = (t * 22) % series.length, base = h * .78, amp = h * .26;
    for (let pass = 0; pass < 2; pass++){
      ctx.beginPath();
      for (let i = 0; i <= span; i++){ const k = Math.floor(off + i) % series.length, x = i / span * w, y = base - Math.sign(series[k]-1)*Math.sqrt(Math.abs(series[k]-1))*amp*.9; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      const [r_, g_, b_] = hex(C.accent); ctx.strokeStyle = `rgba(${r_},${g_},${b_},${pass ? .32 : .07})`; ctx.lineWidth = pass ? 1.4 : 7; ctx.stroke();
    }
    const gr = ctx.createLinearGradient(0, 0, w * .62, 0);
    const [r0, g0, b0] = hex(C.bg); gr.addColorStop(0, `rgba(${r0},${g0},${b0},.92)`); gr.addColorStop(.7, `rgba(${r0},${g0},${b0},.75)`); gr.addColorStop(1, `rgba(${r0},${g0},${b0},0)`);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(27,29,33,.08)"; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.moveTo(0, base); ctx.lineTo(w, base); ctx.stroke(); ctx.setLineDash([]);
    const kH = Math.floor(off + span) % series.length, yH = base - Math.sign(series[kH]-1)*Math.sqrt(Math.abs(series[kH]-1))*amp*.9;
    ctx.fillStyle = C.accent; ctx.beginPath(); ctx.arc(w - 3, yH, 3.5, 0, 6.29); ctx.fill();
    if (W){ ctx.fillStyle = C.muted; ctx.font = "600 12px Segoe UI, system-ui"; ctx.textAlign = "right"; ctx.fillText(W.t[kH].slice(0, 4), w - 12, yH - 12); }
    requestAnimationFrame(frame);
  })(t0);
})();
const BUB = [];
(function pageBg(){
  const cv = $("#pbg"), ctx = cv.getContext("2d");
  const W = D.B && D.B.weekly, series = W ? W.obs.map((v, i) => v / W.att[i]) : Array.from({length:3000}, (_, i) => 1 + .12*Math.sin(i/8.7));
  let w = 0, h = 0; const t0 = performance.now();
  const size = () => { const r = devicePixelRatio || 1; w = cv.clientWidth; h = cv.clientHeight; cv.width = w*r; cv.height = h*r; ctx.setTransform(r,0,0,r,0,0); };
  addEventListener("resize", size); new ResizeObserver(size).observe(cv);
  (function frame(now){
    requestAnimationFrame(frame);
    if ($("#app").classList.contains("hidden") || document.hidden || document.body.classList.contains("printing") || !w) return;
    const pg = $(".page.on"), col = pg ? (getComputedStyle(pg).getPropertyValue("--gc").trim() || C.accent) : C.accent;
    let rgb; try { rgb = hex(col.startsWith("#") ? col : C.accent); } catch(e) { rgb = hex(C.accent); }
    const t = (now - t0) / 1000; ctx.clearRect(0, 0, w, h);
    // ondes lentes
    for (let k = 0; k < 3; k++){
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8){ const y = h*(.55 + k*.12) + Math.sin(x/(180 + k*60) + t*(.35 + k*.12) + k) * (18 + k*8); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${.05 - k*.012})`; ctx.lineWidth = 1.2; ctx.stroke();
    }
    // bulles qui montent lentement, en oscillant
    if (!BUB.length || BUB.w !== w){ BUB.length = 0; BUB.w = w; const n = Math.round(Math.min(34, 12 + w/60));
      for (let i = 0; i < n; i++) BUB.push({x:Math.random()*w, y:Math.random()*h, r:4 + Math.pow(Math.random(), 2.2)*46, v:6 + Math.random()*16, ph:Math.random()*6.28, f:.25 + Math.random()*.5}); }
    BUB.forEach(b => {
      const y = ((b.y - t*b.v) % (h + 2*b.r) + h + 2*b.r) % (h + 2*b.r) - b.r, x = b.x + Math.sin(t*b.f + b.ph) * 22;
      const g = ctx.createRadialGradient(x - b.r*.35, y - b.r*.35, b.r*.1, x, y, b.r);
      g.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},.02)`); g.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},.075)`);
      ctx.beginPath(); ctx.arc(x, y, b.r, 0, 6.29); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},.13)`; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(x - b.r*.38, y - b.r*.38, Math.max(1, b.r*.14), 0, 6.29); ctx.fillStyle = `rgba(255,255,255,${C.bg && C.bg.startsWith("#2") ? .06 : .35})`; ctx.fill();
    });
    // électrocardiogramme des décès qui défile en bas de page
    const span = 520, off = (t * 16) % series.length, base = h * .90, amp = h * .16;
    ctx.beginPath();
    for (let i = 0; i <= span; i++){ const k = Math.floor(off + i) % series.length, x = i / span * w, y = base - Math.sign(series[k]-1)*Math.sqrt(Math.abs(series[k]-1))*amp; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},.22)`; ctx.lineWidth = 1.3; ctx.stroke();
    const kH = Math.floor(off + span) % series.length, yH = base - Math.sign(series[kH]-1)*Math.sqrt(Math.abs(series[kH]-1))*amp;
    ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},.6)`; ctx.beginPath(); ctx.arc(w - 4, yH, 3, 0, 6.29); ctx.fill();
  })(t0);
})();
function enter(id){ $("#home").classList.add("hidden"); $("#app").classList.remove("hidden"); go(id || "intro"); }
$("#enter").onclick = () => enter("intro");
$("#enter-m").onclick = () => enter("methodo");
$$(".axi").forEach(a => a.onclick = () => enter(a.dataset.p));
$("#go-synth").onclick = () => enter("synthese"); $("#go-meth").onclick = () => enter("methodo");
$("#go-home").onclick = $("#brand").onclick = () => { $("#app").classList.add("hidden"); $("#home").classList.remove("hidden"); $("#home").scrollTop = 0; setHash("#"); };

// ================================================================ GRAPHIQUES : rendu + animation d'apparition
const AX = o => Object.assign({gridcolor:C.grid, zeroline:false, linecolor:C.line, ticks:"", automargin:true, tickfont:{color:C.ink2}}, o||{});
const LAY = (o={}) => { const b = {font:{family:'"Segoe UI",system-ui,Roboto,Arial,sans-serif', size:12, color:C.ink2}, margin:{l:50,r:12,t:10,b:36}, paper_bgcolor:"rgba(0,0,0,0)", plot_bgcolor:"rgba(0,0,0,0)", showlegend:false,
  hovermode:"closest", separators:", ", hoverlabel:{bgcolor:C.surface, bordercolor:C.line, font:{color:C.ink, size:12}}};
  if (o.annotations && o.annotations.length && !o.margin) b.margin = Object.assign({}, b.margin, {t:26});
  const r = Object.assign(b, o); r.xaxis = AX(o.xaxis); r.yaxis = AX(o.yaxis); return r; };
const CFG = {displayModeBar:false, responsive:true};
const T_ = s => ({text:s, font:{size:11}});
let CUR = null, NOANIM = false;
const REG = {};
function plot(id, tr, lay, opt={}){
  const el = typeof id === "string" ? document.getElementById(id) : id; if (!el) return;
  const L = LAY(lay), page = el.closest(".page").id.slice(2);
  el._r0 = {x:L.xaxis && L.xaxis.range ? [...L.xaxis.range] : null, y:L.yaxis && L.yaxis.range ? [...L.yaxis.range] : null};   // échelle d'origine (filtre de période)
  try { traduirePlot(tr, L); } catch(e) {}
  Plotly.newPlot(el, tr, L, CFG); try { menuGraphique(el); } catch(e) {}
  if (NOANIM || opt.static){ try { appliquerPeriode(el); } catch(e) {} return; }
  // état initial : séries ramenées à la ligne de base, axes figés, puis animation à l'apparition
  const fl = el._fullLayout, fix = k => fl[k] && fl[k].range ? {range:[...fl[k].range], autorange:false} : {};
  const L2 = Object.assign({}, L, {xaxis:Object.assign({}, L.xaxis, fix("xaxis")), yaxis:Object.assign({}, L.yaxis, fix("yaxis"))});
  const yb = (fl.yaxis && fl.yaxis.range) ? Math.max(fl.yaxis.range[0], Math.min(0, fl.yaxis.range[1])) : 0;
  const xb = (fl.xaxis && fl.xaxis.range && typeof fl.xaxis.range[0] === "number") ? Math.max(fl.xaxis.range[0], Math.min(0, fl.xaxis.range[1])) : 0;
  let any = false;
  const z = tr.map(t => { const c = Object.assign({}, t);
    if (t.type === "bar" && t.orientation === "h" && Array.isArray(t.x)){ c.x = t.x.map(() => xb); any = true; }
    else if ((t.type === "bar" || t.type === "scatter") && Array.isArray(t.y) && typeof t.y[0] === "number" && !t.fill){ c.y = t.y.map(() => yb); any = true; }
    return c; });
  if (!any) { el.style.opacity = 0; (REG[page] = REG[page] || []).push({el, fade:true}); return; }
  Plotly.react(el, z, L2, CFG);
  (REG[page] = REG[page] || []).push({el, tr, L2, L});
}
function animatePage(id){
  (REG[id] || []).forEach((p, i) => setTimeout(() => {
    if (p.fade){ p.el.style.transition = "opacity .7s"; p.el.style.opacity = 1; try { appliquerPeriode(p.el); } catch(e) {} return; }
    Plotly.animate(p.el, {data:p.tr, traces:p.tr.map((_, k) => k), layout:{}}, {transition:{duration:1600, easing:"cubic-in-out"}, frame:{duration:1600, redraw:false}})
      .then(() => Plotly.react(p.el, p.tr, p.L, CFG)).then(() => { try { appliquerPeriode(p.el); } catch(e) {} });
  }, 450 + i * 280));
  REG[id] = [];
  $$(".needle", P(id)).forEach(spin);
}
function reveal(id){ const pg = P(id); pg.classList.add("shown"); animatePage(id); }

const card = (id, t, s, cls="ch", extra="") => `<div class="card rv"><h3>${t}</h3><p class="s">${s||""}</p>${extra}<div id="${id}" class="${cls}"></div></div>`;
const legend = items => `<div class="leg">${items.map(([c, l]) => `<span><i class="chip" style="background:${c}"></i>${l}</span>`).join("")}</div>`;
const li = arr => "<ul>" + arr.filter(Boolean).map(s => `<li>${s}</li>`).join("") + "</ul>";
// chaque point « À retenir » reçoit un pictogramme : hausse, baisse, alerte, coût, assurance, règle, temps, carte, info
const TAGS = {hausse:"up", baisse:"down", alerte:"warn", ok:"check", info:"info", cout:"euro", assur:"shield", regle:"scale", temps:"clock", carte:"pin"};
const LABTAG = {"Avec la température":"baisse", "Bilan":"alerte", "Causes":"info", "Chaleur":"hausse", "Choc Covid":"cout", "Choc persistant":"alerte", "Choc ponctuel":"ok",
  "Climat":"hausse", "Compensation":"alerte", "Confinement":"baisse", "Coût sociétal":"cout", "Exposition":"hausse", "Grand âge":"hausse", "Géographie":"carte", "Lecture":"info",
  "Modèle collectif":"regle", "ORSA":"assur", "Ordre de grandeur":"info", "Par épisode":"baisse", "Pour l'assureur":"assur", "Pour l'assureur santé et prévoyance":"assur",
  "Prudence":"alerte", "Régimes":"hausse", "Régression multiple":"info", "Saison":"temps", "Signature":"hausse", "Social":"alerte", "Séries interrompues":"info",
  "Température":"alerte", "Tendance":"baisse", "Vie / non-vie":"regle", "Vulnérabilité":"baisse", "À âge et sexe égaux,":"carte", "Âge":"alerte", "Récurrence":"temps"};
function tagOf(s){
  const m = s.match(/^\[\[(\w+)\]\]/); if (m) return [m[1], s.slice(m[0].length)];
  const b = s.match(/^<b>([^<]+?)\s*:?<\/b>/); if (b && LABTAG[b[1].trim()]) return [LABTAG[b[1].trim()], s];
  if (/épisodes<\/b>|chocs majeurs/.test(s)) return ["alerte", s];
  if (/assureur|ORSA|provision/i.test(s)) return ["assur", s];
  if (/régulat|Solvabilité/i.test(s)) return ["regle", s];
  if (/remonte|augmente|croît|plus tôt/i.test(s)) return ["hausse", s];
  if (/probabilité|risque/i.test(s)) return ["alerte", s];
  return ["info", s];
}
// Gabarit commun : les points « Pour l'assureur … : » sortent de « À retenir » et forment leur propre encadré, placé avant.
const ASSUR = /^(?:\[\[assur\]\])?(?:<b>)?Pour l'assureur((?: [^:<]+?)?)\s*:\s*(?:<\/b>)?\s*/;
const insList = arr => `<ul>${arr.map(x => { const [k, txt] = tagOf(x);
  return `<li><span class="bdg ${k}" title="${k}">${icon(TAGS[k] || "info")}</span><div>${txt}</div></li>`; }).join("")}</ul>`;
const ins = (arr, t="À retenir") => { arr = arr.filter(Boolean).map(fineFR);
  const as = arr.filter(x => ASSUR.test(x)).map(x => { const q = x.match(ASSUR)[1].trim(), rest = x.replace(ASSUR, "");
    const lab = /^et /.test(q) ? "Pour " + q.slice(3) + " aussi" : q ? q[0].toUpperCase() + q.slice(1) : "";
    return "[[assur]]" + (lab ? `<b>${lab} :</b> ${rest}` : rest[0].toUpperCase() + rest.slice(1)); });
  const rt = arr.filter(x => !ASSUR.test(x));
  return (as.length ? `<div class="ins assur rv"><h4>Pour l'assureur</h4>${insList(as)}</div>` : "") +
    (rt.length ? `<div class="ins rv${as.length ? " mt" : ""}"><h4>${t}</h4>${insList(rt)}</div>` : ""); };
const trend = v => { const t = String(v).trim(); return /^\+/.test(t) ? `<span class="tr" title="hausse">${icon("up")}</span>` : /^[−-]\d/.test(t) ? `<span class="tr" title="baisse">${icon("down")}</span>` : ""; };
// Cartes KPI (inspiration « Risque routier ») : [valeur, libellé, vedette, options]
// options : {lire, assur} -> carte retournable (verso « Comment le lire » / « Pour l'assureur ») ;
//           sp : série pour la mini-courbe ; d : [texte, sens] variation (sens f = favorable, d = défavorable, n = neutre)
// anneau d'une valeur en pourcentage (|v| ≤ 100) : la part se lit d'un coup d'œil
function anneauKpi(v, a){
  const m = String(v).replace(/\u2212/g, "-").match(/^\s*[+-]?\s*([\d\u00a0\u202f ]+(?:,\d+)?)\s*%\s*$/); if (!m) return "";
  const x = Math.min(100, Math.abs(parseFloat(m[1].replace(/[\u00a0\u202f ]/g, "").replace(",", ".")))); if (!isFinite(x)) return "";
  const R = 20, L = 2 * Math.PI * R, c = a ? "rgba(255,255,255,.95)" : C.accent, f = a ? "rgba(255,255,255,.25)" : C.line;
  return `<svg class="kring" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="${R}" fill="none" stroke="${f}" stroke-width="6"/>
    <circle cx="26" cy="26" r="${R}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(L * x / 100).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 26 26)"/></svg>`;
}
const kpis = (arr, notes) => { let N = []; try { N = notes ? notes() : []; } catch(e) {}
  return `<div class="kp">${arr.map(([v, l, a, o = {}], i) => { o = Object.assign({}, N[i] || {}, o);
  const flip = !!(o.lire || o.assur), na = v == null || v === "–";
  const recto = `<b>${na ? "—" : v}${na ? "" : trend(v)}</b><span>${na ? "Donnée indisponible" : l}</span>` +
    (o.d && !na ? `<em class="kd ${o.d[1] || "n"}">${o.d[0]}</em>` : "") + (o.sp && !na ? spark(o.sp, a ? "#ffffff" : (C.accent)) : (!na ? anneauKpi(v, a) : "")) +
    (flip ? `<i class="kt" aria-hidden="true">${icon("repeat")}</i>` : "");
  if (!flip) return `<div class="kpi rv ${a ? "ac" : ""}">${recto}</div>`;
  const verso = (o.lire ? `<h5>Comment le lire</h5><p>${o.lire}</p>` : "") + (o.assur ? `<h5>Pour l'assureur</h5><p>${o.assur}</p>` : "");
  return `<div class="kpi kflip rv ${a ? "ac" : ""}" tabindex="0" role="button" aria-pressed="false" aria-label="${String(na ? "Donnée indisponible" : v + " " + l).replace(/<[^>]+>/g, "").replace(/"/g, "&quot;")}. Retourner la carte pour l'explication.">
    <div class="kin"><div class="kfa">${recto}</div><div class="kfa kba">${verso}</div></div></div>`; }).join("")}</div>` };
// retournement : survol (CSS), clic, Entrée / Espace
document.addEventListener("click", e => { const k = e.target.closest(".kflip"); if (k){ k.classList.toggle("on"); k.setAttribute("aria-pressed", k.classList.contains("on")); } });
document.addEventListener("keydown", e => { const k = e.target.closest && e.target.closest(".kflip"); if (k && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); k.click(); } });
function miss(id, txt){ const el = document.getElementById(id); if (el) el.outerHTML = `<div class="miss"><b>Données à collecter</b>${txt || "Relancer <code>recuperer_donnees.py</code> puis reconstruire le tableau de bord."}</div>`; }
const P = id => $("#p-" + id);
const app = (id, html) => P(id).insertAdjacentHTML("beforeend", html);
function pband(id){ const P_ = PART_OF[id]; return P_ ? `<div class="pband printonly">Partie ${P_.n} · ${P_.t}</div>` : ""; }
// pages qui exploitent directement la température : badge « provisoire » tant que des départements sont approchés par leurs voisins
const TEMP_PAGES = new Set(["chocs", "ete", "plan", "territoires", "solva", "catnat", "route"]);
function provisoire(id){
  const px = M.temp_proxy || []; if (!px.length || !TEMP_PAGES.has(id)) return "";
  return `<span class="prov" title="Températures de ${px.length} département${px.length > 1 ? "s" : ""} (${px.join(", ")}) approchées par celles de leurs voisins, en attendant le téléchargement complet. Les chiffres de cette page peuvent encore bouger légèrement.">${icon("warn")}Provisoire<span class="pl"> : température de ${px.length} département${px.length > 1 ? "s" : ""} approchée</span></span>`;
}
// gabarit commun : question → réponse (titre) → graphiques → pour l'assureur → à retenir
function head(id, title, q){ title = fineFR(title); q = fineFR(q);
  const p = PG(id), n = NOTES[id];
  return pband(id) + `<div class="hero"${heroAttr(id)}><div class="crumb">${p.grp ? `<span>${p.grp}</span><span>›</span>` : ""}<b>${p.t}</b>${provisoire(id)}</div>
  <div class="ph"><div class="tt"><span class="hico">${icon(p.ic)}</span><div><p class="q"><span class="ql">Question</span>${q}</p><h2>${title}</h2></div></div><div class="acts noprint">
  ${n ? `<button class="lnk" onclick="openNote('${id}', false)">${icon("info")}Note explicative</button>` : ""}
  ${p.ax ? `<button class="lnk" onclick="go('methodo','m-${id}')">${icon("sigma")}Formules</button>` : ""}</div></div></div>` +
  (n ? `<div class="pnote">${n[1].map(([a, b]) => `<div><b>${a}.</b> ${b}</div>`).join("")}</div>` : "");
}
const simpleHead = (id, title, q) => pband(id) + `<div class="hero"${heroAttr(id)}><div class="crumb"><b>${PG(id).t}</b></div><div class="ph"><div class="tt"><span class="hico">${icon(PG(id).ic)}</span><div><h2>${title}</h2><p class="q">${q}</p></div></div></div></div>`;
function stagger(id){ $$(".rv", P(id)).forEach((e, i) => e.style.setProperty("--d", Math.min(i * 140, 1600) + "ms")); }

// ================================================================ NOTES EXPLICATIVES (à l'ouverture de chaque onglet)
const NOTES = {
  tendance:["Plus de décès, moins de risque", [["Question","Les décès augmentent : est-ce que le risque individuel de mourir augmente ?"],
    ["Données","Décès annuels Insee (T1DEC) ; fichier des personnes décédées nettoyé (âge, sexe, 1990-2025, hors 1997, calé sur T1DEC) ; population Insee par âge détaillé."],
    ["Modèles","Taux standardisé : taux par âge et sexe appliqués à une population de référence fixe (structure 2025). Décomposition exacte de Das Gupta : variation des décès = effet taille + effet structure par âge + effet risque."],
    ["Période","De 1990, première année où l'on connaît à la fois les décès et la population par âge, à 2025. Tests : départ en 2004 (point bas des décès) et arrêt en 2019 (avant le Covid-19) ; la conclusion ne change pas."],
    ["Lecture","La cascade part des décès de la première année et ajoute chaque effet : la hausse vient de la taille et surtout du vieillissement de la population ; le risque individuel, lui, baisse."]]],
  rythme:["Rythme saisonnier", [["Question","Quelle est la mortalité « normale » d'un jour donné, et comment ce rythme a-t-il évolué depuis 1946 ?"],
    ["Données","Décès quotidiens Insee 1968-2025 (T79JDEC), décès moyens par jour selon le mois 1946-2025 (T80DEC), décès annuels depuis 1901 (T1DEC)."],
    ["Modèle","Régression quasi-Poisson : tendance lente, saisonnalité dont l'amplitude évolue dans le temps (harmoniques × splines), jour de la semaine, jours fériés. Les jours exceptionnels sont exclus de l'ajustement."],
    ["Lecture","Un facteur de 1,15 signifie 15 % de décès de plus que la moyenne de l'année ce jour-là. Le calendrier colore chaque mois : rouge au-dessus de la moyenne, bleu en dessous."]]],
  chocs:["Chocs et causes", [["Question","Quand la mortalité s'écarte-t-elle durablement de la référence, et à quoi attribuer ces écarts ?"],
    ["Données","Décès quotidiens Insee, incidence grippale (Réseau Sentinelles), température quotidienne nationale (ERA5)."],
    ["Modèles","Détection : un choc, ce sont au moins 5 jours où les décès dépassent l'attendu d'au moins 6 % (c'est ce seuil qui décide en pratique) et de plus de 3 écarts-types. Attribution : modèle à retards distribués non linéaires (DLNM) pour la température, retards de la grippe, indicatrices des vagues de Covid-19. Régimes : chaîne de Markov cachée à 3 états."],
    ["Lecture","Les barres empilées répartissent l'excès de chaque année entre ses causes ; la courbe en U donne le risque relatif selon la température."]]],
  signature:["Signature des chocs", [["Question","Tous les chocs se ressemblent-ils ? La forme d'un épisode trahit-elle sa cause ?"],
    ["Données","Les épisodes détectés à l'onglet « Chocs et causes »."],
    ["Modèle","Mélange gaussien sur six caractéristiques (durée, pic, excès relatif, date du pic en deux coordonnées, vitesse de montée), le nombre de groupes étant choisi par le critère BIC. Le modèle ne connaît pas la cause des épisodes."],
    ["Lecture","Chaque bulle est un épisode ; la couleur est le groupe trouvé par le modèle. Le tableau donne le profil médian de chaque groupe."]]],
  moisson:["Effet moisson", [["Question","Les décès d'un choc sont-ils seulement avancés de quelques semaines, ou s'agit-il d'années de vie réellement perdues ?"],
    ["Données","Excès quotidiens de la référence ; âge au décès issu du fichier des personnes décédées (2015-2025)."],
    ["Modèle","Taux de compensation : part de l'excès cumulé « rendue » dans les 30, 60 et 90 jours qui suivent la fin de l'épisode."],
    ["Lecture","Si la courbe cumulée redescend après le point, une partie des décès n'a été qu'avancée. Si elle continue de monter, la surmortalité se prolonge."]]],
  recurrence:["Rythme des chocs", [["Question","Les chocs majeurs arrivent-ils au hasard, par grappes, ou à intervalles réguliers ?"],
    ["Données",`Dates de début des chocs majeurs (au moins ${D.E && D.E.seuils ? nf(D.E.seuils.majeur) : "—"} décès en excès pour 100 000 habitants) et des épisodes de chaleur.`],
    ["Modèle","Durées entre chocs : comparaison d'une loi exponentielle (processus de Poisson) et d'une loi de Weibull, test du rapport de vraisemblance."],
    ["Lecture","Paramètre de forme k > 1 : après un choc, le risque est d'abord faible puis remonte ; k < 1 : chocs en grappes."]]],
  ete:["Déplacement vers l'été", [["Question","Les étés deviennent-ils plus meurtriers ? Le climat change-t-il l'exposition ?"],
    ["Données","Excès de juin à septembre, température moyenne nationale (moyenne des 96 départements pondérée par la population, ERA5-Land)."],
    ["Modèle","Nombre de jours au-dessus du 99e centile estival 1968-1997 ; effet d'un degré au-dessus du seuil estimé séparément sur trois périodes."],
    ["Lecture","Comparer l'exposition (jours chauds, qui augmentent) à la vulnérabilité (effet par degré, qui baisse)."]]],
  plan:["Plan canicule", [["Question","Le dispositif lancé après la canicule de 2003 a-t-il réduit la mortalité liée à la chaleur ?"],
    ["Données","Excès estival annuel (2003 exclu), épisodes de chaleur, température quotidienne."],
    ["Modèles","Séries chronologiques interrompues (saut de niveau et de pente en 2004) ; interaction chaleur × après 2004 dans un modèle quotidien."],
    ["Limites","Effet observationnel : la climatisation et les progrès des soins coïncident avec 2004. Les décès évités sont donc une borne haute."]]],
  territoires:["Inégalités et territoires", [["Question","À âge égal, meurt-on davantage dans certains départements ? Le niveau de vie, la pauvreté ou le climat l'expliquent-ils ?"],
    ["Données","Fichier des personnes décédées (Insee, agrégé), estimations de population par âge, niveau de vie et pauvreté (Insee Filosofi), températures, CatNat, route."],
    ["Modèles","Ratio standardisé de mortalité (SMR), corrélations de rang, régression, autocorrélation spatiale (I de Moran) et grappes locales (LISA)."],
    ["Lecture","SMR = 100 : mortalité égale à la moyenne nationale à structure d'âge identique. Attention : le fichier des décès donne le département de décès, pas de domicile ; les départements dotés de grands hôpitaux ressortent plus haut (effet hôpital). Les excès pendant un choc, comparés à la mortalité habituelle du même département, sont moins touchés par ce biais. La carte se filtre par thème et par indicateur."]]],
  solva:["Solvabilité II et ORSA", [["Question","Le choc catastrophe de la formule standard est-il bien calibré ? Que coûterait une canicule de 2003 aujourd'hui ?"],
    ["Données","Chocs détectés, population, arrêtés CatNat (GASPAR)."],
    ["Modèles","Modèle collectif fréquence (Poisson) × sévérité (Pareto généralisée), VaR à 99,5 %, périodes de retour ; scénario ORSA ; corrélation de rang vie / non-vie."],
    ["Lecture","Le trait rouge marque le choc réglementaire de 0,15 point de taux de mortalité. Le simulateur ORSA se règle sur votre portefeuille."]]],
  niveau:["Niveau de vie et pauvreté", [["Question","À âge égal, les départements les plus modestes ont-ils une mortalité plus élevée ? Le niveau de vie protège-t-il des chocs (Covid, canicules, grippe) ?"],
    ["Données","Niveau de vie médian et taux de pauvreté par département (Insee, Filosofi, via le comparateur de territoires) ; SMR et excès de décès par département (fichier des décès)."],
    ["Modèles","Quintiles de niveau de vie (cinq groupes de départements de taille égale), corrélations de rang de Spearman, puis régression de la mortalité sur la pauvreté en tenant compte de la densité, de l'âge et du climat."],
    ["Lecture","Quintile 1 : les 20 % de départements au niveau de vie le plus bas ; quintile 5 : les 20 % les plus aisés. ρ > 0 avec la pauvreté : plus un département est pauvre, plus l'indicateur est élevé."]]],
  catnat:["CatNat et non-vie", [["Question","Les épisodes de chaleur qui tuent frappent-ils aussi l'assurance dommages ? La corrélation nulle entre vie et non-vie de Solvabilité II est-elle tenable ?"],
    ["Données","Arrêtés de catastrophe naturelle par commune depuis 1982 (Géorisques, base GASPAR) ; température estivale ; surmortalité estivale ; excès de décès par département."],
    ["Modèles","Comptage des reconnaissances communales par année et par type de péril ; corrélations de rang (Spearman) au niveau national annuel et au niveau départemental ; années extrêmes communes aux deux risques."],
    ["Lecture","Un point par année : en abscisse le nombre de communes reconnues en sécheresse, en ordonnée la température de l'été ou la surmortalité estivale."]]],
  risque:["Gestion des risques : simulateur", [["Question","Combien de capital un assureur doit-il immobiliser pour son risque de mortalité, et comment le réduire ?"],
    ["Principe","Vous décrivez un portefeuille (profil d'âge, taille, capital décès, région). L'outil simule 20 000 années possibles en combinant la mortalité de base par âge et les chocs du modèle collectif Poisson × Pareto généralisée, calibrés sur 58 ans de données."],
    ["Résultats","Sinistralité attendue, VaR à 99,5 % (horizon un an, comme Solvabilité II), capital du modèle interne comparé à la formule standard, effet de la réassurance et de la prévention, tests de résistance sur les chocs historiques."],
    ["Lecture","Réglez les paramètres puis cliquez sur « Lancer la simulation » : les chiffres et graphiques se recalculent sur 20 000 années simulées. Le verdict en bas du panneau dit si la réassurance choisie est rentable au coût du capital de 6 %."]]],
  sante:["Santé et coût sociétal", [["Question","Que coûtent les chocs de mortalité au système de santé et à la société ?"],
    ["Données","Comptes de la santé (Eurostat, SHA) 2006-2025 : dépense courante, par habitant, en % du PIB, par fonction de soins ; population par âge."],
    ["Modèles","Tendance log-linéaire 2006-2019 et surcoût par rapport à cette tendance (même logique « référence + excès » que pour les décès) ; élasticité de la dépense de longue durée au nombre de personnes de 85 ans et plus ; valeur statistique de la vie."],
    ["Lecture","L'aire au-dessus de la tendance est le surcoût du choc. Les indices base 100 comparent la croissance de la dépense à celle du grand âge."]]],
  route:["Route et assurance automobile", [["Question","La mortalité routière suit-elle le même rythme que la mortalité générale ? Que retenir pour l'assureur automobile ?"],
    ["Données","Bases annuelles des accidents corporels (BAAC, ONISR) 2005-2025, agrégées par jour, département, âge et catégorie d'usager."],
    ["Modèle","GLM de Poisson mensuel : tendance, mois, confinements de 2020."],
    ["Lecture","Comparer le profil mensuel de la route (pic estival) à celui de la mortalité générale (pic hivernal)."]]],
};
let pendingReveal = null;
function openNote(id, first){
  const n = NOTES[id], p = PG(id); if (!n) return;
  $("#m-i").innerHTML = icon(p.ic); $("#m-k").textContent = "Note explicative" + (p.grp ? " · " + p.grp : ""); $("#m-t").textContent = n[0];
  const PIC = {question:"help", "données":"db", "donnée":"db", "modèle":"sigma", "modèles":"sigma", lecture:"eye", "pour l'assureur":"shield", limite:"alert", limites:"alert", "méthode":"sigma", "résultat":"trend", "résultats":"trend", principe:"gear", "intérêt":"bulb"};
  const ph = photoOf(id); $("#m-ph").innerHTML = ph ? `<img src="${ph.src}" alt="${ph.sujet}"><span>${ph.sujet} · photo ${ph.auteur}, ${ph.licence}</span>` : ""; $("#m-ph").hidden = !ph;
  $("#m-b").innerHTML = n[1].map(([a, b]) => `<div class="row"><b><span class="emo">${icon(PIC[a.toLowerCase()] || "info")}</span>${a}</b><div>${b}</div></div>`).join("");
  $("#m-meth").onclick = () => { closeNote(); go("methodo", "m-" + id); };
  pendingReveal = first ? id : null;
  $("#modal").classList.remove("hidden");
}
function closeNote(){ $("#modal").classList.add("hidden"); if (pendingReveal){ const id = pendingReveal; pendingReveal = null; setTimeout(() => reveal(id), 120); } }
$("#m-ok").onclick = closeNote;
$("#modal").onclick = e => { if (e.target.id === "modal") closeNote(); };
const SEEN = {};

// ================================================================ NAVIGATION
const RENDER = {}, DONE = {};
function go(id, anchor){
  if (!PG(id)) id = "intro";
  CUR = id;
  $$(".ni[data-p]").forEach(b => b.classList.toggle("on", b.dataset.p === id));
  const grpEl = $(`.ni[data-p="${id}"]`), gOpen = grpEl && grpEl.closest(".gr");
  $$(".gr").forEach(g => g.classList.toggle("open", g === gOpen));
  $$(".page").forEach(p => p.classList.toggle("on", p.id === "p-" + id));
  const pg = P(id);
  if (!DONE[id]){ DONE[id] = true; try { RENDER[id](); } catch (e) { console.error(id, e); } try { navScene(id); } catch (e) { console.error(e); } stagger(id); }
  else { $$(".js-plotly-plot", pg).forEach(g => Plotly.Plots.resize(g)); }
  try { progression(id); } catch (e) {}
  // rejouer l'apparition à chaque visite
  pg.classList.remove("shown");
  // la note explicative s'ouvre au clic seulement (bouton « Note explicative » du bandeau) : la page s'affiche directement
  requestAnimationFrame(() => reveal(id));
  scrollTo(0, 0);
  if (anchor) setTimeout(() => { const a = document.getElementById(anchor); if (a) a.scrollIntoView({behavior:"smooth"}); }, 250);
  setHash("#" + id);
}
$("#nav").addEventListener("click", e => { const b = e.target.closest(".ni[data-p]"); if (b) go(b.dataset.p); });

// ================================================================ CARTE
const TIP = $("#tip");
function tipShow(ev, html){ TIP.innerHTML = html; TIP.style.display = "block"; TIP.style.left = Math.min(ev.clientX + 14, innerWidth - 280) + "px"; TIP.style.top = ev.clientY + 12 + "px"; }
const tipHide = () => TIP.style.display = "none";
const mixHex = (a, b, t) => { const A = hex(a), B = hex(b); return "#" + A.map((v, i) => Math.round(v + (B[i]-v)*t).toString(16).padStart(2, "0")).join(""); };
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return "rgb(" + A.map((v, i) => Math.round(v + (B[i]-v)*t)).join(",") + ")"; };
function ramp(st, t){ t = Math.max(0, Math.min(1, t)); const n = st.length - 1, i = Math.min(n - 1, Math.floor(t*n)); return mix(st[i], st[i+1], t*n - i); }
const RAMPS = {seq:["#f1f0ed","#9aa7b8","#2c3440"], heat:["#fbf1ea","#f0a37f","#a63c14"], div:["#2a78d6","#f3f2ef","#b42318"], green:["#eef5ef","#86c08f","#1e5d33"]};
function drawMap(el, vals, o){
  const K = D.carte, v = Object.values(vals).filter(x => x != null && isFinite(x));
  if (!o.cat && !v.length){ el.innerHTML = `<div class="miss"><b>Indicateur indisponible</b></div>`; return; }
  const srt = [...v].sort((a, b) => a - b), q = p => srt[Math.round(p * (srt.length - 1))];
  const lo = o.lo ?? q(.02), hi = o.hi ?? q(.98), st = RAMPS[o.ramp || "seq"];
  const tt = x => o.div ? (x < o.mid ? .5 * Math.max(0, (x - lo) / ((o.mid - lo) || 1)) : .5 + .5 * Math.min(1, (x - o.mid) / ((hi - o.mid) || 1))) : (x - lo) / ((hi - lo) || 1);
  const col = x => x == null ? "#e9e7e3" : (o.cat ? o.cat[x] : ramp(st, tt(x)));
  el.innerHTML = `<div class="mapbox"><svg viewBox="-2 -2 ${K.w+4} ${K.h+4}" role="img" aria-label="${o.lab}"><g class="tuiles"></g>` + Object.entries(K.p).map(([c, d]) => `<path d="${d}" data-c="${c}" fill="${col(vals[c])}"/>`).join("") + `</svg>${carteCtrl()}</div>` +
    (o.cat ? `<div class="leg" style="margin-top:6px">${Object.entries(o.catlab).map(([k, l]) => `<span><i class="chip" style="background:${o.cat[k]}"></i>${l}</span>`).join("")}</div>`
           : `<div class="ramp">${o.fmt(lo)}<i style="background:linear-gradient(90deg,${st.join(",")})"></i>${o.fmt(hi)}${o.div ? `<span>· centre ${o.fmt(o.mid)}</span>` : ""}<span>${o.unit || ""}</span></div>`);
  $$("path", el).forEach(p => {
    p.onmousemove = ev => { const c = p.dataset.c, x = vals[c]; tipShow(ev, `<b>${(D.G && D.G.noms && D.G.noms[c]) || c} (${c})</b><br>${o.lab} : ${x == null ? "–" + (D.G && D.G.seuil_effectif ? ` <span>moins de ${nf(D.G.seuil_effectif)} décès attendus : non affiché</span>` : "") : (o.cat ? o.catlab[x] : o.fmt(x) + " " + (o.unit || ""))}`); };
    p.onmouseleave = tipHide; });
  carteInteractive(el);
}
function indicateurs(){
  const G = D.G || {}, ind = G.ind || {}, L = [];
  const add = (k, lab, grp, o) => { const v = ind[k]; if (v && Object.keys(v).length) L.push(Object.assign({k, lab, grp, vals:v}, o)); };
  add("smr", `SMR ${G.k && G.k.annees || ""} par département de décès (effet hôpital inclus)`, "Mortalité", {ramp:"div", div:true, mid:100, fmt:x => nf(x, 0), unit:"(100 = France)"});
  add("smr_cov", "SMR pendant le Covid (2020-2022)", "Mortalité", {ramp:"div", div:true, mid:100, fmt:x => nf(x, 0), unit:"(100 = France)"});
  Object.entries(G.evs || {}).forEach(([k, l]) => add(k, `${l} : excès de décès`, "Chocs", {ramp:"div", div:true, mid:0, fmt:x => sgn(x, 0) + " %"}));
  add("p75", "Part des 75 ans et plus (2026)", "Exposition", {ramp:"seq", fmt:x => nf(x, 1) + " %"});
  add("ev75", "Évolution des 75 ans et plus (2016-2026)", "Exposition", {ramp:"seq", fmt:x => sgn(x, 0) + " %"});
  add("niv", "Niveau de vie médian", "Socio-économie", {ramp:"green", fmt:x => nf(x, 0) + " €"});
  add("pauv", "Taux de pauvreté", "Socio-économie", {ramp:"heat", fmt:x => nf(x, 1) + " %"});
  add("dens", "Densité de population", "Socio-économie", {ramp:"seq", fmt:x => nf(x, 0), unit:"hab./km²", lo:20, hi:1000});
  add("t22", "Anomalie de température, été 2022", "Climat", {ramp:"heat", fmt:x => sgn(x, 1) + " °C"});
  add("tete", "Température estivale moyenne", "Climat", {ramp:"heat", fmt:x => nf(x, 1) + " °C"});
  add("catnat", "Arrêtés CatNat depuis 2015", "Non-vie", {ramp:"seq", fmt:x => nf(x, 0)});
  add("seche", "Arrêtés sécheresse depuis 2015", "Non-vie", {ramp:"heat", fmt:x => nf(x, 0)});
  add("route", "Tués sur la route pour 100 000 habitants", "Route", {ramp:"heat", fmt:x => nf(x, 1)});
  if (G.lisa && Object.keys(G.lisa).length) L.push({k:"lisa", lab:"Grappes spatiales de surmortalité (LISA)", grp:"Mortalité", vals:G.lisa,
    cat:{HH:C.bad, BB:C.hiver, HB:"#f0a37f", BH:"#9cc0ea", ns:"#e9e7e3"}, catlab:{HH:"Haut entouré de haut", BB:"Bas entouré de bas", HB:"Haut entouré de bas", BH:"Bas entouré de haut", ns:"Non significatif"}, fmt:x => x});
  return L;
}
function mapWidget(host, defKey){
  const L = indicateurs(); if (!L.length){ host.innerHTML = `<div class="miss"><b>Carte indisponible</b></div>`; return; }
  const grps = [...new Set(L.map(x => x.grp))];
  host.innerHTML = `<div class="sel noprint"><select class="f-grp"><option value="">Tous les thèmes</option>${grps.map(g => `<option>${g}</option>`).join("")}</select><select class="f-ind"></select></div>
    <div class="g" style="grid-template-columns:1.6fr 1fr;align-items:start"><div class="map"></div><div class="rank"></div></div>`;
  const fg = $(".f-grp", host), fi = $(".f-ind", host), mp = $(".map", host), rk = $(".rank", host);
  const fill = () => { const g = fg.value; fi.innerHTML = L.filter(x => !g || x.grp === g).map(x => `<option value="${x.k}">${x.lab}</option>`).join(""); };
  const nm = c => (D.G && D.G.noms && D.G.noms[c]) || c;
  const show = () => { const x = L.find(y => y.k === fi.value) || L[0]; drawMap(mp, x.vals, x);
    if (x.cat){ const cnt = {}; Object.values(x.vals).forEach(v => cnt[v] = (cnt[v]||0) + 1);
      rk.innerHTML = `<b class="h">Répartition</b>` + Object.entries(x.catlab).map(([k, l]) => `<div><span>${l}</span><b>${cnt[k]||0}</b></div>`).join(""); return; }
    const s = Object.entries(x.vals).filter(([, v]) => v != null).sort((a, b) => b[1] - a[1]);
    const vmax = Math.max(...s.map(e => Math.abs(e[1]))) || 1, ligne = ([c, v], i, rg) => `<div class="rk"><em>${rg}</em><span>${nm(c)}</span><i style="width:${(100 * Math.abs(v) / vmax).toFixed(0)}%"></i><b>${x.fmt(v)}</b></div>`;
    rk.innerHTML = `<b class="h">Les plus élevés</b>` + s.slice(0, 8).map((e, i) => ligne(e, i, i + 1)).join("") +
      `<b class="h">Les plus bas</b>` + s.slice(-5).reverse().map((e, i) => ligne(e, i, s.length - i)).join(""); };
  fill(); if (defKey && L.find(x => x.k === defKey)) fi.value = defKey;
  fg.onchange = () => { fill(); show(); }; fi.onchange = show; show();
}

// ================================================================ JAUGES À AIGUILLE
function gauge(o){
  const v = o.v == null ? null : +o.v, mn = o.min, mx = o.max, t = v == null ? 0 : Math.max(0, Math.min(1, (v - mn) / (mx - mn)));
  const arc = (a0, a1, r) => { const p = a => [100 + r*Math.cos(Math.PI*(1 - a)), 100 - r*Math.sin(Math.PI*(1 - a))]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`; };
  let s = ""; const N = 30;
  const gcol = o.gc || C.accent, rs = [C.line, mixHex(C.line, gcol, .45), gcol];
  for (let i = 0; i < N; i++) s += `<path d="${arc(i/N + .003, (i+1)/N - .003, 80)}" stroke="${ramp(rs, i/(N-1))}" stroke-width="14" fill="none"/>`;
  for (let i = 0; i <= 10; i++){ const a = Math.PI*(1 - i/10); s += `<line x1="${100 + 64*Math.cos(a)}" y1="${100 - 64*Math.sin(a)}" x2="${100 + (i % 5 ? 68 : 70)*Math.cos(a)}" y2="${100 - (i % 5 ? 68 : 70)*Math.sin(a)}" stroke="#b9b4ac" stroke-width="1"/>`; }
  if (o.seuil != null){ const a = Math.PI*(1 - (o.seuil - mn)/(mx - mn)); s += `<line x1="${100 + 60*Math.cos(a)}" y1="${100 - 60*Math.sin(a)}" x2="${100 + 95*Math.cos(a)}" y2="${100 - 95*Math.sin(a)}" stroke="${C.accent}" stroke-width="3"/>`; }
  const dec = o.dec != null ? o.dec : (v != null && Math.abs(v) < 10 && v % 1 ? (Math.abs(v) < 1 ? 2 : 1) : 0);
  return `<div class="gauge"><svg viewBox="0 0 200 114">${s}
    <text x="16" y="113" font-size="10" fill="${C.muted}">${nf(mn, mn % 1 ? 1 : 0)}</text><text x="184" y="113" font-size="10" fill="${C.muted}" text-anchor="end">${nf(mx, mx % 1 ? 1 : 0)}</text>
    <g class="jit"><g class="needle" data-t="${t}" style="transform-origin:100px 100px;transform:rotate(-90deg)"><path d="M98,100 L100,24 L102,100 Z" fill="${C.ink}"/><path d="M98.5,100 L100,112 L101.5,100 Z" fill="${C.muted}"/></g></g>
    <circle cx="100" cy="100" r="7.5" fill="${C.ink}"/><circle cx="100" cy="100" r="2.6" fill="${C.surface}"/></svg>
    <div class="val" data-v="${v == null ? "" : v}" data-min="${mn}" data-dec="${dec}" data-fmt="${(o.fmt || "{v}").replace(/"/g, "&quot;")}">${v == null ? "–" : (o.fmt || "{v}").replace("{v}", nf(v, dec))}</div><div class="lab">${o.lab}</div></div>`;
}
// l'aiguille balaie tout le cadran puis se pose sur la valeur, le compteur défile en même temps
function spin(nd){
  const t = +nd.dataset.t, val = nd.closest(".gauge").querySelector(".val"), v = val.dataset.v === "" ? null : +val.dataset.v, mn = +val.dataset.min, dec = +val.dataset.dec, fmt = val.dataset.fmt;
  const T = 2300, t0 = performance.now(), target = t*180 - 90;
  const ease = x => 1 - Math.pow(1 - x, 3), back = x => 1 + 2.2*Math.pow(x - 1, 3) + 1.2*Math.pow(x - 1, 2);
  (function step(now){
    const u = Math.min(1, (now - t0) / T); let a;
    if (u < .42) a = -90 + 180 * ease(u / .42);                       // balayage complet
    else { const w = (u - .42) / .58; a = 90 + (target - 90) * back(w); } // retour avec léger rebond
    nd.style.transform = `rotate(${a}deg)`;
    if (v != null){ const w = u < .42 ? 0 : Math.min(1, (u - .42) / .5); val.textContent = fmt.replace("{v}", nf(mn + (v - mn) * ease(w), dec)); }
    if (u < 1) requestAnimationFrame(step); else if (v != null) val.textContent = fmt.replace("{v}", nf(v, dec));
  })(t0);
}


// annexe de page : détails statistiques utiles au spécialiste, hors du fil de lecture
const annexe = (html, sous = "Pour aller plus loin : ces graphiques détaillent les résultats ci-dessus, sans être nécessaires à la lecture") =>
  `<section class="annexe mt"><div class="annexe-h"><span class="annexe-k">Annexe</span><h3>Détails statistiques</h3><p class="s">${sous}</p></div>${html}</section>`;
