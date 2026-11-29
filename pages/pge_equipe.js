// ================================================================ L'ÉQUIPE
// Fiches lues dans assets/equipe/equipe.json (photo, nom, rôle, master, alternance ou recherche de stage), intégrées par build.py.
const STATUT = {alternance:["Alternance", "chez"], stage:["Stage", "chez"], recherche:["Recherche de stage", ""]};
function membreCarte(m){
  const ini = m.nom.split(/\s+/).map(x => x[0]).join("").slice(0, 2).toUpperCase(), st = STATUT[m.statut];
  const sit = st ? `<div class="eq-st ${m.statut}"><b>${st[0]}</b>${m.entreprise && st[1] ? ` ${st[1]} ${m.entreprise}` : ""}${m.recherche ? `<span>${m.recherche}</span>` : ""}</div>` : "";
  return `<div class="card eq-card rv">
    <div class="eq-ph">${m.src ? `<img src="${m.src}" alt="${m.nom}">` : `<span>${ini}</span>`}</div>
    <h3>${m.nom}</h3>${m.role ? `<p class="eq-role">${m.role}</p>` : ""}${m.formation ? `<p class="eq-form">${icon("book")}${m.formation}</p>` : ""}
    ${sit}${m.linkedin ? `<a class="eq-li" href="${m.linkedin}" target="_blank" rel="noopener">LinkedIn</a>` : ""}</div>`;
}
RENDER.equipe = () => {
  app("equipe", simpleHead("equipe", "L'équipe " + MARQUE.nom, "Quatre étudiants en actuariat, un tableau de bord : qui a fait quoi, et où nous trouver."));
  const E = EQUIPE.length ? EQUIPE : ["Deselie", "Razak", "Serges", "Nils"].map(nom => ({nom}));
  app("equipe", `<div class="g g4 eq-grid">${E.map(membreCarte).join("")}</div>
    <div class="card rv mt"><h3>Le projet</h3><p class="s">Challenge Data Visualisation en Actuariat 2026, Institut des actuaires. Données publiques (Insee, Réseau Sentinelles, Copernicus, Eurostat, Géorisques, ONISR), code ouvert, tableau de bord autonome hors ligne.</p></div>`);
};
