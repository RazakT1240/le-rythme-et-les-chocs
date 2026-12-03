# Le rythme et les chocs — ACTUAVIZ DRS

Challenge Data Visualisation en Actuariat 2026 (Institut des actuaires).
Équipe DSR : Deselie, Razak, Serges, Nils.

Tableau de bord HTML **autonome** (un seul fichier, hors ligne) sur la saisonnalité et les chocs de la
mortalité journalière en France, lus par un assureur. Version 4 : reconstruite à partir du projet de
Serges (v3) et des données corrigées du projet `mortality-challenge`.

## Démarrer sur sa machine (membres de l'équipe)

**Pour les pages, les textes et le design, rien à télécharger** : `build/data.json` (tous les chiffres calculés)
est dans le dépôt. Les données d'entrée, nécessaires seulement pour refaire les calculs, sont jointes, en zip, à la Release
[« Données de travail »](https://github.com/RazakT1240/le-rythme-et-les-chocs/releases/tag/donnees-2026-11-30) du dépôt privé.

1. Cloner le dépôt : `git clone https://github.com/RazakT1240/le-rythme-et-les-chocs.git`
2. Télécharger `donnees_le_rythme_et_les_chocs.zip` depuis la Release et le **décompresser à la racine du dépôt** :
   on obtient `data/entree/` (données d'entrée) et `build/data.json` (tous les chiffres déjà calculés).
3. Installer Python 3.11 ou plus (Anaconda conseillé) puis : `pip install -r requirements.txt`
4. Selon ce que l'on veut faire :

| Je veux… | Je lance |
| --- | --- |
| modifier les pages, les textes, le design | `python src/build.py` (utilise `build/data.json`, quelques secondes) |
| refaire ou changer les calculs | `python src/analyse.py` puis `python src/build.py` (quelques minutes) |
| vérifier que rien n'est cassé | `python -m pytest -q` |

Le tableau de bord sort dans `dist/DSR_le_rythme_et_les_chocs.html` : double-cliquer pour l'ouvrir.
Sous Windows, lancer les commandes avec `PYTHONUTF8=1` (ou `set PYTHONUTF8=1` avant).

`scripts/preparer_donnees.py` n'est utile que pour reconstruire `data/entree/` depuis les projets d'origine
(`mortality-challenge`, tables du projet PMT) : avec le zip, on peut s'en passer.

## Travailler à plusieurs (et pouvoir revenir en arrière)

**La branche `main` est la version de référence : elle marche toujours.** Personne n'y pousse directement ;
tout passe par une Pull Request. C'est une règle d'équipe : sur un dépôt privé, la protection automatique
de `main` par GitHub demande GitHub Pro (gratuit pour les étudiants avec le GitHub Student Developer Pack).

1. Repartir de la dernière version : `git switch main` puis `git pull`
2. Créer sa branche, une par tâche : `git switch -c prenom/ce-que-je-fais` (ex. `razak/titres-synthese`)
3. Travailler par petites étapes et commiter souvent, avec un message clair :
   `git add .` puis `git commit -m "synthese : titres plus courts"`
4. Vérifier que rien n'est cassé : `python -m pytest -q` (et ouvrir `dist/DSR_le_rythme_et_les_chocs.html`)
5. Pousser sa branche : `git push -u origin prenom/ce-que-je-fais`, puis ouvrir une **Pull Request** sur GitHub
6. Un camarade relit ; on fusionne dans `main` quand c'est bon.

### Revenir en arrière

| Situation | Commande |
| --- | --- |
| J'ai cassé un fichier, pas encore commité | `git restore chemin/du/fichier` |
| Un commit déjà poussé était une erreur | `git revert <numéro du commit>` (crée un commit inverse ; rien n'est effacé) |
| Une Pull Request fusionnée casse quelque chose | bouton **Revert** sur la Pull Request, dans GitHub |
| Repartir d'une version qui marchait | `git switch -c reparation stable-30-nov` (un jalon) |

`git log --oneline` liste les commits et leur numéro ; `git tag` liste les jalons.
**Jamais** de `git reset --hard` ni de `git push --force` sur `main` : on annule, on n'efface pas.

Avant chaque étape importante (version publiée, envoi au jury), on pose un jalon :
`git tag stable-<date>` puis `git push origin stable-<date>`.

Sans ligne de commande : **GitHub Desktop** fait tout cela avec des boutons (onglet *History*, clic droit
sur un commit → *Revert changes in commit* ; création de branche et Pull Request en un clic).

## Construire (chaîne complète)

```powershell
pip install -r requirements.txt
python scripts/preparer_donnees.py   # data/entree : décès, températures, données de Serges
python src/analyse.py                # calculs -> build/data.json
python scripts/recuperer_photos.py   # photos libres (Wikimedia Commons) -> assets/photos (une fois)
python scripts/unslop_patch.py       # assets/css/unslop.css
python scripts/marque_patch.py       # assets/css/marque.css (bandeau bordeaux)
python src/build.py                  # assemblage -> dist/DSR_le_rythme_et_les_chocs.html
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
| `data/` | données d'entrée — non versionnées ; pour l'équipe, zip joint à une Release ; jamais déposées au jury |
| `build/` | fichiers intermédiaires (`data.json`, journaux) |
| `dist/` | le livrable HTML |
| `docs/` | rapport sur les données, note de reprise, scripts des PDF |

## Principes

- Un récit en **5 parties** : 1 Bien mesurer (tendance, rythme) ; 2 Les chocs (+ signature, moisson, rythme des chocs) ;
  3 Qui, et où (territoires et niveau de vie) ; 4 Le risque qui monte (la chaleur et le Plan canicule) ;
  5 Pour l'assureur (Solvabilité II, tables réglementaires, simulateur). Chaque analyse n'apparaît qu'une fois.
- Un **gabarit unique** par page : question, réponse, graphiques, « pour l'assureur », « à retenir ».
- Aucun chiffre écrit à la main : tout vient de `build/data.json`.
- Données jamais déposées : seuls le HTML et le code le sont (règle du concours).
