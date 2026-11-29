# Le pouls de la France — ACTUAVIZ DRS

Challenge Data Visualisation en Actuariat 2026 (Institut des actuaires).
Équipe : Serges, Deselie, Razak, Nils.

Tableau de bord HTML **autonome** (un seul fichier, hors ligne) sur la saisonnalité et les chocs de la
mortalité journalière en France, lus par un assureur. Version 4 : reconstruite à partir du projet de
Serges (v3) et des données corrigées du projet `mortality-challenge`.

## Construire

```powershell
pip install -r requirements.txt
python scripts/preparer_donnees.py   # data/entree : décès, températures, données de Serges
python src/analyse.py                # calculs -> build/data.json
python scripts/recuperer_photos.py   # photos libres (Wikimedia Commons) -> assets/photos (une fois)
python scripts/unslop_patch.py       # assets/css/unslop.css
python scripts/marque_patch.py       # assets/css/marque.css (bandeau bordeaux)
python src/build.py                  # assemblage -> dist/ACTUAVIZ_DRS_le_pouls_de_la_France.html
```

## Organisation du code

Même logique que le tableau de bord IndabaX de Crépin (`pages/`, `packages/`, `assets/`), mais le livrable reste
**un seul fichier HTML autonome** : `src/build.py` assemble les morceaux dans l'ordre indiqué en tête du fichier.

```
pouls_de_la_france/
  app/layout.html          gabarit : écran d'ouverture, accueil, menu, fenêtre de note explicative
  pages/pge_<page>.js      une page par fichier (intro, synthese, tendance, rythme, chocs, … conclusion)
  packages/pkg_socle.js    outils communs : icônes, structure du récit, thèmes, navigation, cartes, en-têtes
  packages/pkg_graphiques.js   graphiques spéciaux (densités, nuage de mots)
  packages/pkg_rapport_pdf.js  export du rapport complet en PDF
  packages/pkg_demarrage.js    démarrage de l'application
  assets/css/              style.css (base), unslop.css et marque.css (couches générées par scripts/)
  assets/photos/           photos libres + credits.json (auteur, licence, source)
  app/vendor, app/geo      Plotly, polices, contours des départements
  app/methodo.html, app/drsn.js   annexe méthodologique, assistant DRSN
  src/                     analyse.py (calcul des axes), modele.py (modèles), build.py (assemblage)
  scripts/                 préparation des données, photos, couches de style
```

| Dossier hors code | Contenu |
| --- | --- |
| `data/` | données d'entrée — non versionnées, jamais déposées |
| `build/` | fichiers intermédiaires (`data.json`, journaux) |
| `dist/` | le livrable HTML |
| `docs/` | rapport sur les données, note de reprise, scripts des PDF |

## Principes

- Un récit en **5 parties** ; les 13 axes sont rangés derrière (axes principaux + approfondissements).
- Un **gabarit unique** par page : question, réponse, graphiques, « pour l'assureur », « à retenir ».
- Aucun chiffre écrit à la main : tout vient de `build/data.json`.
- Données jamais déposées : seuls le HTML et le code le sont (règle du concours).
