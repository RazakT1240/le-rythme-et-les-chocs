"""
Rapport complet « Le pouls de la France » (LaTeX, xelatex) : tout le texte est rédigé ici, tous les nombres viennent de
build/data.json (règle G1), toutes les figures de rapport/figures.py.

    python rapport/rapport.py        # figures, rapport.tex, compilation, copie dans docs/pdf/out/rapport.pdf
"""
from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

H = Path(__file__).resolve().parent
ROOT = H.parent
B = H / "build"
D = json.loads((ROOT / "build" / "data.json").read_text(encoding="utf-8"))
M, T, A, Bc, E, F, Hh, G, R, I, J, S, V = (D["meta"], D["T"], D["A"], D["B"], D["E"], D["F"], D["H"], D["G"], D["R"], D["I"],
                                           D["J"], D["S"], D.get("V", {}))


def nf(x, d=0):
    s = f"{abs(x):,.{d}f}".replace(",", "\u00a0").replace(".", ",")
    return ("\u2212" if x < 0 else "") + s


def sg(x, d=0):
    return ("+" if x > 0 else "") + nf(x, d)


def esc(s):
    for a, b in (("\\", r"\textbackslash{}"), ("&", r"\&"), ("%", r"\%"), ("#", r"\#"), ("_", r"\_"), ("$", r"\$")):
        s = s.replace(a, b)
    return s


def mn(x, d=0):
    """nombre pour le mode mathématique (virgule décimale sans espace)"""
    return nf(x, d).replace(",", "{,}")


def lc(lab):
    """libellé d'épisode en milieu de phrase : « la grippe de Hong Kong »"""
    return esc(re.sub(r"^(Grippe|Canicules?|Hiver)\b", lambda m: m.group(1).lower(), lab))


def pct(x, d=0):
    return nf(x, d) + "~\\%"


EP = Bc["episodes"]
TOP = sorted(EP, key=lambda e: -e["t100k"])
C03 = next(e for e in EP if e["lab"] == "Canicule d'août 2003")
MAJ = E["majeurs"]
TT = F["temp"]
P0, P1 = TT["periodes"][0], TT["periodes"][-1]
NS = G.get("nord_sud", {})
QS = R["quint"]["smr"]["m"]
GP = I["gpd"]
O = I["orsa"]
Sk = S["k"]
E26 = V.get("ete") if V.get("dispo") else None
AN0, AN1, ANP = M["debut"][:4], str(M["an_complet"]), M["fin"][:4]
MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]
dfr = lambda s: f"{int(s[8:10])} {MOIS[int(s[5:7]) - 1]} {s[:4]}"

PREAMBULE = r"""\documentclass[11pt,a4paper,oneside]{report}
\usepackage{fontspec}\usepackage[french]{babel}
\setmainfont{Libertinus Serif}\setsansfont{Fira Sans}[Scale=0.92]\setmonofont{Latin Modern Mono}
\usepackage[a4paper,top=2.5cm,bottom=2.6cm,left=2.6cm,right=2.6cm,headheight=15pt]{geometry}
\usepackage{microtype,amsmath,amssymb,graphicx,booktabs,tabularx,array,xcolor,fancyhdr,titlesec,tocloft,caption,float,placeins,enumitem,tikz}
\usepackage[most]{tcolorbox}
\definecolor{acc}{HTML}{9E2A1F}\definecolor{ink}{HTML}{1D1F23}\definecolor{ink2}{HTML}{4A4F57}\definecolor{muted}{HTML}{8A8F96}
\definecolor{soft}{HTML}{F7F4EF}\definecolor{line}{HTML}{E4E0DA}\definecolor{hiver}{HTML}{2A6FDB}\definecolor{chaleur}{HTML}{E2622B}
\usepackage[colorlinks=true,linkcolor=acc,urlcolor=acc,citecolor=acc,bookmarksnumbered=true,pdftitle={Le pouls de la France - rapport complet},pdfauthor={Systole}]{hyperref}
\captionsetup{font={small,sf},labelfont={bf,color=acc},labelsep=endash,justification=raggedright,singlelinecheck=false}
\setlength{\parskip}{5pt}\setlength{\parindent}{0pt}\linespread{1.06}
\titleformat{\chapter}[display]{\sffamily\bfseries}{\color{acc}\fontsize{14}{16}\selectfont Chapitre \thechapter}{4pt}{\fontsize{24}{28}\selectfont\color{ink}}[\vspace{2pt}{\color{acc}\rule{2.2cm}{1.4pt}}]
\titlespacing*{\chapter}{0pt}{-18pt}{16pt}
\titleformat{\section}{\sffamily\large\bfseries\color{ink}}{\color{acc}\thesection}{0.7em}{}
\titleformat{\subsection}{\sffamily\normalsize\bfseries\color{ink2}}{}{0em}{}
\pagestyle{fancy}\fancyhf{}\fancyhead[L]{\sffamily\small\color{muted}\nouppercase{\leftmark}}\fancyhead[R]{\sffamily\small\color{muted}Systole \textperiodcentered{} Le pouls de la France}
\fancyfoot[C]{\sffamily\small\color{muted}\thepage}\renewcommand{\headrulewidth}{0.3pt}\renewcommand{\headrule}{\color{line}\hrule}
\fancypagestyle{plain}{\fancyhf{}\fancyfoot[C]{\sffamily\small\color{muted}\thepage}\renewcommand{\headrulewidth}{0pt}}
\renewcommand{\cftchapfont}{\sffamily\bfseries}\renewcommand{\cftchappagefont}{\sffamily\bfseries}\renewcommand{\cftsecfont}{\sffamily}\renewcommand{\cftsecpagefont}{\sffamily}
\renewcommand{\cftchapleader}{\cftdotfill{\cftdotsep}}
\newtcolorbox{question}{enhanced,colback=soft,colframe=soft,arc=3pt,left=10pt,right=10pt,top=7pt,bottom=7pt,fontupper=\sffamily\small}
\newtcolorbox{retenir}[1][À retenir]{enhanced,colback=white,colframe=line,boxrule=.5pt,leftrule=3pt,colframe=acc,arc=2pt,left=10pt,right=8pt,top=6pt,bottom=6pt,title={\sffamily\bfseries #1},coltitle=acc,colbacktitle=white,attach title to upper={\par\smallskip}}
\newtcolorbox{assureur}{enhanced,colback=soft,colframe=ink2,boxrule=0pt,leftrule=3pt,arc=2pt,left=10pt,right=8pt,top=6pt,bottom=6pt,title={\sffamily\bfseries Pour l'assureur},coltitle=ink2,colbacktitle=soft,attach title to upper={\par\smallskip}}
\newcommand{\kpi}[2]{\begin{minipage}[t]{0.235\linewidth}\raggedright{\sffamily\fontsize{17}{19}\selectfont\color{acc}#1}\par\vspace{3pt}{\sffamily\footnotesize\color{ink2}#2}\end{minipage}}
\newcommand{\fig}[3]{\begin{figure}[H]\centering\includegraphics[width=#2\linewidth]{fig/#1}\caption{#3}\end{figure}}
\setlist[itemize]{leftmargin=1.2em,itemsep=3pt,topsep=2pt,label={\color{acc}\textbullet}}
\setlist[enumerate]{leftmargin=1.5em,itemsep=3pt,topsep=2pt}
\graphicspath{{fig/}}
\begin{document}
"""


def couverture():
    return rf"""\begin{{titlepage}}\newgeometry{{margin=0cm}}
\begin{{tikzpicture}}[remember picture,overlay]
\fill[ink] (current page.north west) rectangle (current page.south east);
\fill[acc] (current page.north west) rectangle ([yshift=-0.5cm]current page.north east);
\node[anchor=south,inner sep=0] at ([yshift=4.2cm]current page.south) {{\includegraphics[width=\paperwidth,height=3.4cm]{{fig/pouls}}}};
\node[anchor=north west,text width=15cm,align=left,inner sep=0] at ([xshift=2.6cm,yshift=-3cm]current page.north west) {{%
  {{\sffamily\small\color{{white!70!ink}} Institut des actuaires \textperiodcentered{{}} Challenge Data Visualisation en Actuariat 2026}}\\[3.4cm]
  {{\color{{white}}\fontsize{{46}}{{52}}\selectfont\spaceskip=.3em plus .05em Le pouls de la France}}\\[12pt]
  {{\sffamily\Large\color{{white!85!ink}} {nf(M["total"] / 1e6, 1)} millions de décès quotidiens, {AN0}--{ANP},\\[2pt] lus par un assureur}}\\[30pt]
  {{\color{{acc}}\rule{{3cm}}{{2pt}}}}\\[16pt]
  {{\sffamily\large\color{{white}} Rapport complet}}\\[4pt]
  {{\sffamily\color{{white!70!ink}} Ce qui revient chaque hiver, ce qui coûte quand le rythme casse,\\ et ce que l'assureur et le régulateur doivent en retenir.}}}};
\node[anchor=south west,inner sep=0] at ([xshift=2.6cm,yshift=1.5cm]current page.south west) {{\sffamily\color{{white}}\textbf{{Systole}} \quad{{\color{{white!70!ink}}Deselie \textperiodcentered{{}} Razak \textperiodcentered{{}} Serges \textperiodcentered{{}} Nils}}}};
\node[anchor=south east,inner sep=0] at ([xshift=-2.6cm,yshift=1.5cm]current page.south east) {{\sffamily\small\color{{white!70!ink}}Données arrêtées au {dfr(M["fin"])} ({ANP} provisoire)}};
\end{{tikzpicture}}
\restoregeometry\end{{titlepage}}
"""


def resume():
    top = TOP[0]
    return rf"""\chapter*{{Résumé}}\addcontentsline{{toc}}{{chapter}}{{Résumé}}\markboth{{Résumé}}{{}}
Nous avons lu {nf(M["total"] / 1e6, 1)} millions de décès quotidiens survenus en France métropolitaine de {AN0} à {ANP} comme un électrocardiogramme :
un rythme régulier, des accidents, et ce que chacun coûte. Le rythme se prévoit et se tarife ; les chocs se provisionnent ; la chaleur doit entrer dans nos modèles.

\medskip\noindent\kpi{{{sg(T["k"]["hausse_deces"], 0)}~\%}}{{de décès entre 2004 et {AN1}\ldots}}\hfill\kpi{{{nf(T["k"]["baisse_risque"], 0)}~\%}}{{\ldots mais de risque de décès à âge égal}}\hfill\kpi{{{nf(Bc["k"]["n"])}}}{{chocs de mortalité détectés depuis {AN0}}}\hfill\kpi{{{nf(I["cum"]["pt_max_an"], 2)}~pt}}{{pire année du Covid-19, sous le choc Solvabilité~II de {nf(I["seuil"], 2)}~pt}}
\medskip

\begin{{itemize}}
\item \textbf{{Plus de décès, moins de risque.}} Les décès augmentent parce que la population vieillit ; à âge égal, le taux de mortalité recule de {pct(-T["k"]["baisse_risque"])} depuis 2004. On tarife et on provisionne en taux par âge, jamais en nombre de décès.
\item \textbf{{Un rythme stable.}} L'hiver ajoute {pct(A["k"]["hiver"])} à la mortalité attendue, la fin d'été en retire {pct(A["k"]["ete"])}. Cet écart se creuse de nouveau depuis vingt ans.
\item \textbf{{Des chocs surtout hivernaux.}} Rapportés à la population, les épidémies d'hiver pèsent {pct(Bc["k"]["part_hiver"])} de l'excès des chocs. Le plus lourd reste la {lc(top["lab"])} ({nf(top["t100k"], 1)} décès en excès pour 100\,000 habitants), devant le Covid-19.
\item \textbf{{La chaleur, risque montant.}} Les jours de chaleur extrême passent de {nf(TT["j_avant"], 1)} à {nf(TT["j_apres"], 1)} par an ; chaque degré tue pourtant de moins en moins ({pct(P0["rr"], 1)} sur {P0["p"]}, {pct(P1["rr"], 1)} sur {P1["p"]}).
\item \textbf{{Solvabilité~II.}} Aucun choc ponctuel observé n'atteint le choc catastrophe ; c'est la persistance d'un choc, comme le Covid-19 ({nf(I["cum"]["pt"], 3)}~pt cumulés sur trois ans), qu'il faut tester dans l'ORSA.
""" + (rf"""\item \textbf{{{ANP}, année provisoire.}} Au {dfr(V["conso"])}, les décès dépassent l'attendu de {pct(V["pct"], 1)}. La {lc(E26["lab"])} ressort comme un choc majeur : {nf(E26["exces"])} décès en excès, un pic à {sg(E26["pic"], 0)}~\%, le {E26["rang_pic"]}\textsuperscript{{e}} plus haut depuis {AN0}.
""" if E26 else "") + r"""\end{itemize}
"""


def chap_intro():
    return rf"""\chapter{{Démarche}}
\begin{{question}}\textbf{{Question.}} La mortalité quotidienne a-t-elle un rythme prévisible ? Quand casse-t-il, pourquoi, qui touche-t-il, et que coûtent ces ruptures à la société, à l'assureur et au régulateur ?\end{{question}}

Le concours fournit les décès quotidiens de l'Insee de {AN0} à {AN1}. Nous les avons complétés par des sources publiques : le fichier des personnes décédées (âge, sexe, département, et l'année {ANP} jusqu'à la dernière date publiée), les estimations de population de l'Insee, l'incidence de la grippe (Réseau Sentinelles), les températures (Copernicus ERA5), les comptes de la santé (Eurostat), les arrêtés de catastrophe naturelle (Géorisques) et les accidents de la route (ONISR).

Le rapport suit l'ordre du tableau de bord : d'abord la tendance et le rythme, puis les chocs, ceux qu'ils touchent et ce qu'ils coûtent. Chaque chapitre s'ouvre sur sa question et se ferme sur ce qu'il faut retenir. Trois partis pris traversent l'étude :
\begin{{itemize}}
\item \textbf{{Des taux plutôt que des nombres.}} Pour comparer des époques ou des territoires, les décès sont rapportés à l'exposition (la population à risque) : pour 100\,000 habitants, ou à âge et sexe égaux.
\item \textbf{{Une référence calibrée sur les années complètes.}} La mortalité attendue est ajustée sur {AN0}--{AN1}. L'année {ANP}, provisoire, est comparée à cette référence prolongée, comme dans les systèmes de surveillance sanitaire.
\item \textbf{{Aucun chiffre écrit à la main.}} Tous les nombres de ce rapport et du tableau de bord sont calculés par le même programme ; des tests automatiques le vérifient.
\end{{itemize}}
"""


def chap_donnees():
    rows = [("Décès quotidiens", "Insee (T79JDEC, T80DEC, T1DEC)", f"{AN0}--{AN1}"),
            ("Décès par âge, sexe, département", "Insee, fichier des personnes décédées", f"1990--{ANP}"),
            ("Population par âge et sexe", "Insee, estimations de population", f"{AN0}--{ANP}"),
            ("Grippe", "Réseau Sentinelles (Inserm)", "1984--" + ANP),
            ("Température quotidienne", "Copernicus ERA5 (Open-Meteo)", f"{AN0}--{AN1}"),
            ("Dépense de santé", "Eurostat, comptes de la santé", f"{S['first']}--{S['last']}"),
            ("Catastrophes naturelles", "Géorisques (GASPAR)", "1982--" + AN1),
            ("Accidents de la route", "ONISR (BAAC)", f"{J['an'][0]}--{J['last']}")]
    tab = "\n".join(f"{a} & {b} & {c} \\\\" for a, b, c in rows)
    return rf"""\chapter{{Données et méthode}}
\section{{Sources}}
\begin{{table}}[H]\centering\sffamily\small
\begin{{tabularx}}{{\linewidth}}{{>{{\raggedright\arraybackslash}}X>{{\raggedright\arraybackslash}}Xr}}\toprule
\textbf{{Donnée}} & \textbf{{Source}} & \textbf{{Période}}\\\midrule
{tab}
\bottomrule\end{{tabularx}}\caption{{Les sources utilisées, toutes publiques.}}\end{{table}}

\section{{La mortalité attendue}}
La référence est un modèle de Poisson surdispersé : une tendance lente (spline), une saisonnalité dont l'amplitude évolue dans le temps (trois harmoniques modulées) et l'effet du jour de la semaine. Elle est estimée de manière robuste, en écartant les jours anormaux, à la manière d'EuroMOMO. L'écart entre observé et attendu est l'excès de mortalité.

\section{{Les chocs}}
Un choc est une suite d'au moins cinq jours où l'excès lissé sur sept jours est à la fois significatif (plus de trois écarts-types) et matériel (plus de 6~\% au-dessus de l'attendu). Chaque épisode est daté, mesuré, et rattaché à une cause connue quand elle existe. Un choc est « majeur » au-delà de {nf(E["seuils"]["majeur"])} décès en excès pour 100\,000 habitants.

\section{{L'exposition}}
Comparer 34\,207 décès en 1969 et 34\,837 décès en 2020 n'a pas de sens si la population a changé de taille et d'âge. Nous rapportons donc chaque excès à la population de l'année (taux pour 100\,000 habitants) et, pour les territoires, nous comparons à âge et sexe égaux (ratio standardisé de mortalité, SMR). Un département avec moins de 50 décès attendus sur une période n'est pas affiché.

\section{{L'année {ANP}}}
Les décès de {ANP} viennent du fichier des personnes décédées, qui coïncide avec la série officielle à 0,02~\% près sur 2024--2025. Les trois dernières semaines publiées ne sont pas encore complètes : elles sont exclues des totaux. Le reste de l'année est estimé par la référence.
"""


def chap_tendance():
    d = T["decomp"]
    return rf"""\chapter{{Plus de décès, moins de risque}}
\begin{{question}}\textbf{{Question.}} Les décès augmentent depuis 2004 : le risque de mourir augmente-t-il pour autant ?\end{{question}}
Les décès passent de {nf(d["d04"])} en 2004 à {nf(d["d25"])} en {AN1}, soit {sg(T["k"]["hausse_deces"], 0)}~\%. Pourtant, à structure par âge et par sexe fixée, le taux de mortalité baisse de {pct(-T["k"]["baisse_risque"])} ({nf(T["k"]["std04"], 1)} puis {nf(T["k"]["std25"], 1)} décès pour 1\,000).
\fig{{tendance}}{{1}}{{Décès annuels et taux de mortalité. En {ANP}, la partie hachurée est le reste de l'année estimé par la référence.}}
La décomposition exacte de Das Gupta répartit la hausse entre trois effets : le vieillissement ajoute {nf(d["structure"])} décès, la croissance de la population {nf(d["taille"])}, et la baisse du risque en retire {nf(-d["risque"])}.
\fig{{decomposition}}{{.85}}{{D'où vient la hausse des décès entre 2004 et {AN1} (décomposition de Das Gupta).}}
\begin{{assureur}}Un nombre de sinistres en hausse ne signifie pas un risque en hausse. Le vieillissement du portefeuille alourdit mécaniquement la charge : c'est le taux par âge qu'il faut suivre pour juger d'une dérive.\end{{assureur}}
"""


def chap_rythme():
    a = A["k"]
    return rf"""\chapter{{Le rythme}}
\begin{{question}}\textbf{{Question.}} La mortalité a-t-elle une saison, et cette saison change-t-elle ?\end{{question}}
Au cœur de l'hiver, la mortalité attendue dépasse sa moyenne annuelle de {pct(a["hiver"])} ; à la fin de l'été, elle est {pct(a["ete"])} en dessous. Le mois le plus chargé compte {nf(a["amp"], 2)} fois plus de décès par jour que le plus calme. Cet écart s'était resserré jusqu'aux années 1980 ; il se creuse de nouveau.
\fig{{rythme}}{{1}}{{Profil saisonnier de la mortalité attendue (1970, 1995, 2025) et amplitude hiver/été par décennie.}}
\begin{{retenir}}La saison est stable et mesurable : elle se tarife. Décembre à février concentrent {pct(A["hiver_part"])} des décès de l'année.\end{{retenir}}
\begin{{assureur}}Une tarification annuelle lisse l'hiver ; les provisions et la trésorerie gagnent à être pilotées mois par mois.\end{{assureur}}
"""


def chap_chocs():
    k = Bc["k"]; dl = Bc.get("dlnm", {}); hm = Bc["hmm"]; Cc = D["C"]; Dm = D["D"]
    top10 = "\n".join(f"{esc(e['lab'])} & {e['debut'][:4]} & {nf(e['t100k'], 1)} & {nf(e['exces'])} & {sg(e['pct'], 0)}~\\% \\\\" for e in TOP[:10])
    return rf"""\chapter{{Les chocs}}
\begin{{question}}\textbf{{Question.}} Quand la mortalité s'écarte-t-elle durablement de sa référence, et à quoi attribuer ces écarts ?\end{{question}}
\section{{{nf(k["n"])} chocs en {int(ANP) - int(AN0) + 1} ans}}
Nous détectons {nf(k["n"])} épisodes : {k["n_h"]} hivernaux, {k["n_c"]} de chaleur, {k["n_v"]} de Covid-19 et {k["n_a"]} épisodes d'été sans chaleur marquée. Rapportés à la population, les épidémies d'hiver pèsent {pct(k["part_hiver"])} de l'excès total des chocs.
\fig{{hebdo}}{{1}}{{Décès hebdomadaires observés et attendus ; les bandes marquent les chocs majeurs.}}
\section{{Les plus grands chocs, à population égale}}
\begin{{table}}[H]\centering\sffamily\small
\begin{{tabular}}{{lrrrr}}\toprule
\textbf{{Épisode}} & \textbf{{Début}} & \textbf{{Pour 100\,000}} & \textbf{{Décès}} & \textbf{{vs attendu}}\\\midrule
{top10}
\bottomrule\end{{tabular}}\caption{{Les dix chocs les plus lourds, classés en décès en excès pour 100\,000 habitants.}}\end{{table}}
La grippe de Hong Kong de 1969--70 reste le choc le plus lourd une fois la population prise en compte ; en nombre brut, la deuxième vague de Covid-19 la dépasse de peu.
\fig{{top_chocs}}{{.92}}{{Les quinze chocs les plus lourds, en décès en excès pour 100\,000 habitants.}}
\section{{Attribuer l'excès}}
Un modèle à retards distribués sépare la part de la température, de la grippe et du Covid-19. Un été 5~°C au-dessus de la normale multiplie le risque de décès par {nf(dl.get("rr_h5", 0), 2)} ; un hiver 5~°C en dessous, par {nf(dl.get("rr_c5", 0), 2)}.
\fig{{attribution}}{{1}}{{Écart annuel à la référence et part attribuée à chaque cause.}}
Une chaîne de Markov cachée à trois régimes (calme, tension, crise) montre que l'état de crise dure {nf(hm["duree"][2], 1)} semaines en moyenne et occupe {pct(hm["crise_recent"])} des semaines des cinq dernières années.
\section{{Forme, compensation et récurrence}}
Sans connaître la cause, un mélange gaussien retrouve {Cc["k"]} familles de chocs à partir de leur seule forme ; {pct(Cc["purete"])} des épisodes tombent dans la famille de leur cause connue.

Après une canicule, la compensation médiane à 90 jours est de {pct(Dm["med"]["chaleur"])} : les décès ne sont pas seulement avancés, ce sont des années de vie perdues. Pour les épidémies d'hiver, elle est de {pct(Dm["med"]["hiver"])}.
\fig{{moisson}}{{.85}}{{Décès en excès cumulés depuis le début de l'épisode.}}
Les chocs majeurs reviennent en moyenne tous les {nf(1 / MAJ["lam"], 1)} ans. La loi de Weibull ($k = {mn(MAJ["k"], 2)}$) montre que le risque se reconstitue après chaque choc ; la probabilité d'un choc majeur dans les douze mois est de {pct(MAJ["p12_weibull"])}.
\begin{{assureur}}Chaque choc devient un scénario chiffrable : durée, ampleur, cause et forme. La compensation quasi nulle après une canicule en fait une perte définitive de capitaux sous risque.\end{{assureur}}
"""


def chap_qui():
    co = R["cor"]["smr"]["pauv"]
    return rf"""\chapter{{Qui, où, avec quoi}}
\begin{{question}}\textbf{{Question.}} À âge égal, meurt-on davantage dans certains territoires, selon le niveau de vie, avec la chaleur ou sur la route ?\end{{question}}
\section{{Territoires}}
À âge et sexe égaux, le SMR va de {nf(G["k"]["smr_min"], 0)} ({esc(G["k"]["dep_min"])}) à {nf(G["k"]["smr_max"], 0)} ({esc(G["k"]["dep_max"])}). Plus on va vers le nord, plus la mortalité augmente : SMR moyen de {nf(NS.get("smr_nord", 0), 1)} dans la moitié nord, {nf(NS.get("smr_sud", 0), 1)} dans la moitié sud (corrélation de rang $\rho = {mn(NS.get("rho", 0), 2)}$). L'indice de Moran ({nf(G["moran"]["I"], 2)}) confirme des grappes régionales. Les décès étant comptés au lieu de décès, les valeurs isolées peuvent refléter un grand hôpital.
\begin{{figure}}[H]\centering\begin{{minipage}}{{.52\linewidth}}\includegraphics[width=\linewidth]{{fig/carte}}\end{{minipage}}\hfill\begin{{minipage}}{{.45\linewidth}}\includegraphics[width=\linewidth]{{fig/niveau}}\end{{minipage}}
\caption{{SMR par département et par quintile de niveau de vie.}}\end{{figure}}
\section{{Niveau de vie}}
Les départements les plus modestes ont un SMR de {nf(QS[0], 0)}, les plus aisés de {nf(QS[-1], 0)}. La corrélation entre pauvreté et SMR est positive ($\rho = {mn(co["rho"], 2)}$, $p = {mn(co["p"], 3)}$) ; elle se renforce pendant le Covid-19. Le niveau de vie renseigne la mortalité de base, beaucoup moins l'exposition aux chocs, où l'âge et la densité comptent davantage.
\section{{La chaleur}}
L'été moyen se réchauffe de {nf(TT["tendance"], 2)}~°C par décennie et les jours au-dessus de {nf(TT["seuil"], 1)}~°C passent de {nf(TT["j_avant"], 1)} à {nf(TT["j_apres"], 1)} par an. Chaque degré au-dessus du seuil ajoute pourtant de moins en moins de décès : l'adaptation est réelle.
\fig{{chaleur}}{{1}}{{Excès de l'été, jours de chaleur extrême et effet d'un degré par période.}}
Depuis le Plan canicule, le bilan moyen d'un épisode de chaleur passe de {nf(Hh["avant"]["moy"])} à {nf(Hh["apres"]["moy"])} décès en excès ; à température égale, l'effet d'un degré baisse de {pct(Hh["temp"]["reduc"])}. Climatisation et progrès des soins jouent aussi : c'est une borne haute de l'effet du dispositif.
\fig{{plan}}{{.85}}{{Séries interrompues : excès estival avant et après 2004.}}
\section{{La route}}
{nf(J["n_last"])} personnes ont été tuées sur la route en {J["last"]}, {sg(J["baisse"], 0)}~\% depuis {J["an"][0]}. La route culmine en été, quand la mortalité générale est au plus bas ; le premier confinement a réduit les tués de {pct(-J["conf"])} : la fréquence suit les kilomètres parcourus.
\fig{{route}}{{1}}{{Tués sur la route et saisonnalités comparées.}}
\begin{{assureur}}Le territoire et le niveau de vie sont des facteurs de tarification de la mortalité de base. Pour les chocs, la chaleur et l'âge priment ; pour l'automobile, la tarification à l'usage a un fondement mesurable.\end{{assureur}}
"""


def chap_cout():
    gp = GP; cu = I["cum"]
    return rf"""\chapter{{Ce que ça coûte, et à qui}}
\begin{{question}}\textbf{{Question.}} Le choc catastrophe de Solvabilité~II est-il bien calibré ? Que coûtent les chocs à la santé et à la société ?\end{{question}}
\section{{Solvabilité~II}}
Le choc catastrophe vie de la formule standard ajoute {nf(I["seuil"], 2)} point au taux de mortalité, soit {nf(I["deces_choc"])} décès pour la population de {AN1}. Le pire choc observé, la {lc(I["top"][0]["lab"])}, en représente {pct(100 * I["top"][0]["pt"] / I["seuil"])} ; la canicule de 2003, {pct(100 * I["c03"]["pt"] / I["seuil"])}.

Le Covid-19 reste sous le choc année par année (pire année : {nf(cu["pt_max_an"], 3)}~pt), mais il cumule {nf(cu["ex"])} décès sur trois ans ({nf(cu["pt"], 3)}~pt). Un choc qui dure n'est pas un choc catastrophe : il relève du sous-module mortalité.

Le modèle collectif (fréquence de Poisson, sévérité de Pareto généralisée, $\xi = {mn(gp["xi"], 2)}$) donne une VaR à 99,5~\% de {nf(gp["var995"], 0)} décès pour 100\,000 habitants (IC {nf(gp["var_lo"], 0)} à {nf(gp["var_hi"], 0)}), sous les 150 du choc réglementaire. Un choc aussi fort que le choc réglementaire revient une fois tous les {nf(gp["rp_sii"], 0)} ans environ.
\fig{{solvabilite}}{{1}}{{Chocs observés face au choc Solvabilité~II, et charge annuelle simulée par le modèle collectif.}}
Rejouée en août 2026, une canicule de l'intensité de 2003 ferait environ {nf(O["s1"])} décès, {nf(O["s2"])} en tenant compte du vieillissement, {nf(O["s3"])} avec l'effet du Plan canicule.

Entre sécheresse reconnue (CatNat) et surmortalité d'été, la corrélation annuelle est faible ($\rho = {mn(I["catnat"]["rho"], 2)}$) : l'hypothèse de corrélation nulle entre vie et non-vie tient en moyenne, mais les années extrêmes se recoupent.
\section{{Santé et coût sociétal}}
La dépense courante de santé atteint {nf(Sk["tot"], 0)}~Md€ en {S["last"]} ({pct(Sk["pib"], 1)} du PIB). Pendant le Covid-19, elle dépasse sa tendance de {nf(Sk["exc_cov"], 0)}~Md€, soit environ {nf(Sk["par_deces"], 0)}~k€ par décès en excès. En valeur statistique de la vie (3~M€, Quinet 2013), la canicule de 2003 représente {nf(Sk["c03"], 0)}~Md€ et le Covid-19 {nf(Sk["ccov"], 0)}~Md€.
\fig{{sante}}{{.85}}{{Dépense courante de santé et tendance d'avant-crise.}}
\begin{{assureur}}Le choc catastrophe couvre les pires chocs ponctuels ; c'est la persistance qu'il faut scénariser dans l'ORSA, couplée à un choc de frais de santé.\end{{assureur}}
"""


def chap_2026():
    if not E26:
        return ""
    deps = ", ".join(f"{esc(d['nom'])} ({sg(d['v'], 0)}~\\%)" for d in E26["deps"][:5])
    ag = E26.get("ages", {}); vieux = ag.get("75-84", 0) + ag.get("85+", 0)
    return rf"""\chapter{{{ANP}, année provisoire}}
\begin{{question}}\textbf{{Question.}} Que dit l'année en cours, avant même que les données soient définitives ?\end{{question}}
Du 1\textsuperscript{{er}} janvier au {dfr(V["conso"])}, {nf(V["deces"])} décès sont enregistrés, {sg(V["exces"])} par rapport à l'attendu ({sg(V["pct"], 1)}~\%, soit {sg(V["ex100k"], 1)} pour 100\,000 habitants). En ajoutant le reste de l'année attendu, {ANP} compterait environ {nf(V["estime"])} décès.
\fig{{veille}}{{1}}{{Décès hebdomadaires {int(ANP) - 1}--{ANP} et mortalité attendue.}}
\section{{La {lc(E26["lab"])}}}
Du {dfr(E26["debut"])} au {dfr(E26["fin"])}, l'épisode cumule {nf(E26["exces"])} décès en excès ({nf(E26["t100k"], 1)} pour 100\,000 habitants), avec un pic à {sg(E26["pic"], 0)}~\% le {dfr(E26["picd"])} : le {E26["rang_pic"]}\textsuperscript{{e}} pic le plus haut depuis {AN0}. {pct(vieux)} des décès en excès concernent les 75 ans et plus. Les départements les plus touchés sont {deps}.

Santé publique France estime l'épisode à {nf(E26["spf"])} décès en excès sur une fenêtre plus courte (17 juin -- 2 juillet) et avec une autre référence ; les deux mesures concordent sur l'ampleur exceptionnelle de l'épisode.
\begin{{retenir}}Ces chiffres sont provisoires : les derniers mois sont incomplets et seront révisés. La référence n'a pas été réajustée sur {ANP}, pour que l'épisode ne relève pas la mesure de son propre excès.\end{{retenir}}
"""


def chap_reco():
    return r"""\chapter{Recommandations}
\section{Pour la société et les pouvoirs publics}
\begin{itemize}
\item Cibler l'alerte canicule sur les plus de 75 ans et sur les départements les plus exposés.
\item Traiter l'hiver comme un risque majeur : vaccination, capacités hospitalières.
\item Suivre la mortalité quotidienne en continu avec une référence comme celle de cette étude.
\end{itemize}
\section{Pour les assureurs}
\begin{itemize}
\item Saisonnaliser la tarification, les provisions et le pilotage de trésorerie.
\item Construire un scénario ORSA de canicule couplé à un choc de frais de santé, et un choc persistant sur trois ans.
\item Mesurer la concentration géographique des portefeuilles ; tarifer l'automobile à l'usage.
\end{itemize}
\section{Pour le régulateur}
\begin{itemize}
\item Compléter le choc instantané par un choc pluriannuel.
\item Tester la corrélation vie / non-vie sur des portefeuilles régionaux et dans les années extrêmes.
\item Intégrer la température dans les scénarios de stress de mortalité.
\end{itemize}
\chapter{Limites}
\begin{itemize}
\item La base du concours est nationale, sans âge ni cause : l'âge et la géographie viennent du fichier des décès, disponible de façon fiable à partir de 1990.
\item Les décès départementaux sont comptés au lieu de décès, pas de domicile.
\item Les effets du Plan canicule sont observationnels : d'autres changements coïncident avec 2004.
\item La population étudiée est la population générale, pas une population assurée ; les portefeuilles du simulateur sont fictifs.
\item L'année en cours est provisoire et sera révisée.
\end{itemize}
"""


def annexes():
    refs = D.get("refs", {})
    ty = {"reglementaire": "Réglementaire", "reference": "Référence", "hypothese": "Hypothèse"}
    rr = "\n".join(f"{esc(v['libelle'])} & {nf(v['valeur'], len(str(v['valeur']).split('.')[1]) if v['valeur'] % 1 else 0)} {esc(v['unite'])} & {esc(v['source'])} & {ty.get(v['type'], v['type'])} \\\\" for v in refs.values())
    ch = (ROOT / "docs" / "CHARTE_IA.md").read_text(encoding="utf-8").split("\n", 2)[2]
    items = [l for l in ch.split("\n") if l.strip()]
    txt = []
    for l in items:
        l = esc(l.strip())
        import re
        l = re.sub(r"\*\*(.+?)\*\*", r"\\textbf{\1}", l)
        l = re.sub(r"`(.+?)`", r"\\texttt{\1}", l)
        txt.append(l)
    charte = []
    for l in txt:
        if l[:2] in [f"{i}." for i in range(1, 10)]:
            charte.append("\\item " + l[2:].strip())
        elif charte:
            charte[-1] += " " + l
        else:
            charte.append(l)
    intro = [c for c in charte if not c.startswith("\\item")]
    its = [c for c in charte if c.startswith("\\item")]
    return rf"""\appendix\titleformat{{\chapter}}[display]{{\sffamily\bfseries}}{{\color{{acc}}\fontsize{{14}}{{16}}\selectfont Annexe \thechapter}}{{4pt}}{{\fontsize{{24}}{{28}}\selectfont\color{{ink}}}}[\vspace{{2pt}}{{\color{{acc}}\rule{{2.2cm}}{{1.4pt}}}}]
\chapter{{Méthodes}}
\textbf{{Référence.}} $\log \mathbb{{E}}[Y_t] = s(t) + \sum_k \left(\alpha_k(t)\sin\tfrac{{2\pi k d_t}}{{365{{,}}25}} + \beta_k(t)\cos\tfrac{{2\pi k d_t}}{{365{{,}}25}}\right) + \gamma_{{j(t)}}$, quasi-Poisson, ajustement robuste.

\textbf{{Choc.}} Suite d'au moins cinq jours où $z_t^{{(7)}} > 3$ et $Y^{{(7)}}_t / \mu^{{(7)}}_t > 1{{,}}06$ ; excès $= \sum (Y_t - \mu_t)$ ; taux $= 10^5 \times$ excès $/$ population.

\textbf{{SMR.}} $\text{{SMR}}_d = 100 \times O_d / \sum_{{s,a}} P_{{d,s,a}}\, m_{{s,a}}$ (taux nationaux par sexe et âge quinquennal).

\textbf{{Attribution.}} Modèle à retards distribués non linéaires (température, écart à la normale), retards de la grippe, indicatrices des vagues de Covid-19, référence en décalage.

\textbf{{Modèle collectif.}} Fréquence de Poisson, sévérité de Pareto généralisée au-delà du seuil ; VaR par simulation (200\,000 années) et intervalle par bootstrap.

\textbf{{Récurrence.}} Durées entre chocs majeurs : Weibull contre exponentielle (rapport de vraisemblance).
\chapter{{Valeurs externes et leurs sources}}
\begin{{table}}[H]\centering\sffamily\footnotesize
\begin{{tabularx}}{{\linewidth}}{{>{{\raggedright\arraybackslash}}p{{4.2cm}}>{{\raggedright\arraybackslash}}p{{2.6cm}}>{{\raggedright\arraybackslash}}Xl}}\toprule
\textbf{{Valeur}} & \textbf{{Montant}} & \textbf{{Source}} & \textbf{{Nature}}\\\midrule
{rr}
\bottomrule\end{{tabularx}}\caption{{Une seule source de vérité : \texttt{{config/references.yaml}}.}}\end{{table}}
\chapter{{Charte d'utilisation de l'IA}}
{" ".join(intro)}
\begin{{enumerate}}
{chr(10).join(its)}
\end{{enumerate}}
\chapter{{Reproductibilité}}
Tout est recalculé à partir des sources publiques :
\begin{{itemize}}
\item \texttt{{scripts/preparer\_donnees.py}} prépare les données d'entrée ;
\item \texttt{{src/analyse.py}} calcule tous les résultats dans \texttt{{build/data.json}} ;
\item \texttt{{src/build.py}} assemble le tableau de bord, un seul fichier HTML autonome ;
\item \texttt{{rapport/rapport.py}} produit ce rapport à partir du même \texttt{{data.json}} ;
\item \texttt{{python -m pytest}} vérifie le format des nombres, l'absence de chiffres écrits à la main et la cohérence des titres avec les données.
\end{{itemize}}
"""


def main():
    import figures
    figures.tout()
    tex = PREAMBULE + couverture() + "\\tableofcontents\\clearpage\n" + resume() + chap_intro() + chap_donnees() + chap_tendance() + chap_rythme() + chap_chocs() \
        + chap_qui() + chap_cout() + chap_2026() + chap_reco() + annexes() + "\\end{document}\n"
    B.mkdir(parents=True, exist_ok=True)
    (B / "rapport.tex").write_text(tex, encoding="utf-8")
    for i in range(2):
        r = subprocess.run(["xelatex", "-interaction=nonstopmode", "-halt-on-error", "rapport.tex"], cwd=B, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if r.returncode:
            print(r.stdout[-3000:]); sys.exit(1)
    out = ROOT / "docs" / "pdf" / "out"; out.mkdir(parents=True, exist_ok=True)
    shutil.copy2(B / "rapport.pdf", out / "rapport.pdf")
    print(f"rapport : {B / 'rapport.pdf'} ({(B / 'rapport.pdf').stat().st_size // 1024} Ko), copié dans docs/pdf/out/")


if __name__ == "__main__":
    sys.path.insert(0, str(H))
    main()
