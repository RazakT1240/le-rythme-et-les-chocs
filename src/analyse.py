"""ACTUAVIZ DRS — « Le pouls de la France » : modèles des 10 axes (A à J).

Usage : python analyse.py [dossier_donnees]   ->  data.json
Chaque axe est calculé indépendamment : si une source manque, l'axe concerné est marqué
« dispo: false » avec la raison, et le tableau de bord affiche un encart « données à collecter ».
"""
from __future__ import annotations

import json
import re
import sys
import traceback
import warnings
from pathlib import Path

import numpy as np
import openpyxl
import pandas as pd
import patsy
import statsmodels.api as sm
from scipy import stats

warnings.filterwarnings("ignore")
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from modele import Baseline, CollectiveRisk, detect_episodes  # noqa: E402

D = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parent / "data" / "entree"
# G8 : valeurs externes (réglementaires, références, hypothèses) lues dans config/references.yaml, avec leur source
import yaml  # noqa: E402
REFS = yaml.safe_load((HERE.parent / "config" / "references.yaml").read_text(encoding="utf-8"))
REF = {k: v["valeur"] for k, v in REFS.items()}
OUT = Path(sys.argv[2]) if len(sys.argv) > 2 else HERE.parent / "build" / "data.json"
RES: dict = {}
# G6 - petits effectifs : un taux (SMR, excès d'un épisode) n'est pas publié s'il repose sur moins de décès attendus que ce seuil.
# Seuil unique pour tout taux départemental ou par sous-groupe ; la carte montre alors le département en gris.
SEUIL_EFFECTIF = 50
MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]


def r(x, k=1):
    if x is None:
        return None
    try:
        x = float(x)
    except (TypeError, ValueError):
        return None
    return None if not np.isfinite(x) else round(x, k)


def L(a, k=1):
    return [r(v, k) for v in a]


def axe(key):
    def deco(fn):
        def run():
            try:
                out = fn()
                RES[key] = {"dispo": True, **out}
                print(f"[OK] axe {key}")
            except Exception as e:  # noqa: BLE001
                RES[key] = {"dispo": False, "raison": str(e)}
                print(f"[--] axe {key} : {e}")
                if "--debug" in sys.argv:
                    traceback.print_exc()
        return run
    return deco


def need(p: Path, what: str) -> Path:
    if not p.exists():
        raise FileNotFoundError(f"{what} absent ({p.name}) : relancer la collecte")
    return p


# =================================================================== Socle commun
def _read(name):
    ins = D / "insee_9053719"
    p = next(f for f in ins.iterdir() if f.name.lower() == name.lower())
    df = pd.read_csv(p, sep=";", dtype=str)
    return df[df.CHAMP2 == "FM"]


j = _read("T79JDEC.csv")
j = j[(j.JOUR != "MM") & (j.NBDEC != "so")]
j.index = pd.to_datetime(j.ANNEE_1968_2025 + "-" + j.MOIS + "-" + j.JOUR)
Y = j.NBDEC.astype(int).sort_index()
AN_COMPLET = int(Y.index.max().year)   # dernière année des données officielles (complète)
# Année en cours : décès quotidiens du fichier des personnes décédées (il colle à T79JDEC à 0,02 % près sur 2024-2025).
# Les derniers jours publiés sont incomplets (délais de transmission) : on s'arrête DELAI_CONSOLIDATION jours avant.
DELAI_CONSOLIDATION = 21   # jours
Y_OFF_FIN = Y.index.max()
_rec = D / "deces_jour_recents.csv"
if _rec.exists():
    _R = pd.read_csv(_rec, sep=";", parse_dates=["date"]).set_index("date").n.astype(int)
    _R = _R[_R.index > Y_OFF_FIN]
    if len(_R):
        Y = pd.concat([Y, _R.loc[:_R.index.max() - pd.Timedelta(days=DELAI_CONSOLIDATION)]])
T1 = _read("T1DEC.csv")
LONG = T1.set_index(T1.ANNEE_1901_2025.astype(int)).NBDEC.astype(int)
T79M = _read("T79MDEC.csv")
T80 = _read("T80DEC.csv")

# population : département × sexe × âge quinquennal × année
wb = openpyxl.load_workbook(next((D / "insee_population").glob("estim-pop-dep-sexe-aq-*.xlsx")), read_only=True)
rows = []
for sh in wb.sheetnames:
    if not sh.isdigit():
        continue
    for row in wb[sh].iter_rows(min_row=6, values_only=True):
        code = row[0]
        if not isinstance(code, str) or not (code.isdigit() and len(code) == 2 or code in ("2A", "2B")) or not isinstance(row[2], (int, float)):
            continue
        for s, off in (("1", 23), ("2", 44)):  # hommes, femmes (20 classes + total)
            for k in range(20):
                rows.append((int(sh), code, row[1], s, 5 * k, float(row[off + k] or 0)))
POPD = pd.DataFrame(rows, columns=["an", "dep", "nom", "sexe", "age5", "pop"])
NOMS = POPD.drop_duplicates("dep").set_index("dep").nom.to_dict()
POPNAT = POPD.groupby("an").pop.sum()
pmid = ((POPNAT + POPNAT.shift(-1)) / 2).fillna(POPNAT)
c_ = np.polyfit(pmid.loc[1975:1985].index, pmid.loc[1975:1985].values, 1)
POP = pd.Series({a: (pmid[a] if a in pmid.index else np.polyval(c_, a)) for a in range(1968, 2027)})

print("Ajustement du modèle de référence…")
BASE = Baseline(df_trend=10, n_harm=3, df_mod=5)
# Surveillance, à la manière d'EuroMOMO : la référence est ajustée sur les seules années officielles complètes ;
# l'année en cours est comparée à cette référence prolongée (elle n'entre pas dans l'ajustement : un choc récent
# ne doit pas relever la référence qui sert à le mesurer).
DD = BASE.fit(Y.loc[:Y_OFF_FIN])


def _prolonger(dd, y_new):
    """Référence prolongée au-delà de l'ajustement : même jour de la semaine un an plus tôt (52 semaines), multiplié par
    la croissance de la tendance sur la dernière année ajustée."""
    g = float(dd.tendance.iloc[-1] / dd.tendance.iloc[-365])
    src = lambda c: np.array([dd[c].get(d - pd.Timedelta(days=364), np.nan) for d in y_new.index])
    mu = src("attendu") * g
    sd = np.sqrt(BASE.phi * mu)
    nv = pd.DataFrame({"obs": y_new.values, "attendu": mu, "pi_bas": np.maximum(mu - 1.96 * sd, 0), "pi_haut": mu + 1.96 * sd,
                       "tendance": src("tendance") * g, "facteur_saison": src("facteur_saison"), "facteur_jour": src("facteur_jour"),
                       "poids": 0.0}, index=y_new.index)
    out = pd.concat([dd[nv.columns], nv])
    out["exces"] = out.obs - out.attendu
    out["ratio"] = out.obs / out.attendu
    out["z"] = out.exces / np.sqrt(BASE.phi * out.attendu)
    rr = out[["obs", "attendu"]].rolling(7, center=True, min_periods=4).sum()
    out["ratio7"] = rr.obs / rr.attendu
    out["z7"] = (rr.obs - rr.attendu) / np.sqrt(BASE.phi * rr.attendu)
    return out, g


CROISSANCE_REF = 1.0
if Y.index.max() > Y_OFF_FIN:
    DD, CROISSANCE_REF = _prolonger(DD, Y.loc[Y_OFF_FIN + pd.Timedelta(days=1):])
KNOWN = [
    ("1969-11-15", "1970-02-15", "Grippe de Hong Kong 1969-70", "hiver"),
    ("2003-08-01", "2003-08-31", "Canicule d'août 2003", "chaleur"),
    ("1976-06-15", "1976-07-31", "Canicule 1976", "chaleur"), ("1983-07-01", "1983-08-15", "Canicule 1983", "chaleur"),
    ("2006-07-01", "2006-08-10", "Canicule 2006", "chaleur"), ("2015-06-25", "2015-07-20", "Canicule 2015", "chaleur"),
    ("2018-07-20", "2018-08-15", "Canicule 2018", "chaleur"), ("2019-06-20", "2019-07-31", "Canicules 2019", "chaleur"),
    ("2020-07-25", "2020-08-20", "Canicule 2020", "chaleur"), ("2022-06-10", "2022-08-31", "Canicules 2022", "chaleur"),
    ("2023-08-10", "2023-09-15", "Canicule 2023", "chaleur"),
    ("2020-03-01", "2020-05-31", "Covid-19, 1re vague", "covid"), ("2020-09-15", "2021-02-28", "Covid-19, 2e vague", "covid"),
    ("2021-03-01", "2021-05-31", "Covid-19, 3e vague", "covid"), ("2021-11-15", "2022-02-28", "Covid-19 Omicron", "covid"),
    ("2022-11-25", "2023-01-20", "Triple épidémie 2022-23", "hiver"), ("2016-12-01", "2017-02-28", "Grippe 2016-17", "hiver"),
    ("2014-12-15", "2015-03-31", "Grippe 2014-15", "hiver"), ("2017-12-01", "2018-04-15", "Grippe 2017-18", "hiver"),
    ("2024-12-10", "2025-02-28", "Grippe 2024-25", "hiver"),
    # Santé publique France, « Canicule et santé », 22/07/2026 : canicule du 17 juin au 2 juillet 2026, vigilance rouge du 21 au 28 juin
    ("2026-06-10", "2026-07-15", "Canicule de juin 2026", "chaleur"),
]
EP = detect_episodes(DD)
_TP = None
if (D / "temperature_france_quotidienne.csv").exists():
    _t = pd.read_csv(D / "temperature_france_quotidienne.csv", sep=";", parse_dates=["date"]).set_index("date").tmoy
    _TP = (_t, float(_t[_t.index.month.isin([6, 7, 8])].quantile(0.90)))


def _lab(row):
    for a, b, lab, typ in KNOWN:
        if pd.Timestamp(a) <= row.pic <= pd.Timestamp(b):
            return lab, typ
    m = row.pic.month
    if 5 <= m <= 9 and row.duree < 40:
        # un épisode d'été n'est classé « chaleur » que si la température a réellement été élevée
        # (maximum de la température moyenne nationale sur l'épisode et les 3 jours qui précèdent > 90e centile estival)
        if _TP is not None:
            tmax = _TP[0].loc[row.debut - pd.Timedelta(days=3): row.fin].max()
            if not (tmax > _TP[1]):
                return f"Été, autre cause {MOIS[m - 1]} {row.pic.year}", "autre"
        return f"Chaleur {MOIS[m - 1]} {row.pic.year}", "chaleur"
    return f"Hiver {MOIS[m - 1]} {row.pic.year}", "hiver"


EP[["libelle", "typ"]] = EP.apply(lambda q: pd.Series(_lab(q)), axis=1)
EP["pt"] = 100 * EP.exces / EP.debut.dt.year.map(POP)
# exposition (G5) : excès pour 100 000 personnes exposées, pour comparer les époques à population égale
EP["t100k"] = 1e5 * EP.exces / EP.debut.dt.year.map(POP)
# seuils de « choc majeur » exprimés en taux : 8 000 et 1 500 décès à la population moyenne 1968-2025
SEUIL_MAJEUR_100K = round(1e5 * 8000 / float(POP.loc[1968:2025].mean()))
SEUIL_CHALEUR_100K = round(1e5 * 1500 / float(POP.loc[1968:2025].mean()), 1)
# CatNat : les reconnaissances de sécheresse sont publiées avec un à deux ans de retard ; la dernière année complète
# est donc exclue des corrélations. Période unique pour toutes les pages (Solvabilité II, CatNat, conclusion).
AN_CATNAT_FIN = AN_COMPLET - 1
EP["pic_pct"] = 100 * (EP.ratio_pic - 1)
C03 = EP[EP.libelle == "Canicule d'août 2003"].sort_values("exces").iloc[-1]

# séries optionnelles
TEMP = None
if (D / "temperature_france_quotidienne.csv").exists():
    t = pd.read_csv(D / "temperature_france_quotidienne.csv", sep=";", parse_dates=["date"]).set_index("date")
    # les modèles (attribution, plan canicule, effet par degré) sont calibrés sur les années officielles complètes ;
    # la température de l'année en cours (TEMP_TOUT) ne sert qu'à décrire l'année en cours (jours chauds, épisodes)
    TEMP_TOUT = t.tmoy.reindex(Y.index).interpolate(limit=3)
    TEMP = TEMP_TOUT.loc[:Y_OFF_FIN]
FLU = None
if (D / "sentinelles_grippe_hebdo.csv").exists():
    s = pd.read_csv(D / "sentinelles_grippe_hebdo.csv", skiprows=1)
    s["lundi"] = pd.to_datetime(s.week.astype(str) + "1", format="%G%V%u")
    s["inc100"] = pd.to_numeric(s.inc100, errors="coerce")
    FLU = s.set_index("lundi").inc100.sort_index()
COVID_WAVES = [("2020-03-01", "2020-05-31"), ("2020-09-15", "2021-05-31"), ("2021-08-01", "2021-09-15"),
               ("2021-11-15", "2022-02-28"), ("2022-11-15", "2023-01-31")]  # l'été 2022 est laissé à la température


def flu_daily():
    f = FLU.resample("D").ffill().reindex(Y.index).fillna(0) / 7.0  # cas / 100 000 / jour
    return f


# =================================================================== A. Rythme saisonnier
@axe("A")
def axe_A():
    prof = {str(a): L(BASE.seasonal_profile(a).values[:365], 4) for a in (1970, 1995, 2025)}
    peak = {a: int(BASE.seasonal_profile(a).values[:365].argmax()) + 1 for a in range(1968, 2026)}
    amp = {a: float(BASE.seasonal_profile(a).max() / BASE.seasonal_profile(a).min()) for a in range(1968, 2026)}
    t80 = T80[T80.MOIS2 != "AN"].copy()
    t80["an"], t80["m"], t80["v"] = t80.ANNEE_1946_2025.astype(int), t80.MOIS2.astype(int), t80.DECMJOUR.astype(float)
    t80["idx"] = t80.v / t80.groupby("an").v.transform("mean")
    heat = t80.pivot(index="an", columns="m", values="idx")
    dec = t80[t80.an >= 1950].assign(dec=lambda q: q.an // 10 * 10).groupby(["dec", "m"]).idx.mean().unstack()
    amp_dec = (dec.max(axis=1) / dec.min(axis=1))
    win = Y[Y.index.month.isin([12, 1, 2])].groupby(Y[Y.index.month.isin([12, 1, 2])].index.year).sum() / Y.groupby(Y.index.year).sum()
    inf = T79M[(T79M.EVENEMENT == "DEC1A") & (T79M.MDEC == "AN")]
    # jour de la semaine (effet d'enregistrement) et décomposition
    dow = DD.groupby(DD.index.dayofweek).facteur_jour.mean()
    p25 = BASE.seasonal_profile(2025)
    return dict(
        prof=prof, peak=dict(an=list(peak), v=list(peak.values())), amp=dict(an=list(amp), v=L(amp.values(), 3)),
        heat=dict(an=heat.index.tolist(), z=[L(r_, 3) for r_ in heat.values]),
        amp_dec=dict(dec=[int(x) for x in amp_dec.index], v=L(amp_dec.values, 3)),
        hiver_part=r(100 * win.loc[2015:2025].mean()),
        long=dict(an=LONG.index.tolist(), v=LONG.tolist()),
        infant=dict(an=inf.ANNEE_1946_2025.astype(int).tolist(), v=inf.NBDEC.astype(int).tolist()),
        dow=L(dow.values / dow.mean(), 3),
        k=dict(hiver=r(100 * (p25.max() - 1)), ete=r(100 * (1 - p25.min())), amp=r(amp[2025], 3),
               amp50=r(amp_dec.iloc[0], 2), ampmin=r(amp_dec.min(), 2), amp20=r(amp_dec.iloc[-1], 2),
               pic70=peak[1970], pic25=peak[2025]),
    )


# =================================================================== B. Chocs et causes
def _crossbasis(x: pd.Series, maxlag=21, df_var=4, df_lag=4, infos=None):
    """Base croisée DLNM : spline naturelle de la température × polynôme du retard."""
    X = np.column_stack([x.shift(l).values for l in range(maxlag + 1)])
    ok = ~np.isnan(X).any(axis=1)
    xv = x.dropna().values
    if infos is None:
        # nœuds aux 10e, 75e et 90e centiles (recommandation de Gasparrini) : la queue chaude reste flexible
        k1, k2, k3 = np.percentile(xv, [10, 75, 90])
        bv = patsy.dmatrix(f"cr(x, knots=({k1}, {k2}, {k3}), lower_bound={xv.min() - 1}, upper_bound={xv.max() + 1}) - 1", {"x": xv})
        infos = bv.design_info
    lags = np.arange(maxlag + 1)
    Cl = np.column_stack([(lags / maxlag) ** p for p in range(df_lag)])  # base polynomiale du retard
    cb = np.full((len(x), df_var * df_lag), np.nan)
    Bl = [np.asarray(patsy.build_design_matrices([infos], {"x": np.nan_to_num(X[:, l], nan=xv.mean())})[0])
          for l in range(maxlag + 1)]
    for i in range(df_var):
        Bi = np.column_stack([Bl[l][:, i] for l in range(maxlag + 1)])
        for k in range(df_lag):
            cb[:, i * df_lag + k] = Bi @ Cl[:, k]
    cb[~ok] = np.nan
    return cb, infos, Cl


def _rr_curve(beta, cov, infos, Cl, grid, ref, df_var, df_lag):
    Bg = np.asarray(patsy.build_design_matrices([infos], {"x": grid})[0])
    Br = np.asarray(patsy.build_design_matrices([infos], {"x": np.array([ref])})[0])
    sl = Cl.sum(axis=0)  # effet cumulé sur tous les retards
    W = np.zeros((len(grid), df_var * df_lag))
    for i in range(df_var):
        for k in range(df_lag):
            W[:, i * df_lag + k] = (Bg[:, i] - Br[0, i]) * sl[k]
    lp = W @ beta
    se = np.sqrt(np.einsum("ij,jk,ik->i", W, cov, W))
    return np.exp(lp), np.exp(lp - 1.96 * se), np.exp(lp + 1.96 * se)


@axe("B")
def axe_B():
    out = {}
    # 1) chocs détectés
    wk = DD[["obs", "attendu"]].resample("W-MON").sum().iloc[1:-1]
    out["weekly"] = dict(t=[x.strftime("%Y-%m-%d") for x in wk.index], obs=wk.obs.round().astype(int).tolist(),
                         att=wk.attendu.round().astype(int).tolist())
    out["episodes"] = [dict(lab=q.libelle, typ=q.typ, debut=str(q.debut.date()), fin=str(q.fin.date()), duree=int(q.duree),
                            exces=round(q.exces), t100k=r(q.t100k, 1), pct=r(q.exces_pct), pic=r(q.pic_pct), pt=r(q.pt, 4), picd=str(q.pic.date()))
                       for q in EP.itertuples()]
    # 2) Markov caché à 3 régimes sur le log-ratio hebdomadaire observé/attendu
    lr = np.log(wk.obs / wk.attendu)
    mr = sm.tsa.MarkovRegression(lr.values * 100, k_regimes=3, trend="c", switching_variance=True)
    fit = mr.fit(search_reps=15, disp=False)
    prm = dict(zip(mr.param_names, np.asarray(fit.params)))
    means = np.array([prm[f"const[{k}]"] for k in range(3)])
    order = np.argsort(means)
    P = fit.regime_transition[:, :, 0] if fit.regime_transition.ndim == 3 else fit.regime_transition
    P = np.asarray(P)[np.ix_(order, order)].T  # P[i,j] = Pr(j | i)
    sp = np.asarray(fit.smoothed_marginal_probabilities)[:, order]
    reg = sp.argmax(axis=1)
    sig = np.sqrt([prm[f"sigma2[{k}]"] for k in order])
    out["hmm"] = dict(t=out["weekly"]["t"], p=[L(sp[:, k], 3) for k in range(3)], mu=L(means[order], 2), sigma=L(sig, 2),
                      P=[L(row, 3) for row in P], duree=L(1 / (1 - np.diag(P)), 1),
                      part=L(100 * np.bincount(reg, minlength=3) / len(reg)),
                      crise_recent=r(100 * (reg[-260:] == 2).mean()), crise_70s=r(100 * (reg[:520] == 2).mean()))
    # 3) Attribution (DLNM température + grippe + Covid), quasi-Poisson avec la référence en offset
    if FLU is None:
        raise FileNotFoundError("incidence grippe (Sentinelles) absente")
    d0 = DD.loc["1985-01-01":Y_OFF_FIN].copy()   # attribution calibrée sur les années officielles complètes
    f = flu_daily().loc[d0.index]
    flu_lag = pd.concat([f.rolling(7, min_periods=1).mean().shift(k * 7) for k in range(3)], axis=1).fillna(0).values / 100
    cov = np.column_stack([((d0.index >= a) & (d0.index <= b)).astype(float) for a, b in COVID_WAVES])
    Xs, names = [flu_lag, cov], ["grippe0", "grippe1", "grippe2"] + [f"covid{k}" for k in range(len(COVID_WAVES))]
    temp_ok = TEMP is not None
    if temp_ok:
        # Écart de température à la normale saisonnière (climatologie à 3 harmoniques + tendance linéaire)
        tt = TEMP.loc["1984-11-01":].interpolate(limit=5)
        doy = tt.index.dayofyear.values
        Zc = np.column_stack([np.ones(len(tt)), (tt.index.year.values - 2000) / 10] +
                             [f(2 * np.pi * k * doy / 365.25) for k in (1, 2, 3) for f in (np.sin, np.cos)])
        okc = tt.notna().values
        beta_c = np.linalg.lstsq(Zc[okc], tt.values[okc], rcond=None)[0]
        anom = tt - Zc @ beta_c
        mth = tt.index.month
        ete_m = pd.Series(((mth >= 5) & (mth <= 9)).astype(float), index=tt.index)
        # écarts signés : un été frais ou un hiver doux réduisent la mortalité, une canicule ou une vague de froid l'augmentent
        sa = anom * ete_m          # été (mai-septembre)
        wa = anom * (1 - ete_m)    # hiver (octobre-avril)
        LH, LC = 5, 21
        CH = np.column_stack([(np.arange(LH + 1) / LH) ** q for q in range(2)])
        CC = np.column_stack([(np.arange(LC + 1) / LC) ** q for q in range(3)])
        fH = [sa, sa.clip(lower=0) ** 2]              # linéaire + accélération au-dessus de la normale
        fC = [wa, (-wa).clip(lower=0) ** 2]           # linéaire + accélération sous la normale
        cbH = np.column_stack([np.column_stack([f.shift(l).values for l in range(LH + 1)]) @ CH[:, q] for f in fH for q in range(CH.shape[1])])
        cbC = np.column_stack([np.column_stack([f.shift(l).values for l in range(LC + 1)]) @ CC[:, q] for f in fC for q in range(CC.shape[1])])
        cb = np.column_stack([cbH, cbC])
        cb = pd.DataFrame(cb, index=tt.index).loc[d0.index].values
        nH, nC = cbH.shape[1], cbC.shape[1]
        Xs.insert(0, cb)
        names = [f"cb{i}" for i in range(cb.shape[1])] + names
    X = np.column_stack(Xs)
    ok = ~np.isnan(X).any(axis=1)
    Xc = sm.add_constant(X[ok])
    glm = sm.GLM(d0.obs.values[ok], Xc, family=sm.families.Poisson(), offset=np.log(d0.attendu.values[ok])).fit(scale="X2")
    b, V = glm.params, glm.cov_params()
    mu = glm.fittedvalues
    idx = d0.index[ok]
    nb_cb = cb.shape[1] if temp_ok else 0

    def contrib(cols, centre=True):
        """Décès attribuables : mu × (1 − exp(−(η − η̄))).
        η̄ est la contribution « normale » du facteur ce jour de l'année (moyenne 1985-2025, lissée sur 31 jours) :
        la référence contient déjà une grippe et une météo normales, on n'attribue donc que l'écart à la normale."""
        lp = pd.Series(Xc[:, 1:][:, cols] @ b[1:][cols], index=idx)
        if centre:
            clim = lp.groupby(lp.index.dayofyear).mean()
            clim = pd.concat([clim.iloc[-15:], clim, clim.iloc[:15]]).rolling(31, center=True).mean().iloc[15:-15]
            lp = lp - clim.reindex(lp.index.dayofyear).values
        return pd.Series(mu * (1 - np.exp(-lp.values)), index=idx)

    parts = {}
    if temp_ok:
        parts["chaleur"] = contrib(list(range(nH)))
        parts["froid"] = contrib(list(range(nH, nH + nC)))
        # courbes exposition-réponse cumulées sur les retards, avec IC à 95 % (méthode delta)
        bH, VH = b[1:1 + nH], V[1:1 + nH, 1:1 + nH]
        bC, VC = b[1 + nH:1 + nH + nC], V[1 + nH:1 + nH + nC, 1 + nH:1 + nH + nC]
        gh = np.linspace(-4, float(np.nanpercentile(sa[sa > 0], 99.5)), 50)
        gc = np.linspace(-float(np.nanpercentile(-wa[wa < 0], 99.5)), 4, 50)
        WH = np.column_stack([g * CH[:, q].sum() for g in (gh, np.clip(gh, 0, None) ** 2) for q in range(CH.shape[1])])
        WC = np.column_stack([g * CC[:, q].sum() for g in (gc, np.clip(-gc, 0, None) ** 2) for q in range(CC.shape[1])])
        def curve(W, bb, VV):
            lp = W @ bb
            se = np.sqrt(np.einsum("ij,jk,ik->i", W, VV, W))
            return np.exp(lp), np.exp(lp - 1.96 * se), np.exp(lp + 1.96 * se)
        rh, lh, hh = curve(WH, bH, VH)
        rc, lc, hc = curve(WC, bC, VC)
        out["dlnm"] = dict(gh=L(gh, 2), rh=L(rh, 4), lh=L(lh, 4), hh=L(hh, 4), gc=L(gc, 2), rc=L(rc, 4), lc=L(lc, 4), hc=L(hc, 4),
                           rr_h5=r(np.interp(5, gh, rh), 3), rr_c5=r(np.interp(-5, gc, rc), 3),
                           a03=r(anom.loc["2003-08-01":"2003-08-15"].mean(), 1), a22=r(anom.loc["2022-07-12":"2022-07-20"].mean(), 1),
                           a12=r(anom.loc["2012-02-01":"2012-02-14"].mean(), 1))
    # la référence est estimée hors épidémies : la grippe est attribuée par rapport à une incidence nulle,
    # la température par rapport à la normale saisonnière (déjà contenue dans la référence)
    parts["grippe"] = contrib([nb_cb, nb_cb + 1, nb_cb + 2], centre=False)
    parts["covid"] = contrib(list(range(nb_cb + 3, nb_cb + 3 + len(COVID_WAVES))), centre=False)
    exc = pd.Series(d0.obs.values[ok] - d0.attendu.values[ok], index=idx)
    A = pd.DataFrame({k: v.groupby(v.index.year).sum() for k, v in parts.items()})
    A["exces"] = exc.groupby(exc.index.year).sum()
    A["autre"] = A.exces - A[list(parts)].sum(axis=1)
    out["attrib"] = dict(an=A.index.tolist(), **{k: A[k].round().astype(int).tolist() for k in list(parts) + ["autre", "exces"]},
                         total={k: int(A[k].clip(lower=0).sum()) for k in parts}, temp=temp_ok,
                         dev=r(100 * (1 - glm.deviance / sm.GLM(d0.obs.values[ok], np.ones((ok.sum(), 1)), family=sm.families.Poisson(),
                                                                offset=np.log(d0.attendu.values[ok])).fit().deviance), 1))
    out["k"] = dict(n=len(EP), n_h=int((EP.typ == "hiver").sum()), n_c=int((EP.typ == "chaleur").sum()),
                    n_v=int((EP.typ == "covid").sum()), n_a=int((EP.typ == "autre").sum()),
                    # part de l'excès des chocs, en taux (chaque choc pèse selon sa population) : G5
                    part_hiver=r(100 * EP[EP.typ == "hiver"].t100k.sum() / EP.t100k.sum()),
                    part_hiver_nb=r(100 * EP[EP.typ == "hiver"].exces.sum() / EP.exces.sum()))
    return out


# =================================================================== C. Signature (classification)
@axe("C")
def axe_C():
    from sklearn.mixture import GaussianMixture
    from sklearn.preprocessing import StandardScaler
    e = EP.copy()
    e["montee"] = (e.pic - e.debut).dt.days / e.duree
    ang = 2 * np.pi * e.pic.dt.dayofyear / 365.25
    F = np.column_stack([np.log(e.duree), np.log(e.pic_pct.clip(lower=1)), np.log(e.exces_pct.clip(lower=1)), np.cos(ang), np.sin(ang), e.montee])
    Z = StandardScaler().fit_transform(F)
    bic = {}
    models = {}
    for k in range(2, 6):
        g = GaussianMixture(k, covariance_type="full", n_init=10, random_state=0).fit(Z)
        bic[k], models[k] = g.bic(Z), g
    k = min(bic, key=bic.get)
    g = models[k]
    lab = g.predict(Z)
    prob = g.predict_proba(Z).max(axis=1)
    prof = []
    for c in range(k):
        m = lab == c
        ete = float(np.mean(e.pic[m].dt.month.isin([6, 7, 8, 9])))
        prof.append(dict(c=c, n=int(m.sum()), duree=r(np.median(e.duree[m]), 0), pic=r(np.median(e.pic_pct[m]), 0),
                         exces=r(np.median(e.exces[m]), 0), ete=r(100 * ete, 0), montee=r(100 * np.median(e.montee[m]), 0),
                         total=r(e.exces[m].sum(), 0)))
    # noms descriptifs : saison · durée · intensité
    for p_ in prof:
        sai = "Été" if p_["ete"] >= 60 else "Hiver" if p_["ete"] <= 20 else "Mi-saison"
        du = "bref" if p_["duree"] < 12 else "moyen" if p_["duree"] < 35 else "long"
        it = "violent" if p_["pic"] >= 25 else "marqué" if p_["pic"] >= 12 else "modéré"
        p_["nom"] = f"{sai} · {du} · {it}"
    seen = {}
    for p_ in sorted(prof, key=lambda q: -q["total"]):
        seen[p_["nom"]] = seen.get(p_["nom"], 0) + 1
        if seen[p_["nom"]] > 1:
            p_["nom"] += f" ({seen[p_['nom']]})"
    cross = pd.crosstab(lab, e.typ)
    return dict(k=k, bic={str(a): r(v, 0) for a, v in bic.items()}, prof=prof,
                pts=[dict(lab=q.libelle, c=int(c), d=int(q.duree), pic=r(q.pic_pct), ex=round(q.exces), p=r(pp, 2), typ=q.typ)
                     for q, c, pp in zip(e.itertuples(), lab, prob)],
                cross={str(int(i)): {c: int(v) for c, v in row.items()} for i, row in cross.iterrows()},
                purete=r(100 * cross.max(axis=1).sum() / cross.values.sum()))


# =================================================================== D. Effet moisson
@axe("D")
def axe_D():
    rows, curves = [], {}
    for q in EP.itertuples():
        seg = DD.loc[q.debut: q.fin + pd.Timedelta(days=90), "exces"].cumsum().values
        if len(seg) < q.duree + 90:
            continue
        top = seg[q.duree - 1]
        if top <= 0:
            continue
        rows.append(dict(lab=q.libelle, typ=q.typ, ex=round(top), c30=r(100 * (1 - seg[q.duree + 29] / top)),
                         c60=r(100 * (1 - seg[q.duree + 59] / top)), c90=r(100 * (1 - seg[-1] / top))))
    for lab in ["Canicule d'août 2003", "Canicules 2022", "Covid-19, 1re vague", "Grippe 2016-17", "Canicules 2019",
                "Grippe de Hong Kong 1969-70"]:
        m = EP[EP.libelle == lab]
        if len(m):
            q = m.sort_values("exces").iloc[-1]
            seg = DD.loc[q.debut: q.fin + pd.Timedelta(days=90), "exces"].cumsum().values
            curves[lab] = dict(c=[round(v) for v in seg], fin=int(q.duree), typ=q.typ)
    df = pd.DataFrame(rows)
    big = df[df.ex > 3000]
    med = big.groupby("typ").c90.median()
    out = dict(rows=rows, curves=curves, med={k: r(v) for k, v in med.items()},
               part_comp=r(100 * (big.c90 > 10).mean()), n=len(big))
    # qui : âge des décès en excès pendant les canicules récentes (fichier des décès)
    p = D / "deces_detail" / "deces_jour_groupe_age.csv"
    if p.exists():
        ga = pd.read_csv(p, sep=";", parse_dates=["date"]).pivot_table(index="date", columns="grage", values="n", aggfunc="sum").fillna(0)
        ages = {}
        for lab in ["Canicules 2019", "Canicules 2022", "Canicule 2023", "Canicule de juin 2026", "Covid-19, 1re vague", "Grippe 2016-17", "Triple épidémie 2022-23"]:
            m = EP[EP.libelle == lab]
            if not len(m):
                continue
            q = m.sort_values("exces").iloc[-1]
            per = ga.loc[q.debut:q.fin]
            if per.empty:
                continue
            ref = []
            for yy in range(2015, 2026):
                if yy == q.debut.year:
                    continue
                try:
                    a0 = q.debut.replace(year=yy)
                    ref.append(ga.loc[a0: a0 + (q.fin - q.debut)].sum())
                except ValueError:
                    continue
            ref = pd.concat(ref, axis=1).median(axis=1)
            ex = (per.sum() - ref).clip(lower=0)
            ages[lab] = {g: r(100 * v / ex.sum()) for g, v in ex.items()} if ex.sum() > 0 else {}
        base_share = (ga.sum() / ga.values.sum() * 100).round(1).to_dict()
        out["ages"] = dict(ev=ages, ref=base_share)
    return out


# =================================================================== E. Rythme des chocs (durées)
@axe("E")
def axe_E():
    out = {}
    out["seuils"] = dict(majeur=SEUIL_MAJEUR_100K, chaleur=SEUIL_CHALEUR_100K)
    for nom, sel in (("majeurs", EP.t100k >= SEUIL_MAJEUR_100K), ("chaleur", (EP.typ == "chaleur") & (EP.t100k >= SEUIL_CHALEUR_100K)),
                     ("tous", EP.exces > 0)):
        t = EP[sel].sort_values("debut").debut
        gaps = (t.diff().dt.days.dropna() / 365.25).values
        if len(gaps) < 4:
            continue
        lam = 1 / gaps.mean()
        k_, _, sc = stats.weibull_min.fit(gaps, floc=0)
        ll_e = stats.expon.logpdf(gaps, scale=gaps.mean()).sum()
        ll_w = stats.weibull_min.logpdf(gaps, k_, scale=sc).sum()
        lr = 2 * (ll_w - ll_e)
        since = (Y.index[-1] - t.iloc[-1]).days / 365.25
        # probabilité d'au moins un choc dans les 12 prochains mois, conditionnelle au temps écoulé (Weibull)
        S = lambda x: np.exp(-(x / sc) ** k_)
        p12_w = 1 - S(since + 1) / S(since)
        grid = np.linspace(0.05, max(gaps.max(), 3), 80)
        out[nom] = dict(n=len(t), gaps=L(gaps, 2), lam=r(lam, 3), k=r(k_, 2), scale=r(sc, 2),
                        aic_e=r(-2 * ll_e + 2, 1), aic_w=r(-2 * ll_w + 4, 1), p_lr=r(stats.chi2.sf(lr, 1), 3),
                        ks_e=r(stats.kstest(gaps, "expon", args=(0, gaps.mean())).pvalue, 3),
                        since=r(since, 2), p12_poisson=r(100 * (1 - np.exp(-lam)), 1), p12_weibull=r(100 * p12_w, 1),
                        grid=L(grid, 3), haz_w=L((k_ / sc) * (grid / sc) ** (k_ - 1), 4), haz_e=r(lam, 4),
                        surv_emp=dict(x=L(np.sort(gaps), 3), y=L(1 - np.arange(1, len(gaps) + 1) / (len(gaps) + 1), 3)),
                        surv_w=L(np.exp(-(grid / sc) ** k_), 4), surv_e=L(np.exp(-lam * grid), 4),
                        dernier=str(t.iloc[-1].date()))
        if nom == "majeurs":
            # Hypothèse nulle saisonnière : mêmes dates dans l'année que les chocs observés, années tirées au hasard.
            # Si le k observé ne dépasse pas ce que donne ce hasard, k > 1 ne traduit que le calendrier des saisons.
            rng = np.random.default_rng(7)
            doy, a0, a1 = t.dt.dayofyear.values, int(t.dt.year.min()), int(AN_COMPLET)
            ks = []
            for _ in range(1000):
                yrs = rng.integers(a0, a1 + 1, len(t))
                dd_ = np.sort(pd.to_datetime([f"{y}-01-01" for y in yrs]).values + pd.to_timedelta(rng.choice(doy, len(t)) - 1, unit="D").values)
                gp = np.diff(dd_).astype("timedelta64[D]").astype(float) / 365.25
                gp = gp[gp > 0]
                if len(gp) >= 4:
                    ks.append(stats.weibull_min.fit(gp, floc=0)[0])
            ks = np.array(ks)
            out[nom]["saison"] = dict(k_med=r(np.median(ks), 2), k_hi=r(np.quantile(ks, 0.95), 2), p=r(float(np.mean(ks >= k_)), 3), n=len(ks))
    per_dec = EP.assign(dec=EP.debut.dt.year // 10 * 10).groupby(["dec", "typ"]).size().unstack(fill_value=0)
    out["dec"] = dict(dec=[int(x) for x in per_dec.index], **{c: per_dec[c].tolist() for c in per_dec.columns})
    return out


# =================================================================== F. Déplacement vers l'été
@axe("F")
def axe_F():
    sm_ = DD[(DD.index.month >= 6) & (DD.index.month <= 9)]
    ete = sm_.exces.groupby(sm_.index.year).sum()
    wi = DD[(DD.index.month <= 3) | (DD.index.month == 12)]
    key = np.where(wi.index.month == 12, wi.index.year + 1, wi.index.year)
    hiv = wi.exces.groupby(key).sum().reindex(ete.index)
    EP["dec"] = EP.debut.dt.year // 10 * 10
    share = EP.groupby("dec").apply(lambda g: 100 * g[g.typ == "chaleur"].exces.sum() / g.exces.sum(), include_groups=False)
    out = dict(an=ete.index.tolist(), ete=ete.round().astype(int).tolist(), hiver=hiv.round().fillna(0).astype(int).tolist(),
               dec=[int(x) for x in share.index], share=L(share.values))
    if TEMP is not None:
        t = TEMP_TOUT.dropna()   # description : jours chauds jusqu'à l'année en cours
        ref = t["1968":"1997"]
        seuil = float(np.percentile(ref[ref.index.month.isin([6, 7, 8])], 99))
        jours = (t > seuil).groupby(t.index.year).sum()
        summer_mean = t[t.index.month.isin([6, 7, 8])].groupby(t[t.index.month.isin([6, 7, 8])].index.year).mean()
        # effet de la chaleur par période : log-linéaire au-dessus du seuil d'effet, retards 0-3, été (juin-septembre).
        # Même spécification que le modèle du Plan canicule (axe H), qui compare 1968-2002 et 2004-2025.
        seuil_effet = r(seuil - 4, 1)
        res = []
        for a, b, nom in ((1968, 1989, "1968-1989"), (1990, 2002, "1990-2002"), (2004, AN_COMPLET, f"2004-{AN_COMPLET}")):
            dd = DD.loc[f"{a}-01-01":f"{b}-12-31"]
            dd = dd[(dd.index.month >= 6) & (dd.index.month <= 9)]
            h = (TEMP.loc[dd.index] - seuil_effet).clip(lower=0).rolling(4, min_periods=1).mean()
            m = sm.GLM(dd.obs, sm.add_constant(h.values), family=sm.families.Poisson(), offset=np.log(dd.attendu)).fit(scale="X2")
            bb, se = m.params.iloc[1], m.bse.iloc[1]
            res.append(dict(p=nom, rr=r(100 * (np.exp(bb) - 1), 2), lo=r(100 * (np.exp(bb - 1.96 * se) - 1), 2),
                            hi=r(100 * (np.exp(bb + 1.96 * se) - 1), 2)))
        out["temp"] = dict(seuil=r(seuil, 1), seuil_effet=seuil_effet, jours=dict(an=jours.index.tolist(), v=jours.astype(int).tolist()),
                           tete=dict(an=summer_mean.index.tolist(), v=L(summer_mean.values, 2)), periodes=res,
                           tendance=r(10 * np.polyfit(summer_mean.index, summer_mean.values, 1)[0], 2),
                           j_avant=r(jours.loc[1968:2002].mean(), 1), j_apres=r(jours.loc[2004:2025].mean(), 1))
    return out


# =================================================================== H. Politique publique : Plan canicule 2004
@axe("H")
def axe_H():
    sm_ = DD[(DD.index.month >= 6) & (DD.index.month <= 9)]
    ete = sm_.exces.groupby(sm_.index.year).sum()
    ete = ete.drop(2003).loc[:AN_COMPLET]   # séries interrompues : années officielles complètes seulement
    x = ete.index.values - 2004
    post = (x >= 0).astype(float)
    X = sm.add_constant(np.column_stack([x, post, x * post]))
    its = sm.OLS(ete.values, X).fit(cov_type="HC1")
    ch = EP[EP.typ == "chaleur"]
    av, ap = ch[ch.debut.dt.year < 2003], ch[(ch.debut.dt.year > 2003) & (ch.debut.dt.year <= AN_COMPLET)]
    out = dict(an=ete.index.tolist(), v=ete.round().astype(int).tolist(), fit=L(its.fittedvalues, 0),
               saut=r(its.params[2], 0), saut_p=r(its.pvalues[2], 3), pente_av=r(its.params[1], 1), pente_ap=r(its.params[1] + its.params[3], 1),
               avant=dict(n=len(av), moy=r(av.exces.mean(), 0), pic=r(av.pic_pct.mean())),
               apres=dict(n=len(ap), moy=r(ap.exces.mean(), 0), pic=r(ap.pic_pct.mean())))
    if TEMP is not None:
        # interaction chaleur × après 2004 dans un modèle quotidien (été, 1968-2025 hors 2003), même seuil d'effet
        # et mêmes retards que les trois périodes de la page Été (axe F)
        dd = DD.loc["1968-01-01":]
        dd = dd[(dd.index.month >= 6) & (dd.index.month <= 9) & (dd.index.year != 2003)]
        dd = dd.loc[:TEMP.dropna().index.max()]   # la température s'arrête avec les données officielles
        seuil = RES["F"]["temp"]["seuil_effet"]
        h = (TEMP - seuil).clip(lower=0).rolling(4, min_periods=1).mean().loc[dd.index].values
        p_ = (dd.index.year >= 2004).astype(float)
        m = sm.GLM(dd.obs, sm.add_constant(np.column_stack([h, h * p_])), family=sm.families.Poisson(), offset=np.log(dd.attendu)).fit(scale="X2")
        b1, b2 = m.params.iloc[1], m.params.iloc[2]
        out["temp"] = dict(seuil=r(seuil, 1), rr_av=r(100 * (np.exp(b1) - 1), 2), rr_ap=r(100 * (np.exp(b1 + b2) - 1), 2),
                           reduc=r(100 * (1 - (np.exp(b1 + b2) - 1) / (np.exp(b1) - 1)), 0), p=r(m.pvalues.iloc[2], 4))
        # décès évités : contrefactuel sans plan sur 2004-2025
        mask = p_ > 0
        mu = m.fittedvalues.values
        cf = mu * np.exp(-b2 * h)
        out["temp"]["evites"] = r((cf[mask] - mu[mask]).sum(), 0)
    return out


# =================================================================== G. Territoires et inégalités
def _adjacence(geo_path):
    g = json.loads(Path(geo_path).read_text(encoding="utf-8"))
    pts = {}
    for f in g["features"]:
        geom = f["geometry"]
        polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        pts[f["properties"]["code"]] = {(round(x, 3), round(y, 3)) for p in polys for ring in p for x, y in ring}
    codes = sorted(pts)
    nb = {c: set() for c in codes}
    for i, a in enumerate(codes):
        for b in codes[i + 1:]:
            if len(pts[a] & pts[b]) >= 2:
                nb[a].add(b); nb[b].add(a)
    return nb


def _surfaces():
    gp = D / "departements.geojson" if (D / "departements.geojson").exists() else HERE / "geo" / "departements.geojson"
    g = json.loads(gp.read_text(encoding="utf-8"))
    out = {}
    for f in g["features"]:
        geom = f["geometry"]
        polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
        tot = 0.0
        for poly in polys:
            for k, ring in enumerate(poly):
                lat0 = np.radians(np.mean([p[1] for p in ring]))
                x = np.radians([p[0] for p in ring]) * 6371 * np.cos(lat0)
                y = np.radians([p[1] for p in ring]) * 6371
                a_ = 0.5 * abs(np.dot(x, np.roll(y, 1)) - np.dot(y, np.roll(x, 1)))
                tot += a_ if k == 0 else -a_
        out[f["properties"]["code"]] = tot
    return out


def _moran(v: pd.Series, nb, perms=999, seed=0):
    codes = [c for c in v.index if c in nb and nb[c] & set(v.index)]
    x = v.loc[codes].values
    z = x - x.mean()
    W = np.array([[1.0 if b in nb[a] else 0.0 for b in codes] for a in codes])
    W = W / W.sum(axis=1, keepdims=True)
    I = len(z) / W.sum() * (z @ W @ z) / (z @ z)
    rng = np.random.default_rng(seed)
    sims = np.array([(lambda zz: len(zz) / W.sum() * (zz @ W @ zz) / (zz @ zz))(rng.permutation(z)) for _ in range(perms)])
    lag = W @ z
    sd = z / z.std()
    lisa = np.where((sd > 0) & (lag > 0), "HH", np.where((sd < 0) & (lag < 0), "BB", np.where(sd > 0, "HB", "BH")))
    loc = sd * (W @ sd)
    sig = []
    for i in range(len(z)):
        others = np.delete(sd, i)
        ws = W[i][np.arange(len(z)) != i]
        sims_i = np.array([sd[i] * (ws @ rng.permutation(others)) for _ in range(199)])
        sig.append(float((np.sum(np.abs(sims_i) >= abs(loc[i])) + 1) / 200))
    return r(I, 3), r((np.sum(sims >= I) + 1) / (perms + 1), 3), dict(zip(codes, lisa)), dict(zip(codes, sig))


@axe("G")
def axe_G():
    p = D / "deces_detail" / "deces_annee_departement_sexe_age.csv"
    has_dec = p.exists()
    pop = POPD.copy()
    pop["sexe"] = pop.sexe.astype(str)
    if has_dec:
        dec = pd.read_csv(p, sep=";", dtype={"dep": str, "sexe": str})
        dec = dec[~dec.dep.str.startswith("97")]
        dec["age5"] = dec.age5.astype(int)

    def smr(years):
        dd = dec[dec.annee.isin(years)].groupby(["dep", "sexe", "age5"]).n.sum()
        pp = pop[pop.an.isin(years)].groupby(["dep", "sexe", "age5"]).pop.sum()
        df = pd.concat([dd, pp], axis=1).fillna(0)
        rate = df.groupby(level=["sexe", "age5"]).sum().pipe(lambda q: q.n / q["pop"])
        df["att"] = df["pop"] * rate.reindex(df.index.droplevel(0)).values
        g = df.groupby(level="dep")[["n", "att"]].sum()
        return (100 * g.n / g.att).where(g.att >= SEUIL_EFFECTIF), g

    ind = pd.DataFrame(index=sorted(POPD.dep.unique()))
    pre = []
    if has_dec:
        yrs = sorted(dec.annee.unique())
        pre = [a for a in yrs if 2015 <= a <= 2019]
        ind["smr"], _ = smr(pre)
        ind["smr_cov"], _ = smr([a for a in yrs if a in (2020, 2021, 2022)])
    p75 = pop[pop.an == 2026].groupby("dep").apply(lambda q: 100 * q[q.age5 >= 75]["pop"].sum() / q["pop"].sum(), include_groups=False)
    ev75 = pop[pop.age5 >= 75].groupby(["an", "dep"])["pop"].sum().unstack()
    ind["p75"] = p75
    ind["ev75"] = 100 * (ev75.loc[2026] / ev75.loc[2016] - 1)
    ind["n85"] = pop[(pop.an == 2026) & (pop.age5 >= 85)].groupby("dep")["pop"].sum()
    ind["pop"] = pop[pop.an == 2025].groupby("dep")["pop"].sum()
    # surmortalité départementale pendant les chocs récents (jour × département)
    jd = D / "deces_detail" / "deces_jour_departement.csv"
    evs, masques = {}, {}
    if jd.exists():
        J = pd.read_csv(jd, sep=";", dtype={"dep": str}, parse_dates=["date"]).pivot_table(index="date", columns="dep", values="n", aggfunc="sum").fillna(0)
        J = J[[c for c in J.columns if not c.startswith("97")]].loc["2015-01-01":]  # jusqu'à la date consolidée de l'année en cours
        for key, lab, a, b in (("cov1", "Covid-19 1re vague", "2020-03-15", "2020-04-30"), ("c19", "Canicules 2019", "2019-06-24", "2019-07-31"),
                               ("c22", "Canicules 2022", "2022-07-10", "2022-08-20"), ("c23", "Canicule 2023", "2023-08-15", "2023-08-31"),
                               ("g17", "Grippe 2016-17", "2016-12-20", "2017-02-10"), ("c26", "Canicule de juin 2026", "2026-06-17", "2026-07-15")):
            a, b = pd.Timestamp(a), pd.Timestamp(b)
            if a < J.index.min() or b > J.index.max():
                continue
            obs = J.loc[a:b].sum()
            ref = []
            for yy in range(J.index.min().year, J.index.max().year + 1):
                if yy in (a.year, 2020, 2003) and key != "g17":
                    continue
                if yy == a.year:
                    continue
                try:
                    aa, bb = a.replace(year=yy), b.replace(year=yy + (b.year - a.year))
                except ValueError:
                    continue
                if aa >= J.index.min() and bb <= J.index.max():
                    ref.append(J.loc[aa:bb].sum())
            ref = pd.concat(ref, axis=1).median(axis=1)
            ind[key] = (100 * (obs / ref - 1)).where(ref >= SEUIL_EFFECTIF)   # G6
            masques[key] = int((ref < SEUIL_EFFECTIF).sum())
            evs[key] = lab
    # revenus
    rv = D / "insee_revenus_departement.csv"
    if rv.exists():
        R = pd.read_csv(rv, sep=";", dtype={"dep": str}).set_index("dep")
    if rv.exists() and len(R) > 50:
        ind["niv"] = R.niveau_vie_median
        ind["pauv"] = R.taux_pauvrete
        ind["dens"] = R.densite
    cp = D / "insee_comparateur_departement.csv"
    if cp.exists():
        Q = pd.read_csv(cp, sep=";", dtype={"dep": str, "ds": str, "mesure": str})
        Q["k"] = (Q.ds.fillna("") + "|" + Q.mesure.fillna("")).str.upper()
        W = Q.pivot_table(index="dep", columns="k", values="valeur", aggfunc="last")
        def col(*pats, excl=None):
            for pat in pats:
                for c in W.columns:
                    if re.search(pat, c) and not (excl and re.search(excl, c)) and W[c].notna().sum() > 80:
                        return W[c]
            return None
        niv = col(r"FILO.*\|MED", r"\|MED_?SL", r"\|MED\d*$", excl=r"AGE|DECL")
        pauv = col(r"FILO.*\|(PR_MD60|TP60|PAUV)", r"\|(PR_MD60|TP60)")
        chom = col(r"\|(TX_?CHOM|CHOM.*TX|TCHOM)")
        if niv is not None:
            ind["niv"] = niv
        if pauv is not None:
            ind["pauv"] = pauv
        if chom is not None:
            ind["chom"] = chom
    ind["dens"] = ind["pop"] / pd.Series(_surfaces())  # habitants / km² (surface des contours)
    # route & CatNat par département
    rg = D / "route_baac" / "route_graves_annee_departement.csv"
    if rg.exists():
        Rg = pd.read_csv(rg, sep=";", dtype={"dep": str})
        tu = Rg[(Rg.gravite == "tue") & (Rg.annee >= Rg.annee.max() - 4)].groupby("dep").n.sum() / 5
        ind["route"] = 1e5 * tu / ind["pop"]
    cn = _catnat()
    if cn is not None:
        c = cn[cn.an >= 2015]
        ind["catnat"] = c.groupby("dep").size()
        ind["seche"] = c[c.secheresse].groupby("dep").size()
        ind[["catnat", "seche"]] = ind[["catnat", "seche"]].fillna(0)
    tdp = D / "temperature_departements.csv"
    if tdp.exists():
        T = pd.read_csv(tdp, sep=";", dtype={"dep": str}, parse_dates=["date"])
        T = T[T.date.dt.month.isin([6, 7, 8])]
        T["an"] = T.date.dt.year
        mt = T.groupby(["dep", "an"]).tmoy.mean().unstack()
        ind["t22"] = mt[2022] - mt.drop(columns=[2022]).mean(axis=1) if 2022 in mt else np.nan
        ind["tete"] = mt.mean(axis=1)
    ind = ind[ind.index.isin(NOMS)]
    if has_dec:
        ind = ind[ind.smr > 0]
    cible = "smr" if has_dec else "p75"
    # régression : qu'est-ce qui explique la surmortalité structurelle (SMR) ?
    reg = None
    cand = [c for c in ("niv", "pauv", "chom", "dens", "p75", "tete") if c in ind and ind[c].notna().sum() > 60]
    if cand and has_dec:
        Xr = ind[cand].copy()
        if "dens" in Xr:
            Xr["dens"] = np.log(Xr.dens)
        ok = Xr.notna().all(axis=1) & ind.smr.notna()
        Zx = (Xr[ok] - Xr[ok].mean()) / Xr[ok].std()
        m = sm.OLS(ind.smr[ok], sm.add_constant(Zx)).fit(cov_type="HC1")
        lab = {"niv": "Niveau de vie médian", "pauv": "Taux de pauvreté", "dens": "Densité (log)", "p75": "Part des 75 ans et plus",
               "tete": "Température estivale moyenne", "chom": "Taux de chômage"}
        reg = dict(r2=r(m.rsquared, 2), n=int(ok.sum()),
                   coef=[dict(v=lab[c], b=r(m.params[c], 2), lo=r(m.conf_int().loc[c, 0], 2), hi=r(m.conf_int().loc[c, 1], 2),
                              p=r(m.pvalues[c], 3)) for c in cand])
    nb = _adjacence(D / "departements.geojson" if (D / "departements.geojson").exists() else HERE / "geo" / "departements.geojson")
    I, pI, lisa, lsig = _moran(ind[cible].dropna(), nb)
    out = dict(
        ind={c: {k: r(v, 2) for k, v in ind[c].items() if pd.notna(v)} for c in ind.columns},
        noms={k: NOMS[k] for k in ind.index}, evs=evs, reg=reg, moran=dict(I=I, p=pI, var=cible), smr=has_dec,
        seuil_effectif=SEUIL_EFFECTIF, masques=masques,
        lisa={k: (v if lsig[k] < 0.05 else "ns") for k, v in lisa.items()},
        k=dict(smr_max=r(ind[cible].max(), 1), smr_min=r(ind[cible].min(), 1), dep_max=NOMS.get(ind[cible].idxmax()),
               dep_min=NOMS.get(ind[cible].idxmin()), annees=f"{min(pre)}-{max(pre)}" if pre else None),
    )
    if has_dec:
        cor = {}
        for c in ("niv", "pauv", "dens", "p75", "tete", "route"):
            if c in ind and ind[c].notna().sum() > 60:
                x = np.log(ind[c]) if c == "dens" else ind[c]
                ok_ = x.notna() & ind.smr.notna()
                rho, pv = stats.spearmanr(x[ok_], ind.smr[ok_])
                cor[c] = dict(rho=r(rho, 2), p=r(pv, 4))
        # gradient nord-sud : latitude du centre de chaque département (moyenne des sommets de son contour)
        gj = D / "departements.geojson" if (D / "departements.geojson").exists() else HERE / "geo" / "departements.geojson"
        lat = {}
        for f in json.loads(Path(gj).read_text(encoding="utf-8"))["features"]:
            g_ = f["geometry"]
            polys = g_["coordinates"] if g_["type"] == "MultiPolygon" else [g_["coordinates"]]
            pts = [pt for poly in polys for pt in poly[0]]
            lat[f["properties"]["code"]] = float(np.mean([pt[1] for pt in pts]))
        la = pd.Series(lat).reindex(ind.index)
        ok_ = la.notna() & ind.smr.notna()
        rho, pv = stats.spearmanr(la[ok_], ind.smr[ok_])
        cor["lat"] = dict(rho=r(rho, 2), p=r(pv, 4))
        nord = ind.smr[ok_][la[ok_] >= la[ok_].median()].mean()
        sud = ind.smr[ok_][la[ok_] < la[ok_].median()].mean()
        out["nord_sud"] = dict(rho=r(rho, 2), p=r(pv, 4), smr_nord=r(nord, 1), smr_sud=r(sud, 1), n=int(ok_.sum()))
        ind["lat"] = la
        out["ind"]["lat"] = {k: r(v, 2) for k, v in la.items() if pd.notna(v)}
        out["cor"] = cor
    if "niv" in ind and has_dec and ind.niv.notna().sum() > 40:
        q = pd.qcut(ind.niv, 4, labels=False)
        out["quartiles"] = {str(int(k)): r(v, 1) for k, v in ind.smr.groupby(q).mean().items()}
    return out


def _catnat():
    d = D / "catnat_gaspar"
    if not d.exists():
        return None
    ps = list(d.glob("*catnat*.csv")) or list(d.glob("*.csv"))
    if not ps:
        return None
    raw = ps[0].read_bytes()
    txt = raw.decode("utf-8", "ignore") if raw[:3] == b"\xef\xbb\xbf" or b"\xc3" in raw[:5000] else raw.decode("latin-1")
    sep = max((";", ",", "\t"), key=txt[:2000].splitlines()[0].count)
    c = pd.read_csv(pd.io.common.StringIO(txt), sep=sep, dtype=str)
    c.columns = [x.strip().lower() for x in c.columns]
    com = next(x for x in c.columns if "commune" in x and "cod" in x)
    risk = next(x for x in c.columns if "lib_risque" in x or ("risque" in x and "lib" in x))
    deb = next(x for x in c.columns if "dat_deb" in x or "debut" in x)
    c["dep"] = np.where(c[com].str.startswith("97"), c[com].str[:3], c[com].str[:2])
    c["an"] = pd.to_datetime(c[deb], errors="coerce", dayfirst=not c[deb].str.match(r"\d{4}-").all()).dt.year
    c["secheresse"] = c[risk].str.lower().str.contains("sécheresse|secheresse|réhydratation|rehydratation", regex=True)
    c["inond"] = c[risk].str.lower().str.contains("inond", regex=True)
    if "num_risque_jo" in c:
        c["secheresse"] |= c.num_risque_jo.eq("SEC")
        c["inond"] |= c.num_risque_jo.isin(["ICB", "IRN"])
    return c.dropna(subset=["an"]).assign(an=lambda q: q.an.astype(int))


# =================================================================== I. Réglementation et coût
@axe("I")
def axe_I():
    SII = REF["choc_cat_vie"]
    ann = pd.DataFrame({"ex": DD.exces.groupby(DD.index.year).sum()})
    ann["pt"] = 100 * ann.ex / ann.index.map(POP)
    sm_ = DD[(DD.index.month >= 6) & (DD.index.month <= 9)]
    ann["ete"] = sm_.exces.groupby(sm_.index.year).sum()
    top = EP.sort_values("pt", ascending=False).head(12)
    pop25 = float(POP[2025])
    cum = float(ann.loc[2020:2022, "ex"].sum())
    # modèle collectif fréquence (Poisson) × sévérité (GPD), sévérité en décès / 100 000
    # calibrage sur les années officielles complètes (l'année en cours, provisoire, n'entre pas dans le modèle)
    sev = 1000 * EP[EP.debut <= Y_OFF_FIN].pt.values  # pt (%) -> pour 100 000
    u_q = np.quantile(sev, 0.5)
    sev_u = sev[sev >= u_q]
    cr = CollectiveRisk().fit(sev_u, n_years=(Y_OFF_FIN - Y.index[0]).days / 365.25)
    sim = cr.simulate_annual(200_000)
    var995 = float(np.quantile(sim, 0.995))
    boot = cr.bootstrap_var(sev_u, n_boot=150)
    hist, edges = np.histogram(sim, bins=60, range=(0, max(np.quantile(sim, 0.999), 160)))
    out = dict(
        seuil=SII, pop25=round(pop25), deces_choc=round(SII / 100 * pop25),
        top=[dict(lab=q.libelle, typ=q.typ, pt=r(q.pt, 4), ex=round(q.exces)) for q in top.itertuples()],
        # v4 : le choc SII (art. 143) porte sur 12 mois ; le Covid est comparé année par année. Un choc qui dure
        # relève du sous-module mortalité (art. 137 : +15 % permanent), pas du choc catastrophe.
        cum=dict(pt=r(100 * cum / POP[2021], 3), ex=round(cum),
                 annees=[dict(an=a, pt=r(float(ann.loc[a, "pt"]), 3), ex=round(float(ann.loc[a, "ex"]))) for a in (2020, 2021, 2022)],
                 pt_max_an=r(float(ann.loc[2020:2022, "pt"].max()), 3)),
        ann=dict(an=ann.index.tolist(), pt=L(ann.pt, 4)),
        gpd=dict(xi=r(cr.xi, 3), sigma=r(cr.sigma, 2), u=r(cr.u, 2), lam=r(cr.lam, 2), var995=r(var995, 1),
                 var_lo=r(np.quantile(boot, 0.05), 1), var_hi=r(np.quantile(boot, 0.95), 1),
                 rp_sii=r(cr.return_period_single(150), 0), rp_2003=r(cr.return_period_single(1000 * C03.pt), 0),
                 hist=dict(x=L((edges[:-1] + edges[1:]) / 2, 1), y=(hist / hist.sum()).round(5).tolist())),
        c03=dict(ex=round(C03.exces), pct=r(C03.exces_pct), duree=int(C03.duree), pt=r(C03.pt, 4)),
    )
    out["gpd"]["niv_ic"] = 90   # intervalle bootstrap : quantiles 5 % et 95 %
    out["gpd"]["p_sii_ic"] = r(100 * float(np.mean(boot >= 1000 * SII)), 0)   # part des VaR bootstrap au-dessus du choc SII
    # Sensibilité au seuil de la loi de Pareto généralisée (quantile des sévérités retenues)
    sens = []
    for q_ in (0.4, 0.5, 0.6, 0.7):
        su = sev[sev >= np.quantile(sev, q_)]
        c_ = CollectiveRisk().fit(su, n_years=(Y_OFF_FIN - Y.index[0]).days / 365.25)
        sens.append(dict(q=int(100 * q_), n=int(len(su)), xi=r(c_.xi, 2), var995=r(float(np.quantile(c_.simulate_annual(100_000), 0.995)), 0)))
    out["gpd"]["sens"] = sens
    # Grippe espagnole de 1918 (hors de la période quotidienne) : excès annuel relatif, rejoué sur la mortalité de 2025.
    # Référence : moyenne de 1911-1913 et 1920-1921 (hors guerre et hors vagues de la pandémie). Les décès de 1918
    # incluent une part de décès de guerre : c'est un majorant.
    ref18 = float(LONG.loc[[1911, 1912, 1913, 1920, 1921]].mean())
    ex18 = float(LONG.loc[1918]) - ref18
    rel18 = ex18 / ref18
    d25 = float(LONG.loc[AN_COMPLET])
    out["g1918"] = dict(deces=int(LONG.loc[1918]), ref=round(ref18), ex=round(ex18), rel=r(100 * rel18, 1),
                        rejoue=round(rel18 * d25), pt=r(100 * rel18 * d25 / POP[AN_COMPLET], 3), an_ref=AN_COMPLET)
    # Covid-19 face au choc de mortalité (+15 % permanent des taux, art. 137) : équivalent annuel en points de taux
    choc15 = REF["choc_mortalite"] / 100
    out["mort15"] = dict(pct=REF["choc_mortalite"],
                         pt={a: r(100 * choc15 * float(LONG.loc[a]) / POP[a], 3) for a in (2020, 2021, 2022)})
    # ORSA « 2003 en 2026 »
    p85 = POPD[POPD.age5 >= 85].groupby("an")["pop"].sum()
    att_y = DD.attendu.groupby(DD.index.year).sum()
    ete_fact = float(BASE.seasonal_profile(2025).loc[213:233].mean())
    att26 = float(att_y.loc[2025] / 365 * C03.duree * ete_fact)   # décès attendus sur 21 jours d'août 2026
    s1 = att26 * C03.exces_pct / 100                                # même intensité relative qu'en 2003
    amplif = float((p85[2026] / p85[2003]) / (att_y.loc[2025] / att_y.loc[2003]))  # les 85+ croissent plus vite que les décès
    s2 = s1 * amplif
    ht = RES.get("H", {}).get("temp", {})
    reduc = ht.get("reduc") if ht.get("p", 1) < 0.05 and 0 < (ht.get("reduc") or -1) < 95 else None
    s3 = s2 * (1 - (reduc if reduc is not None else 30) / 100)
    out["orsa"] = dict(att=round(att26), s1=round(s1), s2=round(s2), s3=round(s3), vieil=r(amplif, 2), p85=r(p85[2026] / p85[2003], 2),
                       reduc=reduc, reduc_src="modèle H (température)" if reduc else "hypothèse 30 %",
                       pt2=r(100 * s2 / POP[2026], 4))
    # Corrélation vie / non-vie : CatNat sécheresse vs surmortalité estivale
    cn = _catnat()
    if cn is not None:
        g = cn.groupby("an").agg(n=("dep", "size"), seche=("secheresse", "sum"), inond=("inond", "sum"))
        g = g.loc[1982:AN_CATNAT_FIN]
        both = pd.concat([g, ann.ete], axis=1).dropna()
        rho, pr = stats.spearmanr(both.seche, both.ete)
        rho_i, pr_i = stats.spearmanr(both.inond, both.ete)
        out["catnat"] = dict(an=both.index.astype(int).tolist(), seche=both.seche.astype(int).tolist(), inond=both.inond.astype(int).tolist(),
                             ete=both.ete.round().astype(int).tolist(), rho=r(rho, 2), p=r(pr, 3), rho_i=r(rho_i, 2), p_i=r(pr_i, 3),
                             n=int(len(cn)), dep=cn[cn.an >= 2015].groupby("dep").size().to_dict())
    # Dépenses de santé et coût sociétal
    sp = D / "sante_depenses_eurostat.json"
    VVS, VAV = REF["valeur_vie"], REF["valeur_annee_vie"]  # Quinet (2013), valeurs 2010
    if sp.exists():
        S = json.loads(sp.read_text(encoding="utf-8"))
        an = sorted(S["MIO_EUR"], key=int)
        last = an[-1]
        out["sante"] = dict(an=[int(a) for a in an], mio=[r(S["MIO_EUR"][a], 0) for a in an],
                            hab=[r(S.get("EUR_HAB", {}).get(a), 0) for a in an], pib=[r(S.get("PC_GDP", {}).get(a), 2) for a in an],
                            last=int(last), last_mio=r(S["MIO_EUR"][last], 0))
        if "fonctions" in S:
            keep = {k: v for k, v in S["fonctions"].items() if k in ("HC1", "HC2", "HC3", "HC4", "HC5", "HC6", "HC7")}
            out["sante"]["fonctions"] = {v["label"]: r(v["v"].get(last), 0) for v in keep.values() if v["v"].get(last)}
    out["cout"] = dict(vvs=VVS, vav=VAV, c03=r(C03.exces * VVS / 1e9, 1), cov=r(cum * VVS / 1e9, 1),
                       c03_vav=r(C03.exces * 3 * VAV / 1e9, 2))
    return out


# =================================================================== J. Route et assurance automobile
@axe("J")
def axe_J():
    p = need(D / "route_baac" / "route_tues_jour_departement.csv", "base accidents BAAC agrégée")
    R = pd.read_csv(p, sep=";", dtype={"dep": str}, parse_dates=["date"])
    nat = R.groupby("date").tues.sum().asfreq("D", fill_value=0)
    an = nat.groupby(nat.index.year).sum()
    mth = nat.resample("MS").sum()
    dfm = pd.DataFrame({"y": mth.values, "t": (mth.index.year - 2005) + mth.index.month / 12, "m": mth.index.month.astype(str),
                        "conf": ((mth.index >= "2020-03-01") & (mth.index <= "2020-05-01")).astype(float),
                        "conf2": ((mth.index >= "2020-11-01") & (mth.index <= "2020-12-01")).astype(float)}, index=mth.index)
    dfm["jours"] = mth.index.days_in_month
    g = sm.GLM.from_formula("y ~ t + C(m) + conf + conf2", dfm, family=sm.families.Poisson(), offset=np.log(dfm.jours)).fit(scale="X2")
    mo = np.r_[0, [g.params.get(f"C(m)[T.{k}]", 0) for k in range(2, 13)]]
    road_season = np.exp(mo - mo.mean())
    t80 = T80[(T80.MOIS2 != "AN")].copy()
    t80["an"], t80["m"], t80["v"] = t80.ANNEE_1946_2025.astype(int), t80.MOIS2.astype(int), t80.DECMJOUR.astype(float)
    tm = t80[t80.an >= 2005].groupby("m").v.mean()
    out = dict(an=an.index.tolist(), v=an.astype(int).tolist(), saison=L(road_season, 3), saison_tot=L(tm / tm.mean(), 3),
               baisse=r(100 * (an.iloc[-1] / an.iloc[0] - 1), 0), tend=r(100 * (np.exp(g.params["t"]) - 1), 2),
               conf=r(100 * (np.exp(g.params["conf"]) - 1), 0), conf_p=r(g.pvalues["conf"], 4),
               dow=L(nat.groupby(nat.index.dayofweek).mean() / nat.mean(), 3), last=int(an.index[-1]), n_last=int(an.iloc[-1]))
    pa = D / "route_baac" / "route_tues_annee_age_categorie.csv"
    if pa.exists():
        A = pd.read_csv(pa, sep=";")
        A = A[A.annee >= A.annee.max() - 4]
        out["age"] = A.groupby("age").tues.sum().reindex(["0-17", "18-24", "25-44", "45-64", "65-74", "75+"]).fillna(0).astype(int).to_dict()
        out["cat"] = A.groupby("categorie").tues.sum().astype(int).to_dict()
    # chaleur et route
    if TEMP is not None:
        t = TEMP.reindex(nat.index)
        ete = nat.index.month.isin([6, 7, 8])
        out["chaud"] = r(100 * (nat[ete & (t > t[ete].quantile(0.9))].mean() / nat[ete].mean() - 1), 1)
    out["comparaison"] = dict(route_an=int(an.iloc[-5:].mean()), c03=round(C03.exces), grippe_moy=round(EP[EP.typ == "hiver"].groupby(EP.debut.dt.year).exces.sum().mean()))
    return out


# =================================================================== S. Santé : dépense et coût sociétal des chocs
@axe("S")
def axe_S():
    S = json.loads(need(D / "sante_depenses_eurostat.json", "dépenses de santé Eurostat").read_text(encoding="utf-8"))
    tot = pd.Series({int(k): v for k, v in S["MIO_EUR"].items()}).sort_index() / 1000  # Md€
    hab = pd.Series({int(k): v for k, v in S.get("EUR_HAB", {}).items()}).sort_index()
    pib = pd.Series({int(k): v for k, v in S.get("PC_GDP", {}).items()}).sort_index()
    F = {c: pd.Series({int(a): v for a, v in d["v"].items()}).sort_index() / 1000 for c, d in S.get("fonctions", {}).items()}
    lab = {c: d["label"] for c, d in S.get("fonctions", {}).items()}
    last = int(tot.index.max())
    # 1) surcoût du choc Covid : écart à la tendance log-linéaire 2006-2019 (même logique « référence + excès » que pour les décès)
    ref = tot.loc[:2019]
    cf = np.polyfit(ref.index, np.log(ref.values), 1)
    trend = pd.Series(np.exp(np.polyval(cf, tot.index)), index=tot.index)
    exc = tot - trend
    exc_cov = float(exc.loc[2020:2022].sum())
    cagr = 100 * (np.exp(cf[0]) - 1)
    deaths_cov = float(DD.exces.loc["2020-01-01":"2022-12-31"].sum())
    # 2) structure par fonction (dernière année)
    main = ["HC1", "HC2", "HC3", "HCR1", "HC4", "HC5", "HC6", "HC7"]
    struct = {lab[c]: r(F[c].get(last), 1) for c in main if c in F and F[c].get(last)}
    # 3) prévention : la signature budgétaire d'une épidémie (vaccination, surveillance, dépistage)
    prev = {}
    for c in ("HC62", "HC63", "HC64", "HC65", "HC61", "HC66"):
        if c in F:
            prev[lab[c]] = dict(an=F[c].index.tolist(), v=L(F[c].values, 2))
    # 4) longue durée et grand âge
    ltc = None
    if "HC3" in F:
        l = F["HC3"] + F.get("HCR1", 0)
        p85 = POPD[POPD.age5 >= 85].groupby("an")["pop"].sum()
        yrs = [a for a in l.index if a in p85.index]
        per85 = l.loc[yrs] * 1e9 / p85.loc[yrs]
        el = np.polyfit(np.log(p85.loc[yrs].values), np.log(l.loc[yrs].values), 1)[0]
        ltc = dict(an=yrs, md=L(l.loc[yrs].values, 1), p85=L(p85.loc[yrs].values / 1e6, 3),
                   idx_ltc=L(100 * l.loc[yrs] / l.loc[yrs[0]], 1), idx_85=L(100 * p85.loc[yrs] / p85.loc[yrs[0]], 1),
                   idx_tot=L(100 * tot.loc[yrs] / tot.loc[yrs[0]], 1), per85=r(per85.iloc[-1], 0), elast=r(el, 2),
                   part=r(100 * l.loc[last] / tot.loc[last], 1) if last in l.index else None)
    # 5) contribution de chaque fonction à la hausse 2006 -> dernière année
    first = int(tot.index.min())
    contrib = {lab[c]: r(F[c].get(last, 0) - F[c].get(first, 0), 1) for c in main if c in F}
    # 6) coût sociétal en valeur statistique de la vie, rapporté à la dépense annuelle
    VVS, VAV = REF["valeur_vie"], REF["valeur_annee_vie"]
    c03 = C03.exces * VVS / 1e9
    ccov = deaths_cov * VVS / 1e9
    return dict(
        an=tot.index.tolist(), tot=L(tot.values, 1), trend=L(trend.values, 1), exc=L(exc.values, 1),
        hab=dict(an=hab.index.tolist(), v=L(hab.values, 0)), pib=dict(an=pib.index.tolist(), v=L(pib.values, 2)),
        struct=struct, prev=prev, ltc=ltc, contrib=contrib, last=last, first=first,
        k=dict(tot=r(tot.loc[last], 0), hab=r(hab.iloc[-1], 0), hab_an=int(hab.index[-1]), pib=r(pib.loc[last], 1),
               pib19=r(pib.get(2019), 2), pib21=r(pib.get(2021), 2), cagr=r(cagr, 1), exc_cov=r(exc_cov, 1),
               exc21=r(exc.get(2021), 1), deaths_cov=round(deaths_cov), par_deces=r(exc_cov * 1e9 / deaths_cov / 1e3, 0),
               c03=r(c03, 1), ccov=r(ccov, 0), pct03=r(100 * c03 / tot.loc[last], 1),
               pctcov=r(100 * ccov / tot.loc[2020:2022].sum(), 0), vvs=VVS, vav=VAV,
               prev19=r(F["HC6"].get(2019), 1) if "HC6" in F else None, prev21=r(F["HC6"].get(2021), 1) if "HC6" in F else None),
    )


# =================================================================== R. Niveau de vie, pauvreté et mortalité
@axe("R")
def axe_R():
    G = RES.get("G", {})
    if not G.get("dispo") or "niv" not in G.get("ind", {}):
        raise FileNotFoundError("niveau de vie / pauvreté (Insee Filosofi) absents")
    ind = pd.DataFrame({k: pd.Series(v) for k, v in G["ind"].items()})
    ind = ind[ind.niv.notna()]
    ind["q"] = pd.qcut(ind.niv, 5, labels=[1, 2, 3, 4, 5]).astype(int)  # 1 = 20 % des départements les plus modestes
    evs = {k: v for k, v in G.get("evs", {}).items() if k in ind}
    mesures = [("smr", "Mortalité à âge égal (SMR 2015-2019)"), ("smr_cov", "SMR pendant le Covid (2020-2022)")] + [(k, f"Excès : {v}") for k, v in evs.items()]
    quint = {}
    for k, lab in mesures:
        if k in ind:
            g = ind.groupby("q")[k]
            quint[k] = dict(lab=lab, m=L(g.mean().values, 1), se=L((g.std() / np.sqrt(g.count())).values, 1))
    cor = {}
    for k, lab in mesures:
        if k not in ind:
            continue
        row = {}
        for x in ("niv", "pauv"):
            ok_ = ind[[k, x]].dropna()
            rho, pv = stats.spearmanr(ok_[x], ok_[k])
            row[x] = dict(rho=r(rho, 2), p=r(pv, 3))
        cor[k] = dict(lab=lab, **row)
    # régression : la pauvreté reste-t-elle liée à la surmortalité une fois la densité, l'âge et le climat pris en compte ?
    regs = {}
    for k in ("smr", "cov1", "c22"):
        if k not in ind:
            continue
        X = ind[["pauv", "dens", "p75", "tete"]].copy()
        X["dens"] = np.log(X.dens)
        ok_ = X.notna().all(axis=1) & ind[k].notna()
        Z = (X[ok_] - X[ok_].mean()) / X[ok_].std()
        m = sm.OLS(ind.loc[ok_, k], sm.add_constant(Z)).fit(cov_type="HC1")
        regs[k] = dict(b=r(m.params["pauv"], 2), lo=r(m.conf_int().loc["pauv", 0], 2), hi=r(m.conf_int().loc["pauv", 1], 2), p=r(m.pvalues["pauv"], 3), r2=r(m.rsquared, 2))
    lim = ind.groupby("q").niv.agg(["min", "max"])
    return dict(quint=quint, cor=cor, regs=regs, bornes=[[r(a, 0), r(b, 0)] for a, b in lim.values],
                pts=dict(dep=ind.index.tolist(), niv=L(ind.niv, 0), pauv=L(ind.pauv, 1), smr=L(ind.smr, 1),
                         cov1=L(ind.get("cov1", pd.Series(index=ind.index, dtype=float)), 1), noms=[G["noms"].get(d, d) for d in ind.index]),
                ecart=r(quint["smr"]["m"][0] - quint["smr"]["m"][4], 1) if "smr" in quint else None,
                ecart_cov=r(quint["smr_cov"]["m"][0] - quint["smr_cov"]["m"][4], 1) if "smr_cov" in quint else None)


# =================================================================== N. CatNat : la non-vie face aux mêmes chocs climatiques
@axe("N")
def axe_N():
    cn = _catnat()
    if cn is None:
        raise FileNotFoundError("arrêtés CatNat (GASPAR) absents")
    cn = cn[(cn.an >= 1982) & (cn.an <= int(Y.index.max().year))]
    def fam(row):
        if row.secheresse:
            return "Sécheresse"
        if row.inond:
            return "Inondation"
        lab = str(row.get("num_risque_jo", "")) + " " + str(row.iloc[0])
        return "Autre"
    rk = next(x for x in cn.columns if "lib_risque" in x or ("risque" in x and "lib" in x))
    cn["fam"] = np.where(cn.secheresse, "Sécheresse", np.where(cn.inond, "Inondation",
                 np.where(cn[rk].str.contains("Mouvement|Glissement|Effondrement|Eboulement|Éboulement", case=False, regex=True), "Mouvement de terrain",
                 np.where(cn[rk].str.contains("Tempête|Vent|Cyclon|Grêle|Neige", case=False, regex=True), "Tempête, grêle, neige", "Autre"))))
    par_an = cn.groupby(["an", "fam"]).size().unstack(fill_value=0)
    fams = ["Sécheresse", "Inondation", "Mouvement de terrain", "Tempête, grêle, neige", "Autre"]
    par_an = par_an.reindex(columns=[f for f in fams if f in par_an.columns])
    # sécheresse et chaleur (température estivale nationale)
    sec = par_an.get("Sécheresse", pd.Series(dtype=float))
    out = dict(an=par_an.index.tolist(), fam={f: par_an[f].astype(int).tolist() for f in par_an.columns}, n=int(len(cn)),
               top_an={f: int(par_an[f].idxmax()) for f in par_an.columns}, part_sec=r(100 * sec.sum() / len(cn), 0))
    sm_ = DD[(DD.index.month >= 6) & (DD.index.month <= 9)]
    ete = sm_.exces.groupby(sm_.index.year).sum()
    both = pd.DataFrame({"sec": sec, "ete": ete}).dropna().loc[:AN_CATNAT_FIN]
    rho_m, p_m = stats.spearmanr(both.sec, both.ete)
    out["mort"] = dict(rho=r(rho_m, 2), p=r(p_m, 3), n=int(len(both)), debut=int(both.index.min()), fin=int(both.index.max()))
    if TEMP is not None:
        t = TEMP[TEMP.index.month.isin([6, 7, 8])]
        tete = t.groupby(t.index.year).mean()
        bt = pd.DataFrame({"sec": sec, "t": tete, "ete": ete}).dropna().loc[:AN_CATNAT_FIN]
        rho_t, p_t = stats.spearmanr(bt.sec, bt.t)
        rho_tm, p_tm = stats.spearmanr(bt.t, bt.ete)
        out["temp"] = dict(an=bt.index.astype(int).tolist(), sec=bt.sec.astype(int).tolist(), t=L(bt.t, 2), ete=bt.ete.round().astype(int).tolist(),
                           rho=r(rho_t, 2), p=r(p_t, 4), rho_tm=r(rho_tm, 2), p_tm=r(p_tm, 3))
    # par département : sécheresse 2015-2025 et surmortalité des canicules
    G = RES.get("G", {})
    if G.get("dispo"):
        ind = pd.DataFrame({k: pd.Series(v) for k, v in G["ind"].items()})
        sd = cn[(cn.an >= 2015) & cn.secheresse].groupby("dep").size()
        sd22 = cn[(cn.an == 2022) & cn.secheresse].groupby("dep").size()
        dep = {}
        for k in ("c19", "c22", "c23"):
            if k in ind:
                x = (sd22 if k == "c22" else sd).reindex(ind.index).fillna(0)
                rho, pv = stats.spearmanr(x, ind[k], nan_policy="omit")
                dep[k] = dict(lab=G["evs"].get(k, k), rho=r(rho, 2), p=r(pv, 3))
        out["dep"] = dep
        if "c22" in ind:
            x = sd22.reindex(ind.index).fillna(0)
            out["pts22"] = dict(x=x.astype(int).tolist(), y=L(ind.c22, 1), noms=[G["noms"].get(d, d) for d in ind.index])
    return out


# =================================================================== V. Veille : l'année en cours, jusqu'à la dernière date publiée
# Les décès arrivent avec retard : les derniers jours du fichier ne sont pas complets. On les montre « à consolider »
# (pointillé) et on les exclut des cumuls.
@axe("V")
def axe_V():
    p = D / "deces_jour_recents.csv"
    if not p.exists():
        return dict(dispo=False)
    R = pd.read_csv(p, sep=";", parse_dates=["date"]).set_index("date").n.astype(float)
    if R.empty:
        return dict(dispo=False)
    att0 = DD.attendu
    # attendu : celui du modèle tant que la série le couvre ; au-delà, la référence d'il y a 52 semaines (même jour de la
    # semaine), corrigée de l'évolution de la tendance d'une année sur l'autre
    fin = AN_COMPLET
    g = CROISSANCE_REF
    ref_off = att0.loc[:Y_OFF_FIN]
    prolong = lambda d: att0.get(d) if d in att0.index else ref_off.get(d - pd.Timedelta(days=364), np.nan) * g
    att = pd.Series([prolong(d) for d in R.index], index=R.index)
    dernier = R.index.max()
    conso = dernier - pd.Timedelta(days=DELAI_CONSOLIDATION)
    ok = R.index <= conso
    # même période l'année précédente (observé, données officielles)
    prec = Y.loc[f"{fin}-01-01":(conso - pd.DateOffset(years=1)).strftime("%Y-%m-%d")].sum()
    ex = float((R[ok] - att[ok]).sum())
    sem = pd.DataFrame({"obs": R, "att": att}).resample("W-MON", label="left", closed="left").sum(min_count=7)
    sem_conso = sem.index + pd.Timedelta(days=6) <= conso
    # semaines de la dernière année officielle, pour le contexte de la courbe
    ctx = DD[["obs", "attendu"]].loc[f"{fin}-01-01":].resample("W-MON", label="left", closed="left").sum(min_count=7).dropna()
    reste = pd.date_range(conso + pd.Timedelta(days=1), f"{dernier.year}-12-31")
    att_reste = float(sum(ref_off.get(d - pd.Timedelta(days=364), ref_off.get(d - pd.Timedelta(days=371), np.nan)) * g for d in reste))
    mois = pd.DataFrame({"obs": R[ok], "att": att[ok]}).resample("MS").sum()
    jours_mois = pd.Series(1, index=R[ok].index).resample("MS").sum()
    mois = mois[jours_mois >= 28]
    return dict(
        dispo=True, an=int(dernier.year), dernier=str(dernier.date()), conso=str(conso.date()), delai=DELAI_CONSOLIDATION,
        croissance=r(100 * (g - 1), 2), deces=int(R[ok].sum()), att=round(float(att[ok].sum())), exces=round(ex),
        pct=r(100 * ex / float(att[ok].sum()), 1), prec=int(prec), var_prec=r(100 * (R[ok].sum() / prec - 1), 1),
        jour_moy=round(float(R[ok].mean())), reste=round(att_reste),
        t100k=r(1e5 * float(R[ok].sum()) / float(POP[dernier.year]), 0), ex100k=r(1e5 * ex / float(POP[dernier.year]), 1), estime=round(float(R[ok].sum()) + att_reste),
        jours_reste=int(len(reste)),
        sem=dict(t=[str(x.date()) for x in sem.index], obs=L(sem.obs, 0), att=L(sem.att, 0), conso=[bool(x) for x in sem_conso]),
        ctx=dict(t=[str(x.date()) for x in ctx.index], obs=L(ctx.obs, 0), att=L(ctx.attendu, 0)),
        mois=dict(m=[str(x.date())[:7] for x in mois.index], obs=L(mois.obs, 0), att=L(mois.att, 0),
                  pct=L(100 * (mois.obs / mois.att - 1), 1)),
        ete=_ete_en_cours(int(dernier.year)),
    )


def _ete_en_cours(an):
    """Focus sur la vague de chaleur de l'été en cours : épisode, rang des étés, départements, âges, estimation officielle."""
    ch = EP[(EP.typ == "chaleur") & (EP.pic.dt.year == an)]
    if ch.empty:
        return None
    q = ch.sort_values("exces").iloc[-1]
    F, G, Dm = RES.get("F", {}), RES.get("G", {}), RES.get("D", {})
    etes = sorted(zip(F.get("ete", []), F.get("an", [])), reverse=True)
    rang = next((i + 1 for i, (_, a) in enumerate(etes) if a == an), None)
    ev = next((k for k, v in G.get("evs", {}).items() if v == q.libelle), None)
    deps = sorted(G.get("ind", {}).get(ev, {}).items(), key=lambda kv: -kv[1])[:5] if ev else []
    ag = Dm.get("ages", {}).get("ev", {}).get(q.libelle, {})
    chocs = EP.sort_values("exces", ascending=False).reset_index(drop=True)
    ete_v = float(dict((a, v) for v, a in etes).get(an, 0))
    return dict(lab=q.libelle, debut=str(q.debut.date()), fin=str(q.fin.date()), duree=int(q.duree), exces=round(q.exces), t100k=r(q.t100k, 1),
                pic=r(q.pic_pct), picd=str(q.pic.date()), rang_choc=int(chocs.index[chocs.libelle == q.libelle][0]) + 1, n_chocs=len(chocs),
                rang_pic=int((EP.pic_pct > q.pic_pct).sum()) + 1,
                ete=dict(an=an, v=round(dict((a, v) for v, a in etes).get(an, 0)), rang=rang,
                         devant=[dict(an=a, v=round(v)) for v, a in etes[:3]]),
                deps=[dict(dep=k, nom=NOMS.get(k, k), v=r(v, 0)) for k, v in deps], ages=ag,
                spf=REF.get("spf_canicule_2026"), majeur=bool(q.t100k >= SEUIL_MAJEUR_100K), seuil_majeur=SEUIL_MAJEUR_100K,
                # reste de l'été (juin-septembre hors épisode) : négatif, une partie des décès n'a été qu'avancée
                reste=round(ete_v - q.exces), ete_complet=bool(DD.index.max() >= pd.Timestamp(f"{an}-09-30")),
                compens=r(100 * (q.exces - ete_v) / q.exces, 0) if ete_v < q.exces else 0)


# =================================================================== Q. Validation : la référence prévoit-elle une année qu'elle n'a pas vue ?
@axe("Q")
def axe_Q():
    """Surveillance rejouée : pour chaque année A, la référence est ajustée sur 1968..A-1 puis prolongée sur A exactement
    comme pour l'année en cours (même jour 52 semaines plus tôt × croissance de la tendance). On compare à l'observé."""
    rows, cov_in, cov_n = [], 0, 0
    hors_choc = pd.Series(True, index=Y.loc[:Y_OFF_FIN].index)
    for q_ in EP.itertuples():
        hors_choc.loc[q_.debut:q_.fin] = False
    for A in (2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2024, 2025):
        b = Baseline(df_trend=10, n_harm=3, df_mod=5)
        d = b.fit(Y.loc[:f"{A - 1}-12-31"])
        g = float(d.tendance.iloc[-1] / d.tendance.iloc[-365])
        idx = Y.loc[f"{A}-01-01":f"{A}-12-31"].index
        mu = pd.Series([d.attendu.get(x - pd.Timedelta(days=364), np.nan) for x in idx], index=idx) * g
        mu = mu.fillna(mu.mean())
        obs = Y.loc[idx]
        hc = hors_choc.reindex(idx).fillna(True)
        rows.append(dict(an=A, obs=int(obs.sum()), att=round(float(mu.sum())), err=r(100 * (obs.sum() / mu.sum() - 1), 1),
                         err_hc=r(100 * (obs[hc].sum() / mu[hc].sum() - 1), 1)))
        w_o, w_m, w_h = obs.resample("W").sum(), mu.resample("W").sum(), hc.resample("W").min()
        z = (w_o - w_m) / np.sqrt(b.phi * w_m)
        cov_in += int(((z.abs() <= 1.96) & w_h).sum()); cov_n += int(w_h.sum())
    err = np.array([x["err"] for x in rows]); err_hc = np.array([x["err_hc"] for x in rows])
    out = dict(ans=rows, mae=r(float(np.mean(np.abs(err))), 1), mae_hc=r(float(np.mean(np.abs(err_hc))), 1),
               biais_hc=r(float(np.mean(err_hc)), 1), couverture=r(100 * cov_in / max(cov_n, 1), 0), n_sem=cov_n)
    # Sensibilité de la règle de détection : z (écarts-types), excès minimal, durée minimale
    # même définition que la page Chocs : épisodes classés par _lab (hiver hors Covid), année en cours comprise
    sens = []
    for z_, rm, ml in ((3.0, .06, 5), (2.5, .06, 5), (3.5, .06, 5), (3.0, .04, 5), (3.0, .08, 5), (3.0, .06, 3), (3.0, .06, 7)):
        e_ = detect_episodes(DD, z_min=z_, ratio_min=rm, min_len=ml)
        t_ = 1e5 * e_.exces / e_.debut.dt.year.map(POP)
        hiv = e_.apply(lambda q: _lab(q)[1], axis=1) == "hiver"
        sens.append(dict(z=z_, pct=int(100 * rm), jours=ml, n=int(len(e_)), majeurs=int((t_ >= SEUIL_MAJEUR_100K).sum()),
                         part_hiver=r(100 * float(t_[hiv].sum() / t_.sum()), 0)))
    out["detection"] = sens
    out["seuil_majeur"] = SEUIL_MAJEUR_100K
    return out


# =================================================================== TR. Tables réglementaires : la population face aux tables des assureurs
# Rapport « décès observés / décès prévus par la table » (A/E), classe d'âge quinquennale par sexe : décès du fichier des
# personnes décédées, exposition = population moyenne de l'année (Insee). TH/TF 00-02 : tables du moment (contrats décès) ;
# TGH05/TGF05 : tables générationnelles (rentes viagères), lues pour l'année calendaire (génération = année - âge).
def _lx_moment(f):
    x = pd.read_excel(f, header=None)
    a = pd.to_numeric(x.iloc[1:, 0], errors="coerce"); l = pd.to_numeric(x.iloc[1:, 1], errors="coerce")
    return pd.Series(l.values, index=a.values).dropna().astype(float)


def _tg(f, feuille):
    x = pd.read_excel(f, sheet_name=feuille, header=None)
    t = x.iloc[2:, 1:].apply(pd.to_numeric, errors="coerce")
    t.index = pd.to_numeric(x.iloc[2:, 0]).astype(int).values
    t.columns = pd.to_numeric(x.iloc[1, 1:]).astype(int).values
    return t


def _q_de_l(l):
    q = 1 - l.shift(-1) / l
    return q.where(l > 0).fillna(1.0).clip(0, 1)


def _m_classes(q):
    """taux central par classe de 5 ans (95 = 95-104 ans), moyenne des taux instantanés -ln(1-q) des âges simples
    (âges non couverts par la table ignorés, ce qui rend le calcul possible pour les générations récentes de TG05)"""
    q = q.reindex(range(0, 105)).where(lambda v: v < 1)
    m = -np.log(1 - q)
    cls = np.minimum(m.index // 5 * 5, 95)
    return m.groupby(cls).mean()


@axe("TR")
def axe_TR():
    R = D / "tables_reglementaires"
    need(R / "TH002.xlsx", "table TH 00-02")
    th, tf = _lx_moment(R / "TH002.xlsx"), _lx_moment(R / "TF002.xlsx")
    tgh, tgf = _tg(R / "TGF05-TGH05.xls", "TGH05"), _tg(R / "TGF05-TGH05.xls", "TGF05")
    m_mom = {"1": _m_classes(_q_de_l(th)), "2": _m_classes(_q_de_l(tf))}
    def m_tg(tg, an):
        q = pd.Series({x: (1 - tg.at[x + 1, an - x] / tg.at[x, an - x]) if (an - x) in tg.columns and x + 1 in tg.index and tg.at[x, an - x] > 0 else np.nan
                       for x in range(0, 120)})
        return _m_classes(q), q
    dec = pd.read_csv(D / "deces_detail" / "deces_annee_departement_sexe_age.csv", sep=";", dtype={"dep": str, "sexe": str})
    dec = dec[(dec.annee <= AN_COMPLET) & (dec.annee != 1997)]   # 1997 : fichier incomplet (comme la page Tendance)
    dn = dec.groupby(["annee", "sexe", "age5"]).n.sum()
    pp = POPD.groupby(["an", "sexe", "age5"])["pop"].sum()
    def expo(an, sx):
        a = pp.loc[an, sx] if (an, sx) in pp.index.droplevel(2) else None
        b = pp.loc[an + 1, sx] if (an + 1, sx) in pp.index.droplevel(2) else None
        return (a + b) / 2 if a is not None and b is not None else a
    ans = sorted(set(dn.index.get_level_values(0)) & set(pp.index.get_level_values(0)))
    def ae(an, sx, ref, ages):
        e = expo(an, sx); o = dn.loc[an, sx].reindex(e.index).fillna(0)
        sel = [a for a in ages if a in e.index]
        return float(o[sel].sum() / (e[sel] * ref.reindex(sel)).sum())
    A_MOM, A_TG = list(range(30, 80, 5)), list(range(60, 100, 5))
    serie = dict(an=[], th=[], tf=[], tgh=[], tgf=[])
    for an in ans:
        serie["an"].append(int(an))
        serie["th"].append(r(100 * ae(an, "1", m_mom["1"], A_MOM), 1)); serie["tf"].append(r(100 * ae(an, "2", m_mom["2"], A_MOM), 1))
        if an >= 1996:
            serie["tgh"].append(r(100 * ae(an, "1", m_tg(tgh, an)[0], A_TG), 1)); serie["tgf"].append(r(100 * ae(an, "2", m_tg(tgf, an)[0], A_TG), 1))
        else:
            serie["tgh"].append(None); serie["tgf"].append(None)
    # profil par âge, dernière année complète : rapport observé / table, par classe
    an = AN_COMPLET
    prof = dict(ages=list(range(20, 100, 5)))
    for nom, sx, ref in (("th", "1", m_mom["1"]), ("tf", "2", m_mom["2"]), ("tgh", "1", m_tg(tgh, an)[0]), ("tgf", "2", m_tg(tgf, an)[0])):
        e = expo(an, sx); o = dn.loc[an, sx].reindex(e.index).fillna(0)
        prof[nom] = [r(100 * float(o[a] / (e[a] * ref[a])), 0) if e.get(a, 0) > 0 and ref.get(a, 0) > 0 else None for a in prof["ages"]]
    # le choc catastrophe (+0,15 pt de taux) rapporté au taux de la table, selon l'âge (hommes, TH 00-02)
    qth = _q_de_l(th)
    choc = dict(ages=list(range(30, 100, 10)), q=[r(100 * float(qth[a]), 3) for a in range(30, 100, 10)],
                mult=[r(1 + REF["choc_cat_vie"] / (100 * float(qth[a])), 1) for a in range(30, 100, 10)])
    i19, i20 = serie["an"].index(2019), serie["an"].index(2020)
    k = dict(an=an, ae_th=serie["th"][-1], ae_tf=serie["tf"][-1], ae_tgh=serie["tgh"][-1], ae_tgf=serie["tgf"][-1],
             ae_th_debut=serie["th"][0], an_debut=serie["an"][0],
             covid_th=r(serie["th"][i20] - serie["th"][i19], 1), covid_tf=r(serie["tf"][i20] - serie["tf"][i19], 1),
             covid_rel_th=r(100 * (serie["th"][i20] / serie["th"][i19] - 1), 1), covid_rel_tf=r(100 * (serie["tf"][i20] / serie["tf"][i19] - 1), 1),
             derive_an=r(-100 * (1 - (serie["th"][-1] / serie["th"][serie["an"].index(2002)]) ** (1 / (AN_COMPLET - 2002))), 1),
             an_table=2002, choc15=REF["choc_mortalite"],
             # rentes : l'écart à TG05 se resserre-t-il ? rythme annuel du rapport A/E avant le Covid (1996-2019)
             tg_derive_h=r(100 * ((serie["tgh"][i19] / serie["tgh"][serie["an"].index(1996)]) ** (1 / 23) - 1), 2),
             tg_derive_f=r(100 * ((serie["tgf"][i19] / serie["tgf"][serie["an"].index(1996)]) ** (1 / 23) - 1), 2),
             tgh_1996=serie["tgh"][serie["an"].index(1996)], tgh_2019=serie["tgh"][i19],
             ages_mom="30-79", ages_tg="60-99", choc_mult40=choc["mult"][1], choc_mult80=choc["mult"][5])
    return dict(serie=serie, prof=prof, choc=choc, k=k)


# =================================================================== M. Gestion des risques : paramètres du simulateur
@axe("M")
def axe_M():
    p = need(D / "deces_detail" / "deces_annee_departement_sexe_age.csv", "fichier des décès agrégé")
    dec = pd.read_csv(p, sep=";", dtype={"dep": str, "sexe": str})
    dec = dec[(~dec.dep.str.startswith("97")) & dec.annee.between(2015, 2019)]
    dn = dec.groupby("age5").n.sum()
    pn = POPD[POPD.an.between(2015, 2019)].groupby("age5")["pop"].sum()
    q = (dn / pn).reindex(range(0, 100, 5)).ffill()
    pop26 = POPD[POPD.an == 2026].groupby("age5")["pop"].sum().reindex(range(0, 100, 5))
    # vulnérabilité relative aux chocs par grand groupe d'âge (part des décès en excès / part des décès habituels)
    ages = RES.get("D", {}).get("ages")
    grp = {"0-64": range(0, 65, 5), "65-74": (65, 70), "75-84": (75, 80), "85+": (85, 90, 95)}
    v = {g: 1.0 for g in grp}
    if ages:
        ev = pd.DataFrame(ages["ev"]).T.mean()
        ref = pd.Series(ages["ref"])
        v = (ev / ref).to_dict()
    vage = {a: next(v[g] for g, rr in grp.items() if a in rr) for a in range(0, 100, 5)}
    dsh = (pop26 * q)  # décès attendus 2026 par âge
    norm = float((dsh * pd.Series(vage)).sum() / dsh.sum())
    vage = {a: r(x / norm, 3) for a, x in vage.items()}
    m100k = float(1e5 * dsh.sum() / pop26.sum())
    # mortalité de base au choix du simulateur : tables réglementaires TH/TF 00-02 (moyenne hommes-femmes), par classe
    q_tab = None
    try:
        Rt = D / "tables_reglementaires"
        mh, mf = _m_classes(_q_de_l(_lx_moment(Rt / "TH002.xlsx"))), _m_classes(_q_de_l(_lx_moment(Rt / "TF002.xlsx")))
        q_tab = [r(float(0.5 * (1 - np.exp(-mh[a])) + 0.5 * (1 - np.exp(-mf[a]))), 6) for a in range(0, 100, 5)]
    except Exception:  # noqa: BLE001
        pass
    I = RES.get("I", {})
    ev_list = [dict(lab=t["lab"], typ=t["typ"], x=r(1000 * t["pt"], 1)) for t in I.get("top", [])[:6]]
    if I.get("cum"):
        ev_list.insert(0, dict(lab="Covid-19 cumulé 2020-2022", typ="covid", x=r(1000 * I["cum"]["pt"], 1)))
    if I.get("c03"):
        ev_list.insert(1, dict(lab="Canicule d'août 2003", typ="chaleur", x=r(1000 * I["c03"]["pt"], 1)))
    if I.get("g1918"):
        # pandémie de type 1918, rejouée en proportion sur la mortalité récente (majorant : décès de guerre inclus)
        ev_list.insert(1, dict(lab="Grippe de 1918 rejouée (même hausse à tous les âges)", typ="hiver", plat=True, x=r(1000 * I["g1918"]["pt"], 1)))
    seen, evs = set(), []
    for e in ev_list:
        if e["lab"] not in seen:
            seen.add(e["lab"]); evs.append(e)
    smr = RES.get("G", {}).get("ind", {}).get("smr", {})
    return dict(ages=list(range(0, 100, 5)), q=L(q.values, 6), pop=L(pop26.values, 0), v=[vage[a] for a in range(0, 100, 5)],
                m100k=r(m100k, 1), q_tab=q_tab, gpd=I.get("gpd", {}), evs=evs, smr=smr, noms=RES.get("G", {}).get("noms", {}),
                vgrp={g: r(x, 2) for g, x in v.items()})


# =================================================================== T. Tendance : plus de décès, moins de risque
@axe("T")
def axe_T():
    """Résultats du projet mortality-challenge (relus par le démographe et le vérificateur) : décomposition
    de Das Gupta, taux brut et standardisé (structure 2025), espérance de vie.
    Période : de la première année où les taux par âge existent (1990 : population par âge et décès
    individuels) à la dernière année complète. 2004 (point bas des décès) n'est plus qu'un test de sensibilité."""
    R = D / "resultats_projet"
    std = pd.read_csv(need(R / "tendance_taux_standardise.csv", "résultats du projet (tendance)"))
    an0, an1 = int(std.annee.min()), int(std.annee.max())
    dec_all = pd.read_csv(R / "tendance_decomposition.csv")
    dec = dec_all[(dec_all.annee_1 == an0) & (dec_all.annee_2 == an1)]
    ref = dec[dec.decoupage.str.contains("quinquennal")].iloc[0]
    e0 = pd.read_csv(R / "tendance_esperance_vie.csv")
    an = pd.read_csv(R / "tendance_deces_annuels.csv")
    S = std.set_index("annee")
    col, col0 = "taux_standardise_ref2025_pour_mille", f"taux_standardise_ref{an0}_pour_mille"
    s0, s1 = S.loc[an0], S.loc[an1]
    nb = an.set_index("annee").nb_deces

    def amelio(a, b):  # baisse annuelle moyenne du taux standardisé entre a et b, en %
        return r(100 * (1 - (S.loc[b, col] / S.loc[a, col]) ** (1 / (b - a))), 2)

    # sensibilité à l'année de départ et à l'exclusion du Covid : (départ, fin) -> hausse des décès, baisse du risque
    sens_per = []
    for a_, b_ in sorted({(an0, an1), (an0, 2019), (2004, an1), (2004, 2019)}):
        if a_ in S.index and b_ in S.index:
            sens_per.append(dict(debut=a_, fin=b_, deces=r(100 * (nb[b_] / nb[a_] - 1), 1),
                                 risque=r(100 * (S.loc[b_, col] / S.loc[a_, col] - 1), 1)))
    # rythme de baisse du risque par décennie (dernière tranche : depuis 2019, Covid compris)
    bornes = [b_ for b_ in (an0, 2000, 2010, 2019, an1) if b_ in S.index]
    rythme = [dict(de=a_, a=b_, v=amelio(a_, b_)) for a_, b_ in zip(bornes[:-1], bornes[1:])]
    am = amelio(an0, an1)
    return dict(
        an0=an0, an1=an1,
        decomp=dict(d0=int(ref.deces_1), d25=int(ref.deces_2), var=int(ref.variation), taille=int(round(ref.effet_taille)),
                    structure=int(round(ref.effet_structure_age)), risque=int(round(ref.effet_risque)),
                    sens=[dict(dec=row.decoupage.replace("sexe x ", ""), structure=int(round(row.effet_structure_age)),
                               risque=int(round(row.effet_risque)), taille=int(round(row.effet_taille))) for row in dec.itertuples()]),
        taux=dict(an=std.annee.astype(int).tolist(), std=L(std[col], 2),
                  brut=L(std.taux_brut_pour_mille, 2), deces=std.nb_deces.astype(int).tolist()),
        sens_per=sens_per, rythme=rythme,
        k=dict(hausse_deces=r(100 * (s1.nb_deces / s0.nb_deces - 1), 1),
               baisse_risque=r(100 * (s1[col] / s0[col] - 1), 1),
               baisse_risque_ref0=r(100 * (s1[col0] / s0[col0] - 1), 1) if col0 in S.columns else None,
               std0=r(s0[col], 2), std25=r(s1[col], 2),
               brut0=r(s0.taux_brut_pour_mille, 2), brut25=r(s1.taux_brut_pour_mille, 2),
               # risque de longévité : rythme annuel de baisse du taux à âge égal, et nombre d'années de cette baisse
               # qu'il faut pour atteindre le choc de longévité de Solvabilité II (baisse permanente des taux, art. 138)
               amelio_an=am, amelio_recent=rythme[-1]["v"], recent_de=rythme[-1]["de"],
               choc_long=REF["choc_longevite"],
               ans_choc_long=r(np.log(1 - REF["choc_longevite"] / 100) / np.log(1 - am / 100), 0),
               ans_choc_long_recent=r(np.log(1 - REF["choc_longevite"] / 100) / np.log(1 - rythme[-1]["v"] / 100), 0)),
        e0={sx: dict(an=g.annee.astype(int).tolist(), v=L(g.e0, 2)) for sx, g in e0.groupby("sexe")},
        long=dict(an=an.annee.astype(int).tolist(), n=an.nb_deces.astype(int).tolist()),
        provisoire=[2025])


# =================================================================== Synthèse
def synthese():
    k = {}
    A, B = RES.get("A", {}), RES.get("B", {})
    if A.get("dispo"):
        k["A"] = dict(v=A["k"]["amp"], min=1, max=1.6, fmt="×{v}", dec=2, lab="Amplitude hiver/été 2025")
    if B.get("dispo"):
        at = B.get("attrib", {}).get("total", {})
        tot = sum(at.values()) or 1
        k["B"] = dict(v=B["hmm"]["part"][2], min=0, max=30, fmt="{v} %", lab=f"Semaines en régime « crise », {Y.index.min().year}-{DD.index.max().year} (Markov)")
        k["B_pie"] = {kk: v for kk, v in at.items()}
    if RES.get("C", {}).get("dispo"):
        k["C"] = dict(v=RES["C"]["purete"], min=0, max=100, fmt="{v} %", lab="Cohérence signatures / types")
    if RES.get("D", {}).get("dispo"):
        k["D"] = dict(v=RES["D"]["med"].get("chaleur"), min=-60, max=60, fmt="{v} %", lab="Compensation à 90 j (chaleur)")
    if RES.get("E", {}).get("dispo") and "majeurs" in RES["E"]:
        k["E"] = dict(v=RES["E"]["majeurs"]["p12_weibull"], min=0, max=100, fmt="{v} %", lab="Proba. d'un choc majeur sous 12 mois")
    if RES.get("F", {}).get("dispo"):
        F = RES["F"]
        v = F["temp"]["j_apres"] if "temp" in F else F["share"][-1]
        k["F"] = dict(v=v, min=0, max=10 if "temp" in F else 60, fmt="{v} j/an" if "temp" in F else "{v} %",
                      lab="Jours de chaleur extrême par an (2004-2025)" if "temp" in F else "Part de la chaleur dans les chocs (2020s)")
    if RES.get("G", {}).get("dispo"):
        k["G"] = dict(v=RES["G"]["moran"]["I"], min=-0.2, max=1, fmt="{v}", dec=2,
                      lab="Regroupement spatial de la surmortalité (I de Moran)" if RES["G"]["smr"] else "Regroupement spatial des 75+ (I de Moran)")
    if RES.get("H", {}).get("dispo"):
        H = RES["H"]
        v = H["temp"]["reduc"] if "temp" in H else r(100 * (1 - H["apres"]["moy"] / H["avant"]["moy"]), 0)
        k["H"] = dict(v=v, min=0, max=100, fmt="{v} %", lab="Réduction de l'effet chaleur après 2004")
    if RES.get("I", {}).get("dispo"):
        I = RES["I"]
        k["I"] = dict(v=r(100 * I["top"][0]["pt"] / I["seuil"], 0), min=0, max=150, fmt="{v} %", lab="Pire choc annuel / choc CAT Solvabilité II", seuil=100)
        k["I2"] = dict(v=r(100 * I["cum"]["pt"] / I["seuil"], 0), min=0, max=150, fmt="{v} %", lab="Covid cumulé 2020-22 / choc SII", seuil=100)
    if RES.get("S", {}).get("dispo"):
        k["S"] = dict(v=RES["S"]["k"]["exc_cov"], min=0, max=60, fmt="{v} Md€", dec=0, lab="Surcoût de santé du Covid (2020-22, vs tendance)")
    if RES.get("R", {}).get("dispo") and RES["R"].get("ecart") is not None:
        k["R"] = dict(v=RES["R"]["ecart"], min=-10, max=15, fmt="{v} pts", dec=1, lab="Écart de SMR : 20 % les plus modestes − 20 % les plus aisés")
    if RES.get("N", {}).get("dispo") and "temp" in RES["N"]:
        k["N"] = dict(v=RES["N"]["temp"]["rho"], min=-1, max=1, fmt="ρ = {v}", dec=2, lab="Lien sécheresse CatNat - chaleur estivale")
    if RES.get("J", {}).get("dispo"):
        k["J"] = dict(v=RES["J"]["baisse"], min=-60, max=0, fmt="{v} %", lab=f"Tués sur la route {RES['J']['an'][0]}-{RES['J']['last']}")
    if RES.get("TR", {}).get("dispo"):
        tk = RES["TR"]["k"]
        k["TR"] = dict(v=tk["ae_th"], min=0, max=150, fmt="{v} %", lab=f"Décès observés / prévus par la table TH 00-02 (hommes {tk['ages_mom']} ans, {tk['an']})")
    RES["synth"] = k


# =================================================================== Exécution
for f in (axe_T, axe_A, axe_B, axe_C, axe_D, axe_E, axe_F, axe_H, axe_G, axe_R, axe_I, axe_N, axe_J, axe_S, axe_M, axe_V, axe_Q, axe_TR):
    f()
synthese()
RES["refs"] = REFS
RES["meta"] = dict(an_complet=AN_COMPLET, fin_officielle=str(Y_OFF_FIN.date()), debut=str(Y.index.min().date()), fin=str(Y.index.max().date()), jours=int(len(Y)), total=int(Y.sum()),
                   phi=r(BASE.phi, 2), n_ep=int(len(EP)), temp=TEMP is not None, flu=FLU is not None,
                   # départements dont la température est approchée par les voisins (écrit par scripts/preparer_donnees.py)
                   temp_proxy=(json.loads((D / "temperature_statut.json").read_text(encoding="utf-8"))["proxy"]
                               if (D / "temperature_statut.json").exists() else []),
                   sources={k: (D / v).exists() for k, v in {
                       "insee": "insee_9053719", "pop": "insee_population", "grippe": "sentinelles_grippe_hebdo.csv",
                       "temp": "temperature_france_quotidienne.csv", "temp_dep": "temperature_departements.csv",
                       "catnat": "catnat_gaspar", "sante": "sante_depenses_eurostat.json", "revenus": "insee_revenus_departement.csv",
                       "deces": "deces_detail", "route": "route_baac", "comparateur": "insee_comparateur_departement.csv"}.items()})
OUT.write_text(json.dumps(RES, ensure_ascii=False, separators=(",", ":"), default=lambda o: None), encoding="utf-8")
print(f"{OUT.name} : {OUT.stat().st_size // 1024} Ko")
