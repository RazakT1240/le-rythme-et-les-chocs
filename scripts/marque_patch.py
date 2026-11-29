"""
Couche « marque » : écrit assets/css/marque.css (choix du 29/11/2026, inspiré du tableau de bord IndabaX de Crépin).

- Une couleur de marque pleine par thème (bordeaux par défaut) : menu latéral et en-tête de page en aplat,
  texte blanc ; cartes blanches sur fond clair.
- Les couleurs des données (hiver, chaleur, Covid…) ne changent pas.

Idempotent : réécrit le fichier à chaque fois. Sélecteurs préfixés par « html body »
pour l'emporter sur la couche unslop, quel que soit l'ordre d'exécution des deux scripts.
"""
import re
from pathlib import Path

SORTIE = Path(__file__).resolve().parents[1] / "assets" / "css" / "marque.css"
DEB, FIN = "/* === MARQUE : début === */", "/* === MARQUE : fin === */"

CSS = r"""
:root,[data-theme="ivoire"]{--brand:#9e2a1f;--brand-2:#7d2018}
[data-theme="ardoise"]{--brand:#0f6e74;--brand-2:#0b5257}
[data-theme="sauge"]{--brand:#2f6b4f;--brand-2:#22513b}
[data-theme="nuit"]{--brand:#5c2620;--brand-2:#431b17}
html:not([data-theme="nuit"]) body{--surface:#ffffff;--bg:#f4f1ec}
/* menu latéral en aplat */
html body aside.sb{background:linear-gradient(180deg,var(--brand),var(--brand-2))!important;border-right:0!important;color:#fff}
html body aside.sb .mark,html body aside.sb .mark span{color:#fff!important}
html body aside.sb .mark i{background:rgba(255,255,255,.14)!important;color:#fff!important}
html body aside.sb .sb-h{border-bottom-color:rgba(255,255,255,.16)!important}
html body aside.sb .tg{color:#fff!important;background:rgba(255,255,255,.10)!important;border-color:rgba(255,255,255,.2)!important}
html body aside.sb .ni,html body aside.sb .gh{color:rgba(255,255,255,.86)!important}
html body aside.sb .gh{color:#fff!important}
html body aside.sb .ni .ic,html body aside.sb .gh .ic{color:inherit!important;stroke:currentColor}
html body aside.sb .ni:hover,html body aside.sb .gh:hover{background:rgba(255,255,255,.10)!important;color:#fff!important}
html body aside.sb .ni.on{background:#fff!important;color:var(--brand)!important;font-weight:600}
html body aside.sb .ni.on:before{background:#fff!important}
html body aside.sb .ni .apt{color:inherit!important;background:transparent!important;border:1px solid currentColor!important;opacity:.75}
html body aside.sb .sep{background:rgba(255,255,255,.16)!important}
html body aside.sb .sb-f{border-top-color:rgba(255,255,255,.16)!important}
html body aside.sb .themes span{color:rgba(255,255,255,.75)!important}
html body aside.sb .themes button{box-shadow:0 0 0 2px rgba(255,255,255,.35)!important}
html body aside.sb .themes button.on{box-shadow:0 0 0 2px #fff!important}
/* en-tête de page en aplat */
html body .hero{background:linear-gradient(100deg,var(--brand) 0%,color-mix(in srgb,var(--brand) 92%,transparent) 34%,color-mix(in srgb,var(--brand-2) 45%,transparent) 62%,color-mix(in srgb,var(--brand-2) 15%,transparent) 100%),var(--photo,none) center/cover no-repeat,var(--brand)!important;border:0!important;color:#fff;min-height:150px}
html body .hero h2,html body .hero .crumb b,html body .hero .crumb > span:not(.prov){color:#fff!important}
html body .hero .crumb{color:rgba(255,255,255,.75)!important}
html body .hero .ph .q{color:rgba(255,255,255,.9)!important}
html body .hero .ph .q .ql{color:#fff!important;background:rgba(255,255,255,.16);padding:1px 8px;border-radius:999px}
html body .hero .hico{background:rgba(255,255,255,.14)!important;border-color:rgba(255,255,255,.25)!important;color:#fff!important}
html body .hero .lnk{color:#fff!important;background:rgba(255,255,255,.12)!important;border-color:rgba(255,255,255,.28)!important}
html body .hero .lnk:hover{background:rgba(255,255,255,.22)!important}
html body .hero .prov{background:#fff!important;color:#3b2a20!important;border:0!important}
html body .hero .prov .ic{color:#c2410c!important}
/* cartes blanches, filet de couleur de partie */
html body .card{background:var(--surface)!important;border-color:var(--line)!important}
html body .kpi.ac{border-top:3px solid var(--brand)!important}
/* écran étroit : le texte occupe toute la largeur, le voile devient uniforme pour rester lisible */
@media (max-width:820px){html body .hero .prov .pl{display:none}html body .hero .crumb{flex-wrap:wrap}}
@media (max-width:820px){html body .hero{background:linear-gradient(180deg,color-mix(in srgb,var(--brand) 90%,transparent),color-mix(in srgb,var(--brand-2) 82%,transparent)),var(--photo,none) center/cover no-repeat,var(--brand)!important}}
@media print{html body aside.sb{display:none}html body .hero{background:none!important;color:var(--ink)}html body .hero h2,html body .hero .crumb b{color:var(--ink)!important}}
"""
SORTIE.write_text(DEB + CSS + FIN + "\n", encoding="utf-8")
print("couche marque : menu et en-têtes en aplat, cartes blanches")
