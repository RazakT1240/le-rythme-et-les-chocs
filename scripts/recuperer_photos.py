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
    # couverture et accueil : la France vue de nuit depuis la Station spatiale internationale
    "ouverture": ("Paris, France's capital and largest city, pictured at night from the space station", "Paris la nuit depuis la Station spatiale : le pouls d'un pays", 1.78, .5),
    "accueil": ("ISS-35 Night image of Paris, France.jpg", "Paris la nuit depuis l'espace", 3.2, .5),
    # une photo par page, choisie pour son idée
    "intro": ("Heart monitor, 1965 (51854680168).jpg", "Un moniteur cardiaque : lire la mortalité comme un pouls", 3.2, .45),
    "synthese": ("ISS-64 Paris, France at night.jpg", "La France d'un seul regard", 3.2, .5),
    "tendance": ("Elderly man sitting on a bench, Avenida de Paris, Lisbon, Portugal julesvernex2.jpg", "Le vieillissement de la population", 3.2, .6),
    "rythme": ("La Pitie-Salpetriere under snow 2013-03-12.jpg", "L'hiver, saison de la surmortalité (Pitié-Salpêtrière)", 3.2, .55),
    "chocs": ("Covid-19 San Salvatore 09.jpg", "Un choc : service hospitalier pendant le Covid-19", 3.2, .45),
    "signature": ("2013-365-17 Printed (8390841733).jpg", "Une empreinte : la forme d'un choc trahit sa cause", 3.2, .5),
    "moisson": ("Moisson dans le Lauragais, 2015-2.jpg", "L'effet moisson : des décès avancés ou des années perdues", 3.2, .5),
    "recurrence": ("Wave on a rock in Biarritz.jpg", "Les chocs reviennent comme des vagues : au hasard ou non", 3.2, .5),
    "ete": ("Paris Plages 2013 DSC 0822w.jpg", "L'été en ville : la chaleur, risque montant", 3.2, .5),
    "plan": ("DSCF1936 Paris IV allee Celestin-Hennion fontaine Wallace rwk.jpg", "Boire, se rafraîchir : le Plan canicule", 3.2, .22),
    "territoires": ("City Lights at Night along the France-Italy Border.JPG", "Où vivent les Français : les lumières d'un territoire", 3.2, .5),
    "niveau": ("Roubaix cite flipo.jpg", "Une cité ouvrière de Roubaix : niveau de vie et mortalité", 3.2, .5),
    "route": ("Autoroute du soleil près d'Ampuis.jpg", "L'autoroute du Soleil : la route culmine en été", 3.2, .5),
    "solva": ("Panorama La Défense.jpg", "La Défense, siège des assureurs : Solvabilité II", 3.2, .5),
    "risque": ("Casino de Montecarlo, Mónaco, 2016-06-23, DD 06.jpg", "Monte-Carlo : le simulateur tire 20 000 années au hasard", 3.2, .5),
    "catnat": ("Drought.jpg", "La sécheresse : la même chaleur, côté non-vie", 3.2, .5),
    "sante": ("Croix verte - Pharmacie - Route de la Reine - (Boulogne-Billancourt, FR92) - 27-12-2023.jpg", "La croix verte : ce que coûtent les chocs à la santé", 3.2, .5),
    "methodo": ("Medical mercury thermometer with velvet-lined cardboard box - focus stack.jpg", "Mesurer avant de conclure", 3.2, .5),
    # objet 3D (rendu médical) : le cœur en coupe, pour l'introduction
    "coeur3d": ("Human Heart.jpg", "Le cœur, organe du pouls : rendu médical en 3D", 0.9, .5),
    "conclusion": ("Panoramic view on the illuminated 7th arrondissement of Paris at sunset in France.jpg", "Recommandations", 3.2, .5),
}
# objets réels, présentés comme le cœur dans les cartes annotées : (fichier Commons, sujet, recadrage x0, y0, x1, y1 en fractions ou None)
OBJETS = {
    "obj_covid": ("SARS-CoV-2 without background.png", "Le coronavirus SARS-CoV-2 (illustration du CDC)", None),
    "obj_grippe": ("Influenza Virus.jpg", "Le virus de la grippe (illustration)", (.62, 0, 1, .62)),
    "obj_thermo": ("Clinical thermometer 38.7.JPG", "Un thermomètre médical", None, 119, 190, (.16, 0, .64, 1)),   # redressé (réservoir en bas), papier effacé
    "obj_sablier": ("Wooden hourglass 3.jpg", "Un sablier : le temps rendu ou perdu", None),
    "obj_coffre": ("Coffre-fort avec Serrure Electronique.jpg", "Un coffre-fort : le capital de solvabilité", None),
    "obj_voiture": ("Renault Clio V IMG 3694.jpg", "Une voiture : le risque routier", (0, .1, 1, .86)),
    "obj_balance": ("Balance scale IMGP9755.jpg", "Une balance : les inégalités", None, 0, 218),   # fond dégradé effacé
    "obj_marteau": ("Legal Gavel (27571702173).jpg", "Le marteau du juge : la réglementation", (.05, .1, .98, .95), 0, 205),
    # une image par position de l'interrupteur des cartes annotées
    "obj_moniteur": ("HP-HP78352C 11.jpg", "Un moniteur cardiaque : les chocs", (.1, .1, .92, .78), 0, 200),
    "obj_thermo_ext": ("Conant Vermont Brass Large Dial Outdoor Thermometer.jpg", "Un thermomètre d'extérieur : l'exposition à la chaleur", (0, .08, .66, .86), 0, 225),
    "obj_ventilateur": ("Battery-powered electric fan on a white background at home.jpg", "Un ventilateur : l'adaptation à la chaleur", (.18, .02, .82, .98)),
    "obj_eclair": ("Lightning 14.07.2009 20-42-33.JPG", "Un éclair : le choc ponctuel", (.44, 0, 1, 1)),
    "obj_vacances": ("Mercedes-Benz E 500 T with roofbox IAA 2009.JPG", "Une voiture chargée pour les vacances : le pic d'été", (0, .04, 1, .96)),
    "obj_canne": ("Home Care Cane Types.png", "Une canne : le grand âge", (.15, .02, .34, .86), 0, 225),
    "obj_lit": ("Hospital Bed 2011.JPG", "Un lit d'hôpital : la dépense de santé", (.04, .04, 1, 1)),
    "obj_euros": ("Euro banknotes, Europa series.png", "Des billets en euros : le coût sociétal", None, 0, 245),
    "obj_parapluie": ("Closeup of black umbrella in rain.jpg", "Un parapluie : l'assurance", (.12, 0, .88, 1)),
    # médaillons des saisons (photo ronde, fond d'origine conservé)
    "saison_hiver": ("Real snowflake - Flickr - Alexey Kljatov (6).jpg", "L'hiver : un flocon de neige", (.125, 0, .875, 1)),
    "saison_printemps": ("Branch of a blossoming cherry (Prunus cerasus).jpg", "Le printemps : un cerisier en fleurs", (.03, 0, .835, 1)),
    "saison_ete": ("February 16, 2024 X2 5 Solar Flare (SVS14531 - SDO 304 02162024 065541).png", "L'été : le Soleil (NASA, SDO)", None),
    "saison_automne": ("Red maple leaf on paper birch.jpg", "L'automne : une feuille d'érable", (.17, 0, .83, 1)),
    "obj_stetho": ("Stethoscope.png", "Un stéthoscope : la dépense de santé", None),
}
SANS_BLANC = {"obj_voiture", "obj_eclair", "obj_vacances", "obj_lit", "obj_parapluie"}   # présentées en vignette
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
        r = api(action="query", titles=titre, prop="imageinfo", iiprop="url|extmetadata", iiurlwidth=2400 if cle == "ouverture" else 1600)
        page = next(iter(r["query"]["pages"].values()))
        if "imageinfo" not in page:
            titre = chercher(fichier)
            r = api(action="query", titles=titre, prop="imageinfo", iiprop="url|extmetadata", iiurlwidth=2400 if cle == "ouverture" else 1600)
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
        if im.width > (2400 if cle == "ouverture" else 1600):
            lw = 2400 if cle == "ouverture" else 1600
            im = im.resize((lw, round(lw * im.height / im.width)), Image.LANCZOS)
        dest = OUT / f"{cle}.jpg"
        im.save(dest, "JPEG", quality=72, optimize=True, progressive=True)
        credits[cle] = dict(fichier=dest.name, titre=page["title"][5:], sujet=sujet, auteur=texte(m.get("Artist", {}).get("value", "")),
                            licence=lic, url_licence=m.get("LicenseUrl", {}).get("value", ""), source=ii["descriptionurl"])
        print(f"   {cle:10s} {dest.stat().st_size // 1024:4d} Ko  {lic:14s} {credits[cle]['auteur'][:40]}")
        time.sleep(2)
    for cle, (fichier, sujet, box, *opt) in OBJETS.items():
        r = api(action="query", titles="File:" + fichier, prop="imageinfo", iiprop="url|extmetadata", iiurlwidth=1400)
        page = next(iter(r["query"]["pages"].values()))
        if "imageinfo" not in page:
            print(f"   {cle} : fichier introuvable"); continue
        ii = page["imageinfo"][0]; m = ii.get("extmetadata", {})
        lic = texte(m.get("LicenseShortName", {}).get("value", ""))
        if not LIBRES.match(lic):
            print(f"   {cle} : licence non retenue ({lic})"); continue
        im = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(ii.get("thumburl") or ii["url"], headers=UA), timeout=60).read()))
        if im.mode in ("RGBA", "LA", "P"):   # fond transparent : posé sur du blanc
            im = im.convert("RGBA"); fond = Image.new("RGBA", im.size, (255, 255, 255, 255)); fond.alpha_composite(im); im = fond
        im = im.convert("RGB")
        if box:
            w, h = im.size; im = im.crop((round(box[0] * w), round(box[1] * h), round(box[2] * w), round(box[3] * h)))
        # fond ramené au blanc : gain par canal tiré des coins (l'image se fond ensuite dans le panneau)
        # fond ramené au blanc : gain par canal tiré des coins (l'objet se fond ensuite dans le panneau) ;
        # sauf pour les photos présentées en vignette ou en médaillon, qui gardent leur fond
        w, h = im.size; k = max(4, min(w, h) // 25)
        coins = [im.crop(b).resize((1, 1), Image.BOX).getpixel((0, 0)) for b in ((0, 0, k, k), (w - k, 0, w, k), (0, h - k, k, h), (w - k, h - k, w, h))]
        ref = [sorted(c[i] for c in coins)[2] for i in range(3)]
        if 120 < min(ref) < 252 and cle not in SANS_BLANC and not cle.startswith("saison_"):
            im = Image.merge("RGB", [b.point(lambda v, g=255 / max(1, r): min(255, round(v * g))) for b, r in zip(im.split(), ref)])
        if len(opt) > 1:   # papier ou fond dégradé : tout ce qui est plus clair que le seuil devient blanc
            clair = im.convert("L").point(lambda v, t=opt[1]: 255 if v > t else 0)
            im.paste((255, 255, 255), mask=clair)
        if opt:   # objet redressé puis recadré au plus près
            im = im.rotate(opt[0], resample=Image.BICUBIC, expand=True, fillcolor=(255, 255, 255))
            x0, y0, x1, y1 = im.convert("L").point(lambda v: 255 if v < 235 else 0).getbbox(); mg = round(.06 * max(x1 - x0, y1 - y0))
            im = im.crop((max(0, x0 - mg), max(0, y0 - mg), min(im.width, x1 + mg), min(im.height, y1 + mg)))
        if len(opt) > 2:   # recadrage final, une fois l'objet redressé
            w, h = im.size; b = opt[2]; im = im.crop((round(b[0] * w), round(b[1] * h), round(b[2] * w), round(b[3] * h)))
        im.thumbnail((900, 900), Image.LANCZOS)
        dest = OUT / f"{cle}.jpg"; im.save(dest, "JPEG", quality=82, optimize=True, progressive=True)
        credits[cle] = dict(fichier=dest.name, titre=page["title"][5:], sujet=sujet, auteur=texte(m.get("Artist", {}).get("value", "")),
                            licence=lic, url_licence=m.get("LicenseUrl", {}).get("value", ""), source=ii["descriptionurl"])
        print(f"   {cle:11s} {dest.stat().st_size // 1024:4d} Ko  {lic:14s} {credits[cle]['auteur'][:40]}")
        time.sleep(2)
    for f in OUT.glob("*.jpg"):
        if f.stem not in credits:
            f.unlink()   # photo retirée du manifeste
    (OUT / "credits.json").write_text(json.dumps(credits, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(credits)} photos dans {OUT.relative_to(ROOT)}, {sum(p.stat().st_size for p in OUT.glob('*.jpg')) // 1024} Ko")
    return 0 if credits else 1


if __name__ == "__main__":
    sys.exit(main())
