// ================================================================ NAVIGATION ENTRE SCÈNES (inspiration « Risque routier »)
// Le fil principal se lit de scène en scène : phrase de liaison, boutons précédente / suivante, barre de progression.
// Les approfondissements (ap) renvoient à leur scène principale. Aucun chiffre dans les liaisons.
const FIL = ["intro", "synthese", "tendance", "rythme", "chocs", "territoires", "ete", "solva", "risque", "conclusion", "methodo", "equipe"];
const PONTS = {
  intro: "Avant le détail, les chiffres clés de chaque axe.",
  synthese: "Premier constat : il y a de plus en plus de décès. Le risque augmente-t-il pour autant ?",
  tendance: "Le risque baisse, mais il n'est pas réparti également dans l'année. Place au rythme.",
  rythme: "Ce rythme se prévoit. Ce qui coûte, ce sont les moments où il casse.",
  chocs: "On sait quand les chocs surviennent et d'où ils viennent. Reste à savoir qui ils frappent, et où.",
  territoires: "Parmi les causes, l'une progresse : la chaleur.",
  ete: "Ces chocs ont un prix. Combien, et pour qui ?",
  solva: "Ce qui vaut pour la population vaut-il pour un portefeuille ? À vous d'en régler les hypothèses.",
  risque: "Ce que l'actuaire en retient : trois recommandations.",
  conclusion: "Pour vérifier chaque chiffre : les méthodes et les formules.",
  methodo: "Ceux qui ont construit ce tableau de bord.",
};
// scène principale de rattachement d'une page d'approfondissement : la première page de sa partie qui est dans le fil
const parentFil = id => { const p = PG(id); if (!p || !p.grp) return null; const g = NAV.find(n => n.g === p.grp); return g ? (g.items.find(i => FIL.includes(i.id)) || {}).id : null; };
const lienNav = (id, sens) => id && PG(id) ? `<button class="sn-b ${sens}" onclick="go('${id}')">${sens === "prec" ? icon("menu") : ""}<span><small>${sens === "prec" ? "Scène précédente" : sens === "retour" ? "Retour à" : sens === "page" ? "Page suivante" : "Scène suivante"}</small>${PG(id).t}</span>${sens !== "prec" && sens !== "retour" ? icon("chev") : ""}</button>` : "<span></span>";

function navScene(id){
  const pg = P(id); if (!pg || pg.querySelector(".snav")) return;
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
