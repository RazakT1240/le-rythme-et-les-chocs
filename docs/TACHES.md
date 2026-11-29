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

## Lot 5 — Finitions — EN COURS
- [ ] **Objets 3D** liés aux éléments du tableau de bord (pas forcément un cœur ; l'utilisateur préfère des représentations
      plus parlantes) : bande « qui pèse dans les chocs » sur la page Chocs avec un objet 3D par cause (coronavirus CDC,
      domaine public : `SARS-CoV-2 without background.png` ; grippe et chaleur à trouver) et la part calculée de chaque cause.
      Le cœur 3D (Scientific Animations, CC BY-SA 4.0) est téléchargé dans `assets/photos/coeur3d.jpg` mais pas encore placé.
- [ ] **Traduction FR/EN** de tout le travail : bouton FR/EN, passe de traduction des textes affichés (dictionnaire
      `assets/i18n/en.json`), nombres au format anglais, textes des graphiques traduits au dessin.
      1 700 textes distincts recensés (71 000 caractères).
