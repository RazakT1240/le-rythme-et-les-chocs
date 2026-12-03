# CLAUDE.md — « Le rythme et les chocs » (ACTUAVIZ DRS ; ancien titre « Le pouls de la France », dossier pouls_de_la_france)

> Lu à chaque session. À lire avant toute modification, avec `docs/REPRISE.md` (état du travail) et
> `docs/DECISIONS.md` (choix déjà faits). Les règles G* reprennent celles du projet « Risque routier »
> (`Desktop\03_Projets\Concours_Dataviz`, référence de qualité, **en lecture seule**), adaptées à ce projet.

## 1. Mission et contraintes

Tableau de bord du Challenge Data Visualisation en Actuariat 2026 (Institut des actuaires) : 58 ans de décès
quotidiens en France, lus par un assureur. Récit en 5 parties (Bien mesurer ; Les chocs ; Qui, et où ; Le risque qui monte ; Pour l'assureur), 16 pages dont
3 approfondissements des chocs (signature, moisson, rythme des chocs).

**Règlement (éliminatoire)** : on dépose **un seul HTML autonome** (hors ligne, sans serveur) et le code. Jamais les
données. Dépôt le 04/12/2026 à 12 h, vidéo le 10/12/2026. Donc : pas de Dash, pas de serveur, pas de ressource en ligne.

Données et modèles amont : projet voisin `mortality-challenge` (son CLAUDE.md fixe les règles scientifiques).

## 2. Construire et vérifier

```powershell
python scripts/preparer_donnees.py   # data/entree
python src/analyse.py                # build/data.json (tous les chiffres)
python scripts/recuperer_photos.py   # assets/photos (une fois)
python scripts/unslop_patch.py       # assets/css/unslop.css
python scripts/marque_patch.py       # assets/css/marque.css
python src/build.py                  # dist/DSR_le_rythme_et_les_chocs.html
python -m pytest -q                  # garde-fous (section 5)
```
Python 3.11 ou plus (Anaconda conseillé), toujours avec `PYTHONUTF8=1` (Windows). Sur la machine de Razak :
`C:/Users/user/anaconda3/python.exe`. Aperçu : config `livrable` de `.claude/launch.json` (serveur sur `dist/`, port 8765).

### Reprendre le projet sur une autre machine (membre de l'équipe, sans aide)

1. `git clone https://github.com/RazakT1240/le-rythme-et-les-chocs.git` puis `pip install -r requirements.txt`.
2. **Pages, textes, design, traduction** : rien d'autre à télécharger. `build/data.json` (tous les chiffres) est
   dans le dépôt ; `python src/build.py` reconstruit `dist/DSR_le_rythme_et_les_chocs.html` ; `python -m pytest -q`.
3. **Refaire les calculs** (`src/analyse.py`) : il faut `data/entree/`, jamais dans le dépôt. Le télécharger :
   `gh release download donnees-2026-11-30 -p "*.zip"` puis le décompresser à la racine (il contient aussi `build/data.json`).
   `scripts/preparer_donnees.py` sert seulement à reconstruire `data/entree/` depuis les projets d'origine de Razak.
4. Toujours : une branche `prenom/tache`, jamais `main` ; tests avant chaque commit ; Pull Request vers `main`.
   Retour arrière : `git revert`, jalon `stable-30-nov`. Si l'analyse change des chiffres, commiter le nouveau `build/data.json`.
5. État du travail et tâches restantes : `docs/REPRISE.md` (section du haut).

## 3. Organisation (façon Crépin / Risque routier, un seul HTML à la sortie)

| Dossier | Rôle |
| --- | --- |
| `src/analyse.py` | Tout calcul : axes, KPI, modèles → `build/data.json`. **Le navigateur ne calcule pas de chiffre nouveau.** |
| `src/build.py` | Assemble `app/layout.html` + `assets/css/*` + `packages/*` + `pages/*` + données + photos, dans l'ordre déclaré en tête |
| `pages/pge_<page>.js` | Une page par fichier |
| `packages/` | Socle (icônes, structure, navigation, cartes, format), couverture, KPI, menu des graphiques, période, graphiques SVG |
| `assets/css/` | `style.css` (base), `unslop.css` et `marque.css` (générées), `couverture.css`, `accueil.css`, `composants.css` |
| `assets/photos/` | Photos libres + `credits.json` (auteur, licence, source) ; `assets/equipe/` fiches et photos de l'équipe |

## 4. Règles (non négociables)

**Rigueur**
- **G1 Aucun chiffre écrit à la main.** Tout nombre affiché vient de `build/data.json`. Donnée manquante : « — » et
  « Donnée indisponible ». Seuls des paramètres et définitions (0,15 pt, VaR 99,5 %, quintiles de 20 %…) sont permis,
  listés dans `tests/test_livrable.py` (`PERMIS`).
- **G3 Le titre est la conclusion, et les données le confirment.** Chaque titre-message a sa condition dans
  `test_titres_messages` ; si les données la contredisent, on change le titre (ou on le calcule, comme le Pareto des chocs).
- **G5 Des taux, pas des comptages** dès qu'on compare âges, territoires ou époques.
- **G6 Petits effectifs** : un taux sur trop peu de décès n'est pas affiché. Seuil unique `SEUIL_EFFECTIF` (50 décès
  attendus) dans `src/analyse.py` ; tout nouveau taux départemental ou par sous-groupe doit l'appliquer (test `test_g6_*`).
- **G8 Valeurs externes** (valeur statistique de la vie, choc SII, coût du capital…) : uniquement dans
  `config/references.yaml` (valeur, unité, source, nature), exportées dans `data.json` (`refs`) et listées en Méthodologie.
  Jamais de mémoire ni en dur dans le code (test `test_g8_*`).
- **Population générale ≠ population assurée** ; association ≠ causalité ; portefeuilles fictifs présentés comme tels.

**Design**
- **G9** Couleurs par les variables CSS du thème (`C.*` en JS). Le nombre de couleurs en dur ne doit plus augmenter
  (test plafonné) ; on le fait baisser quand on touche une page.
- **G10** Couleurs de données porteuses de sens (hiver, chaleur, Covid) ; tout le reste en neutre ; l'accent pour ce que
  le titre désigne.
- **G11** Pas de camembert de plus de 3 parts, pas de 3D, pas de double axe superposé, pas de jauge décorative.
- **G12** Contraste AA, focus clavier visible, ▲▼ ou libellé en plus de la couleur, `prefers-reduced-motion` respecté.
- Format unique des nombres : `nf()` / `sgn()` (espace insécable, vrai signe moins).

**Narration**
- Gabarit de page : question → réponse (titre) → KPI → graphiques → « Pour l'assureur » → « À retenir » → liaison et
  scène suivante. Phrases de liaison sans chiffre (`packages/pkg_navigation.js`).
- KPI retournables sur toutes les pages (fil principal et approfondissements) : verso « Comment le lire » / « Pour l'assureur », sans chiffre (`pkg_kpi_notes.js`).
- Chaque graphique : menu ⋯ (agrandir, image, données + CSV), filtre de période pour les séries temporelles.

**Méthode**
- Ne jamais modifier `Concours_Dataviz` (lecture seule) ni les données brutes.
- Petites étapes ; chaque étape construite, vérifiée dans le navigateur (clair, 1440 et 390 px), `pytest` vert, commitée.
- Scripts de modification longs : les écrire dans un fichier puis l'exécuter (le contrôle de sécurité refuse certaines
  commandes shell contenant `$$`).
- Pas de nouvelle dépendance sans accord (ex. : `ruff` pas installé).
- Décisions notées dans `docs/DECISIONS.md` ; état du travail dans `docs/REPRISE.md`.

## 5. Tests (`python -m pytest -q`)

Syntaxe de chaque fichier JS (node), format des nombres, aucun chiffre écrit à la main, plafond de couleurs en dur,
contrat de `data.json` (décomposition additive, épisodes), titres-messages confirmés par les données (G3), HTML autonome.
