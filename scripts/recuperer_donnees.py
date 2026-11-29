"""ACTUAVIZ DRS — collecte des données du projet « Le pouls de la France » (version 4).

Usage (Windows)   : double-clic sur Recuperer_les_donnees.bat   (ou : py recuperer_donnees.py)
Usage (Mac/Linux) : python3 recuperer_donnees.py

Uniquement Python standard. Produit `donnees_actuaviz/` puis `donnees_actuaviz.zip` (à envoyer).
* Chaque source est indépendante : un échec n'arrête pas les autres.
* Tout ce qui est déjà téléchargé est conservé : relancer le script reprend là où il s'était arrêté.
* Les gros fichiers (fichier des décès, accidents de la route) sont AGRÉGÉS sur votre machine :
  seuls des comptages anonymes sont conservés, les fichiers bruts sont supprimés.

Options :  --sans-deces   (ne pas télécharger le fichier des décès, ~1 Go)
           --sans-route   (ne pas télécharger les bases accidents BAAC, ~300 Mo)
           --sans-meteo   (ne pas interroger Open-Meteo)
"""
from __future__ import annotations

import csv
import io
import json
import re
import shutil
import ssl
import subprocess
import sys
import time
import urllib.request
import zipfile
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

OUT = Path(__file__).resolve().parent / "donnees_actuaviz"
OUT.mkdir(exist_ok=True)
TMP = OUT / "_brut"
TMP.mkdir(exist_ok=True)
UA = {"User-Agent": "Mozilla/5.0 (ACTUAVIZ DRS, challenge data visualisation actuariat)"}
FIN = date.today().replace(day=1).isoformat()
REPORT: list[str] = []
ARGS = set(sys.argv[1:])


# =============================================================== réseau
def _contexts():
    """Le magasin de certificats du système en premier : un antivirus ou un proxy d'entreprise
    qui inspecte le HTTPS y installe son certificat racine."""
    ctxs = []
    try:
        import truststore
        ctxs.append(truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT))
    except Exception:
        pass
    ctxs.append(ssl.create_default_context())
    try:
        import certifi
        ctxs.append(ssl.create_default_context(cafile=certifi.where()))
    except Exception:
        pass
    return ctxs


CTXS = _contexts()


def _curl(url: str, timeout: int, dest: Path | None = None) -> bytes:
    exe = shutil.which("curl.exe") or shutil.which("curl")
    if not exe:
        raise RuntimeError("curl indisponible")
    cmd = [exe, "-sSL", "--fail", "--max-time", str(timeout), "-A", UA["User-Agent"], url]
    if sys.platform.startswith("win"):
        cmd.insert(1, "--ssl-no-revoke")
    if dest:
        cmd += ["-o", str(dest)]
    out = subprocess.run(cmd, capture_output=True, timeout=timeout + 30)
    if out.returncode != 0:
        raise RuntimeError(out.stderr.decode("utf-8", "ignore").strip() or f"curl code {out.returncode}")
    return b"" if dest else out.stdout


def get(url: str, timeout: int = 120, tries: int = 2) -> bytes:
    errs = []
    for k in range(tries):
        for ctx in CTXS:
            try:
                req = urllib.request.Request(url, headers=UA)
                with urllib.request.urlopen(req, timeout=timeout, context=ctx) as r:
                    return r.read()
            except Exception as e:  # noqa: BLE001
                errs.append(e)
                if "429" in str(e) or "404" in str(e):
                    break
        try:
            return _curl(url, timeout)
        except Exception as e:  # noqa: BLE001
            errs.append(e)
        if "429" in str(errs[-1]) or "404" in str(errs[-1]):
            break
        time.sleep(2 * (k + 1))
    raise RuntimeError(f"{url} -> {errs[-1]}")


def download(url: str, dest: Path, timeout: int = 900) -> Path:
    """Téléchargement d'un gros fichier sur disque (avec reprise si déjà présent)."""
    if dest.exists() and dest.stat().st_size > 0:
        return dest
    part = dest.with_suffix(dest.suffix + ".part")
    for ctx in CTXS:
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout, context=ctx) as r, open(part, "wb") as f:
                shutil.copyfileobj(r, f, 1 << 20)
            part.replace(dest)
            return dest
        except Exception:  # noqa: BLE001
            continue
    _curl(url, timeout, part)
    part.replace(dest)
    return dest


def dg_dataset(slug_or_query: str, search: bool = False) -> list[dict]:
    """Ressources d'un jeu de données data.gouv.fr (par identifiant, ou recherche)."""
    if search:
        res = json.loads(get(f"https://www.data.gouv.fr/api/1/datasets/?q={slug_or_query}&page_size=10"))
        return [r | {"_ds": ds.get("title", "")} for ds in res.get("data", []) for r in ds.get("resources", [])]
    ds = json.loads(get(f"https://www.data.gouv.fr/api/1/datasets/{slug_or_query}/"))
    return [r | {"_ds": ds.get("title", "")} for r in ds.get("resources", [])]


def step(name):
    def deco(fn):
        def run():
            print(f"\n=== {name}")
            try:
                msg = fn()
                REPORT.append(f"[OK]     {name} : {msg}")
                print("   OK :", msg)
            except Exception as e:  # noqa: BLE001
                REPORT.append(f"[ÉCHEC]  {name} : {e}")
                print("   ÉCHEC :", e)
        return run
    return deco


def decode(raw: bytes) -> str:
    for enc in ("utf-8-sig", "latin-1"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", "replace")


def read_table(raw: bytes) -> list[dict]:
    txt = decode(raw)
    head = txt[:2000].splitlines()[0]
    sep = max((";", ",", "\t"), key=head.count)
    return list(csv.DictReader(io.StringIO(txt), delimiter=sep))


# =============================================================== 1. Base du concours
@step("1. Insee — base du concours (T79JDEC, T79MDEC, T80DEC, T1DEC)")
def insee_base():
    base = "https://www.insee.fr/fr/statistiques/fichier/9053719/"
    d = OUT / "insee_9053719"
    d.mkdir(exist_ok=True)
    if any(p.name.lower().startswith("t79j") for p in d.iterdir()):
        return "déjà présent"
    raw = get(base + "irsocsd20253_dd1_csv.zip")
    zipfile.ZipFile(io.BytesIO(raw)).extractall(d)
    try:
        (d / "metadonnees_irsocsd20253.csv").write_bytes(get(base + "metadonnees_irsocsd20253.csv"))
    except Exception:
        pass
    return ", ".join(sorted(p.name for p in d.iterdir()))


# =============================================================== 2. Population
@step("2. Insee — estimations de population par département, sexe et âge (1975-2026)")
def population():
    d = OUT / "insee_population"
    d.mkdir(exist_ok=True)
    if (d / "estim-pop-dep-sexe-aq-1975-2026.xlsx").exists() or list(d.glob("estim-pop-dep-sexe-aq-*.xlsx")):
        return "déjà présent"
    page = "https://www.insee.fr/fr/statistiques/8721456"
    html = get(page).decode("utf-8", "ignore")
    links = sorted(set(re.findall(r'href="(/fr/statistiques/fichier/8721456/[^"]+\.xlsx)"', html)))
    if not links:
        raise RuntimeError("aucun fichier xlsx trouvé sur " + page)
    for l in links:
        if "dep-sexe-aq" in l or "dep-sexe-gca" in l:
            (d / Path(l).name).write_bytes(get("https://www.insee.fr" + l))
    return ", ".join(p.name for p in d.iterdir())


# =============================================================== 3. Grippe
@step("3. Réseau Sentinelles — incidence hebdomadaire des syndromes grippaux")
def sentinelles():
    for u in ("https://www.sentiweb.fr/datasets/all/inc-3-PAY.csv",
              "https://www.sentiweb.fr/datasets/incidence-PAY-3.csv"):
        try:
            raw = get(u)
            (OUT / "sentinelles_grippe_hebdo.csv").write_bytes(raw)
            return f"{len(raw.splitlines())} lignes"
        except Exception:
            continue
    raise RuntimeError("sentiweb.fr injoignable")


# =============================================================== 4. Contours départementaux
@step("4. Contours des départements (GeoJSON simplifié, IGN via france-geojson)")
def contours():
    p = OUT / "departements.geojson"
    if not p.exists():
        p.write_bytes(get("https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/"
                          "departements-version-simplifiee.geojson"))
    return f"{p.stat().st_size // 1024} Ko"


def centroides() -> dict:
    g = json.loads((OUT / "departements.geojson").read_text(encoding="utf-8"))
    res = {}
    for f in g["features"]:
        geom = f["geometry"]
        polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        ring = max((p[0] for p in polys), key=len)
        res[f["properties"]["code"]] = (sum(p[1] for p in ring) / len(ring), sum(p[0] for p in ring) / len(ring))
    return res


# =============================================================== 5. Température
VILLES = [
    ("Paris", 48.857, 2.352, 12.3), ("Lyon", 45.764, 4.836, 8.2), ("Marseille", 43.296, 5.370, 5.2),
    ("Lille", 50.629, 3.057, 6.0), ("Bordeaux", 44.838, -0.579, 6.1), ("Toulouse", 43.605, 1.444, 6.1),
    ("Nantes", 47.218, -1.554, 3.9), ("Strasbourg", 48.573, 7.752, 5.6),
]


def _tranches(debut, pas=10):
    fin = date.fromisoformat(FIN)
    y = debut
    while y <= fin.year:
        y2 = min(y + pas - 1, fin.year)
        yield f"{y}-01-01", (f"{y2}-12-31" if y2 < fin.year else FIN)
        y = y2 + 1


def _meteo(tag, lat, lon, s, e, var):
    cache = OUT / "_cache_meteo" / f"{tag}_{s[:4]}.json"
    cache.parent.mkdir(exist_ok=True)
    if cache.exists():
        return json.loads(cache.read_text(encoding="utf-8"))
    url = ("https://archive-api.open-meteo.com/v1/archive"
           f"?latitude={lat:.3f}&longitude={lon:.3f}&start_date={s}&end_date={e}&daily={var}&timezone=Europe%2FParis")
    for _ in range(6):
        try:
            js = json.loads(get(url, timeout=180, tries=1))["daily"]
            cache.write_text(json.dumps(js), encoding="utf-8")
            time.sleep(2)
            return js
        except Exception as ex:  # noqa: BLE001
            if "429" in str(ex) or "Too Many" in str(ex):
                print("   Open-Meteo demande de ralentir : pause de 70 s...")
                time.sleep(70)
            else:
                raise
    raise RuntimeError("quota Open-Meteo atteint : relancez le script dans une heure (le cache est conservé)")


@step("5a. Température quotidienne nationale 1968-aujourd'hui (ERA5 / Open-Meteo, 8 villes)")
def temperature():
    if "--sans-meteo" in ARGS:
        return "ignoré (--sans-meteo)"
    if (OUT / "temperature_france_quotidienne.csv").exists():
        return "déjà présent"
    var = "temperature_2m_mean,temperature_2m_max"
    series = {}
    for nom, lat, lon, _ in VILLES:
        acc = defaultdict(list)
        for s, e in _tranches(1968):
            js = _meteo(nom, lat, lon, s, e, var)
            for k, v in js.items():
                acc[k] += v
        series[nom] = acc
        print(f"   {nom} : {len(acc['time'])} jours")
    wsum = sum(v[3] for v in VILLES)
    dates = series[VILLES[0][0]]["time"]
    n = 0
    with open(OUT / "temperature_france_quotidienne.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(["date", "tmoy", "tmax"])
        for i, dte in enumerate(dates):
            row = []
            for k in ("temperature_2m_mean", "temperature_2m_max"):
                vals = [series[v[0]][k][i] for v in VILLES]
                if any(x is None for x in vals):
                    break
                row.append(f"{sum(x * v[3] for x, v in zip(vals, VILLES)) / wsum:.2f}")
            else:
                w.writerow([dte] + row)
                n += 1
    return f"{n} jours"


@step("5b. Température quotidienne par département 2018-aujourd'hui (centre du département)")
def temperature_dep():
    if "--sans-meteo" in ARGS:
        return "ignoré (--sans-meteo)"
    if (OUT / "temperature_departements.csv").exists():
        return "déjà présent"
    cen = centroides()
    rows = []
    for k, (code, (lat, lon)) in enumerate(sorted(cen.items())):
        acc = defaultdict(list)
        for s, e in _tranches(2018, pas=8):
            for kk, v in _meteo(f"dep{code}", lat, lon, s, e, "temperature_2m_mean").items():
                acc[kk] += v
        rows += [(t, code, x) for t, x in zip(acc["time"], acc["temperature_2m_mean"]) if x is not None]
        if k % 10 == 0:
            print(f"   {k + 1}/{len(cen)} départements")
    with open(OUT / "temperature_departements.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(["date", "dep", "tmoy"])
        w.writerows(rows)
    return f"{len(cen)} départements, {len(rows)} lignes"


# =============================================================== 6. CatNat
@step("6. Arrêtés de catastrophe naturelle par commune (GASPAR, Géorisques)")
def catnat():
    d = OUT / "catnat_gaspar"
    d.mkdir(exist_ok=True)
    if list(d.glob("*catnat*.csv")):
        return "déjà présent"
    errs = []
    for url in ("https://files.georisques.fr/GASPAR/gaspar.zip", "https://files.georisques.fr/GASPAR/gaspar_csv.zip"):
        try:
            zf = zipfile.ZipFile(io.BytesIO(get(url, timeout=600)))
            noms = [m for m in zf.namelist() if "catnat" in m.lower() and m.lower().endswith(".csv")]
            for m in noms:
                (d / Path(m).name).write_bytes(zf.read(m))
            if noms:
                return ", ".join(Path(m).name for m in noms)
        except Exception as ex:  # noqa: BLE001
            errs.append(str(ex))
    for q in ("gaspar", "arretes+catastrophe+naturelle", "catnat"):
        for r in dg_dataset(q, search=True):
            name = ((r.get("title") or "") + " " + r.get("url", "")).lower()
            if "catnat" in name and (r.get("format") or "").lower() in ("csv", "zip"):
                raw = get(r["url"], timeout=600)
                if raw[:2] == b"PK":
                    zf = zipfile.ZipFile(io.BytesIO(raw))
                    for m in zf.namelist():
                        if "catnat" in m.lower():
                            (d / Path(m).name).write_bytes(zf.read(m))
                else:
                    (d / "catnat_gaspar.csv").write_bytes(raw)
                return ", ".join(p.name for p in d.iterdir())
    raise RuntimeError("CatNat introuvable : " + " | ".join(errs))


# =============================================================== 7. Dépenses de santé
@step("7. Dépenses courantes de santé, France (Eurostat, comptes de la santé SHA)")
def sante():
    base = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/"
    out = {}
    for code, unit in (("hlth_sha11_hf", "MIO_EUR"), ("hlth_sha11_hf", "EUR_HAB"), ("hlth_sha11_hf", "PC_GDP")):
        js = json.loads(get(f"{base}{code}?format=JSON&lang=fr&geo=FR&unit={unit}&icha11_hf=TOT_HF"))
        tidx = js["dimension"]["time"]["category"]["index"]
        inv = {v: k for k, v in tidx.items()}
        out[unit] = {inv[int(k)]: v for k, v in js["value"].items()}
    # dépenses par fonction (soins hospitaliers, soins de longue durée...)
    try:
        js = json.loads(get(f"{base}hlth_sha11_hc?format=JSON&lang=fr&geo=FR&unit=MIO_EUR"))
        dims = js["id"]
        sizes = js["size"]
        cats = {d_: {v: k for k, v in js["dimension"][d_]["category"]["index"].items()} for d_ in dims}
        lab = js["dimension"]["icha11_hc"]["category"]["label"]
        func = {}
        for k, v in js["value"].items():
            k = int(k)
            pos = {}
            for d_, s_ in zip(reversed(dims), reversed(sizes)):
                pos[d_] = cats[d_][k % s_]
                k //= s_
            func.setdefault(pos["icha11_hc"], {})[pos["time"]] = v
        out["fonctions"] = {c: {"label": lab.get(c, c), "v": vv} for c, vv in func.items()}
    except Exception as ex:  # noqa: BLE001
        print("   (détail par fonction indisponible :", ex, ")")
    (OUT / "sante_depenses_eurostat.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
    ans = sorted(out["MIO_EUR"])
    return f"{ans[0]}-{ans[-1]}"


# =============================================================== 8. Revenus / pauvreté
@step("8. Insee — niveau de vie, pauvreté, population par département (base du comparateur de territoires)")
def revenus():
    dest = OUT / "insee_comparateur_departement.csv"
    if dest.exists() and dest.stat().st_size > 2000:
        return "déjà présent"
    page = "https://www.insee.fr/fr/statistiques/2521169"
    html = get(page).decode("utf-8", "ignore")
    links = re.findall(r'href="(/fr/statistiques/fichier/2521169/[^"]+\.zip)"', html)
    link = next((l for l in links if "csv" in l.lower()), links[0] if links else None)
    if not link:
        raise RuntimeError("fichier du comparateur introuvable sur " + page)
    raw = TMP / "comparateur.zip"
    download("https://www.insee.fr" + link, raw)
    zf = zipfile.ZipFile(raw)

    def _clean():
        zf.close()  # Windows : fermer l'archive avant de la supprimer
        try:
            raw.unlink(missing_ok=True)
        except OSError:
            pass
    csvs = sorted((m for m in zf.namelist() if m.lower().endswith(".csv")), key=lambda m: -zf.getinfo(m).file_size)
    name = csvs[0]
    with zf.open(name) as fb:
        head = fb.readline().decode("utf-8-sig", "replace")
    sep = max((";", ",", "\t"), key=head.count)
    cols = [c.strip().strip('"') for c in head.strip().split(sep)]
    up = [c.upper() for c in cols]
    num = lambda x: float(str(x).replace(",", ".")) if x not in (None, "", "s", "nd", "NA") else None

    if "OBS_VALUE" in up:
        # ---- format long (SDMX) : GEO_OBJECT, GEO, TIME_PERIOD, DS, TAB_MEASURE, OBS_VALUE ...
        dep_rows, com_rows, codes = {}, defaultdict(dict), Counter()
        with zf.open(name) as fb:
            rd = csv.DictReader(io.TextIOWrapper(fb, encoding="utf-8-sig", errors="replace"), delimiter=sep)
            for r in rd:
                r = {k.strip().strip('"').upper(): (v or "").strip().strip('"') for k, v in r.items() if k}
                obj, geo, ds, ms = r.get("GEO_OBJECT", ""), r.get("GEO", ""), r.get("DS", ""), r.get("TAB_MEASURE", "")
                per, val = r.get("TIME_PERIOD", ""), num(r.get("OBS_VALUE"))
                if val is None:
                    continue
                key = f"{ds}|{ms}"
                codes[(obj, key)] += 1
                if obj.upper() in ("DEP", "DEPARTEMENT"):
                    old = dep_rows.get((geo, key))
                    if not old or per > old[0]:
                        dep_rows[(geo, key)] = (per, val)
                elif obj.upper() in ("COM", "COMMUNE", "ARM"):
                    old = com_rows[geo].get(key)
                    if not old or per > old[0]:
                        com_rows[geo][key] = (per, val)
        with open(OUT / "insee_comparateur_codes.csv", "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f, delimiter=";")
            w.writerow(["geo_object", "ds|mesure", "n"])
            for (o, k), n in codes.most_common():
                w.writerow([o, k, n])
        if not dep_rows and com_rows:
            # pas de niveau département : agrégation des communes (moyenne pondérée par la population)
            popk = next((k for (o, k), _ in codes.most_common() if re.search(r"POP", k, re.I)), None)
            acc = defaultdict(lambda: defaultdict(lambda: [0.0, 0.0, ""]))
            for geo, d in com_rows.items():
                dep = geo[:3] if geo.startswith("97") else geo[:2]
                w_ = d.get(popk, (None, 1.0))[1] if popk else 1.0
                for k, (per, v) in d.items():
                    a = acc[dep][k]
                    if popk and k == popk:
                        a[0] += v; a[1] += 1
                    else:
                        a[0] += v * w_; a[1] += w_
                    a[2] = max(a[2], per)
            for dep, d in acc.items():
                for k, (sv, sw, per) in d.items():
                    dep_rows[(dep, k)] = (per, sv if (popk and k == popk) else (sv / sw if sw else None))
        with open(dest, "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f, delimiter=";")
            w.writerow(["dep", "ds", "mesure", "periode", "valeur"])
            for (dep, k), (per, v) in sorted(dep_rows.items()):
                ds, ms = k.split("|", 1)
                w.writerow([dep, ds, ms, per, v])
        deps = {d for d, _ in dep_rows}
        _clean()
        if len(deps) < 90:
            raise RuntimeError(f"seulement {len(deps)} départements ; codes : {[k for _, k in list(codes)[:30]]}")
        return f"{len(deps)} départements, {len({k for _, k in dep_rows})} indicateurs (format long)"

    # ---- ancien format large : une colonne par indicateur
    with zf.open(name) as fb:
        rows = list(csv.DictReader(io.TextIOWrapper(fb, encoding="utf-8-sig", errors="replace"), delimiter=sep))
    pick = lambda pref: next((c for c in rows[0] if re.fullmatch(pref, c.strip().strip('"'), re.I)), None)
    c_pop, c_med, c_tp = pick(r"P\d\d_POP"), pick(r"MED\d\d"), pick(r"TP60\d\d")
    if not (c_pop and c_med):
        _clean()
        raise RuntimeError(f"colonnes non reconnues dans {name} : {cols[:40]}")
    agg = defaultdict(lambda: [0.0, 0.0, 0.0, 0.0, 0.0])
    for r in rows:
        code = (r.get("CODGEO") or "").zfill(5)
        dep = code[:3] if code.startswith("97") else code[:2]
        pop, med, tp = num(r.get(c_pop)), num(r.get(c_med)), num(r.get(c_tp))
        if not pop:
            continue
        a = agg[dep]
        a[0] += pop
        if med:
            a[1] += pop * med; a[2] += pop
        if tp is not None:
            a[3] += pop * tp; a[4] += pop
    with open(dest, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(["dep", "ds", "mesure", "periode", "valeur"])
        for dep, a in sorted(agg.items()):
            w.writerow([dep, "LARGE", "POP", "", a[0]])
            if a[2]:
                w.writerow([dep, "FILOSOFI", "MED", "", a[1] / a[2]])
            if a[4]:
                w.writerow([dep, "FILOSOFI", "TP60", "", a[3] / a[4]])
    _clean()
    return f"{len(agg)} départements (format large)"


# =============================================================== 9. Fichier des décès (agrégé)
AGE5 = list(range(0, 100, 5))


def _parse_deces(line: str):
    """Format Insee (largeur fixe) : nom 80 | sexe 1 | naissance AAAAMMJJ | lieu naiss 5 | commune 30 |
    pays 30 | décès AAAAMMJJ | lieu décès 5 | n° acte 9."""
    if len(line) < 167:
        return None
    sexe, nai, ddc, lieu = line[80], line[81:89], line[154:162], line[162:167]
    if sexe not in "12" or not ddc.isdigit():
        return None
    return sexe, nai, ddc, lieu


@step("9. Insee — fichier des personnes décédées 2015-aujourd'hui, agrégé (jour × département × âge)")
def fichier_deces():
    if "--sans-deces" in ARGS:
        return "ignoré (--sans-deces)"
    d_out = OUT / "deces_detail"
    d_out.mkdir(exist_ok=True)
    if (d_out / "deces_jour_departement.csv").exists():
        return "déjà présent"
    res = dg_dataset("fichier-des-personnes-decedees")
    files = {}
    for r in res:
        t = (r.get("title") or Path(r.get("url", "")).name).lower()
        m = re.match(r"deces-(\d{4})(?:-m(\d{2}))?\.txt", t)
        if m and int(m.group(1)) >= 2015:
            files[(int(m.group(1)), int(m.group(2) or 0))] = r["url"]
    annuels = {y for (y, mth) in files if mth == 0}
    choix = [k for k in sorted(files) if k[1] == 0 or k[0] not in annuels]
    jour_dep, an_dep_age, jour_age = Counter(), Counter(), Counter()
    done = d_out / "_fichiers_traites.json"
    deja = json.loads(done.read_text()) if done.exists() else {}
    for key in choix:
        tag = f"{key[0]}-{key[1]:02d}"
        if tag in deja:
            for k, v in deja[tag]["jd"].items():
                jour_dep[tuple(k.split("|"))] += v
            for k, v in deja[tag]["ad"].items():
                an_dep_age[tuple(k.split("|"))] += v
            for k, v in deja[tag]["ja"].items():
                jour_age[tuple(k.split("|"))] += v
            continue
        url = files[key]
        print(f"   {Path(url).name} ...")
        raw = TMP / Path(url).name
        download(url, raw)
        jd, ad, ja = Counter(), Counter(), Counter()
        bad = 0
        with open(raw, encoding="utf-8", errors="replace") as f:
            for line in f:
                p = _parse_deces(line.rstrip("\n"))
                if not p:
                    bad += 1
                    continue
                sexe, nai, ddc, lieu = p
                if lieu.startswith("99") or ddc[4:6] == "00" or ddc[6:8] == "00":
                    continue
                dep = lieu[:3] if lieu.startswith("97") else lieu[:2]
                dte = f"{ddc[:4]}-{ddc[4:6]}-{ddc[6:8]}"
                try:
                    age = int(ddc[:4]) - int(nai[:4]) - (1 if ddc[4:8] < nai[4:8] else 0)
                except ValueError:
                    continue
                if not 0 <= age <= 120:
                    continue
                a5 = str(min(age // 5 * 5, 95))
                ga = "0-64" if age < 65 else "65-74" if age < 75 else "75-84" if age < 85 else "85+"
                jd[(dte, dep)] += 1
                ad[(ddc[:4], dep, sexe, a5)] += 1
                ja[(dte, ga)] += 1
        raw.unlink(missing_ok=True)
        deja[tag] = {"jd": {"|".join(k): v for k, v in jd.items()}, "ad": {"|".join(k): v for k, v in ad.items()},
                     "ja": {"|".join(k): v for k, v in ja.items()}, "rejets": bad}
        done.write_text(json.dumps(deja), encoding="utf-8")
        jour_dep.update(jd); an_dep_age.update(ad); jour_age.update(ja)
        print(f"      {sum(jd.values())} décès agrégés, {bad} lignes illisibles")
    for name, cnt, head in (("deces_jour_departement.csv", jour_dep, ["date", "dep", "n"]),
                            ("deces_annee_departement_sexe_age.csv", an_dep_age, ["annee", "dep", "sexe", "age5", "n"]),
                            ("deces_jour_groupe_age.csv", jour_age, ["date", "grage", "n"])):
        with open(d_out / name, "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f, delimiter=";")
            w.writerow(head)
            for k in sorted(cnt):
                w.writerow(list(k) + [cnt[k]])
    return f"{len(choix)} fichiers, {sum(jour_dep.values())} décès agrégés"


# =============================================================== 10. Accidents de la route (BAAC)
@step("10. ONISR — accidents corporels de la route 2005-aujourd'hui (BAAC), agrégé")
def route():
    if "--sans-route" in ARGS:
        return "ignoré (--sans-route)"
    d_out = OUT / "route_baac"
    d_out.mkdir(exist_ok=True)
    if (d_out / "route_tues_jour_departement.csv").exists():
        return "déjà présent"
    res = []
    for q in ("bases-de-donnees-annuelles-des-accidents-corporels-de-la-circulation-routiere",
              "accidents+corporels+circulation+routiere+annees"):
        try:
            res = dg_dataset(q, search=True)
        except Exception:
            continue
        if res:
            break
    by_year = defaultdict(dict)
    for r in res:
        if "accident" not in r.get("_ds", "").lower():
            continue
        t = (r.get("title") or "") + " " + Path(r.get("url", "")).name
        t = t.lower()
        y = re.search(r"(20\d\d)", t)
        if not y or (".csv" not in t and (r.get("format") or "").lower() != "csv"):
            continue
        kind = "usagers" if "usager" in t else "caract" if ("caract" in t or "carct" in t) else None
        if kind and kind not in by_year[int(y.group(1))]:
            by_year[int(y.group(1))][kind] = r["url"]
    years = sorted(y for y, v in by_year.items() if len(v) == 2 and y >= 2005)
    if not years:
        raise RuntimeError("ressources BAAC introuvables sur data.gouv.fr")
    tues_jour, tues_age, graves_dep = Counter(), Counter(), Counter()
    for y in years:
        car = read_table(get(by_year[y]["caract"], timeout=600))
        usa = read_table(get(by_year[y]["usagers"], timeout=600))
        k_id = next(c for c in car[0] if c.strip('"').lower() in ("num_acc", "accident_id"))
        info = {}
        for r in car:
            an = int(r.get("an", y) or y)
            an = an + 2000 if an < 100 else an
            dep = (r.get("dep") or "").strip().strip('"')
            if y < 2019 and len(dep) == 3 and not dep.startswith("97"):
                dep = {"201": "2A", "202": "2B"}.get(dep, dep[:2])
            try:
                dte = f"{an}-{int(r['mois']):02d}-{int(r['jour']):02d}"
            except (KeyError, ValueError):
                continue
            info[r[k_id].strip('"')] = (dte, dep.zfill(2) if dep.isdigit() else dep)
        for u in usa:
            acc = (u.get("Num_Acc") or u.get("Accident_Id") or "").strip('"')
            if acc not in info:
                continue
            grav = (u.get("grav") or "").strip().strip('"')
            dte, dep = info[acc]
            if grav == "2":
                tues_jour[(dte, dep)] += 1
                try:
                    age = y - int((u.get("an_nais") or "").strip('"'))
                    ga = "0-17" if age < 18 else "18-24" if age < 25 else "25-44" if age < 45 else "45-64" if age < 65 else "65-74" if age < 75 else "75+"
                except ValueError:
                    ga = "inconnu"
                catu = {"1": "conducteur", "2": "passager", "3": "piéton"}.get((u.get("catu") or "").strip('"'), "autre")
                tues_age[(str(y), ga, catu)] += 1
            if grav in ("2", "3"):
                graves_dep[(str(y), dep, "tue" if grav == "2" else "hospitalise")] += 1
        print(f"   {y} : {sum(v for k, v in tues_jour.items() if k[0].startswith(str(y)))} tués")
    for name, cnt, head in (("route_tues_jour_departement.csv", tues_jour, ["date", "dep", "tues"]),
                            ("route_tues_annee_age_categorie.csv", tues_age, ["annee", "age", "categorie", "tues"]),
                            ("route_graves_annee_departement.csv", graves_dep, ["annee", "dep", "gravite", "n"])):
        with open(d_out / name, "w", newline="", encoding="utf-8") as f:
            w = csv.writer(f, delimiter=";")
            w.writerow(head)
            for k in sorted(cnt):
                w.writerow(list(k) + [cnt[k]])
    return f"{years[0]}-{years[-1]}, {sum(tues_jour.values())} tués"


# =============================================================== Archive
def archive():
    z = OUT.with_suffix(".zip")
    (OUT / "RAPPORT_COLLECTE.txt").write_text("\n".join(REPORT), encoding="utf-8")
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
        for p in OUT.rglob("*"):
            skip = any(s in p.parts for s in ("_cache_meteo", "_brut")) or p.name.endswith((".part", "_dd1_csv.zip")) \
                or p.name == "_fichiers_traites.json"
            if p.is_file() and not skip:
                zf.write(p, p.relative_to(OUT.parent))
    return z


if __name__ == "__main__":
    print(f"Python {sys.version.split()[0]} — dossier : {OUT}")
    for s in (insee_base, population, sentinelles, contours, catnat, sante, revenus, route, fichier_deces,
              temperature, temperature_dep):
        s()
    z = archive()
    print("\n" + "\n".join(REPORT))
    print(f"\nTerminé. Fichier à m'envoyer : {z}  ({z.stat().st_size // 1024} Ko)")
    if sys.platform.startswith("win"):
        input("\nAppuyez sur Entrée pour fermer...")
