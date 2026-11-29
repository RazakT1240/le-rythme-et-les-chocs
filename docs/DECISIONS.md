# Décisions

Format : décision — justification. Les plus récentes en bas.

## 29/11/2026 — gabarit, rigueur
- Encadré « Pour l'assureur » séparé et placé avant « À retenir » ; question puis réponse dans l'en-tête — gabarit unique du récit.
- Badge « Provisoire » sur les 7 pages qui exploitent la température tant que 6 départements (90 à 95) sont approchés par leurs voisins — l'approximation reste visible.
- Six chiffres écrits en dur reliés à `data.json` (vignettes d'accueil, simulateur) — G1.
- Format des nombres : espace insécable au lieu de l'espace fine U+202F, invisible dans la police d'interface (même choix que « Risque routier ») ; vrai signe moins.

## 29/11/2026 — inspirations (Crépin, Gus Bavia, Risque routier)
- Organisation du code façon Crépin (pages/, packages/, assets/) mais **un seul HTML** à la sortie — règlement éliminatoire.
- Bandeau bordeaux plein, cartes blanches — demande de l'utilisateur (inspiration IndabaX).
- Photos libres (Wikimedia Commons, NASA), une par page, crédits en introduction — demande de l'utilisateur ; pas de photo d'IndabaX (droits).
- Couverture cinématographique façon Gus Bavia **sans vidéo** : animation en code (pouls 1968-2025 tracé, chocs annotés) — hors ligne, léger.
- Emojis conservés dans la note explicative — choix de l'utilisateur, **contre** l'avis du skill unslop et la règle G11 de « Risque routier ».
- Mini-courbes dans les tuiles de synthèse et les KPI — accord de l'utilisateur (« Risque routier » en a aussi).
- Cinq graphiques remplacés à information égale (courbe annotée, Pareto, radar, double rose, treemap + barres classées) — « sans en faire trop » : pas d'ajout, des remplacements.
- Rose, radar, treemap dessinés en SVG maison : le Plotly embarqué (version « cartesian ») ne les a pas ; la version complète coûterait +3 Mo.
- Filtre de **période** seulement (pas de filtre de département global) : la plupart des analyses sont nationales ; une puce dit ce qui est filtré ; les KPI ne bougent pas.
- Verso des KPI écrit pour les 6 pages du fil principal seulement (24 cartes) — les autres gardent des tuiles simples.
- Pareto : deux panneaux superposés partageant l'axe des x (et non un double axe Y superposé) — G11.
- Pas de ruff (dépendance non installée, à accepter par l'utilisateur) ; tests pytest + `node --check` à la place.

## Constats contraires ou non vérifiés (G3)
- **Territoires** : gradient nord-sud **calculé** (latitude du centre de chaque département) : ρ SMR-latitude = 0,30, p = 0,003 ; SMR moyen 102,3 au nord contre 96,5 au sud. Le titre est désormais conditionné aux deux tests (latitude, pauvreté) et vérifié par pytest.
- **Niveau de vie** : l'écart Q1 / Q5 existe (SMR 102,3 contre 95,9) mais n'est pas monotone (Q4 = 102,8). Le titre reste défendable ; le texte doit le dire.

## Traduction anglaise (29/11/2026)
Dictionnaire plutôt que double rédaction : le français reste la source ; chaque texte est normalisé (nombres → « § »),
cherché dans `DICT_EN`, puis les nombres sont réinsérés au format anglais (point décimal, virgule des milliers).
Un texte absent du dictionnaire reste en français (jamais de texte vide). Les libellés de données (épisodes, mois)
passent aussi par une liste de mots (`MOTS_EN`). La langue est mémorisée dans le navigateur (`systole_langue`).

## Objets annotés (29/11/2026, soir)
Sur le modèle des maquettes « cœur 3D » fournies par l'utilisateur : un objet en relief (photo du cœur en coupe,
virus et thermomètre en SVG) dans un panneau clair, des étiquettes reliées par un trait à un point de l'objet,
une mini-courbe « pouls » et un interrupteur entre deux jeux d'indicateurs (`packages/pkg_objets_annotes.js`).
Placés sur Synthèse (cœur : rythme / chocs), Chocs (virus : Covid-19 / épidémies d'hiver), Été (thermomètre :
exposition / vulnérabilité). Compatible avec G11 : l'objet n'encode aucune donnée (pas de graphique en 3D) ;
chaque chiffre est dans l'étiquette et vient de data.json. Animations coupées si `prefers-reduced-motion`.
La traduction ne repasse plus sur un nœud déjà traduit (sinon « 34,207 » redevenait « 34.207 »).

## Objets réels plutôt que dessins (29/11/2026, soir)
À la demande de l'utilisateur, les objets des cartes annotées sont des photos d'objets réels, présentées comme le cœur :
coronavirus (CDC) et virus de la grippe (NIAID) sur Chocs, thermomètre médical sur Été, coffre-fort sur Solvabilité,
voiture sur Route, sablier sur Effet moisson, stéthoscope sur Santé. `scripts/recuperer_photos.py` (section OBJETS) les
télécharge, vérifie la licence, recadre, ramène le fond au blanc (gain tiré des coins ; seuil, rotation et recadrage pour
le thermomètre) et note les crédits. Dans la page, le conteneur de l'objet est en `mix-blend-mode: multiply` : le blanc
disparaît dans le panneau. Les dessins SVG restent en repli si une photo manque. Le stéthoscope n'existe qu'en 350 px
sur Commons : légèrement doux à l'écran.

## Règles G6 et G8 appliquées (29/11/2026, soir)
G6 : `SEUIL_EFFECTIF = 50` décès attendus. Effet actuel : un seul taux masqué (canicule 2023, un département) ; les
corrélations qui l'utilisent bougent au deuxième chiffre, sans changer de conclusion. G8 : `config/references.yaml` est la
seule source des valeurs externes ; le simulateur et la page Solvabilité les lisent dans `D.refs` / `D.I.seuil`
(résultats identiques à avant). Le chargement du réassureur (35 %) est explicitement une hypothèse de l'équipe.

## Texte allégé (29/11/2026, soir)
Rien n'est supprimé : « À retenir » montre trois points sur deux lignes chacun, le reste se déplie (« Tout lire »),
les phrases des tuiles de la Synthèse sont coupées à deux lignes (entières au survol). Les textes restent identiques,
donc la traduction et les tests de titres ne bougent pas ; l'impression montre tout. Mots visibles mesurés :
Territoires ~1 260 → ~580, Chocs ~1 065 → ~580, Solvabilité ~914 → ~530 (lignes coupées comptées entières).
La note explicative de chaque page ne s'ouvre plus d'elle-même à la première visite : bouton « Note explicative » du bandeau.

## 2026 dans tout le tableau de bord : approche « surveillance » (29/11/2026, nuit)
Choix validé par l'utilisateur. La référence (modèle de mortalité attendue) et tous les modèles calibrés (attribution
chaleur/froid/grippe, Plan canicule, effet par degré, modèle collectif des chocs) restent ajustés sur les données
officielles complètes 1968-2025 : les chiffres validés ne bougent pas. L'année en cours vient du fichier des personnes
décédées (il colle à T79JDEC à 0,02 % près en 2024-2025), jusqu'à la dernière date publiée moins 21 jours
(`DELAI_CONSOLIDATION`) ; elle est comparée à la référence prolongée (même jour de la semaine un an plus tôt × croissance
de la tendance). 2026 apparaît partout comme provisoire : courbes, chocs (dont la « Canicule de juin 2026 », entrée
connue d'après Santé publique France, bulletin du 22/07/2026), étés, départements, âges, barre annuelle avec le reste de
l'année estimé (hachuré). Ce qui n'existe pas encore pour 2026 : route (BAAC), dépenses de santé (Eurostat). Les
températures 2026 sont téléchargées par `scripts/temperatures_recentes.py` (quota Open-Meteo) et ne servent qu'à décrire.

## Retouches de la soirée
Auteurs dans l'ordre de l'acronyme DRSN (Deselie, Razak, Serges, Nils) ; grippe 2016-17 et canicule 2026 toujours
annotées sur la couverture ; aiguilles de compteur sur les jauges ; balance (Inégalités), marteau du juge
(Recommandations), vraie voiture en vignette (pas de voiture moderne détourée sous licence libre ; le détourage Canva est
payant et OpenCV n'est pas installé), quatre saisons en médaillons ; anneau de progression dans les KPI en
pourcentage ; Synthèse : Tendance et Rythme sur une rangée reliée par le pouls ; couverture en clair-obscur gris ;
plus de choix de couleur sur les deux pages d'accueil (il reste dans le menu).

## Une image par position de l'interrupteur (30/11/2026)
Chaque position des cartes annotées a son propre objet : cœur / moniteur cardiaque ; thermomètre d'extérieur / ventilateur ;
éclair (choc ponctuel) / coffre-fort (choc qui dure) ; voiture / voiture chargée pour les vacances ; sablier / canne ;
lit d'hôpital / billets en euros ; carte de France en relief dessinée depuis nos SMR / balance ; marteau du juge / parapluie.
Photos libres et créditées (section OBJETS de scripts/recuperer_photos.py). Le stéthoscope n'est plus utilisé.

## Moins « généré » : écriture et tics visuels (30/11/2026)
Écriture : les « À retenir » ne commencent plus par une étiquette en gras suivie de deux-points (« **Tendance :** ») ;
chaque point est une phrase simple (réécrites à la main, chiffres inchangés). Titres des cartes à objets rendus descriptifs
(fini les formules en miroir « Deux virus, deux profils »). Visuel : plus d'emojis (icônes au trait dans la note explicative),
plus de petites capitales espacées, plus de pictogrammes décoratifs dans les KPI, ombres allégées. Restent volontairement
les étiquettes « Pour l'assureur » et les trois publics de l'introduction (Société, Assureur, Régulateur).

## Exposition : des taux pour 100 000 (30/11/2026)
Les chocs sont classés et comparés en décès en excès pour 100 000 habitants (population Insee de l'année), le nombre restant
affiché en second. Seuils du choc majeur et du choc de chaleur exprimés en taux (14 et 2,6 pour 100 000 = 8 000 et 1 500
décès à la population moyenne 1968-2025). Conséquence : la grippe de Hong Kong 1969-70 (67 pour 100 000) passe devant
la 2e vague de Covid-19 (53) ; part de l'hiver dans l'excès des chocs : 67,6 % en taux (66,3 % en nombre).
