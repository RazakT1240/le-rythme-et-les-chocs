"""Moteur de modélisation de la mortalité journalière.

1. Baseline « Serfling étendu » : GLM quasi-Poisson
       log E[D_t] = f(t) + sum_k s_k(t)[a_k sin(2πk·doy/365.25) + b_k cos(...)] + γ_dow + δ_fériés
   - f(t)   : tendance lisse (spline cubique naturelle) — démographie, progrès médical
   - s_k(t) : saisonnalité dont l'amplitude ET la phase évoluent dans le temps
              (modèle de « modulation », Eilers et al.) — harmoniques × spline
   - dow    : effet jour de la semaine (enregistrement à l'état civil)
   - fériés : effets calendaires
   Ajustement robuste : les jours en surmortalité significative sont exclus
   itérativement (logique EuroMOMO) → la baseline décrit la mortalité « normale ».
2. Détection d'épisodes exceptionnels (statistique z glissante sur 7 jours).
3. Effet moisson (« harvesting ») : excès cumulé après la fin de l'épisode.
4. Modèle collectif fréquence × sévérité (Poisson × Pareto généralisée)
   des chocs, et comparaison au choc CAT vie de Solvabilité II (+0,15 pt).
"""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
import pandas as pd
import patsy
import statsmodels.api as sm
from scipy import stats

FERIES_FIXES = [(1, 1), (5, 1), (5, 8), (7, 14), (8, 15), (11, 1), (11, 11), (12, 25)]

KNOWN_EVENTS = [  # (début, fin, libellé) — pour annoter les épisodes détectés
    ("1969-12-01", "1970-01-31", "Grippe de Hong Kong"),
    ("1976-06-20", "1976-07-15", "Canicule 1976"),
    ("1983-07-10", "1983-08-05", "Canicule 1983"),
    ("2003-08-01", "2003-08-25", "Canicule d'août 2003"),
    ("2006-07-10", "2006-08-05", "Canicule 2006"),
    ("2015-01-10", "2015-03-20", "Grippe 2014-2015"),
    ("2015-06-28", "2015-07-15", "Canicule 2015"),
    ("2016-12-20", "2017-02-10", "Grippe 2016-2017"),
    ("2018-02-15", "2018-03-31", "Grippe 2017-2018"),
    ("2019-06-20", "2019-07-31", "Canicules 2019"),
    ("2020-03-10", "2020-05-15", "Covid-19 — 1re vague"),
    ("2020-10-05", "2021-01-31", "Covid-19 — 2e vague"),
    ("2022-07-10", "2022-08-20", "Canicules 2022"),
    ("2022-11-25", "2023-01-20", "Grippe/Covid/VRS hiver 2022"),
    ("2024-12-15", "2025-02-20", "Grippe 2024-2025"),
]


def _design(idx: pd.DatetimeIndex, t0: pd.Timestamp, span: float,
            df_trend: int, n_harm: int, df_mod: int, infos=None):
    """Matrice de design. `infos` = (design_info tendance, design_info modulation) issus
    de l'ajustement, pour réévaluer les splines avec les MÊMES nœuds hors échantillon."""
    t = ((idx - t0).days.values / 365.25) / span  # temps normalisé [0,1]
    doy = idx.dayofyear.values
    if infos is None:
        tr = patsy.dmatrix(f"cr(t, df={df_trend}) - 1", {"t": t})
        md = patsy.dmatrix(f"cr(t, df={df_mod}) - 1", {"t": t})
        infos = (tr.design_info, md.design_info)
    else:
        tr = patsy.build_design_matrices([infos[0]], {"t": t})[0]
        md = patsy.build_design_matrices([infos[1]], {"t": t})[0]
    trend = pd.DataFrame(np.asarray(tr), columns=[f"trend{i}" for i in range(tr.shape[1])])
    mod = np.asarray(md)
    cols = {}
    for k in range(1, n_harm + 1):
        w = 2 * np.pi * k * doy / 365.25
        for name, base in (("s", np.sin(w)), ("c", np.cos(w))):
            for j in range(mod.shape[1]):
                cols[f"{name}{k}_m{j}"] = base * mod[:, j]
    seas = pd.DataFrame(cols, index=idx)
    dow = pd.get_dummies(idx.dayofweek, prefix="dow", drop_first=True).astype(float)
    dow.index = idx
    md = list(zip(idx.month, idx.day))
    fer = pd.DataFrame({
        "ferie": [float(x in FERIES_FIXES) for x in md],
        "lendemain_ferie": [float((d - pd.Timedelta(days=1)).month * 100 + (d - pd.Timedelta(days=1)).day
                                  in {m * 100 + j for m, j in FERIES_FIXES}) for d in idx],
    }, index=idx)
    X = pd.concat([trend.set_index(idx), seas, dow, fer], axis=1)
    return X, infos


@dataclass
class Baseline:
    df_trend: int = 10
    n_harm: int = 3
    df_mod: int = 5
    z_trim: float = 2.0
    n_iter: int = 5
    result: object = field(default=None, repr=False)
    phi: float = np.nan

    def fit(self, y: pd.Series) -> pd.DataFrame:
        idx = y.index
        self._t0, self._span = idx[0], (idx[-1] - idx[0]).days / 365.25
        X, self._infos = _design(idx, self._t0, self._span, self.df_trend, self.n_harm, self.df_mod)
        self.columns = X.columns
        w = np.ones(len(y))
        for _ in range(self.n_iter):
            res = sm.GLM(y.values, X.values, family=sm.families.Poisson(),
                         freq_weights=w).fit(scale="X2")
            mu = res.predict(X.values)
            phi = res.scale
            z = (y.values - mu) / np.sqrt(phi * mu)
            w_new = (z < self.z_trim).astype(float)
            if np.array_equal(w_new, w):
                break
            w = w_new
        # surdispersion estimée sur les seuls jours « normaux »
        keep = w > 0
        phi = float(np.sum(((y.values - mu) ** 2 / mu)[keep]) / (keep.sum() - X.shape[1]))
        self.result, self.phi, self._X = res, phi, X
        self.weights = pd.Series(w, index=idx)
        return self.decompose(y)

    def decompose(self, y: pd.Series) -> pd.DataFrame:
        X, b = self._X, self.result.params
        bx = pd.Series(b, index=self.columns)
        part = lambda pref: X.filter(regex=pref).values @ bx.filter(regex=pref).values
        lin_trend = part(r"^trend")
        lin_seas = part(r"^[sc]\d")
        lin_dow = part(r"^dow")
        mu = np.exp(X.values @ b)
        sd = np.sqrt(self.phi * mu)
        out = pd.DataFrame({
            "obs": y.values, "attendu": mu,
            "pi_bas": np.maximum(mu - 1.96 * sd, 0), "pi_haut": mu + 1.96 * sd,
            "tendance": np.exp(lin_trend), "facteur_saison": np.exp(lin_seas),
            "facteur_jour": np.exp(lin_dow), "poids": self.weights.values,
        }, index=y.index)
        out["exces"] = out.obs - out.attendu
        out["ratio"] = out.obs / out.attendu
        out["z"] = out.exces / sd
        r = out[["obs", "attendu"]].rolling(7, center=True, min_periods=4).sum()
        out["ratio7"] = r.obs / r.attendu
        out["z7"] = (r.obs - r.attendu) / np.sqrt(self.phi * r.attendu)
        return out

    def seasonal_profile(self, year: int) -> pd.Series:
        """Facteur saisonnier (multiplicatif) sur l'année `year`, centré sur 1."""
        idx = pd.date_range(f"{year}-01-01", f"{year}-12-31")
        X, _ = _design(idx, self._t0, self._span, self.df_trend, self.n_harm, self.df_mod, self._infos)
        bx = pd.Series(self.result.params, index=self.columns)
        s = np.exp(X.filter(regex=r"^[sc]\d").values @ bx.filter(regex=r"^[sc]\d").values)
        return pd.Series(s / s.mean(), index=idx.dayofyear)


def detect_episodes(d: pd.DataFrame, z_min=3.0, ratio_min=0.06, gap=5, min_len=5) -> pd.DataFrame:
    flag = (d.z7 > z_min) & (d.ratio7 > 1 + ratio_min)
    days = d.index[flag.values]
    if len(days) == 0:
        return pd.DataFrame()
    groups, cur = [], [days[0]]
    for a in days[1:]:
        if (a - cur[-1]).days <= gap:
            cur.append(a)
        else:
            groups.append(cur); cur = [a]
    groups.append(cur)
    rows = []
    for g in groups:
        s, e = g[0], g[-1]
        if (e - s).days + 1 < min_len:
            continue
        seg = d.loc[s:e]
        peak = seg.exces.idxmax()
        m = seg.index.month
        summer = np.mean((m >= 6) & (m <= 9)) > 0.5
        label = next((lab for a, b, lab in KNOWN_EVENTS
                      if pd.Timestamp(a) <= peak <= pd.Timestamp(b)), None)
        if label and label.startswith("Covid"):
            typ = "Covid-19"
        elif summer:
            typ = "Chaleur"
        else:
            typ = "Épidémie hivernale"
        rows.append(dict(debut=s, fin=e, duree=(e - s).days + 1, pic=peak,
                         ratio_pic=float(seg.ratio7.max()), exces=float(seg.exces.sum()),
                         attendu=float(seg.attendu.sum()), type=typ,
                         libelle=label or f"{typ} {peak.strftime('%b %Y')}"))
    ep = pd.DataFrame(rows)
    ep["exces_pct"] = 100 * ep.exces / ep.attendu
    return ep.sort_values("debut").reset_index(drop=True)


def harvesting(d: pd.DataFrame, ep: pd.Series, horizon=90) -> pd.Series:
    """Excès cumulé depuis le début de l'épisode, de J0 à fin+horizon."""
    seg = d.loc[ep.debut: ep.fin + pd.Timedelta(days=horizon), "exces"]
    c = seg.cumsum()
    c.index = (c.index - ep.debut).days
    return c


def annual_table(d: pd.DataFrame, pop: pd.Series) -> pd.DataFrame:
    g = d.groupby(d.index.year)
    a = pd.DataFrame({"deces": g.obs.sum(), "attendu": g.attendu.sum(), "exces": g.exces.sum()})
    a = a[g.size() >= 360]
    m = d.index.month
    summer = d[(m >= 6) & (m <= 9)].groupby(d[(m >= 6) & (m <= 9)].index.year).exces.sum()
    winter = d[(m <= 3) | (m == 12)]
    hiver_key = np.where(winter.index.month == 12, winter.index.year + 1, winter.index.year)
    a["exces_ete"] = summer.reindex(a.index)
    a["exces_hiver"] = winter.exces.groupby(hiver_key).sum().reindex(a.index)
    a["pop"] = pop.reindex(a.index).values
    a["exces_pt"] = 100 * a.exces / a["pop"]           # points de taux de mortalité
    a["exces_pct"] = 100 * a.exces / a.attendu
    return a


@dataclass
class CollectiveRisk:
    """Modèle collectif des chocs : N ~ Poisson(λ), X_i ~ GPD (sévérité en décès/100 000 hab.)."""
    lam: float = np.nan
    xi: float = np.nan
    sigma: float = np.nan
    u: float = 0.0
    n_years: float = np.nan

    def fit(self, sev_per100k: np.ndarray, n_years: float):
        x = np.asarray(sev_per100k, float)
        self.u = float(np.min(x)) * 0.999
        self.lam, self.n_years = len(x) / n_years, n_years
        self.xi, _, self.sigma = stats.genpareto.fit(x - self.u, floc=0)
        return self

    def simulate_annual(self, n_sim=200_000, seed=1, xi=None, sigma=None, lam=None) -> np.ndarray:
        rng = np.random.default_rng(seed)
        xi, sigma, lam = xi or self.xi, sigma or self.sigma, lam or self.lam
        n = rng.poisson(lam, n_sim)
        tot = np.zeros(n_sim)
        sev = self.u + stats.genpareto.rvs(xi, scale=sigma, size=n.sum(), random_state=rng)
        np.add.at(tot, np.repeat(np.arange(n_sim), n), sev)
        return tot  # décès / 100 000 par an dus aux chocs

    def return_period_single(self, x_per100k: float) -> float:
        p = stats.genpareto.sf(x_per100k - self.u, self.xi, scale=self.sigma)
        return np.inf if p <= 0 else 1 / (self.lam * p)

    def bootstrap_var(self, sev, n_boot=300, q=0.995, seed=2) -> np.ndarray:
        rng = np.random.default_rng(seed)
        sev = np.asarray(sev)
        out = []
        for b in range(n_boot):
            nb = rng.poisson(len(sev))
            if nb < 5:
                continue
            s = rng.choice(sev, nb, replace=True)
            xi, _, sg = stats.genpareto.fit(s - self.u, floc=0)
            lam = nb / self.n_years
            out.append(np.quantile(self.simulate_annual(20_000, seed=b, xi=xi, sigma=sg, lam=lam), q))
        return np.array(out)
