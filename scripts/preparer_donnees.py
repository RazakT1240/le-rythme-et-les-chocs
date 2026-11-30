"""
Prépare data/entree/ : les données d'entrée de src/analyse.py, au format attendu par le code de Serges.

    python scripts/preparer_donnees.py

Principe : on part des données collectées par Serges (data/externe/) et on REMPLACE celles qui sont
moins bonnes par les tables nettoyées du projet mortality-challenge (data/projet/) :

| Fichier attendu                                  | Source retenue | Pourquoi |
| temperature_france_quotidienne.csv (date;tmoy;tmax) | projet : moyenne des 96 départements pondérée par la population (Open-Meteo, ERA5-Land) | Serges : moyenne de 8 villes |
| temperature_departements.csv (date;dep;tmoy)     | projet : 96 départements, 1968-2025 | Serges : depuis 2018 seulement |
| deces_detail/*.csv                               | projet : fichier des décès dédoublonné, filtré sur la date de décès, champ FM, 1990-2025 | Serges : non dédoublonné, dates hors période |
| tout le reste (Insee, population, grippe, CatNat, route, santé, comparateur, contours) | Serges | identique ou spécifique à ses axes |

Les tables du projet sont des parquet (lus avec pandas / pyarrow). La colonne tmax n'est pas utilisée
par analyse.py : elle est laissée vide (la moyenne nationale n'existe que pour tmean).
"""
from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
EXT = ROOT / "data" / "externe"
PRJ = ROOT / "data" / "projet"
# source vivante : les tables du projet mortality-challenge (mises à jour par sa finalisation nocturne) ;
# la copie data/projet ne sert que si ce projet n'est pas à côté
VIVANT = ROOT.parent / "mortality-challenge" / "data" / "processed"


def table(nom: str) -> Path:
    """Chemin d'une table préparée : d'abord le projet vivant, sinon la copie data/projet."""
    if (VIVANT / nom).exists():
        return VIVANT / nom
    trouve = list(PRJ.rglob(nom))
    if not trouve:
        raise FileNotFoundError(nom)
    return trouve[0]
OUT = ROOT / "data" / "entree"
AN_MIN, AN_MAX = 1990, 2025          # fichier des décès complet à partir de 1990 (rapport des données) ; AN_MAX = dernière année officielle
DELAI_CONSOLIDATION = 21              # jours : les derniers jours publiés sont incomplets (même règle que src/analyse.py)


def copier_serges() -> None:
    # les températures de l'année en cours (scripts/temperatures_recentes.py) sont écrites dans data/entree :
    # on les garde de côté pendant la reconstruction du dossier, sinon elles ne parviendraient jamais à l'analyse
    garder = {p.name: p.read_bytes() for p in OUT.glob("temperature_*_recentes.csv")} if OUT.exists() else {}
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(EXT, OUT, ignore=shutil.ignore_patterns("temperature_*.csv", "deces_detail", "RAPPORT_COLLECTE.txt"))
    for nom, contenu in garder.items():
        (OUT / nom).write_bytes(contenu)
    print(f"copié depuis data/externe : {sorted(p.name for p in OUT.iterdir())}")


def temperatures() -> None:
    nat = pd.read_parquet(table("temperature_nationale.parquet"))
    nat = nat.assign(tmoy=nat["tmean_ponderee"].round(2), tmax="")[["date", "tmoy", "tmax"]]
    nat["date"] = nat["date"].dt.strftime("%Y-%m-%d")
    # année en cours : scripts/temperatures_recentes.py (même méthode), ajoutée à la suite si elle a été téléchargée
    rn = OUT / "temperature_france_recentes.csv"
    if rn.exists():
        r = pd.read_csv(rn, sep=";", dtype={"date": str})
        nat = pd.concat([nat, r[r["date"] > nat["date"].max()].assign(tmax="")[["date", "tmoy", "tmax"]]], ignore_index=True)
    nat.to_csv(OUT / "temperature_france_quotidienne.csv", sep=";", index=False)
    dep = pd.read_parquet(table("temperature_jour.parquet"), columns=["date", "dep", "tmean"])
    dep = dep.rename(columns={"tmean": "tmoy"})
    dep["dep"] = dep["dep"].astype(str)
    dep["date"] = dep["date"].dt.strftime("%Y-%m-%d")
    dep["tmoy"] = dep["tmoy"].round(1)
    rd = OUT / "temperature_departements_recentes.csv"
    if rd.exists():
        r = pd.read_csv(rd, sep=";", dtype={"date": str, "dep": str})
        dep = pd.concat([dep, r[r["date"] > dep["date"].max()]], ignore_index=True)
    dep.to_csv(OUT / "temperature_departements.csv", sep=";", index=False)
    src = pd.read_parquet(table("temperature_jour.parquet"), columns=["dep", "source"])
    proxy = sorted(src.loc[src["source"] != "open_meteo", "dep"].astype(str).unique())
    # lu par src/analyse.py : badge « provisoire » sur les pages qui utilisent la température
    (OUT / "temperature_statut.json").write_text(json.dumps({"proxy": proxy}), encoding="utf-8")
    print(f"températures : nationale {len(nat)} jours, départementale {len(dep)} lignes"
          + (f" ; PROVISOIRE, départements approchés par leurs voisins : {' '.join(proxy)}" if proxy else ""))


def deces() -> None:
    d = pd.read_parquet(table("deces_indiv_agrege.parquet"),
                        columns=["date", "annee", "age", "sexe", "dep", "champ_fm", "nb_deces"],
                        filters=[("champ_fm", "=", True), ("annee", ">=", AN_MIN)])
    # année en cours comprise (provisoire), jusqu'à la date consolidée
    d = d[d["date"] <= d["date"].max() - pd.Timedelta(days=DELAI_CONSOLIDATION)]
    d["dep"] = d["dep"].astype(str)
    d["sexe"] = d["sexe"].astype(str).map({"H": "1", "F": "2"})
    out = OUT / "deces_detail"
    out.mkdir(parents=True, exist_ok=True)
    j = d.groupby(["date", "dep"], as_index=False)["nb_deces"].sum().rename(columns={"nb_deces": "n"})
    j["date"] = j["date"].dt.strftime("%Y-%m-%d")
    j.to_csv(out / "deces_jour_departement.csv", sep=";", index=False)
    d["age5"] = (d["age"].clip(upper=95) // 5) * 5
    a = d.groupby(["annee", "dep", "sexe", "age5"], as_index=False)["nb_deces"].sum().rename(columns={"nb_deces": "n"})
    a.to_csv(out / "deces_annee_departement_sexe_age.csv", sep=";", index=False)
    d["grage"] = pd.cut(d["age"], [-1, 64, 74, 84, 200], labels=["0-64", "65-74", "75-84", "85+"]).astype(str)
    g = d.groupby(["date", "grage"], as_index=False)["nb_deces"].sum().rename(columns={"nb_deces": "n"})
    g["date"] = g["date"].dt.strftime("%Y-%m-%d")
    g.to_csv(out / "deces_jour_groupe_age.csv", sep=";", index=False)
    print(f"décès individuels (FM, {AN_MIN} → {d['date'].max().date()}) : {int(d['nb_deces'].sum()):,} décès ; "
          f"{len(j)} lignes jour×dép, {len(a)} lignes an×dép×sexe×âge, {len(g)} lignes jour×âge".replace(",", " "))


def deces_recents() -> None:
    """Veille : décès quotidiens FM après la fin des données officielles (fichier des personnes décédées, provisoire).
    Le fichier individuel colle à la série officielle T79JDEC à 0,02 % près sur 2024-2025 : il la prolonge sans rupture."""
    d = pd.read_parquet(table("deces_indiv_agrege.parquet"), columns=["date", "champ_fm", "nb_deces"],
                        filters=[("champ_fm", "=", True), ("annee", ">", AN_MAX)])
    s = d.groupby("date")["nb_deces"].sum()
    out = pd.DataFrame({"date": s.index.strftime("%Y-%m-%d"), "n": s.values.astype(int)})
    out.to_csv(OUT / "deces_jour_recents.csv", sep=";", index=False)
    print(f"veille : {len(out)} jours après {AN_MAX}, jusqu'au {out.date.iloc[-1] if len(out) else '-'} (provisoire)")


RESULTATS = ROOT.parent / "mortality-challenge" / "outputs" / "tables"
FICHIERS_RESULTATS = ["tendance_decomposition.csv", "tendance_taux_standardise.csv", "tendance_esperance_vie.csv",
                      "tendance_deces_annuels.csv", "tendance_taux_brut.csv"]


def resultats_projet() -> None:
    """Résultats déjà calculés et relus dans le projet mortality-challenge (partie 1 : tendance)."""
    out = OUT / "resultats_projet"
    out.mkdir(parents=True, exist_ok=True)
    for f in FICHIERS_RESULTATS:
        src = RESULTATS / f
        if src.exists():
            shutil.copy2(src, out / f)
        else:
            print(f"   résultat absent : {f} (lancer le pipeline de mortality-challenge)")
    print(f"résultats du projet copiés : {sorted(p.name for p in out.iterdir())}")


def tables_reglementaires() -> None:
    """Tables réglementaires françaises (arrêtés du 20 décembre 2005) : TH 00-02, TF 00-02 (décès, du moment),
    TGH05, TGF05 (rentes, générationnelles). Copiées depuis le projet PMT de l'équipe ; jamais déposées."""
    src = Path.home() / "Desktop" / "03_Projets" / "Actuariat" / "PMT" / "data"
    dst = OUT / "tables_reglementaires"
    dst.mkdir(parents=True, exist_ok=True)
    for f in ("TH002.xlsx", "TF002.xlsx", "TGF05-TGH05.xls"):
        if (src / f).exists():
            shutil.copy2(src / f, dst / f)
    print("tables réglementaires :", ", ".join(x.name for x in dst.iterdir()))


def main() -> int:
    for p in (EXT,):
        if not p.exists():
            print(f"dossier manquant : {p}")
            return 1
    copier_serges()
    print(f"tables du projet lues dans : {table('deces_jour.parquet').parent}")
    temperatures()
    deces()
    deces_recents()
    resultats_projet()
    tables_reglementaires()
    print(f"données d'entrée prêtes dans {OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
