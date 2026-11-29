// ================================================================ TRADUCTION FRANÇAIS / ANGLAIS
// Le français est la langue source. En anglais, chaque texte affiché est cherché dans un dictionnaire
// (assets/i18n/en.json, intégré par build.py) après avoir remplacé ses nombres par « § » ; les nombres sont
// remis dans l'ordre, au format anglais (1,234.5). Un texte absent du dictionnaire reste en français.
let LANGUE = "fr"; try { LANGUE = localStorage.getItem("systole_langue") || "fr"; } catch(e) {}
const DICT_EN = /*__I18N_EN__*/{};
const NUM_RE = /[+−\-]?\d[\d   ]*(?:,\d+)?/g;
const normI18n = t => t.replace(/\s+/g, " ").trim().replace(NUM_RE, "§");
const nombreEN = n => n.trim().replace(/,(\d+)$/, ".$1").replace(/[   ](?=\d{3}(?:\D|$))/g, ",");   // décimale dabord, puis milliers
function traduireTexte(t){
  if (LANGUE !== "en" || !t) return t;
  const k = normI18n(t), en = DICT_EN[k];
  // nombre seul suivi d'une unité courte (millions, points, pourcentage, multiplicateur) : on convertit juste le nombre
  if (!en){ return /\d/.test(t) && /^[^A-Za-zÀ-ÿ]*(?:[A-Za-zÀ-ÿ€‰]{1,3}\.?)?[^A-Za-zÀ-ÿ]*$/.test(t.replace(/\s+/g, " ").trim()) ? t.replace(NUM_RE, m => nombreEN(m.trim()) + (/\s$/.test(m) ? " " : "")) : t; }
  const nums = t.replace(/\s+/g, " ").trim().match(NUM_RE) || [], parts = en.split("§");
  if (parts.length - 1 !== nums.length) return t;   // nombre de nombres différent : on garde l'original
  const out = parts.reduce((a, p, i) => a + p + (i < nums.length ? nombreEN(nums[i].trim()) : ""), "");
  const deb = t.match(/^\s*/)[0], fin = t.match(/\s*$/)[0]; return deb + out + fin;
}
// un nœud déjà traduit n'est pas retraduit (« 34,207 » se lirait sinon comme une décimale française)
const DEJA_EN = new WeakMap();
function trNoeud(x){ if (DEJA_EN.get(x) === x.nodeValue) return; const v = traduireTexte(x.nodeValue); if (v !== x.nodeValue) x.nodeValue = v; DEJA_EN.set(x, x.nodeValue); }
function traduire(root){
  if (LANGUE !== "en" || !root) return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode:n => { const p = n.parentElement;
    return !p || /^(SCRIPT|STYLE)$/.test(p.tagName) || p.closest(".js-plotly-plot") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }});
  const nodes = []; let n; while ((n = tw.nextNode())) nodes.push(n);
  nodes.forEach(trNoeud);
  (root.querySelectorAll ? root.querySelectorAll("[title],[aria-label],[placeholder]") : []).forEach(e => ["title", "aria-label", "placeholder"].forEach(a => {
    const v = e.getAttribute(a); if (v){ const w = traduireTexte(v); if (w !== v) e.setAttribute(a, w); } }));
}
// graphiques Plotly : titres d'axes, légendes, annotations et noms de séries traduits avant le dessin
// libellés de données (épisodes, mois) : mots courants remplacés un à un
const MOTS_EN = [[/Grippe de Hong Kong/g, "Hong Kong flu"], [/\bGrippe\b/g, "Flu"], [/\bHiver\b/g, "Winter"], [/\bCanicule\b/g, "Heatwave"],
  [/\bChaleur\b/g, "Heat"], [/\bcumulé\b/g, "cumulated"], [/\bannée\b/g, "year"], [/\b(\d+) ans\b/g, "$1 years"], [/\b1re vague\b/g, "1st wave"],
  [/\b2e vague\b/g, "2nd wave"], [/\b3e vague\b/g, "3rd wave"], [/\bvague\b/g, "wave"], [/\bd'août\b/g, "Aug."], [/\bde juillet\b/g, "July"],
  [/\bjanv\./g, "Jan."], [/\bfévr\./g, "Feb."], [/\bmars\b/g, "Mar."], [/\bavr\./g, "Apr."], [/\bmai\b/g, "May"], [/\bjuin\b/g, "June"],
  [/\bjuil\./g, "July"], [/\baoût\b/g, "Aug."], [/\bsept\./g, "Sept."], [/\boct\./g, "Oct."], [/\bnov\./g, "Nov."], [/\bdéc\./g, "Dec."],
  [/\bHors épisode\b/g, "Outside episodes"], [/\bAutre\b/g, "Other"], [/\bAutres\b/g, "Others"]];
const libelleEN = v => { if (typeof v !== "string" || v.length > 70) return v; const t = traduireTexte(v); if (t !== v) return t;
  let r = v; MOTS_EN.forEach(([a, b]) => { r = r.replace(a, b); }); return r; };
function traduirePlot(tr, lay){
  if (LANGUE !== "en") return;
  tr.forEach(x => ["x", "y", "labels", "text"].forEach(k => { if (Array.isArray(x[k]) && x[k].some(v => typeof v === "string")) x[k] = x[k].map(libelleEN); }));
  if (lay){ lay.separators = ".,"; ["xaxis", "yaxis", "yaxis2", "xaxis2"].forEach(a => { const ax = lay[a]; if (ax && Array.isArray(ax.ticktext)) ax.ticktext = ax.ticktext.map(libelleEN); }); }
  const t = o => { if (!o) return; if (typeof o.text === "string") o.text = traduireTexte(o.text.replace(/<[^>]+>/g, m => m)); };
  tr.forEach(x => { if (typeof x.name === "string") x.name = traduireTexte(x.name); });
  if (lay){ ["xaxis", "yaxis", "yaxis2", "xaxis2"].forEach(a => { if (lay[a] && lay[a].title) { if (typeof lay[a].title === "string") lay[a].title = traduireTexte(lay[a].title); else t(lay[a].title); } });
    (lay.annotations || []).forEach(a => { if (typeof a.text === "string") a.text = traduireTexte(a.text); }); }
}
// tout ce qui apparaît ensuite (pages, fenêtres, infobulles) est traduit au vol
if (LANGUE === "en"){
  document.documentElement.lang = "en";
  new MutationObserver(ms => ms.forEach(m => { m.addedNodes.forEach(n => { if (n.nodeType === 1) traduire(n); else if (n.nodeType === 3 && n.parentElement && !n.parentElement.closest(".js-plotly-plot")) trNoeud(n); });
    if (m.type === "characterData" && m.target.parentElement && !m.target.parentElement.closest(".js-plotly-plot")) trNoeud(m.target); }))
    .observe(document.body, {childList:true, subtree:true, characterData:true});
}
// bouton de langue (menu latéral, couverture, accueil)
function boutonLangue(){
  const b = `<div class="langue" role="group" aria-label="Langue"><button data-l="fr" class="${LANGUE === "fr" ? "on" : ""}">FR</button><button data-l="en" class="${LANGUE === "en" ? "on" : ""}">EN</button></div>`;
  ["#themes0", "#themes1", "#themes2"].forEach(s => { const e = document.querySelector(s); if (e && !e.parentElement.querySelector(".langue")) e.insertAdjacentHTML("beforebegin", b); });
  document.querySelectorAll(".langue button").forEach(x => x.onclick = () => { try { localStorage.setItem("systole_langue", x.dataset.l); } catch(e) {} location.reload(); });
}
