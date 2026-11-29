"""
Photos libres de droits (Wikimedia Commons) pour illustrer les parties du récit.

    python scripts/recuperer_photos.py

Pour chaque photo du manifeste : interroge l'API Commons (auteur, licence, page source), télécharge la miniature
à 1600 px de large, la recadre en bandeau et la compresse en JPEG dans assets/photos/. Écrit assets/photos/credits.json,
lu par src/build.py (images intégrées en base64, crédits affichés en annexe).
Licences retenues : domaine public, CC0, CC BY, CC BY-SA (attribution obligatoire, affichée).
"""
from __future__ import annotations

import io
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "photos"
UA = {"User-Agent": "dashboard-build/1.0 (educational project)"}

# clé (utilisée par la page) : (fichier Commons, ce que la photo illustre, ratio largeur/hauteur du bandeau, point focal vertical 0-1)
MANIFESTE = {
    "intro": ("Heart monitor, 1965 (51854680168).jpg", "Un moniteur cardiaque : lire la mortalité comme un pouls", 3.2, .45),
    "tendance": ("Elderly man sitting on a bench, Avenida de Paris, Lisbon, Portugal julesvernex2.jpg", "Le vieillissement de la population", 3.2, .6),
    "rythme": ("La Pitie-Salpetriere under snow 2013-03-12.jpg", "L'hiver, saison de la surmortalité (hôpital de la Pitié-Salpêtrière)", 3.2, .55),
    "chocs": ("Covid-19 San Salvatore 09.jpg", "Un choc : service hospitalier pendant le Covid-19", 3.2, .45),
    "qui": ("Paris Plages 2013 DSC 0822w.jpg", "L'été en ville : la chaleur, risque montant", 3.2, .5),
    "cout": ("Panorama La Défense.jpg", "La Défense, siège des assureurs : ce que coûtent les chocs", 3.2, .5),
    "methodo": ("Medical mercury thermometer with velvet-lined cardboard box - focus stack.jpg", "Mesurer avant de conclure", 3.2, .5),
    "conclusion": ("Panoramic view on the illuminated 7th arrondissement of Paris at sunset in France.jpg", "Recommandations", 3.2, .5),
}
LIBRES = re.compile(r"^(public domain|cc0|cc by(-sa)? [0-9.]+( [a-z]+)?|cc-by(-sa)?-[0-9.]+)$", re.I)


def api(**params):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(dict(format="json", **params))
    for essai in range(4):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30))
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(20 * (essai + 1))
    raise RuntimeError("API Commons : trop de requêtes")


def chercher(titre: str) -> str:
    """Titre exact du fichier (le manifeste peut être abrégé ou tronqué)."""
    r = api(action="query", list="search", srsearch=f'intitle:"{titre[:60]}"', srnamespace=6, srlimit=3)
    hits = r["query"]["search"]
    if not hits:
        raise LookupError(titre)
    return hits[0]["title"]


def texte(html: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html or "")).strip()


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    credits = {}
    for cle, (fichier, sujet, ratio, fy) in MANIFESTE.items():
        titre = fichier if fichier.startswith("File:") else "File:" + fichier
        r = api(action="query", titles=titre, prop="imageinfo", iiprop="url|extmetadata", iiurlwidth=1600)
        page = next(iter(r["query"]["pages"].values()))
        if "imageinfo" not in page:
            titre = chercher(fichier)
            r = api(action="query", titles=titre, prop="imageinfo", iiprop="url|extmetadata", iiurlwidth=1600)
            page = next(iter(r["query"]["pages"].values()))
        ii = page["imageinfo"][0]
        m = ii.get("extmetadata", {})
        lic = texte(m.get("LicenseShortName", {}).get("value", ""))
        if not LIBRES.match(lic):
            print(f"   {cle} : licence non retenue ({lic}), photo ignorée")
            continue
        brut = urllib.request.urlopen(urllib.request.Request(ii["thumburl"], headers=UA), timeout=60).read()
        im = Image.open(io.BytesIO(brut)).convert("RGB")
        w, h = im.size
        hh = min(h, round(w / ratio))
        y0 = max(0, min(h - hh, round(fy * h - hh / 2)))
        im = im.crop((0, y0, w, y0 + hh))
        if im.width > 1600:
            im = im.resize((1600, round(1600 * im.height / im.width)), Image.LANCZOS)
        dest = OUT / f"{cle}.jpg"
        im.save(dest, "JPEG", quality=72, optimize=True, progressive=True)
        credits[cle] = dict(fichier=dest.name, titre=page["title"][5:], sujet=sujet, auteur=texte(m.get("Artist", {}).get("value", "")),
                            licence=lic, url_licence=m.get("LicenseUrl", {}).get("value", ""), source=ii["descriptionurl"])
        print(f"   {cle:10s} {dest.stat().st_size // 1024:4d} Ko  {lic:14s} {credits[cle]['auteur'][:40]}")
        time.sleep(2)
    (OUT / "credits.json").write_text(json.dumps(credits, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(credits)} photos dans {OUT.relative_to(ROOT)}, {sum(p.stat().st_size for p in OUT.glob('*.jpg')) // 1024} Ko")
    return 0 if credits else 1


if __name__ == "__main__":
    sys.exit(main())
