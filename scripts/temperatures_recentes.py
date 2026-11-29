"""
Températures de l'année en cours (après la fin des données officielles), même méthode que le projet amont :
un point par département (centroïde), Open-Meteo API historique, modèle ERA5-Land, température moyenne quotidienne ;
moyenne nationale pondérée par la population du département au 1er janvier.

    python scripts/temperatures_recentes.py            # télécharge (reprise possible), puis assemble

Sorties (lues par scripts/preparer_donnees.py) :
    data/brut/temperature_recentes/open_meteo_<dep>.json   (cache, un fichier par département)
    data/entree/temperature_departements_recentes.csv      (date;dep;tmoy)
    data/entree/temperature_france_recentes.csv            (date;tmoy;tmax)
Le quota gratuit d'Open-Meteo est limité : en cas de refus (429), le script s'arrête proprement ; le relancer plus tard
reprend aux départements manquants.
"""
from __future__ import annotations

import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, timedelta
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
AMONT = ROOT.parent / "mortality-challenge"
CENTRES = AMONT / "data" / "external" / "climate" / "open_meteo" / "centroides_departements.csv"
POP = AMONT / "data" / "processed" / "population_dep_age_sexe.parquet"
CACHE = ROOT / "data" / "brut" / "temperature_recentes"
OUT = ROOT / "data" / "entree"
DEBUT = "2026-01-01"                                   # lendemain de la fin des données officielles
FIN = (date.today() - timedelta(days=6)).isoformat()   # ERA5-Land est publié avec quelques jours de retard
UA = {"User-Agent": "dashboard-build/1.0 (educational project)"}


def telecharger() -> int:
    CACHE.mkdir(parents=True, exist_ok=True)
    c = pd.read_csv(CENTRES, sep=";", dtype={"dep": str})
    manquants = 0
    for _, r in c.iterrows():
        f = CACHE / f"open_meteo_{r.dep}.json"
        if f.exists() and json.loads(f.read_text(encoding="utf-8"))["daily"]["time"][-1] >= FIN:
            continue
        q = urllib.parse.urlencode(dict(latitude=r.latitude, longitude=r.longitude, start_date=DEBUT, end_date=FIN,
                                        daily="temperature_2m_mean,temperature_2m_max", timezone="Europe/Paris", models="era5_land"))
        try:
            js = json.load(urllib.request.urlopen(urllib.request.Request("https://archive-api.open-meteo.com/v1/archive?" + q, headers=UA), timeout=60))
        except urllib.error.HTTPError as e:
            if e.code == 429:
                print(f"   quota Open-Meteo atteint au département {r.dep} : relancer plus tard (reprise automatique)")
                return 1
            raise
        f.write_text(json.dumps(js), encoding="utf-8")
        print(f"   {r.dep} {r.nom} : {len(js['daily']['time'])} jours")
        time.sleep(1.5)
    return manquants


def assembler() -> None:
    fr = []
    for f in sorted(CACHE.glob("open_meteo_*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))["daily"]
        fr.append(pd.DataFrame({"date": pd.to_datetime(d["time"]), "dep": f.stem.split("_")[-1],
                                "tmoy": pd.to_numeric(pd.Series(d["temperature_2m_mean"]), errors="coerce"),
                                "tmax": pd.to_numeric(pd.Series(d["temperature_2m_max"]), errors="coerce")}))
    if len(fr) < 96:
        print(f"   {len(fr)} départements sur 96 : assemblage reporté (relancer le téléchargement)")
        return
    t = pd.concat(fr).dropna(subset=["tmoy"])
    w = pd.read_parquet(POP).groupby(["annee", "dep"], observed=True)["population"].sum().rename("poids").reset_index()
    w["dep"] = w["dep"].astype(str)
    t = t.assign(annee=t["date"].dt.year).merge(w, on=["annee", "dep"], how="left")
    if t["poids"].isna().any():
        raise ValueError("poids de population manquants pour l'année en cours")
    nat = t.groupby("date").apply(lambda g: pd.Series({"tmoy": (g.tmoy * g.poids).sum() / g.poids.sum(),
                                                         "tmax": (g.tmax * g.poids).sum() / g.poids.sum()}), include_groups=False)
    dep = t[["date", "dep", "tmoy"]].assign(date=lambda q: q.date.dt.strftime("%Y-%m-%d"), tmoy=lambda q: q.tmoy.round(1))
    dep.to_csv(OUT / "temperature_departements_recentes.csv", sep=";", index=False)
    nat = nat.round(2).reset_index().assign(date=lambda q: q.date.dt.strftime("%Y-%m-%d"))
    nat.to_csv(OUT / "temperature_france_recentes.csv", sep=";", index=False)
    print(f"températures récentes : {len(nat)} jours, jusqu'au {nat.date.iloc[-1]}")


if __name__ == "__main__":
    code = telecharger()
    assembler()
    sys.exit(code)
