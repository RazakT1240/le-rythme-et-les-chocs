// ================================================================ INTRODUCTION
RENDER.intro = () => {
  const S = M.sources || {};
  const SRC = [["insee","Décès quotidiens, mensuels, annuels (base du concours)","Insee 9053719 : T79JDEC, T79MDEC, T80DEC, T1DEC","Tous"],
    ["pop","Population par département, sexe et âge, 1975-2026","Insee 8721456","G, I, S"], ["grippe","Incidence des syndromes grippaux","Réseau Sentinelles (Inserm)","B"],
    ["temp","Température quotidienne nationale 1968-2025","Copernicus ERA5 via Open-Meteo","B, F, H"], ["temp_dep","Température quotidienne par département","Copernicus ERA5 via Open-Meteo","G"],
    ["deces","Fichier des personnes décédées (agrégé)","Insee, data.gouv.fr","D, G"], ["comparateur","Niveau de vie, pauvreté, population, superficie","Insee, comparateur de territoires (Filosofi, RP)","G"],
    ["catnat","Arrêtés de catastrophe naturelle","Géorisques, base GASPAR","I"], ["sante","Dépense courante de santé par fonction","Eurostat, comptes de la santé (SHA)","S"],
    ["route","Accidents corporels de la circulation","ONISR, fichiers BAAC","J"]];
  app("intro", simpleHead("intro", "Objectifs, problématique, intérêt et méthode", "Le cadre de l'étude, avant d'entrer dans les résultats.") + `
  <div class="prob rv"><div class="k">Problématique</div>
    <p>La mortalité française suit un rythme prévisible, brisé par des chocs : pourquoi ces chocs surviennent-ils, qui frappent-ils, et que coûtent-ils à la société, aux assureurs et au régulateur&nbsp;?</p>
    <div class="fil">Fil rouge : <b>le rythme se tarife, les chocs se provisionnent, la chaleur doit entrer dans nos modèles.</b></div></div>
  <div class="g g3 mt">
    <div class="bm rv"><div class="bh"><i>${icon("flag")}</i><b>Objectifs</b></div>
      <p><b>Mesurer</b> le rythme normal de la mortalité et sa saisonnalité.</p><p><b>Détecter</b> et <b>expliquer</b> les chocs : chaleur, froid, grippe, Covid-19.</p>
      <p><b>Localiser</b> les populations et territoires exposés.</p><p><b>Chiffrer</b> le coût pour la société, l'assureur et le régulateur.</p></div>
    <div class="bm rv"><div class="bh"><i>${icon("landmark")}</i><b>Intérêt</b></div>
      <p><b>Société :</b> la chaleur et les épidémies d'hiver tuent par milliers ; l'action publique peut en éviter une partie.</p>
      <p><b>Assureur :</b> tarification saisonnière, provisionnement des chocs, scénarios ORSA, concentration géographique.</p>
      <p><b>Régulateur :</b> le choc catastrophe de 0,15 point et la corrélation vie / non-vie nulle de Solvabilité II sont-ils réalistes ?</p></div>
    <div class="bm rv"><div class="bh"><i>${icon("pulse")}</i><b>Démarche</b></div>
      <p>Une lecture <b>« électrocardiogramme »</b> de 58 ans de décès quotidiens.</p><p>Des modèles <b>interprétables</b> : chaque chiffre se relie à une cause.</p>
      <p>Un pont explicite entre <b>démographie, climat, santé, assurance vie, non-vie et automobile</b>.</p></div>
  </div>
  <div class="card rv mt"><h3>Méthodologie : de la donnée brute à la décision</h3><p class="s">Chaque étape alimente la suivante ; tout est recalculé automatiquement à partir des sources publiques.</p>
    <div class="steps">${[["Données","Insee et neuf sources ouvertes"],["Référence","Mortalité attendue, quasi-Poisson"],["Chocs","Détection, Markov caché"],["Causes","Température (DLNM), grippe, Covid"],
      ["Nature","Typologie, moisson, récurrence"],["Territoires","SMR, régression, Moran"],["Risque","Poisson × GPD, SII, ORSA, santé"]].map(([a, b]) => `<div class="step"><b>${a}</b><span>${b}</span></div>`).join("")}</div></div>
  ${Object.keys(PHOTOS).length ? `<div class="card rv mt"><h3>Crédits photographiques</h3><p class="s">Photos libres de Wikimedia Commons, recadrées ; une par partie du récit.</p>
    <table class="t"><thead><tr><th>Illustre</th><th>Photo</th><th>Auteur</th><th>Licence</th></tr></thead><tbody>${Object.values(PHOTOS).map(p =>
      `<tr><td>${p.sujet}</td><td><a href="${p.source}" target="_blank" rel="noopener">${p.titre}</a></td><td>${p.auteur}</td><td>${p.url_licence ? `<a href="${p.url_licence}" target="_blank" rel="noopener">${p.licence}</a>` : p.licence}</td></tr>`).join("")}</tbody></table></div>` : ""}
  <div class="card rv mt lg-card"><h3>Le cadre</h3><p class="s">Challenge Data Visualisation en Actuariat 2026, organisé par l'Institut des actuaires ; équipe ${MARQUE.nom}, étudiants de l'EURIA (Université de Bretagne Occidentale).</p>${bandeauLogos("carte")}</div>
  <div class="card rv mt"><h3>Sources de données</h3><p class="s">Toutes publiques et non propriétaires. Statut de la collecte au moment de la construction du tableau de bord.</p>
    <table class="t"><thead><tr><th>Statut</th><th>Donnée</th><th>Producteur et fichier</th><th>Axes</th></tr></thead><tbody>
    ${SRC.map(([k, a, b, c]) => `<tr><td><span class="st ${S[k] ? "ok" : "no"}">${S[k] ? "collectée" : "à collecter"}</span></td><td>${a}</td><td>${b}</td><td>${c}</td></tr>`).join("")}</tbody></table></div>`);
};

