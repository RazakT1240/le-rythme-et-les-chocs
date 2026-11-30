"""Assemble le rapport HTML autonome : template + données + Plotly (basic) + carte SVG."""
import html as _html
import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]   # racine du projet
APP = ROOT / "app"                           # interface : gabarit, scripts, vendor, carte
H = APP


def rdp(pts, eps):
    """Simplification Ramer-Douglas-Peucker."""
    if len(pts) < 3:
        return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1
    n = math.hypot(dx, dy)
    dmax, idx = 0, 0
    for i in range(1, len(pts) - 1):
        d = (abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / n if n > 1e-6
             else math.hypot(pts[i][0] - x1, pts[i][1] - y1))  # anneau fermé : distance au point
        if d > dmax:
            dmax, idx = d, i
    if dmax > eps:
        return rdp(pts[: idx + 1], eps)[:-1] + rdp(pts[idx:], eps)
    return [pts[0], pts[-1]]


def carte(path, W=440):
    g = json.loads(path.read_text(encoding="utf-8"))
    # Mercator sphérique (celle des tuiles du fond de carte en ligne) : x = longitude en radians, y = -ln(tan(pi/4 + lat/2))
    proj = lambda lon, lat: (math.radians(lon), -math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)))
    rings = []
    for f in g["features"]:
        geom = f["geometry"]
        polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        rings.append((f["properties"]["code"], f["properties"]["nom"], [[proj(*p) for p in poly[0]] for poly in polys]))
    xs = [p[0] for _, _, rs in rings for r in rs for p in r]
    ys = [p[1] for _, _, rs in rings for r in rs for p in r]
    s = W / (max(xs) - min(xs))
    Hh = (max(ys) - min(ys)) * s
    out = {}
    for code, nom, rs in rings:
        d = []
        for r in rs:
            pts = [((x - min(xs)) * s, (y - min(ys)) * s) for x, y in r]
            pts = rdp(pts, 0.3)
            if len(pts) < 4:
                continue
            d.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + "Z")
        out[code] = "".join(d)
    return dict(w=W, h=round(Hh), p=out, b=dict(x0=min(xs), y0=min(ys), s=s))


import sys
src = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "build" / "data.json"
out = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "dist" / "DSR_le_rythme_et_les_chocs.html"
# Organisation façon Crépin (IndabaX) : un gabarit, des feuilles de style, des modules communs, un fichier par page.
CSS = ["style", "unslop", "marque", "couverture", "accueil", "composants"]                       # assets/css/*.css, dans cet ordre (les couches l'emportent)
PACKAGES_DEBUT = ["pkg_socle", "pkg_i18n", "pkg_identite", "pkg_graphiques", "pkg_couverture", "pkg_kpi_notes", "pkg_menu_graphiques", "pkg_navigation", "pkg_periode", "pkg_carte", "pkg_objets3d","pkg_objets_annotes"]          # packages/ : outils communs (icônes, navigation, cartes, graphiques)
PAGES = ["intro", "synthese", "tendance", "rythme", "chocs", "signature", "moisson", "recurrence", "ete", "plan",
         "territoires", "solva", "tables", "niveau", "catnat", "risque", "sante", "route", "methodo", "conclusion", "equipe"]   # pages/pge_*.js
PACKAGES_FIN = ["pkg_rapport_pdf", "pkg_demarrage"]       # export PDF, puis démarrage de l'application


def lire(p):
    return p.read_text(encoding="utf-8").rstrip("\n")


def assembler():
    """Gabarit app/layout.html + CSS + JS -> une seule page HTML (encore avec ses marqueurs de données)."""
    css = "\n".join(lire(ROOT / "assets" / "css" / f"{c}.css") for c in CSS)
    js = "\n".join([lire(ROOT / "packages" / f"{p}.js") for p in PACKAGES_DEBUT]
                   + [lire(ROOT / "pages" / f"pge_{p}.js") for p in PAGES]
                   + [lire(ROOT / "packages" / f"{p}.js") for p in PACKAGES_FIN])
    return lire(H / "layout.html").replace("/*__CSS__*/", css, 1).replace("/*__JS__*/", js, 1) + "\n"


html = assembler()
data = json.loads(src.read_text(encoding="utf-8"))
data["carte"] = carte(H / "geo" / "departements.geojson")
plotly = (H / "vendor" / "plotly-cartesian.min.js").read_text(encoding="utf-8")
def tex(src):
    """LaTeX -> MathML (rendu natif des navigateurs, sans bibliothèque)."""
    from latex2mathml.converter import convert
    def conv(m, display):
        t = _html.unescape(m.group(1)).strip()
        t = re.sub(r"(\d+)\{,\}(\d+)", r"\\mathrm{\1,\2}", t)  # virgule décimale française sans espace
        try:
            return convert(t, display="block" if display else "inline")
        except Exception as e:  # noqa: BLE001
            print("   formule non convertie :", t[:60], e)
            return f"<code>{_html.escape(t)}</code>"
    src = re.sub(r"\$\$(.+?)\$\$", lambda m: conv(m, True), src, flags=re.S)
    return re.sub(r"\\\((.+?)\\\)", lambda m: conv(m, False), src, flags=re.S)


meth = tex((H / "methodo.html").read_text(encoding="utf-8"))
html = html.replace('/*__METHODO__*/""', json.dumps(meth, ensure_ascii=False).replace("</", "<\\/"))
html = html.replace("/*__PLOTLY__*/", plotly.replace("</script", "<\\/script"))
html = html.replace("/*__DATA__*/null", json.dumps(data, ensure_ascii=False, separators=(",", ":")))
import base64
for k, f in (("SYNE", "syne.woff2"), ("CORM", "cormorant.woff2")):
    html = html.replace(f"/*__{k}__*/", base64.b64encode((H / "vendor" / "fonts" / f).read_bytes()).decode())
# documents PDF embarqués (rapport LaTeX, note Beamer, guide), s'ils ont été compilés
docs = {}
for k, f in (("rapport", "rapport.pdf"), ("note", "note.pdf"), ("guide", "guide.pdf")):
    fp = ROOT / "docs" / "pdf" / "out" / f
    if fp.exists():
        docs[k] = base64.b64encode(fp.read_bytes()).decode()
html = html.replace("/*__PDFS__*/{}", json.dumps(docs))
# photos libres (scripts/recuperer_photos.py) : intégrées en base64 avec leurs crédits
photos = {}
cr = ROOT / "assets" / "photos" / "credits.json"
if cr.exists():
    for k, c in json.loads(cr.read_text(encoding="utf-8")).items():
        fp = cr.parent / c["fichier"]
        if fp.exists():
            photos[k] = dict(c, src="data:image/jpeg;base64," + base64.b64encode(fp.read_bytes()).decode())
html = html.replace("/*__PHOTOS__*/{}", json.dumps(photos, ensure_ascii=False))
# fiches de l'équipe (assets/equipe/equipe.json) : photo recadrée en carré 360 px, intégrée en base64
equipe = []
fe = ROOT / "assets" / "equipe" / "equipe.json"
if fe.exists():
    import io
    from PIL import Image, ImageOps
    for m in json.loads(fe.read_text(encoding="utf-8")).get("membres", []):
        m = {k: (v.strip() if isinstance(v, str) else v) for k, v in m.items()}
        fp = fe.parent / "photos" / m.get("photo", "") if m.get("photo") else None
        if fp and fp.is_file():
            im = ImageOps.fit(ImageOps.exif_transpose(Image.open(fp)).convert("RGB"), (360, 360), Image.LANCZOS, centering=(.5, .4))
            buf = io.BytesIO(); im.save(buf, "JPEG", quality=82, optimize=True)
            m["src"] = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()
        elif fp:
            print(f"   photo introuvable pour {m.get('nom')} : {fp.name}")
        equipe.append(m)
html = html.replace("/*__EQUIPE__*/[]", json.dumps(equipe, ensure_ascii=False))
# logos de l'organisateur et de l'école (assets/logos, sources dans sources.json)
logos = {}
lg = ROOT / "assets" / "logos"
if (lg / "institut_des_actuaires.png").exists():
    logos["institut"] = "data:image/png;base64," + base64.b64encode((lg / "institut_des_actuaires.png").read_bytes()).decode()
if (lg / "ubo.svg").exists():
    logos["ubo"] = (lg / "ubo.svg").read_text(encoding="utf-8")
html = html.replace("/*__LOGOS__*/{}", json.dumps(logos, ensure_ascii=False))
# dictionnaire de traduction anglaise (clé : texte français, nombres remplacés par §)
fi = ROOT / "assets" / "i18n" / "en.json"
en = {}
for f in sorted(fi.parent.glob("en*.json")):
    en.update(json.loads(f.read_text(encoding="utf-8")))
html = html.replace("/*__I18N_EN__*/{}", json.dumps(en, ensure_ascii=False))
print(f"   traduction anglaise : {len(en)} textes")
manque = [m["nom"] for m in equipe if m.get("provisoire") or not (m.get("role") and m.get("formation") and m.get("statut"))]
print(f"   équipe : {len(equipe)} fiches" + (f" (à compléter : {', '.join(manque)})" if manque else ""))
print(f"   photos intégrées : {len(photos)} ({sum(len(p['src']) for p in photos.values()) * 3 / 4 / 1e6:.2f} Mo)")
html = html.replace("/*__DRSN__*/", (H / "drsn.js").read_text(encoding="utf-8"))
out.parent.mkdir(parents=True, exist_ok=True)   # dist/ n est pas versionné : on le crée sur un clone neuf
out.write_text(html, encoding="utf-8")
print("   documents embarqués :", ", ".join(f"{k} {len(v) * 3 / 4 / 1e6:.2f} Mo" for k, v in docs.items()) or "aucun")
print(f"{out.name} : {out.stat().st_size / 1e6:.2f} Mo (dont Plotly {len(plotly) / 1e6:.2f} Mo, carte "
      f"{len(json.dumps(data['carte'])) / 1e3:.0f} Ko)")
