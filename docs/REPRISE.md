# Note de reprise — état au 03/12/2026

Lire aussi : `CLAUDE.md` (règles, et « Reprendre le projet sur une autre machine »), `README.md` (démarrage, travail
à plusieurs) et `docs/DECISIONS.md` (choix faits). Dépôt GitHub privé : `RazakT1240/le-rythme-et-les-chocs`.
Dépôt du concours : **4 décembre 2026, 12 h** (HTML + code) ; vidéo de 3 à 6 min : 10 décembre, 12 h.

## Où en est le livrable

- Équipe **DSR** (Deselie, Razak, Serges, Nils) ; titre **« Le rythme et les chocs »** ; fichier `dist/DSR_le_rythme_et_les_chocs.html`.
- **Refonte du 3/12** : récit en 5 parties, sans doublon. 1 Bien mesurer (tendance depuis 1990, rythme) ;
  2 Les chocs (+ signature, moisson, rythme des chocs) ; 3 Qui, et où (territoires, niveau de vie intégré) ;
  4 Le risque qui monte (la chaleur, Plan canicule intégré) ; 5 Pour l'assureur (Solvabilité II, tables réglementaires,
  simulateur) ; puis recommandations, méthodologie (rangée par partie), équipe. Pages Route, Santé et CatNat retirées
  (le lien CatNat / chaleur reste sur Solvabilité II).
- Validations faites : prévision hors échantillon, sensibilité de la détection, grippe de 1918, incertitude de la VaR,
  Weibull testé contre le hasard saisonnier (méthodologie, sections 14 et 15).
- Couverture adaptative (aucun chevauchement de 390 à 2560 px) ; identité DSR (monogramme) ; typographie française.
- Version publiée : Release GitHub `v2026-11-30-b` ; jalon de retour : tag `stable-30-nov`.
- Note « la logique du tableau de bord » : `docs/fil/fil_du_tableau_de_bord.pdf`.

## Reste à faire (par ordre d'utilité)

1. **Page Équipe** : vraies photos et rôles (`assets/equipe/equipe.json`, champs `role`, `formation`, `statut`, photo).
2. **Doublons repérés** (à retirer ou passer en annexe, décision d'équipe) : jauge « 2025 face à 2004 » (Tendance),
   parts par saison affichées trois fois (Rythme), espérance de vie non utilisée (Tendance).
3. **Vérifier l'été 2026** : 23,0 °C de moyenne nationale et 35 jours au-dessus de 24,6 °C dans nos données ;
   à confronter au bilan de Météo-France avant le dépôt.
4. **Rapport PDF** (`rapport/rapport.py`, LaTeX) : en attente de relecture par Razak, ne pas le régénérer sans accord ;
   il porte encore l'ancien titre.
5. Relire la version anglaise ; préparer la vidéo.

---

# Historique — état au 29/11/2026 (soir)

Lire aussi : `CLAUDE.md` (règles) et `docs/DECISIONS.md` (choix faits).

À lire en premier dans une nouvelle session Claude Code (ouverte dans `Desktop\mortality-challenge\pouls_de_la_france`).
Dépôt du concours : **4 décembre 2026, 12 h** (support HTML + code) ; vidéo de 3 à 6 min : 10 décembre, 12 h.

## Deux projets côte à côte (dans `Desktop\mortality-challenge\`)

| Dossier | Rôle |
| --- | --- |
| `mortality-challenge/` | données nettoyées, modèles et analyses relus (CLAUDE.md, journal section 13, `outputs/reviews/`) |
| `pouls_de_la_france/` | **le livrable** : tableau de bord ACTUAVIZ DRS v4, bâti sur le code de Serges |
| `donnees_projet/` | copie rangée des données + `RAPPORT_DONNEES.md` |

## Construire le livrable

```powershell
cd pouls_de_la_france
python scripts/preparer_donnees.py   # data/entree : nos décès et températures + données de Serges
python src/analyse.py                # build/data.json (15 axes, dont T = tendance)
python scripts/unslop_patch.py       # assets/css/unslop.css (idempotent)
python scripts/marque_patch.py       # assets/css/marque.css : menu et en-têtes bordeaux plein (idempotent)
python src/build.py                  # dist/Systole_le_rythme_et_les_chocs.html
```
Aperçu : le navigateur intégré refuse `file://` ; config `livrable` dans `..\.claude\launch.json` (serveur sur `dist/`, port 8765).
Python : `C:/Users/user/anaconda3/python.exe` avec `PYTHONUTF8=1`.

## Fait (commits de `pouls_de_la_france`)

1. v3 de Serges reproduite à l'identique (aucun écart > 0,5 %).
2. Nos données branchées : décès nettoyés 1990-2025, températures 96 départements depuis 1968.
3. Récit en 5 parties, 13 axes conservés (approfondissements marqués « + ») ; nouvelle page « Plus de décès, moins de risque ».
4. Corrections : Covid comparé au choc SII année par année (pire année 0,07 pt < 0,15 pt) ; SMR « effet hôpital » retirés du simulateur et signalés ; avertissement « modèle interne ».
5. Passe unslop (skill @heydamir) : fond papier, accent encre, plus de bulles/halos/animations en boucle, mobile corrigé.
6. Gabarit commun : en-tête « Question » puis réponse (titre) ; les points « Pour l'assureur » sortent de « À retenir »
   dans leur propre encadré, placé avant (ligne ajoutée sur chocs, récurrence, été, plan, solvabilité, route).
   Le simulateur (risque) garde son verdict dynamique.
7. Badge « Provisoire » sur les pages qui exploitent la température (chocs, été, plan, territoires, solva, catnat, route) :
   `preparer_donnees.py` écrit `data/entree/temperature_statut.json`, repris dans `meta.temp_proxy` ; il disparaît
   seul quand plus aucun département n'est approché.
9. Inspiration Crépin (IndabaX) : boutons PDF masqués tant que le PDF n'est pas intégré ; synthèse en tuiles
   (chiffre + mini-courbe) rangées dans les 5 parties ; bandeau bordeaux plein (`scripts/marque_patch.py`).
   Puis : photos libres (`scripts/recuperer_photos.py`, crédits en introduction), emojis de la note rétablis,
   code réorganisé façon Crépin : `app/layout.html` + `pages/pge_*.js` + `packages/pkg_*.js` + `assets/css/`
   (voir README ; `app/template.html` n'existe plus, `src/build.py` assemble).
   Passe unslop finale (mode retouche) : voile de photo uniforme et badge « Provisoire » court sur mobile,
   signe moins typographique dans les tuiles. Choix assumés contre l'avis du skill : emojis dans la note
   explicative, mini-courbes dans les tuiles de synthèse.
10. Inspiration Gus Bavia (The World of Peaches, champion du monde Power BI 2026) : couverture cinématographique
   (`assets/css/couverture.css`, `packages/pkg_couverture.js` : Paris la nuit vu de l'ISS, titre révélé par un flou,
   pouls 1968-2025 qui se trace, chocs annotés) ; accueil en grande carte photo (`assets/css/accueil.css`) ;
   une photo distincte par page (21 photos, `scripts/recuperer_photos.py`) ; page « L'équipe » (`pages/pge_equipe.js`).
8. Chiffres écrits à la main reliés à `data.json` : légendes des vignettes d'accueil (amplitude, surcoût santé,
   risque chaleur/froid), effet du Plan canicule et SMR Belfort/Yvelines dans l'aide du simulateur.

11. Liste du 29/11 à 16 h 30 (`docs/TACHES.md`, lots 1 à 5 faits) : identité « Systole » (logo pouls, charte
   `docs/CHARTE.md`), logos Institut des actuaires et UBO/EURIA, jauges, anneau, roses, flux, cartes sur fond Esri avec
   zoom et classement, nuage en forme de France, KPI retournables, menu ⋯ des graphiques, filtre de période,
   navigation par scènes, gradient nord-sud calculé (ρ = 0,30), bande d'objets 3D (page Chocs), **traduction FR/EN**
   (bouton dans le menu ; dictionnaire `assets/i18n/en_0*.json`, 1 474 textes).

12. 2026 intégrée (approche surveillance, voir DECISIONS.md) : décès jusqu'à la date consolidée, canicule de juin 2026,
   focus été 2026 (page Été), carte « 2026 à ce jour » (page Tendance). Tâche programmée de la nuit : températures
   90-95 puis 2026 (`scripts/temperatures_recentes.py`), reconstruction et commit.

## En attente / à faire

- G3 : gradient nord-sud désormais mesuré et testé ; Niveau de vie non monotone (titre conditionné, voir DECISIONS.md).
- Traduction : tout nouveau texte français doit recevoir sa traduction dans un `assets/i18n/en_0N.json`, sinon il reste en français en mode EN.
- Fait le 29/11 au soir : G6 (seuil de 50 décès attendus), G8 (`config/references.yaml`), verso des KPI sur toutes les
  pages, objets annotés en photos réelles sur 8 pages, ancien fichier ACTUAVIZ sorti de `dist/` (dans `build/ancien/`).
- Reste du plan « Risque routier » : baisse des couleurs en dur (140), script de captures Playwright,
  `docs/SYNTHESE.md` (base du script vidéo).
- Audit du 29/11 : textes trop longs (Territoires, Chocs, Synthèse, Solvabilité > 900 mots) ; parcours express de
  5-6 écrans pour la vidéo à construire.

- **Équipe** (à faire à la fin) : fiches actuellement par défaut (« provisoire »). Remplir `assets/equipe/equipe.json` (rôle, master, alternance / recherche de stage, LinkedIn) et déposer
  les photos dans `assets/equipe/photos/`, puis `python src/build.py`. Tant que c'est vide, la page « L'équipe » montre
  les initiales ; `build.py` liste les fiches incomplètes.
- Poids du HTML : 7 Mo (21 photos). Si le dépôt impose une limite, baisser la qualité JPEG dans `scripts/recuperer_photos.py`.

- **Températures** : fait le 30/11. Les 96 départements Open-Meteo sont réels sur 1968-2025 (`meta.temp_proxy` = [],
  DLNM définitif, commit `96c2129` dans mortality-challenge). La température 2026 est intégrée pour les 96 départements,
  du 01/01 au 24/11/2026 (description seulement, modèles calibrés sur 1968-2025) : 35 jours au-dessus du seuil de
  chaleur extrême en 2026 ; l'épisode d'août 2026 passe de « Été, autre cause » à « Chaleur » ; la canicule de juin
  2026 reste en chaleur. Pour prolonger 2026 plus tard : `python scripts/temperatures_recentes.py`, puis la chaîne de
  construction. `preparer_donnees.py` conserve désormais les fichiers `temperature_*_recentes.csv` de `data/entree`
  (avant le correctif, il les effaçait et 2026 n'arrivait pas à l'analyse).
- Relire les 6 nouvelles lignes « Pour l'assureur » (textes sans chiffre, à valider par l'équipe).
- Écran d'accueil : à retravailler avec le skill **Frontend Design** (activé sur le compte, à charger dans une nouvelle session).
- Relire les textes et titres de Serges face aux nouveaux chiffres (notamment : la 2e vague Covid devient le plus gros choc en volume).
- PDF intégrés (rapport, note, guide) : demandent LaTeX (xelatex), optionnels.
- Tables réglementaires TH/TF 00-02 : dépôt manuel du JORF n° 302 du 29/12/2005 (texte 40) si on veut la comparaison.
- Confirmer avec les organisateurs le format du dépôt du code (fichier ou archive).
- Script de la vidéo (phase 7).

## Règles à garder

- Une seule personne travaille sans sous-agents (coût) ; relecture indépendante seulement à la fin (vérificateur factuel).
- Aucun chiffre écrit à la main : tout vient de `build/data.json`.
- Dépôt : uniquement le HTML et le code (règle éliminatoire), jamais les données.
