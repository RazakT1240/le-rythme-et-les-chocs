# Le pouls de la France — ACTUAVIZ DRS

Challenge Data Visualisation en Actuariat 2026 (Institut des actuaires).
Équipe : Serges, Deselie, Razak, Nils.

Tableau de bord HTML **autonome** (un seul fichier, hors ligne) sur la saisonnalité et les chocs de la
mortalité journalière en France, lus par un assureur. Version 4 : reconstruite à partir du projet de
Serges (v3) et des données corrigées du projet `mortality-challenge`.

## Construire

```powershell
pip install -r requirements.txt
python src/analyse.py          # calculs -> build/data.json
python src/build.py            # assemblage -> dist/ACTUAVIZ_DRS_le_pouls_de_la_France.html
```

## Arborescence

| Dossier | Contenu |
| --- | --- |
| `app/` | interface : `template.html` (pages, menu, styles), `drsn.js` (assistant), `methodo.html`, `vendor/` (Plotly, polices), `geo/` (carte) |
| `src/` | `analyse.py` (calcul des axes), `modele.py` (mortalité attendue, chocs, modèle collectif), `build.py` (assemblage) |
| `scripts/` | `recuperer_donnees.py` (collecte des sources de Serges) |
| `data/externe/` | données collectées par Serges (route, CatNat, santé, comparateur Insee…) — non versionnées |
| `data/projet/` | données nettoyées du projet `mortality-challenge` (décès, population, températures 96 dép., grippe, Covid) — non versionnées |
| `build/` | fichiers intermédiaires (`data.json`, journaux) |
| `dist/` | le livrable HTML |
| `docs/` | rapport sur les données, notes, scripts des PDF (rapport, note, guide) |

## Principes

- Un récit en **5 parties** ; les 13 axes sont rangés derrière (axes principaux + approfondissements).
- Un **gabarit unique** par page : question, réponse, graphiques, « pour l'assureur », « à retenir ».
- Aucun chiffre écrit à la main : tout vient de `build/data.json`.
- Données jamais déposées : seuls le HTML et le code le sont (règle du concours).
