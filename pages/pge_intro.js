// ================================================================ INTRODUCTION
RENDER.intro = () => {
  app("intro", simpleHead("intro", "Objectifs, problématique, intérêt et méthode", "Le cadre de l'étude, avant d'entrer dans les résultats.") + `
  <div class="prob rv"><div class="k">Problématique</div>
    <p>Les décès en France suivent-ils un rythme prévisible ? Et les chocs qui brisent ce rythme (épidémies d'hiver, canicules, Covid-19) sont-ils bien couverts par les règles de solvabilité des assureurs (Solvabilité II)&nbsp;?</p>
    <div class="fil">Fil rouge : <b>le rythme se tarife, les chocs se provisionnent, la chaleur doit entrer dans nos modèles.</b></div></div>
  <div class="g g3 mt">
    <div class="bm rv"><div class="bh"><i>${icon("flag")}</i><b>Ce que nous mesurons</b></div>
      <p><b>Bien mesurer</b> : plus de décès, mais un risque individuel qui baisse ; le rythme normal de l'année.</p><p><b>Les chocs</b> : quand les décès dépassent nettement ce rythme, et pourquoi (froid, grippe, chaleur, Covid-19).</p>
      <p><b>Qui et où</b> : les territoires et les niveaux de vie les plus touchés, à âge égal.</p><p><b>Le risque qui monte</b> : la chaleur.</p><p><b>Pour l'assureur</b> : Solvabilité II, tables réglementaires, capital d'un portefeuille.</p></div>
    <div class="bm rv"><div class="bh"><i>${icon("landmark")}</i><b>Pourquoi c'est utile</b></div>
      <p><b>Assureur :</b> fixer ses primes selon la saison, mettre de côté ce qu'il faut pour les chocs, préparer ses scénarios de crise (ORSA).</p>
      <p><b>Régulateur :</b> le choc de 0,15 point prévu par Solvabilité II pour une catastrophe est-il assez fort ? Vie et dommages sont-ils vraiment indépendants ?</p>
      <p><b>Société :</b> la chaleur et les épidémies d'hiver tuent par milliers ; une partie de ces décès peut être évitée.</p></div>
    <div class="bm rv"><div class="bh"><i>${icon("pulse")}</i><b>Comment nous lisons les données</b></div>
      <p>Comme un <b>électrocardiogramme</b> : 58 ans de décès jour par jour, un battement régulier et des accidents.</p><p>Des modèles <b>lisibles</b> : chaque chiffre se relie à une cause.</p>
      <p>Une limite assumée : c'est la <b>population générale</b>, pas un portefeuille d'assurés (voir « Des Français aux assurés »).</p></div>
  </div>
  <div class="card rv mt"><h3>De la donnée à la décision</h3><p class="s">Chaque étape alimente la suivante ; tout est recalculé automatiquement à partir des sources publiques. Le détail technique est en Méthodologie.</p>
    <div class="steps">${[["Données","Insee et sources publiques"],["Tendance","Des taux à âge égal, pas des nombres de décès"],["Rythme attendu","Décès prévus chaque jour, saison comprise"],["Chocs et causes","Écarts nets au rythme : froid, grippe, chaleur, Covid-19"],
      ["Territoires","Mortalité à âge égal, niveau de vie"],["Chaleur","Plus de jours chauds, moins de décès par degré"],["Assureur","Solvabilité II, tables, capital"]].map(([a, b]) => `<div class="step"><b>${a}</b><span>${b}</span></div>`).join("")}</div></div>
  <div class="card rv mt lg-card"><h3>Le cadre</h3><p class="s">Challenge Data Visualisation en Actuariat 2026, organisé par l'Institut des actuaires ; équipe ${MARQUE.nom}, étudiants de l'EURIA (Université de Bretagne Occidentale).</p>${bandeauLogos("carte")}</div>`);
};
