# Les données du projet « Le calendrier de la mortalité »

*Challenge Data Visualisation en Actuariat 2026 · rapport du 29/11/2026*

## Objectif du travail, en une phrase

Montrer à un comité de direction que la mortalité suit un **rythme prévisible** (la saison, déjà dans les tarifs), cassé par quelques **chocs rares** (épidémies d'hiver, canicules, Covid) qui ne frappent ni les mêmes âges ni les mêmes territoires, et dire **ce qu'ils coûtent à un assureur**.

Pour cela, il faut répondre à cinq questions, et chaque donnée ci-dessous sert au moins l'une d'elles :

| Partie | Question | Données principales |
| --- | --- | --- |
| 1. Tendance | Plus de décès, ou plus de risque ? | Décès annuels, population par âge, décès individuels |
| 2. Rythme | La mortalité a-t-elle une saison, et change-t-elle ? | Décès quotidiens et mensuels Insee |
| 3. Ruptures | Quels chocs, de quelle ampleur et de quelle forme ? | Décès quotidiens + modèle de mortalité attendue |
| 4. Pourquoi | Qui, où, et avec quoi (chaleur, grippe, Covid) ? | Décès individuels, population, températures, grippe, Covid, contours |
| 5. So what | Combien, et pour qui ? | Taux par âge, choc Solvabilité II, portefeuilles fictifs |

## Organisation du dossier

```
donnees_projet/
├── RAPPORT_DONNEES.md               ce rapport
├── 01_donnees_imposees_insee/       les 4 fichiers du concours + dictionnaire Insee (brut, non modifié)
├── 02_donnees_preparees/            tables nettoyées, prêtes pour l'analyse (parquet)
│   ├── 1_deces/
│   ├── 2_population_expositions/
│   ├── 3_temperature/
│   ├── 4_grippe_covid/
│   ├── 5_geographie/
│   └── dictionnaire_variables.md    description de chaque colonne
└── 03_fiches_sources/               une fiche par source (URL, licence, période, anomalies) + audits chiffrés
```

Ce dossier est une **copie** : le projet travaille sur `mortality-challenge/data/`. Les fichiers bruts volumineux ne sont pas recopiés (fichier des décès individuels : 664 Mo) ; ils sont dans `mortality-challenge/data/external/` et se retéléchargent avec `python -m src.data.download`. Les données ne sont **jamais déposées** au concours : le code les retélécharge.

Format : les tables `.parquet` s'ouvrent avec Python (`pandas.read_parquet`) ou R (`arrow::read_parquet`).

---

## 1. Les données imposées (Insee, page 9053719, édition du 15/10/2026)

| Fichier | Contenu | Période |
| --- | --- | --- |
| `T79JDEC.csv` | Décès par **jour** | France métropolitaine (FM) 1968-2025 ; France entière (FR) depuis 1998 |
| `T79MDEC.csv` | Décès par **mois**, dont les **décès avant un an** (DEC1A) | FM 1946-2025 |
| `T80DEC.csv` | Décès moyens **par jour** de chaque mois (corrige la longueur des mois) | FM 1946-2025 |
| `T1DEC.csv` | Décès par **année** | FM 1901-2025 |

**Qualité : excellente.** 21 185 jours sans trou ; la somme des jours redonne exactement les totaux mensuels et annuels (écart nul, contrôlé par les tests). Les codes `nd` (non disponible) et `so` (date impossible, 30 février) deviennent des valeurs manquantes, jamais des zéros.

**Ce qu'elles ne contiennent pas :** ni âge, ni sexe, ni territoire, ni population. D'où les données complémentaires.

**Usage :** c'est le socle des parties 1 à 3 : la tendance sur 125 ans, la saison (janvier compte 27 % de décès de plus par jour qu'août), le calendrier (moins de décès le dimanche), et le **modèle de mortalité attendue** qui détecte les chocs.

## 2. Tables préparées

### 2.1 Décès (`1_deces/`)

| Table | Contenu | Lignes |
| --- | --- | --- |
| `deces_jour` | Décès quotidiens FM et FR + jour de semaine, jours fériés | 42 370 |
| `deces_mois`, `deces_moyen_jour`, `deces_annee` | Mises en forme des fichiers Insee | 1 920 / 1 920 / 250 |
| `deces_indiv_agrege` | **Fichier des personnes décédées** (Insee, via data.gouv) agrégé par date de décès × âge × sexe × département | 25,5 millions (29 millions de décès) |

Le fichier des personnes décédées apporte **l'âge, le sexe et le département**. Il a demandé un vrai nettoyage : filtrage sur la date de décès (il est rangé par date d'enregistrement), double dédoublonnage (221 651 doublons retirés), dates et âges impossibles écartés, Corse 20 → 2A/2B.

**Limites importantes :**
- incomplet **avant 1990** (95 % des décès de 1970 absents) et troué en **mai-août 1997** et **fin septembre 2011** → toute analyse par âge porte sur **1990-2025 hors 1997** ; l'épisode 1969-1970 ne peut pas être décrit par âge ;
- le département est celui du **décès**, pas du domicile (effet des hôpitaux) → pas de carte de mortalité « en niveau », seulement l'écart de chaque département à **sa propre** mortalité habituelle ;
- 2025 est provisoire, 2026 incomplète (exclue).

**Usage :** partie 1 (décomposition de la hausse des décès), partie 4 (qui meurt en plus et où), partie 5 (taux par âge pour les portefeuilles).

### 2.2 Population et expositions (`2_population_expositions/`)

| Table | Contenu | Source |
| --- | --- | --- |
| `population_fm_age` | Population au 1er janvier par **âge détaillé** et sexe, FM, 1901-2026 | Insee, Bilan démographique |
| `population_dep_age_sexe` | Population par département × sexe × âge quinquennal, 1968-2026 | Insee, estimations 1975-2026 ; recensements avant 1975 (interpolés) |
| `expositions`, `expositions_fm_age` | **Personnes-années** = moyenne des populations au 1er janvier N et N+1 | calculées |

**Pourquoi c'est essentiel :** un nombre de décès n'est pas un risque. Pour parler de risque, il faut des **taux** (décès ÷ exposition). C'est ce qui permet de montrer que les décès augmentent de 24 % depuis 2004 alors que le **risque individuel baisse de 22 %** : la hausse vient du vieillissement de la population.

**Limite :** les populations départementales de 1968-1974 sont interpolées (à ne pas utiliser par département et par âge).

### 2.3 Températures (`3_temperature/`)

| Table | Contenu |
| --- | --- |
| `temperature_jour` | Température quotidienne au centre de chaque département, 1968-2025 |
| `temperature_nationale` | Moyenne nationale **pondérée par la population** des 96 départements |
| `dlnm_input.csv` | Décès quotidiens + température nationale, pour le modèle R |

Source : **Open-Meteo**, réanalyse ERA5-Land de Copernicus (grille ~9 km). Licence CC BY 4.0 : mention « Weather data by Open-Meteo.com » obligatoire.

**Statut provisoire :** 6 départements (90 à 95, 11 % de la population) n'ont pas encore pu être téléchargés (quota de l'API gratuite). Ils sont **approchés par la moyenne de leurs départements voisins** (colonne `source = proxy_voisins`). Le téléchargement réel se relance automatiquement chaque nuit ; dès qu'il aboutit, tout est recalculé sans approximation.

**Usage :** partie 4, la **courbe en U** température-mortalité (modèle DLNM) : environ 7 % des décès sont associés au froid et 0,5 % à la chaleur, avec une baisse de la part due à la chaleur depuis 2004.

### 2.4 Grippe et Covid (`4_grippe_covid/`)

| Table | Contenu | Source |
| --- | --- | --- |
| `grippe_semaine`, `grippe_semaine_region` | Incidence hebdomadaire des syndromes grippaux (national, régional), 1984-2026 | Réseau Sentinelles (Inserm) |
| `covid_dep_jour` | Hospitalisations et **décès Covid à l'hôpital** par département, 2020-2023 | Santé publique France |

**Usage :** partie 4, relier les chocs d'hiver à la grippe (corrélation modérée, ρ ≈ 0,40) et les vagues de 2020 au Covid (les décès hospitaliers couvrent ~90 % de la surmortalité des deux vagues). **Limite :** décès à l'hôpital seulement (une borne basse) ; ce sont des **associations**, pas des causes démontrées.

### 2.5 Géographie (`5_geographie/`)

`departements.geojson` : contours simplifiés des 96 départements (IGN Admin Express, Licence Ouverte, via le projet france-geojson). **Usage :** cartes de la partie 4 et contiguïté des départements (indice de Moran : la canicule 2003 et la 1re vague Covid sont très concentrées, la grippe 2016-2017 est diffuse).

---

## 3. Références réglementaires (partie 5)

- **Solvabilité II**, règlement délégué (UE) 2015/35 : art. 137 (+15 % permanent des taux de mortalité), art. 138 (−20 % permanent, longévité), art. 143 (+0,15 point sur les 12 mois à venir, catastrophe). Textes lus dans la version officielle (fiche `reference_solvabilite2.md`).
- **Tables TH/TF 00-02, TGH05/TGF05** : **non disponibles** (Légifrance bloque le téléchargement automatique). La comparaison aux tables d'assureurs n'est pas faite ; il faudrait déposer à la main le JORF n° 302 du 29/12/2005 (texte 40).

## 4. Données de Serges (projet ACTUAVIZ) : ce qu'on reprend ou non

| Donnée | Décision |
| --- | --- |
| Insee, population, grippe | identiques aux nôtres |
| Température nationale (8 villes) et départementale (depuis 2018 seulement) | **non reprises** : notre moyenne pondérée sur 96 départements depuis 1968 est plus juste |
| Décès individuels (non dédoublonnés, dates hors période) | **non repris** : les nôtres sont nettoyés et calés sur l'Insee |
| CatNat, accidents de la route, dépenses de santé, comparateur de territoires | à reprendre **seulement** si les axes correspondants sont gardés dans la version recentrée |
| Niveau de vie par département | fichier vide chez lui : à recollecter si l'axe est gardé |

## 5. Règles d'usage à retenir

1. Raisonner en **taux** (avec exposition), jamais en nombre de décès, pour parler de risque.
2. Analyses par âge : **1990-2025 hors 1997** ; 2025 provisoire.
3. Pas de comparaison de départements sans standardisation ; pas de carte en niveau (effet hôpital).
4. Température, grippe, Covid : **associations**, pas causes.
5. Toute comparaison aux tables ou à Solvabilité II est **illustrative** : population générale ≠ population assurée.
