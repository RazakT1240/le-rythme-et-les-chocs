"""
Passe « unslop » : écrit assets/css/unslop.css (et retouche quelques textes de app/layout.html).

Direction
- Produit : 58 ans de décès quotidiens lus pour un comité d'assureur : ce qui est prévisible, ce qui coûte.
- Caractère : précis, posé, un peu clinique.
- Univers : le registre d'état civil et le tracé médical ; papier, encre, une ligne de pouls fine.
- Moments : le calendrier de la mortalité et le couloir observé / attendu (seuls endroits riches en couleur).
- Signature : un tracé de pouls fin (écran d'ouverture, accueil), nulle part ailleurs.

Le script est idempotent : il retire l'ancienne couche avant d'en écrire une nouvelle.
Méthode et valeurs : skill unslop de Damir Sokolovsky (@heydamir), CC BY 4.0.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STYLE, SORTIE = ROOT / "assets" / "css" / "style.css", ROOT / "assets" / "css" / "unslop.css"
TEXTES = [ROOT / "app" / "layout.html", ROOT / "packages" / "pkg_socle.js"]   # retouches de texte idempotentes
DEB, FIN = "/* === UNSLOP : début === */", "/* === UNSLOP : fin === */"

css = STYLE.read_text(encoding="utf-8")


def selecteurs(motif):
    """Sélecteurs des règles dont le bloc contient le motif."""
    out = []
    for sel, bloc in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
        sel = sel.strip()
        if sel.startswith("@") or not sel or "keyframes" in sel:
            continue
        if re.search(motif, bloc):
            out.append(sel)
    return sorted(set(out))


lourds = selecteurs(r"font-weight:\s*(7|8|9)00")
majuscules = selecteurs(r"text-transform:\s*uppercase")

couche = [DEB, "/* passe unslop (méthode @heydamir, CC BY 4.0) : habillage calme, couleur réservée aux données */"]

# 2. Couleur : rampes neutres (graphite la nuit, papier chaud le jour), accent = encre du registre
couche.append("""
:root,[data-theme="ivoire"]{--bg:#f7f4ee;--bg2:#efe9df;--surface:#fdfbf7;--ink:#1f1b16;--ink2:#5e554a;--muted:#7b7266;
  --line:rgba(31,27,22,.10);--line2:rgba(31,27,22,.06);--grid:rgba(31,27,22,.07);--sb:#f3efe7;--accent:#9e2a1f;--accent-soft:#f3e4e0;--accent-ink:#7d2018}
[data-theme="nuit"]{--bg:#141415;--bg2:#0f0f10;--surface:#19191b;--ink:#ededed;--ink2:#a1a1a6;--muted:#85858b;
  --line:rgba(237,237,237,.08);--line2:rgba(237,237,237,.05);--grid:rgba(237,237,237,.06);--sb:#0f0f10;--accent:#e8907f;--accent-soft:#2a2120;--accent-ink:#f3b2a6}
:root{--mono:"Cascadia Mono",Consolas,"SFMono-Regular",ui-monospace,monospace;--ease:cubic-bezier(.22,1,.36,1)}
""")

# 8. Visuels : plus de bulles, de bandeaux qui défilent, de voile ni de flou
couche.append("""
#spbg,#bg,#pbg,.sp-rows,.sp-veil{display:none!important}
#splash{background:var(--bg)!important}
.sp-card{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:var(--surface)!important;
  border:1px solid var(--line)!important;box-shadow:0 8px 24px rgba(0,0,0,.06)!important;border-radius:16px!important}
[data-theme="nuit"] .sp-card{box-shadow:none!important}
.hero{background:var(--surface)!important;border:1px solid var(--line)!important;border-radius:16px!important}
.hero:after,.hero:before{display:none!important}
#modal .mh,#drsn-p .dh{background:var(--surface)!important;color:var(--ink)!important;border-bottom:1px solid var(--line)}
#drsn-p .dh *{color:var(--ink)!important}
#print-cover{background:var(--surface)!important}
""")

# 2 bis. Profondeur : surfaces et filets, pas d'ombres colorées ni de halos
couche.append("""
.card,.kpi,.axgrp,.h-axes,.ins,.pnote,.miss{box-shadow:none!important}
[data-theme="ivoire"] .card,[data-theme="ardoise"] .card,[data-theme="sauge"] .card,:root:not([data-theme]) .card{box-shadow:0 1px 2px rgba(0,0,0,.05)!important}
.kpi{border-left:1px solid var(--line)!important}
.kpi.ac b{color:var(--accent)!important}
.kpi .tr{display:none!important}
.kpi.ac{background:var(--surface)!important}
.card{border-top:1px solid var(--line)!important}
""")

# 3. Icônes : couleur du texte, plus de pastilles colorées par partie
couche.append("""
.gh .ic,.gs .ni .ic,.ni .ic,.axgh i,.axgh i svg{color:var(--muted)!important;stroke:var(--muted)}
.axgh i{background:transparent!important;border:1px solid var(--line)!important}
.ni.on .ic,.ni[aria-current] .ic{color:var(--accent)!important}
.hico{background:transparent!important;border:1px solid var(--line);color:var(--ink2)!important}
#modal .mh small::before{content:none!important}
/* emojis de la note explicative conservés (choix du 29/11) */
""")

# 5. Typographie : une famille d'interface, graisses 400-600, plus de majuscules espacées ni d'italique décoratif
couche.append(",".join(lourds) + "{font-weight:600!important}")
couche.append(",".join(majuscules) + "{text-transform:none!important;letter-spacing:0!important}")
couche.append("""
h1,h2,h3,.sp-title,.h-title,.hero h2{font-weight:500!important;letter-spacing:-.01em}
h1 em,h2 em,.sp-title em,.h-title em{font-style:normal!important;color:var(--accent)}
.mark span,.brand,.sp-team .brand{font-family:var(--sans)!important;font-weight:600!important;letter-spacing:.02em!important}
.btn,.btn.start,.lnk,button{font-family:var(--sans)!important}
.kpi b,.h-kpi b,.sp-kpi b,.kp b{font-variant-numeric:tabular-nums}
.t td,.t th{font-variant-numeric:tabular-nums}
""")

# 7. Détails : rayons cohérents, boutons non pilules, bouton DRSN discret
couche.append("""
.btn,.btn.start,#modal .mf .btn{border-radius:10px!important}
.btn.start{padding:12px 24px!important;font-size:15px!important;letter-spacing:0!important}
.lnk{border-radius:8px!important}
#drsn-fab{height:40px!important;padding:0 14px!important;border-radius:10px!important;border:1px solid var(--line)!important;
  background:var(--surface)!important;color:var(--ink)!important;box-shadow:none!important;right:16px!important;bottom:16px!important}
#drsn-fab *{color:var(--ink)!important}
.ni{border-radius:8px}
""")

# 9. Mouvement : rien ne boucle, une seule apparition courte
couche.append("""
.btn.start,.gauge .jit,.sp-track,#drsn-fab,.sp-ecg path{animation:none!important}
.wc span{animation:none!important;opacity:1!important;transition:color .15s var(--ease)!important}
.wc span:hover{transform:none!important}
.rv{transform:translateY(8px);transition:opacity .35s var(--ease),transform .35s var(--ease)!important}
.page.shown .rv{transition-delay:min(var(--d,0ms),240ms)!important}
.card:hover,.kpi:hover,.axi:hover,.btn:hover{transform:none!important}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.rv{opacity:1!important;transform:none!important}}
""")
# signature : le tracé de pouls, fin et immobile ; blocs de l'accueil neutres
couche.append("""
.sp-ecg path{stroke-dasharray:none!important;stroke-dashoffset:0!important;stroke-width:1.25!important}
.sp-inst{font-variant:normal!important;letter-spacing:0!important;font-size:15px!important;font-weight:500!important;color:var(--ink2)!important;font-family:var(--sans)!important}
.axgrp{background:var(--surface)!important}
.axgh{background:transparent!important;border-bottom:1px solid var(--line)!important}
.axi .n{color:var(--muted)!important;font-family:var(--mono)}
#nav,.sb nav,aside nav{overflow-x:hidden!important}
.ni span,.gh span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (max-width:820px){
  #app{grid-template-columns:56px minmax(0,1fr)!important}
  #app .sb .ni span,#app .sb .gh span,#app .sb .mark span,#app .sb .apt{display:none!important}
  main{padding:16px!important}
  .hero{padding:16px!important}.ph{flex-direction:column!important;align-items:flex-start!important;gap:12px}
  .ph .tt{display:block!important}.hico{display:none!important}
  .hero h2{font-size:24px!important;line-height:1.2!important}
  .kp{grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important}
  .crumb{font-size:12px}
}
""")
couche.append(FIN)

SORTIE.write_text("\n".join(couche) + "\n", encoding="utf-8")

# 4. Textes : un seul titre de produit, plus de citation décorative, un bouton qui dit ce qu'il fait
rep = [
    ('<div class="sp-kick">Thème de l\'étude</div>\n    <h1 class="sp-title">Gestion du risque de <em>mortalité journalière</em></h1>',
     '<h1 class="sp-title">Le rythme et les chocs</h1>'),
    ('<p class="sp-sub">Analyse des chocs de mortalité en France, 1968-2025 : causes, populations exposées, coûts et capital de solvabilité</p>',
     '<p class="sp-sub">58 ans de décès quotidiens lus par un assureur : ce qui revient chaque hiver, et ce qui coûte quand le rythme casse</p>'),
    ('    <p class="sp-fil">«&nbsp;Le rythme se tarife, les chocs se provisionnent, la chaleur doit entrer dans nos&nbsp;modèles.&nbsp;»</p>\n', ''),
    ('START <svg class="ic"', 'Entrer dans l\'étude <svg class="ic"'),
    ('let THEME = "nuit";', 'let THEME = "ivoire";'),
    ('localStorage.getItem("actuaviz_theme_v2") || "nuit"', 'localStorage.getItem("actuaviz_theme_v3") || "ivoire"'),
    ('localStorage.setItem("actuaviz_theme_v2", k)', 'localStorage.setItem("actuaviz_theme_v3", k)'),
]
for f in TEXTES:
    s = t = f.read_text(encoding="utf-8")
    for a, b in rep:
        t = t.replace(a, b)
    if t != s:
        f.write_text(t, encoding="utf-8")

print(f"couche unslop : {len(lourds)} règles en graisse lourde, {len(majuscules)} en majuscules, corrigées")
