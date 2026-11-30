"""Figures du rapport (matplotlib, vectoriel), toutes calculées depuis build/data.json."""
from __future__ import annotations

import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.dates
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.collections import PolyCollection
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
FIG = Path(__file__).resolve().parent / "build" / "fig"
D = json.loads((ROOT / "build" / "data.json").read_text(encoding="utf-8"))

# charte Systole
ACC, INK, INK2, MUTED, LINE = "#9e2a1f", "#1d1f23", "#4a4f57", "#8a8f96", "#e4e0da"
COL = {"hiver": "#2a6fdb", "chaleur": "#e2622b", "covid": "#1f9e74", "autre": "#9a958d", "froid": "#5b8fd6", "grippe": "#2a6fdb"}
for p in Path(r"C:/Users/user/AppData/Local/Programs/MiKTeX/fonts/opentype/public/fira").glob("FiraSans-*.otf"):
    font_manager.fontManager.addfont(str(p))
plt.rcParams.update({"font.family": "Fira Sans", "font.size": 9, "axes.edgecolor": LINE, "axes.labelcolor": INK2, "xtick.color": INK2,
                     "ytick.color": INK2, "axes.spines.top": False, "axes.spines.right": False, "axes.grid": True, "grid.color": "#efece7",
                     "grid.linewidth": .6, "axes.axisbelow": True, "legend.frameon": False, "pdf.fonttype": 42, "axes.titlesize": 10,
                     "axes.titleweight": "bold", "axes.titlelocation": "left", "axes.titlecolor": INK})
fr = lambda x, d=0: f"{x:,.{d}f}".replace(",", "\u00a0").replace(".", ",")
milliers = matplotlib.ticker.FuncFormatter(lambda v, _: fr(v))


def save(fig, nom):
    FIG.mkdir(parents=True, exist_ok=True)
    fig.savefig(FIG / f"{nom}.pdf", bbox_inches="tight")
    (FIG.parent / "apercu").mkdir(exist_ok=True); fig.savefig(FIG.parent / "apercu" / f"{nom}.png", dpi=110, bbox_inches="tight")
    (FIG.parent / "apercu").mkdir(exist_ok=True); fig.savefig(FIG.parent / "apercu" / f"{nom}.png", dpi=110, bbox_inches="tight")
    plt.close(fig)


def pouls():
    W = D["B"]["weekly"]; t = np.array(W["t"], dtype="datetime64[D]"); r = np.array(W["obs"]) / np.array(W["att"])
    fig, ax = plt.subplots(figsize=(7.2, 1.6))
    ax.plot(t, r, color=ACC, lw=.6); ax.axhline(1, color=MUTED, lw=.6, ls=":")
    ax.set_yticks([]); ax.grid(False); ax.spines[["left", "bottom"]].set_visible(False); ax.tick_params(length=0, colors="#b9b4ad")
    ax.lines[0].set_color("#e0786a"); fig.patch.set_alpha(0); ax.patch.set_alpha(0)
    FIG.mkdir(parents=True, exist_ok=True); fig.savefig(FIG / "pouls.pdf", bbox_inches="tight", transparent=True); plt.close(fig)


def tendance():
    T = D["T"]; L = T["long"]; tx = T["taux"]
    fig, (a1, a2) = plt.subplots(1, 2, figsize=(7.2, 2.6))
    i0 = L["an"].index(1990) if 1990 in L["an"] else 0
    a1.bar(L["an"][i0:], L["n"][i0:], color=[COL["chaleur"] if a >= 2004 else "#cfc9c0" for a in L["an"][i0:]], width=.8)
    V = D.get("V", {})
    if V.get("dispo"):
        a1.bar([V["an"]], [V["deces"]], color=COL["chaleur"], alpha=.75, width=.8)
        a1.bar([V["an"]], [V["reste"]], bottom=[V["deces"]], color="none", edgecolor=COL["chaleur"], hatch="////", lw=.6, width=.8)
    a1.set_ylim(480000, max(L["n"][i0:] + ([V.get("estime", 0)] if V.get("dispo") else [])) * 1.04)
    a1.yaxis.set_major_formatter(milliers); a1.set_title("Décès annuels (2026 : observé et estimé)")
    a2.plot(tx["an"], tx["std"], color=ACC, lw=1.8, label="taux standardisé (structure 2025)")
    a2.plot(tx["an"], tx["brut"], color=MUTED, lw=1.2, ls="--", label="taux brut")
    a2.set_title("Taux de mortalité pour 1 000"); a2.legend(fontsize=7.5, loc="upper right")
    fig.tight_layout(); save(fig, "tendance")


def decomposition():
    d = D["T"]["decomp"]
    lab = ["Décès 2004", "Taille de la\npopulation", "Vieillissement", "Baisse\ndu risque", "Décès 2025"]
    v = [d["d04"], d["taille"], d["structure"], d["risque"], d["d25"]]
    fig, ax = plt.subplots(figsize=(6.4, 2.5)); base = 0
    for i, (l, x) in enumerate(zip(lab, v)):
        if i in (0, 4): ax.bar(i, x, color=INK2, width=.6); ax.text(i, x, fr(x), ha="center", va="bottom", fontsize=8)
        else:
            ax.bar(i, x, bottom=base, color=COL["chaleur"] if x > 0 else COL["hiver"], width=.6)
            ax.text(i, base + max(x, 0), ("+" if x > 0 else "−") + fr(abs(x)), ha="center", va="bottom", fontsize=8)
        base = x if i == 0 else base + x if i < 4 else base
    ax.set_xticks(range(5), lab, fontsize=8); ax.set_ylim(min(v[0], v[4]) * .9, max(v[0] + v[1] + v[2], v[4]) * 1.05)
    ax.yaxis.set_major_formatter(milliers); save(fig, "decomposition")


def rythme():
    A = D["A"]; fig, (a1, a2) = plt.subplots(1, 2, figsize=(7.2, 2.5), gridspec_kw={"width_ratios": [1.6, 1]})
    for an, c, lw in (("1970", "#cfc9c0", 1.2), ("1995", MUTED, 1.2), ("2025", ACC, 2)):
        a1.plot(np.arange(1, 366), A["prof"][an], color=c, lw=lw, label=an)
    a1.axhline(1, color=MUTED, lw=.6, ls=":"); a1.legend(fontsize=7.5); a1.set_title("Facteur saisonnier (1 = moyenne de l'année)")
    a1.set_xticks([1, 91, 182, 274], ["janv.", "avr.", "juil.", "oct."])
    ad = A["amp_dec"]; a2.bar([str(x) for x in ad["dec"]], ad["v"], color=[ACC if x >= 2020 else "#cfc9c0" for x in ad["dec"]])
    a2.set_ylim(1, max(ad["v"]) * 1.06); a2.set_title("Amplitude hiver/été par décennie"); a2.tick_params(axis="x", labelsize=7)
    fig.tight_layout(); save(fig, "rythme")


def hebdo():
    W = D["B"]["weekly"]; t = np.array(W["t"], dtype="datetime64[D]")
    fig, ax = plt.subplots(figsize=(7.2, 2.6))
    ax.plot(t, W["att"], color=MUTED, lw=.8, label="attendu (référence 1968-2025)")
    ax.plot(t, W["obs"], color=INK, lw=.5, label="observé")
    for e in D["B"]["episodes"]:
        if e["t100k"] >= D["E"]["seuils"]["majeur"]:
            ax.axvspan(np.datetime64(e["debut"]), np.datetime64(e["fin"]), color=COL[e["typ"]], alpha=.22, lw=0)
    ax.yaxis.set_major_formatter(milliers); ax.legend(fontsize=7.5, loc="upper left"); ax.set_title("Décès hebdomadaires ; bandes : chocs majeurs")
    save(fig, "hebdo")


def top_chocs():
    E = sorted(D["B"]["episodes"], key=lambda e: -e["t100k"])[:15][::-1]
    fig, ax = plt.subplots(figsize=(6.6, 3.6))
    ax.barh([e["lab"] for e in E], [e["t100k"] for e in E], color=[COL[e["typ"]] for e in E], height=.65)
    for i, e in enumerate(E): ax.text(e["t100k"] + .6, i, f"{fr(e['t100k'], 1)}  ({fr(e['exces'])} décès)", va="center", fontsize=7.2, color=INK2)
    ax.set_xlim(0, E[-1]["t100k"] * 1.42); ax.tick_params(axis="y", labelsize=7.6); ax.grid(axis="y", visible=False)
    ax.set_title("Décès en excès pour 100 000 habitants (population de l'année)"); save(fig, "top_chocs")


def attribution():
    At = D["B"]["attrib"]; an = np.array(At["an"]); fig, ax = plt.subplots(figsize=(7.2, 2.5)); pos = np.zeros(len(an)); neg = np.zeros(len(an))
    for k in ("grippe", "froid", "chaleur", "covid"):
        v = np.array(At[k], dtype=float); b = np.where(v >= 0, pos, neg)
        ax.bar(an, v, bottom=b, color=COL[k], width=.8, label=k); pos = pos + np.clip(v, 0, None); neg = neg + np.clip(v, None, 0)
    ax.plot(an, At["exces"], color=INK, lw=1, label="excès total")
    ax.yaxis.set_major_formatter(milliers); ax.legend(fontsize=7.2, ncol=5, loc="upper left"); ax.set_title("Attribution annuelle de l'écart à la référence")
    save(fig, "attribution")


def moisson():
    Dm = D["D"]; fig, ax = plt.subplots(figsize=(6.4, 2.5))
    for lab, c in Dm["curves"].items():
        ax.plot(np.arange(len(c["c"])), c["c"], color=COL.get(c["typ"], MUTED), lw=1.4 if c["typ"] == "chaleur" else 1, label=lab)
    ax.axhline(0, color=MUTED, lw=.6); ax.yaxis.set_major_formatter(milliers); ax.legend(fontsize=6.8, ncol=1, loc="upper left")
    ax.set_xlabel("jours depuis le début de l'épisode"); ax.set_title("Décès en excès cumulés : rien n'est rendu après une canicule"); save(fig, "moisson")


def chaleur():
    F = D["F"]; T = F["temp"]; fig, (a1, a2, a3) = plt.subplots(1, 3, figsize=(7.2, 2.4), gridspec_kw={"width_ratios": [1.6, 1.2, 1]})
    a1.bar(F["an"], F["ete"], color=[COL["chaleur"] if (v > 0 and a >= 2004) else ("#f2b99b" if v > 0 else "#ddd8d0") for a, v in zip(F["an"], F["ete"])], width=.8)
    a1.yaxis.set_major_formatter(milliers); a1.set_title("Excès de juin à septembre")
    a2.bar(T["jours"]["an"], T["jours"]["v"], color=[COL["chaleur"] if a >= 2004 else "#f2b99b" for a in T["jours"]["an"]], width=.8); a2.set_title("Jours de chaleur extrême")
    P = T["periodes"]; a3.bar([p["p"] for p in P], [p["rr"] for p in P], color=[COL["chaleur"], "#eb9466", "#f2b99b"][:len(P)],
                                yerr=[[p["rr"] - p["lo"] for p in P], [p["hi"] - p["rr"] for p in P]], capsize=3, ecolor=INK2)
    a3.set_title("% de décès par °C"); a3.tick_params(axis="x", labelsize=6.5)
    fig.tight_layout(); save(fig, "chaleur")


def plan():
    H = D["H"]; fig, ax = plt.subplots(figsize=(6.4, 2.4))
    ax.scatter(H["an"], H["v"], s=12, color=[COL["chaleur"] if a >= 2004 else MUTED for a in H["an"]])
    av = [i for i, a in enumerate(H["an"]) if a < 2004]; ap = [i for i, a in enumerate(H["an"]) if a >= 2004]
    for ix in (av, ap): ax.plot([H["an"][i] for i in ix], [H["fit"][i] for i in ix], color=INK, lw=1.2)
    ax.axvline(2003.5, color=ACC, ls=":", lw=1); ax.yaxis.set_major_formatter(milliers); ax.set_title("Excès estival annuel (2003 exclu) et droites des séries interrompues")
    save(fig, "plan")


def carte():
    g = json.loads((ROOT / "app" / "geo" / "departements.geojson").read_text(encoding="utf-8")); smr = D["G"]["ind"]["smr"]
    polys, cols = [], []
    cm = matplotlib.colors.TwoSlopeNorm(vmin=min(smr.values()), vcenter=100, vmax=max(smr.values()))
    cmap = matplotlib.colors.LinearSegmentedColormap.from_list("s", [COL["hiver"], "#f6f3ee", ACC])
    for f in g["features"]:
        code = f["properties"].get("code") or f["properties"].get("dep")
        geo = f["geometry"]; rings = geo["coordinates"] if geo["type"] == "Polygon" else [p[0] for p in geo["coordinates"]]
        for r in (rings if geo["type"] == "MultiPolygon" else rings[:1]):
            xy = np.array(r, dtype=float); xy[:, 1] = np.degrees(np.log(np.tan(np.pi / 4 + np.radians(xy[:, 1]) / 2)))   # Mercator, en degrés comme x
            polys.append(xy); cols.append(cmap(cm(smr[code])) if code in smr else "#e9e7e3")
    fig, ax = plt.subplots(figsize=(4.2, 4.2))
    ax.add_collection(PolyCollection(polys, facecolors=cols, edgecolors="white", linewidths=.3))
    allp = np.vstack(polys); ax.set_xlim(allp[:, 0].min(), allp[:, 0].max()); ax.set_ylim(allp[:, 1].min(), allp[:, 1].max())
    ax.set_aspect("equal"); ax.axis("off")
    sm = matplotlib.cm.ScalarMappable(norm=cm, cmap=cmap); cb = fig.colorbar(sm, ax=ax, fraction=.035, pad=.01); cb.ax.tick_params(labelsize=7); cb.outline.set_visible(False)
    ax.set_title("SMR 2015-2019 (100 = France, à âge et sexe égaux)"); save(fig, "carte")


def niveau():
    q = D["R"]["quint"]["smr"]; fig, ax = plt.subplots(figsize=(4.4, 2.4))
    ax.bar([f"Q{i + 1}" for i in range(len(q["m"]))], q["m"], color=[ACC, "#c46a5f", "#cfc9c0", "#8fb0de", COL["hiver"]][:len(q["m"])])
    ax.axhline(100, color=MUTED, ls=":", lw=.8); ax.set_ylim(min(q["m"]) * .93, max(q["m"]) * 1.04)
    ax.set_title("SMR par quintile de niveau de vie (Q1 = plus modestes)"); save(fig, "niveau")


def solvabilite():
    I = D["I"]; top = I["top"][:10][::-1]; fig, (a1, a2) = plt.subplots(1, 2, figsize=(7.2, 2.8), gridspec_kw={"width_ratios": [1.3, 1]})
    a1.barh([t["lab"] for t in top], [t["pt"] for t in top], color=[COL[t["typ"]] for t in top], height=.6)
    a1.axvline(I["seuil"], color=ACC, lw=1.6); a1.text(I["seuil"], len(top) - .4, f" choc SII {fr(I['seuil'], 2)} pt", color=ACC, fontsize=7.2, va="top")
    a1.tick_params(axis="y", labelsize=6.8); a1.set_title("Chocs observés, en points de taux")
    h = I["gpd"]["hist"]; a2.bar(h["x"], h["y"], width=(h["x"][1] - h["x"][0]) * .9, color="#cfc9c0")
    a2.axvline(I["gpd"]["var995"], color=INK, lw=1.2); a2.axvline(150, color=ACC, lw=1.4)
    a2.text(I["gpd"]["var995"], max(h["y"]) * .9, " VaR 99,5 %", fontsize=7); a2.text(150, max(h["y"]) * .7, " choc SII", fontsize=7, color=ACC)
    a2.set_title("Charge annuelle simulée (/100 000)"); fig.tight_layout(); save(fig, "solvabilite")


def veille():
    V = D["V"]; fig, ax = plt.subplots(figsize=(7.2, 2.4))
    ct = np.array(V["ctx"]["t"], dtype="datetime64[D]"); st = np.array(V["sem"]["t"], dtype="datetime64[D]")
    ax.plot(np.concatenate([ct, st]), V["ctx"]["att"] + V["sem"]["att"], color=MUTED, ls=":", lw=1.2, label="attendu")
    ax.plot(ct, V["ctx"]["obs"], color=INK2, lw=1.2, label=f"{V['an'] - 1} (définitif)")
    ok = [o if c else None for o, c in zip(V["sem"]["obs"], V["sem"]["conso"])]
    ax.plot(st, [np.nan if v is None else v for v in ok], color=ACC, lw=2, label=f"{V['an']} (provisoire)")
    MO = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]
    ax.xaxis.set_major_locator(matplotlib.dates.MonthLocator(bymonth=[1, 4, 7, 10]))
    ax.xaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, _: (lambda d: f"{MO[d.month - 1]} {d.year}")(matplotlib.dates.num2date(v))))
    ax.yaxis.set_major_formatter(milliers); ax.legend(fontsize=7.5, ncol=3, loc="upper center"); ax.set_title("Décès par semaine, jusqu'à la dernière date consolidée")
    save(fig, "veille")


def route():
    J = D["J"]; fig, (a1, a2) = plt.subplots(1, 2, figsize=(7.2, 2.3))
    a1.bar(J["an"], J["v"], color=[COL["covid"] if a == 2020 else ACC for a in J["an"]], width=.8); a1.yaxis.set_major_formatter(milliers); a1.set_title("Tués sur la route par an")
    m = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]
    a2.plot(range(12), J["saison"], color=ACC, lw=2, marker="o", ms=3, label="route"); a2.plot(range(12), J["saison_tot"], color=COL["hiver"], lw=1.6, marker="o", ms=3, label="toutes causes")
    a2.axhline(1, color=MUTED, ls=":", lw=.7); a2.set_xticks(range(12), m); a2.legend(fontsize=7.5); a2.set_title("Indice mensuel : deux saisonnalités opposées")
    fig.tight_layout(); save(fig, "route")


def sante():
    S = D["S"]; fig, ax = plt.subplots(figsize=(6.4, 2.3))
    ax.plot(S["an"], S["trend"], color=MUTED, ls="--", lw=1.2, label="tendance 2006-2019")
    ax.plot(S["an"], S["tot"], color=INK, lw=1.8, label="dépense observée")
    ax.fill_between(S["an"], S["trend"], S["tot"], where=np.array(S["tot"]) > np.array(S["trend"]), color=ACC, alpha=.25, label="surcoût")
    ax.xaxis.set_major_locator(matplotlib.ticker.MaxNLocator(integer=True)); ax.legend(fontsize=7.5); ax.set_title("Dépense courante de santé (Md€)"); save(fig, "sante")


def tout():
    for f in (pouls, tendance, decomposition, rythme, hebdo, top_chocs, attribution, moisson, chaleur, plan, carte, niveau, solvabilite, veille, route, sante):
        f(); print("   figure", f.__name__)


if __name__ == "__main__":
    tout()
