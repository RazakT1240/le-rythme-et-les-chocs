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
// charte d'utilisation de l'IA (texte de docs/CHARTE_IA.md)
const CHARTE_IA = [
  ["Un assistant, pas un auteur", "L'IA (Claude, d'Anthropic) a aidé à écrire et organiser le code, à proposer des visualisations, à traduire en anglais, à chercher des images libres de droits et à rédiger des premières versions de textes."],
  ["Les décisions restent les nôtres", "Le choix des questions, des données, des méthodes et des conclusions revient à l'équipe. Chaque texte a été relu et validé par nous."],
  ["Aucun chiffre écrit à la main", "Tous les nombres affichés sont calculés à partir des données publiques et contrôlés par des tests automatiques ; les valeurs externes sont citées avec leur source."],
  ["Des données publiques uniquement", "Aucune donnée personnelle n'a été transmise à l'IA ; le fichier des décès est utilisé agrégé."],
  ["Pas d'image inventée", "Toutes les photos sont réelles, sous licence libre, avec leur auteur cité."],
  ["L'IA peut se tromper", "Nous avons vérifié les résultats, recalculé les modèles et corrigé les erreurs trouvées ; celles qui resteraient sont de notre responsabilité."]];
const charteIA = () => `<div class="card rv mt charte-ia"><h3>Charte d'utilisation de l'IA</h3><p class="s">Comment nous avons utilisé l'intelligence artificielle, et ce que nous gardons sous notre responsabilité</p>
  <ol class="cia">${CHARTE_IA.map(([t, x]) => `<li><b>${t}.</b> ${x}</li>`).join("")}</ol></div>`;
RENDER.equipe = () => {
  app("equipe", simpleHead("equipe", "L'équipe " + MARQUE.nom, "Quatre étudiants en actuariat, un tableau de bord : qui a fait quoi, et où nous trouver."));
  const E = EQUIPE.length ? EQUIPE : ["Deselie", "Razak", "Serges", "Nils"].map(nom => ({nom}));
  app("equipe", `<div class="g g4 eq-grid">${E.map(membreCarte).join("")}</div>
    <div class="card rv mt"><h3>Le projet</h3><p class="s">Challenge Data Visualisation en Actuariat 2026, Institut des actuaires. Données publiques (Insee, Réseau Sentinelles, Copernicus, Eurostat, Géorisques, ONISR), code ouvert, tableau de bord autonome hors ligne.</p></div>`);
  app("equipe", charteIA());
};
