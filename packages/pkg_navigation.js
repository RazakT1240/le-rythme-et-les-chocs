// ================================================================ NAVIGATION ENTRE SCÈNES (inspiration « Risque routier »)
// Le fil principal se lit de scène en scène : phrase de liaison, boutons précédente / suivante, barre de progression.
// Les approfondissements (ap) renvoient à leur scène principale. Aucun chiffre dans les liaisons.
const FIL = ["intro", "synthese", "tendance", "rythme", "chocs", "territoires", "ete", "solva", "tables", "risque", "conclusion", "methodo", "equipe"];
const PONTS = {
  intro: "Avant le détail, les chiffres clés de chaque axe.",
  synthese: "Premier constat : il y a de plus en plus de décès. Le risque augmente-t-il pour autant ?",
  tendance: "Le risque baisse, mais il n'est pas réparti également dans l'année. Place au rythme.",
  rythme: "Ce rythme se prévoit. Ce qui coûte, ce sont les moments où il casse.",
  chocs: "On sait quand les chocs surviennent et d'où ils viennent. Reste à savoir qui ils frappent, et où.",
  territoires: "Parmi les causes, l'une progresse : la chaleur.",
  ete: "Que pèsent ces chocs pour un assureur, et le cadre prudentiel les couvre-t-il ?",
  solva: "Ces chocs se mesurent en population générale. Que disent-ils face aux tables des assureurs ?",
  tables: "Ce qui vaut pour la population vaut-il pour un portefeuille ? À vous d'en régler les hypothèses.",
  risque: "Ce que l'actuaire en retient : trois recommandations.",
  conclusion: "Pour vérifier chaque chiffre : les méthodes et les formules.",
  methodo: "Ceux qui ont construit ce tableau de bord.",
};
// scène principale de rattachement d'une page d'approfondissement : la première page de sa partie qui est dans le fil
const parentFil = id => { const p = PG(id); if (!p || !p.grp) return null; const g = NAV.find(n => n.g === p.grp); return g ? (g.items.find(i => FIL.includes(i.id)) || {}).id : null; };
const lienNav = (id, sens) => id && PG(id) ? `<button class="sn-b ${sens}" onclick="go('${id}')">${sens === "prec" ? icon("menu") : ""}<span><small>${sens === "prec" ? "Scène précédente" : sens === "retour" ? "Retour à" : sens === "page" ? "Page suivante" : "Scène suivante"}</small>${PG(id).t}</span>${sens !== "prec" && sens !== "retour" ? icon("chev") : ""}</button>` : "<span></span>";

// pictogramme choisi d'après le libellé du KPI (aucun emoji : icônes au trait du jeu de l'application)
// mots entiers, accents compris (« détectés » ne doit pas déclencher « été »)
const MOT = w => new RegExp("(^|[^a-zà-ÿ])(" + w + ")([^a-zà-ÿ]|$)", "i");
const PICTO = [[MOT("€|coût|dépense|pib"), "euro"], [MOT("route|tués sur la route|automobile"), "car"], [MOT("smr|moran|département|territoire|pauvreté|quintile"), "pin"],
  [MOT("chaleur|°c|canicule|été|température|degré"), "thermo"], [MOT("grippe|hiver|épidémies?"), "activity"], [MOT("assureur|sii|solvabilité|capital|var|orsa|réassurance"), "shield"],
  [MOT("chocs?|épisodes?|pic"), "zap"], [MOT("jours?|ans|semaines?|durée|décennie"), "clock"], [MOT("risque|taux|probabilité"), "gauge"], [MOT("décès|morts?|vie"), "heart"]];
function pictos(id){ $$(".kpi", P(id)).forEach(k => { if (k.querySelector(".spk, .kpic")) return; const face = k.querySelector(".kfa") || k, txt = face.textContent, m = PICTO.find(([re]) => re.test(txt));   /* recto seulement */
  face.insertAdjacentHTML("beforeend", `<span class="kpic" aria-hidden="true">${icon(m ? m[1] : (PG(id) || {}).ic || "pulse")}</span>`); }); }
// « À retenir » allégé : trois points visibles, deux lignes chacun ; le reste se déplie (textes inchangés, impression complète)
const RETENIR_VISIBLES = 3;
function replier(id){ $$(".ins:not(.assur)", P(id)).forEach(b => { const li = b.querySelectorAll("li"); if (b.dataset.rep || li.length < 2) return;
  b.dataset.rep = "1"; b.classList.add("replie"); li.forEach((x, i) => { if (i >= RETENIR_VISIBLES) x.classList.add("plus"); });
  const n = li.length, bt = document.createElement("button"); bt.className = "rep-bt"; bt.type = "button"; bt.setAttribute("aria-expanded", "false");
  const lib = () => b.classList.contains("replie") ? (n > RETENIR_VISIBLES ? `Tout lire (${n} points)` : "Tout lire") : "Réduire";
  bt.textContent = lib(); bt.onclick = () => { b.classList.toggle("replie"); bt.setAttribute("aria-expanded", String(!b.classList.contains("replie"))); bt.textContent = lib(); };
  b.appendChild(bt); }); }
function navScene(id){
  const pg = P(id); if (!pg || pg.querySelector(".snav")) return;
  try { pictos(id); } catch(e) {}
  try { replier(id); } catch(e) {}
  const k = FIL.indexOf(id);
  let html;
  if (k >= 0){
    const ap = (NAV.find(n => n.items && n.items.some(i => i.id === id)) || {items:[]}).items.filter(i => i.ap);
    html = (PONTS[id] ? `<p class="sn-pont">${PONTS[id]}</p>` : "") +
      (ap.length ? `<div class="sn-ap"><span>Pour aller plus loin :</span>${ap.map(i => `<button onclick="go('${i.id}')">${icon(i.ic)}${i.t}</button>`).join("")}</div>` : "") +
      `<div class="sn-row">${lienNav(FIL[k - 1], "prec")}${k < FIL.length - 1 ? lienNav(FIL[k + 1], "suiv") : `<button class="sn-b suiv" onclick="$('#app').classList.add('hidden');$('#home').classList.remove('hidden')"><span><small>Fin du parcours</small>Retour à l'accueil</span>${icon("home")}</button>`}</div>`;
  } else {
    const par = parentFil(id), i = PAGES.findIndex(p => p.id === id), nx = PAGES[i + 1];
    html = `<div class="sn-row">${lienNav(par, "retour")}${nx ? lienNav(nx.id, "page").replace('class="sn-b page"', 'class="sn-b suiv"') : "<span></span>"}</div>`;
  }
  pg.insertAdjacentHTML("beforeend", `<nav class="snav noprint" aria-label="Navigation entre les scènes">${html}</nav>`);
  // numéro de scène dans le fil d'Ariane
  const cr = pg.querySelector(".hero .crumb");
  if (cr && k >= 0) cr.insertAdjacentHTML("beforeend", `<span class="sn-num">Scène ${k + 1} / ${FIL.length}</span>`);
}
function progression(id){
  let b = $("#sprog"); if (!b){ $("#main").insertAdjacentHTML("afterbegin", `<div id="sprog" aria-hidden="true"><i></i></div>`); b = $("#sprog"); }
  const k = FIL.indexOf(id), par = k >= 0 ? k : FIL.indexOf(parentFil(id));
  $("i", b).style.width = par >= 0 ? (100 * (par + 1) / FIL.length).toFixed(1) + "%" : "0";
}
