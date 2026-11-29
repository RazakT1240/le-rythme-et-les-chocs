# Charte graphique — Systole

## Nom
**Systole** : le moment où le cœur se contracte et fait monter le pouls. Un pic, comme les chocs de mortalité que
l'étude mesure. Signature : « actuariat et données ». Le nom n'est écrit qu'à un endroit (`packages/pkg_identite.js`,
constante `MARQUE`) : il se change en une ligne.

## Logo
Un **cercle** (le cycle des saisons, le rythme prévisible) traversé par un **tracé de pouls** dont le pic sort du cercle
(le choc qui casse le rythme). Dessiné en SVG (`logoSVG()`), d'une seule couleur (`currentColor`) : bordeaux ou blanc
sur fond sombre. Taille minimale : 18 px. Zone de protection : la moitié de sa hauteur.

## Couleurs
| Rôle | Valeur | Usage |
| --- | --- | --- |
| Bordeaux (marque) | `#9e2a1f` / foncé `#7d2018` | Menu, en-têtes, carte KPI vedette, accent |
| Corail | `#e0786a` / clair `#f0a497` | Le pouls et les accents sur fond sombre (couverture) |
| Encre | `#1f1b16` | Texte principal |
| Papier | `#f4f1ec` / cartes `#ffffff` | Fonds |
| Données | hiver `#2a78d6`, chaleur `#eb6834`, Covid `#1baf7a` | Toujours la même cause, la même couleur |
Trois autres thèmes (ardoise, sauge, nuit) reprennent la même structure avec une autre couleur de marque.

## Typographie
Titres : **Cormorant Garamond** (serif, 500-600). Interface et chiffres : police système (Segoe UI, Roboto),
chiffres tabulaires. Pas de capitales espacées hors du sur-titre de la couverture.

## Ton
Grave, clair, sans jargon : on parle de vies. Titre = conclusion ; « Pour l'assureur » en deux lignes au plus.

## Partenaires
Institut des actuaires (organisateur, logo officiel) ; EURIA, Université de Bretagne Occidentale (logo UBO officiel
et mention « EURIA, Euro Institut d'Actuariat »). Sources des fichiers : `assets/logos/sources.json`.
