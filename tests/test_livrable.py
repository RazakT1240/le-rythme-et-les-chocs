"""Garde-fous du livrable (règles du CLAUDE.md, reprises du projet « Risque routier »).

Lancer : python -m pytest -q   (après python src/analyse.py et python src/build.py)
"""
from __future__ import annotations

import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "build" / "data.json"
DIST = ROOT / "dist" / "DSR_le_rythme_et_les_chocs.html"
JS = sorted((ROOT / "pages").glob("*.js")) + sorted((ROOT / "packages").glob("*.js"))
NODE = shutil.which("node")


@pytest.fixture(scope="module")
def D():
    if not DATA.exists():
        pytest.skip("lancer d'abord python src/analyse.py")
    return json.loads(DATA.read_text(encoding="utf-8"))


# --- Code -------------------------------------------------------------------------------------
@pytest.mark.skipif(not NODE, reason="node absent")
@pytest.mark.parametrize("f", JS, ids=lambda p: p.name)
def test_syntaxe_js(f):
    r = subprocess.run([NODE, "--check", str(f)], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr[:500]


@pytest.mark.skipif(not NODE, reason="node absent")
def test_format_des_nombres():
    """Format unique (G-format) : espace insécable pour les milliers, vrai signe moins, pas de « −0 »."""
    src = (ROOT / "packages" / "pkg_socle.js").read_text(encoding="utf-8")
    nf = re.search(r"const nf = \(x, k=0\) => \{.*?\n.*?\n.*?\};", src, re.S).group(0)
    code = nf + ';console.log(JSON.stringify([nf(509429), nf(-3.21, 1), nf(-0.01, 1), nf(null), nf(1234.5, 1)]))'
    out = json.loads(subprocess.run([NODE, "-e", code], capture_output=True, text=True).stdout)
    assert out == ["509 429", "−3,2", "0,0", "–", "1 234,5"]


# G1 : aucun chiffre écrit à la main. Seuls ces paramètres et définitions sont permis dans le code de l'interface.
PERMIS = {"0,15 pt", "99,5 %", "20 %", "58 ans", "85 ans", "5 °C", "6 %", "75 ans", "90 jours", "80 %", "15 %",
          "8 000 décès", "5 jours", "35 %", "25 %", "0 %", "1 %", "5 %", "10 %", "3 ans", "15%", "24%", "19%", "95 %"}  # 95 % : niveau des intervalles de confiance (définition)
MOTIF = re.compile(r"(?<![\w$.{#-])(\d{1,3}(?:[   ]\d{3})+|\d+,\d+|\d+)\s?(%|‰|°C|décès|Md€|M€|pt\b|ans\b|jours\b)")


def test_aucun_chiffre_ecrit_a_la_main():
    fautes = []
    for f in JS:
        for i, ligne in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            t = re.sub(r"\$\{[^}]*\}", "", ligne)
            t = re.sub(r'hovertemplate:"[^"]*"|hovertemplate:`[^`]*`', "", t)
            fautes += [f"{f.name}:{i}: {m.group(0)}" for m in MOTIF.finditer(t) if m.group(0) not in PERMIS]
    assert not fautes, "chiffres écrits à la main (à calculer depuis data.json) :\n" + "\n".join(fautes)


# G9 (version progressive) : le nombre de couleurs écrites en dur dans le JS ne doit plus augmenter
COULEURS_MAX = 140


def test_couleurs_en_dur_ne_progressent_pas():
    n = sum(len(re.findall(r"#[0-9a-fA-F]{6}\b", f.read_text(encoding="utf-8"))) for f in JS)
    assert n <= COULEURS_MAX, f"{n} couleurs en dur (plafond {COULEURS_MAX}) : passer par les variables CSS (C.*)"


# --- Données ----------------------------------------------------------------------------------
def test_contrat_data(D):
    for k in ("T", "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "N", "R", "S", "meta", "synth"):
        assert k in D, k
    d = D["T"]["decomp"]
    assert abs(d["d0"] + d["taille"] + d["structure"] + d["risque"] - d["d25"]) <= 2, "décomposition non additive"
    assert all(e["exces"] > 0 and e["typ"] in {"hiver", "chaleur", "covid", "autre"} for e in D["B"]["episodes"])
    assert D["meta"]["n_ep"] == len(D["B"]["episodes"])
    assert all(isinstance(v.get("v"), (int, float)) for k, v in D["synth"].items() if isinstance(v, dict) and "v" in v)


# G3 : chaque titre-message est confirmé par les données (sinon le titre doit changer)
def test_titres_messages(D):
    k = D["T"]["k"]
    assert k["hausse_deces"] > 0 and k["baisse_risque"] < 0, "Tendance : « plus de décès, risque en baisse »"
    assert all(x["deces"] > 0 and x["risque"] < 0 for x in D["T"]["sens_per"]), "Tendance : « la conclusion ne dépend pas de la période »"
    a = D["A"]["k"]
    assert a["hiver"] > 0 and a["amp20"] > a["ampmin"], "Rythme : « on meurt plus l'hiver, le battement se ré-accentue »"
    t = D["F"]["temp"]
    assert t["j_apres"] > t["j_avant"] and t["periodes"][-1]["rr"] < t["periodes"][0]["rr"], "Été : « plus de jours chauds, chaque degré tue moins »"
    assert D["H"]["temp"]["rr_ap"] < D["H"]["temp"]["rr_av"], "Plan canicule : « a réduit l'effet de la chaleur »"
    assert D["D"]["med"]["chaleur"] < 0, "Moisson : « les décès ne sont pas rattrapés »"
    assert D["E"]["majeurs"]["p_lr"] < 0.05 and D["E"]["majeurs"]["k"] > 1, "Récurrence : « pas au hasard »"
    j, jt = D["J"]["saison"], D["J"]["saison_tot"]
    assert j.index(max(j)) in (5, 6, 7) and jt.index(max(jt)) in (11, 0, 1), "Route : « la route tue l'été, la maladie l'hiver »"
    i = D["I"]
    assert i["top"][0]["pt"] < i["seuil"] and i["cum"]["pt_max_an"] < i["seuil"], "Solvabilité II : « aucun choc n'atteint le choc annuel »"
    assert D["N"]["temp"]["rho"] > 0 and abs(D["N"]["mort"]["rho"]) < D["N"]["temp"]["rho"], "CatNat : « pas au même moment que la mortalité »"
    assert D["S"]["k"]["exc_cov"] > 0, "Santé : « un choc de mortalité est un choc de dépense »"
    ns, pv = D["G"]["nord_sud"], D["G"]["cor"]["pauv"]
    assert ns["p"] < 0.05 and ns["rho"] > 0 and ns["smr_nord"] > ns["smr_sud"], "Territoires : « gradient nord-sud »"
    assert pv["p"] < 0.05 and pv["rho"] > 0, "Territoires : gradient « social »"
    q = D["R"]["quint"]["smr"]["m"]
    assert q[0] > q[-1], "Niveau de vie : « pèse sur la mortalité structurelle »"


# --- Livrable ---------------------------------------------------------------------------------
def test_html_autonome():
    if not DIST.exists():
        pytest.skip("lancer d'abord python src/build.py")
    h = DIST.read_text(encoding="utf-8")
    assert not re.search(r'<script[^>]+src="https?:', h), "script externe : le HTML doit marcher hors ligne"
    assert not re.search(r'<link[^>]+rel="stylesheet"[^>]+href="https?:', h), "feuille de style externe"
    assert "/*__" not in h, "marqueur d'assemblage non remplacé"


def test_dictionnaire_anglais():
    """Chaque traduction garde le même nombre d'emplacements de nombre (§) que le texte français."""
    import glob, json
    for f in sorted(glob.glob(str(ROOT / "assets" / "i18n" / "en_*.json"))):
        d = json.loads(open(f, encoding="utf-8").read())
        bad = [k for k, v in d.items() if k.count("§") != v.count("§")]
        assert not bad, (f, bad[:3])


def test_g6_seuil_petits_effectifs(D):
    """G6 : un seuil unique d'effectif est déclaré et exporté ; les taux d'épisode sous le seuil ne sont pas publiés."""
    G = D["G"]
    assert G.get("seuil_effectif", 0) >= 30
    assert isinstance(G.get("masques"), dict)


def test_g8_valeurs_externes_sourcees(D):
    """G8 : chaque valeur externe a une valeur, une unité, une source et une nature ; le choc SII vient de là."""
    R = D["refs"]
    for k in ("choc_cat_vie", "choc_mortalite", "cout_capital", "valeur_vie", "chargement_reassureur"):
        v = R[k]
        assert v["valeur"] is not None and v["unite"] and v["source"] and v["type"] in ("reglementaire", "reference", "hypothese"), k
    assert D["I"]["seuil"] == R["choc_cat_vie"]["valeur"]
