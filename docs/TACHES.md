# Liste de tâches (29/11/2026, 16 h 30) — demande de l'utilisateur, regroupée en lots

Références visuelles fournies : tableau de bord « Who Grows » de Gus Bavia (carte KPI vedette sombre, carte photo
« Orchards Expanding », graphique en points), maquette avec un cœur anatomique en 3D. L'utilisateur est absent jusqu'à
19 h et a demandé de **tout valider soi-même** ; chaque choix est noté dans `docs/DECISIONS.md`.

## Lot 1 — Identité visuelle propre à l'équipe — FAIT
- [x] Nom **Systole**, logo (cercle + pouls), charte `docs/CHARTE.md`, à la place de « ACTUAVIZ DRS ».
- [x] Logo de l'Institut des actuaires (fichier officiel) ; logo **UBO** pour l'EURIA (demande de l'utilisateur).

## Lot 2 — Graphiques façon « Risque routier » — FAIT
- [x] Jauges : synthèse (6 tuiles), Tendance (risque 2025, trait = 2004).
- [x] Anneau 3 parts (Moisson : âge des décès habituels) ; flux type de choc → âge (Moisson).
- [x] Graphiques ronds mois / saisons / jours (Rythme), titres calculés.
- [x] Cartes : Mercator, fond en ligne Esri (sans clé, absent hors ligne), zoom, déplacement, classement en barres.
- [x] Nuage des chocs en forme de France (Synthèse).

## Lot 3 — Synthèse et KPI — FAIT
- [x] Synthèse variée (compteurs + chiffres + mini-courbes + nuage).
- [x] Pictogrammes au trait pour les KPI et tuiles sans graphique.

## Lot 4 — Mise en page et mouvement — FAIT
- [x] Apparition plus lente, en cascade.
- [x] Accueil vivant (bulles, pouls, vignettes qui défilent).
- [x] Graphiques trop étroits : grilles à 2 colonnes, colonne étroite élargie.

## Lot 5 — Finitions — FAIT
- [x] **Objets 3D** liés aux éléments du tableau de bord : bande « qui pèse dans les chocs » sur la page Chocs
      (virus, thermomètre, flocon dessinés en SVG avec relief, part de l'excès par cause calculée). Le cœur 3D
      (`assets/photos/coeur3d.jpg`, crédité) reste disponible mais n'est pas placé : l'utilisateur préfère des objets parlants.
- [x] **Traduction FR/EN** : bouton FR/EN (menu, couverture, accueil), 1 474 textes dans `assets/i18n/en_01…08.json`
      (nombres remplacés par « § », remis au format anglais), libellés et séparateurs des graphiques traduits au dessin,
      test `test_dictionnaire_anglais`. Restent en français : noms propres et noms de fichiers photo.
      Pour ajouter un texte : l'écrire en français dans la page, puis sa traduction dans un `en_0N.json`.

## Lot 6 — Objets annotés (demande du 29/11 au soir) — FAIT
- [x] Cœur en coupe dans une carte, étiquettes reliées, courbe de pouls, interrupteur rythme / chocs (Synthèse).
- [x] Même forme pour le virus (Chocs) et le thermomètre (Été).
- [x] Quatre cartes de plus : Solvabilité, Route, Effet moisson, Santé.
- [x] Photos d'objets réels à la place des dessins (sept objets, crédités).

## À faire — Exposition (noté le 30/11/2026)
- [ ] Ramener les comparaisons entre époques au même niveau : exprimer les décès et les excès **pour 100 000 personnes exposées**
      (population Insee par âge et sexe, déjà dans les bases, 1968-2026) au lieu des nombres bruts : classement des chocs,
      courbe de la couverture, décès annuels, nuage, veille 2026, focus été 2026, effet moisson. Règle G5.
- [ ] En option, taux standardisés sur l'âge (retirer l'effet du vieillissement), possible à partir de 1990 (décès par âge).
- [ ] Garder les nombres en second (infobulles, étiquettes) pour la lisibilité grand public.
