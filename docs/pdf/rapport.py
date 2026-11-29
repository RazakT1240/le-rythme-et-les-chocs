"""Génère le rapport complet LaTeX (docs/build/rapport.tex) à partir du contenu extrait du tableau de bord."""
import json
import re
from pathlib import Path
from latexlib import esc, h2l, check, legend, table, cap_case

H = Path(__file__).resolve().parent
B = H / "build"
C = json.load(open(B / "content.json", encoding="utf-8"))
PAGES = {p["id"]: p for p in C["pages"]}
K = C["data"]["k"]
META = C["data"]["meta"]
nf = lambda x, d=0: f"{x:,.{d}f}".replace(",", "\u202f").replace(".", ",")

PREAMBLE = r"""\documentclass[11pt,a4paper]{report}
\usepackage{fontspec}\setmainfont{Latin Modern Roman}[SmallCapsFont={Latin Modern Roman Caps}]\setsansfont{Latin Modern Sans}\setmonofont{Latin Modern Mono}
\usepackage{polyglossia}\setdefaultlanguage{french}
\usepackage[a4paper,top=2.6cm,bottom=2.6cm,left=2.5cm,right=2.5cm,headheight=14pt]{geometry}
\usepackage{microtype,amsmath,amssymb,graphicx,booktabs,tabularx,array,xcolor,fancyhdr,titlesec,tocloft,caption,float,placeins,enumitem,adjustbox,tikz}
\usepackage[most]{tcolorbox}
\definecolor{accent}{RGB}{163,39,29}\definecolor{ink}{RGB}{29,31,35}\definecolor{muted}{RGB}{110,114,120}\definecolor{soft}{RGB}{248,244,238}\definecolor{line}{RGB}{220,214,204}
\usepackage[colorlinks=true,linkcolor=accent,citecolor=accent,urlcolor=accent,bookmarksnumbered=true,pdftitle={Gestion du risque de mortalité journalière - Rapport complet - ACTUAVIZ DRS},pdfauthor={ACTUAVIZ DRS : Deselie, Razak, Serges, Nils}]{hyperref}
\captionsetup{font=small,labelfont={bf,color=accent},labelsep=endash,justification=raggedright,singlelinecheck=false}
\captionsetup[table]{position=top,skip=6pt}
\setlength{\parskip}{4pt}\setlength{\parindent}{0pt}
\renewcommand{\arraystretch}{1.18}
\titleformat{\chapter}[display]{\normalfont\huge\bfseries}{\color{accent}\fontsize{54}{54}\selectfont\thechapter}{6pt}{\Huge\rmfamily\bfseries\color{ink}}[\vspace{4pt}{\color{accent}\titlerule[1.2pt]}]
\titlespacing*{\chapter}{0pt}{-10pt}{22pt}
\titleformat{\section}{\normalfont\Large\bfseries\color{ink}}{\color{accent}\thesection}{0.8em}{}
\titleformat{\subsection}{\normalfont\large\bfseries\color{ink}}{\color{accent}\thesubsection}{0.8em}{}
\pagestyle{fancy}\fancyhf{}
\fancyhead[L]{\small\color{muted}\nouppercase{\leftmark}}\fancyhead[R]{\small\color{muted}ACTUAVIZ DRS \textperiodcentered{} Risque de mortalité journalière}
\fancyfoot[C]{\small\thepage}\renewcommand{\headrulewidth}{0.4pt}
\fancypagestyle{plain}{\fancyhf{}\fancyfoot[C]{\small\thepage}\renewcommand{\headrulewidth}{0pt}}
\renewcommand{\cftchapleader}{\cftdotfill{\cftdotsep}}\renewcommand{\cftfigpresnum}{Figure~}\renewcommand{\cfttabpresnum}{Tableau~}
\setlength{\cftfignumwidth}{5.6em}\setlength{\cfttabnumwidth}{6.2em}
\gappto\captionsfrench{\renewcommand{\figurename}{Figure}\renewcommand{\tablename}{Tableau}\renewcommand{\listfigurename}{Liste des figures}\renewcommand{\listtablename}{Liste des tableaux}\renewcommand{\contentsname}{Sommaire}\renewcommand{\bibname}{Bibliographie}}
\newtcolorbox{retenir}[1][À retenir]{enhanced,breakable,colback=soft,colframe=accent,boxrule=0pt,leftrule=3pt,arc=2pt,left=10pt,right=8pt,top=6pt,bottom=6pt,
  title={\textbf{#1}},coltitle=accent,colbacktitle=soft,attach title to upper={\par\smallskip},fonttitle=\small\scshape}
\newtcolorbox{lecture}{enhanced,breakable,colback=white,colframe=line,boxrule=0.5pt,arc=2pt,left=8pt,right=8pt,top=4pt,bottom=4pt,fontupper=\small}
\newcommand{\kpi}[2]{\begin{minipage}[t]{0.235\linewidth}\raggedright{\Large\color{accent}#1}\par\vspace{2pt}{\footnotesize\color{muted}#2}\end{minipage}}
\setlist[itemize]{leftmargin=1.3em,itemsep=3pt,topsep=3pt,label={\color{accent}\textbullet}}
\graphicspath{{fig/}}
\begin{document}
"""

TITLE = r"""\begin{titlepage}
\newgeometry{margin=2.2cm}
\begin{tikzpicture}[remember picture,overlay]
  \fill[accent] (current page.north west) rectangle ([yshift=-0.55cm]current page.north east);
  \draw[accent!70,line width=1.1pt] ([xshift=2.2cm,yshift=-5.9cm]current page.north west) -- ++(4.2,0) -- ++(0.25,0.35) -- ++(0.2,-0.35) -- ++(0.8,0)
     -- ++(0.25,1.3) -- ++(0.3,-2.4) -- ++(0.25,1.1) -- ++(1.2,0) -- ++(0.2,0.3) -- ++(0.2,-0.3) -- ++(0.5,0) -- ++(0.25,1.7) -- ++(0.3,-2.9) -- ++(0.25,1.2) -- ++(7,0);
\end{tikzpicture}
\vspace*{0.6cm}
{\scshape\Large Institut des Actuaires}\par\vspace{2pt}
{\small\color{accent}\MakeUppercase{Challenge Data Visualisation en Actuariat 2026}}\par
\vspace{6.2cm}
{\small\color{muted}\MakeUppercase{Thème de l'étude}}\par\vspace{6pt}
{\fontsize{38}{42}\selectfont\bfseries Gestion du risque de\\[2pt] mortalité journalière}\par\vspace{14pt}
{\Large Analyse des chocs de mortalité en France, 1968--2025 :\\[2pt] causes, populations exposées, coûts et capital de solvabilité}\par\vspace{18pt}
{\color{accent}\rule{3cm}{1.2pt}}\par\vspace{10pt}
{\large\itshape « Le rythme se tarife, les chocs se provisionnent,\\ la chaleur doit entrer dans nos modèles. »}\par
\vfill
{\Large\bfseries ACTUAVIZ {\color{accent}DRS}}\par\vspace{4pt}
{\large Deselie \textperiodcentered{} Razak \textperiodcentered{} Serges \textperiodcentered{} Nils}\par\vspace{18pt}
{\small\color{muted} Rapport complet accompagnant le tableau de bord interactif «~Le pouls de la France~» (fichier HTML autonome).\\
Données arrêtées au 31 décembre 2025 \textperiodcentered{} Rapport compilé avec \LaTeX{} le \today.}
\restoregeometry
\end{titlepage}
"""


def figure(it, caption, sub, leg, wide=False):
    f = it["file"]
    if f.endswith(".png"):
        from PIL import Image
        j = f[:-4] + ".jpg"; Image.open(B / "fig" / f).convert("RGB").save(B / "fig" / j, quality=82, optimize=True); f = j
        w = 0.95 if it.get("w", 800) > 700 else 0.62
    else:
        w = round(min(1.0, it["w"] / 760) * 0.98, 2)
        w = max(w, 0.62)
    note = h2l(sub)
    return (f"\\begin{{figure}}[htbp]\\centering\n\\includegraphics[width={w}\\linewidth,height=0.40\\textheight,keepaspectratio]{{{f}}}{legend(leg)}\n"
            f"\\caption[{esc(caption)}]{{\\textbf{{{esc(caption)}.}} {note}}}\n\\end{{figure}}\n")


def section(pid, title=None):
    p = PAGES[pid]
    out = [f"\\section{{{esc(title or p['nav'])}}}\\label{{sec:{pid}}}\n"]
    out.append(f"{{\\large\\itshape {esc(p['title'])}}}\\par\\smallskip\n")
    if p.get("sub"):
        out.append(f"{h2l(p['sub'])}\\par\n")
    if p.get("note"):
        rows = "\n".join(f"\\item[\\textbf{{{esc(a)}.}}] {h2l(b)}" for a, b in p["note"][1])
        out.append("\\begin{lecture}\\textbf{\\color{accent}Note de lecture}\\begin{description}[leftmargin=0pt,itemsep=1pt,font=\\normalfont]\n"
                   + rows + "\n\\end{description}\\end{lecture}\n")
    if p.get("kpis"):
        out.append("\\par\\medskip\\noindent" + "\\hfill".join(f"\\kpi{{{esc(v)}}}{{{h2l(l)}}}" for v, l in p["kpis"][:4]) + "\\par\\medskip\n")
    for bl in p["blocks"]:
        if bl["t"] == "ins":
            out.append("\\begin{retenir}\\begin{itemize}\n" + "\n".join("\\item " + h2l(x) for x in bl["li"]) + "\n\\end{itemize}\\end{retenir}\n")
            continue
        items = bl["items"]
        for j, it in enumerate(items):
            cap = bl["h"] + (f" ({j + 1}/{len(items)})" if len(items) > 1 and it["k"] == items[0]["k"] else "")
            if it["k"] in ("plot", "img"):
                out.append(figure(it, cap if not (len(items) > 1 and it["k"] == "plot" and items[0]["k"] == "table") else bl["h"] + " : critère de sélection", bl["s"], bl.get("leg") if j == 0 or it["k"] == "plot" else []))
            elif it["k"] == "table":
                rows = it["rows"]
                if rows and cap_case(rows[0][-1]).lower().startswith("distribution"):
                    rows = [r[:-1] if len(r) == len(rows[0]) else r for r in rows]
                out.append(table(rows, f"\\textbf{{{esc(bl['h'])}}}", h2l(bl["s"]), size="\\small" if len(rows[0]) < 7 else "\\footnotesize"))
    out.append("\\FloatBarrier\n")
    return "".join(out)


k = K
attrib = k["attrib"]; tot_at = sum(max(0, v) for v in attrib.values())
pct = {a: 100 * max(0, v) / tot_at for a, v in attrib.items()}
sim = C["sim"]

RESUME = rf"""\chapter*{{Résumé}}\addcontentsline{{toc}}{{chapter}}{{Résumé}}\markboth{{Résumé}}{{Résumé}}
La mortalité française bat comme un cœur : un rythme saisonnier régulier, plus rapide l'hiver, plus lent en fin d'été. Ce rapport lit cinquante-huit ans de décès quotidiens
(1968--2025, {nf(META['total'] / 1e6, 1)} millions de décès) et en fait un \emph{{risque}} à mesurer, expliquer, chiffrer et couvrir : celui des chocs qui rompent ce rythme.

\textbf{{Le rythme.}} Une référence quasi-Poisson à saisonnalité évolutive décrit la mortalité attendue chaque jour. L'amplitude hiver/été est passée de $\times${nf(k['amp']['amp50'], 2)}
dans les années 1950 à $\times${nf(k['amp']['ampmin'], 2)}, puis remonte à $\times${nf(k['amp']['amp20'], 2)} : la saisonnalité se ré-accentue.

\textbf{{Les chocs.}} {k['B']['n']} épisodes de surmortalité sont détectés : {k['B']['n_h']} hivernaux, {k['B']['n_c']} de chaleur, {k['B']['n_v']} vagues de Covid-19.
Les épidémies d'hiver portent {k['B']['part_hiver']}~\% de l'excès. Un modèle à retards distribués attribue la surmortalité 1985--2025 à la grippe ({nf(pct.get('grippe', 0))}~\%),
au Covid-19 ({nf(pct.get('covid', 0))}~\%), au froid ({nf(pct.get('froid', 0))}~\%) et à la chaleur ({nf(pct.get('chaleur', 0))}~\%). Un jour d'été à +5~\textdegree C au-dessus de la normale multiplie
le risque de décès par {nf(k['dl']['rr_h5'], 2)}. Les chocs ont des signatures reconnaissables ({k['C']['k']} groupes, {nf(k['C']['pur'])}~\% d'accord avec les causes connues) ;
la chaleur ne produit pas d'effet moisson et les chocs majeurs suivent une loi de Weibull ($k = {nf(k['E']['k'], 2)}$).

\textbf{{La chaleur et l'action publique.}} Les jours de chaleur extrême passent de {nf(k['F']['j_av'], 1)} à {nf(k['F']['j_ap'], 1)} par an, mais l'effet d'un degré a baissé
de {k['H']['reduc']}~\% après le Plan canicule de 2004 (au plus {nf(k['H']['evites'])} décès évités, borne haute).

\textbf{{Territoires.}} À âge égal, le SMR départemental va de {nf(k['G']['k']['smr_min'])} à {nf(k['G']['k']['smr_max'])} ; il forme des grappes régionales
(I de Moran = {nf(k['G']['moran']['I'], 2)}) et croît avec la pauvreté ($\rho = {nf(k['R']['cor']['rho'], 2)}$) : {nf(k['R']['ecart'], 1)} points d'écart entre les quintiles extrêmes de niveau de vie.

\textbf{{Assurance et régulation.}} Le Covid-19 a cumulé {nf(k['I']['cum']['pt'], 2)}~point de mortalité sur trois ans, au-delà du choc catastrophe instantané de 0,15~point de Solvabilité~II.
La sécheresse reconnue en catastrophe naturelle suit la chaleur estivale ($\rho = {nf(k['N']['temp']['rho'], 2)}$) ; l'épidémie a coûté {nf(k['S']['exc_cov'], 0)}~Md\texteuro{{}} de dépense de santé en excès.
Un simulateur de modèle interne montre que le capital requis dépend fortement de l'âge du portefeuille : {esc(sim['profils'][1]['kpis'][3][0])} pour une prévoyance de 500\,000 actifs,
{esc(sim['profils'][3]['kpis'][3][0])} pour 500\,000 seniors.

\textbf{{Mots-clés :}} mortalité, surmortalité, saisonnalité, canicule, grippe, Covid-19, DLNM, Markov caché, théorie des valeurs extrêmes, Solvabilité~II, ORSA, catastrophes naturelles, visualisation de données.
"""

SRC = [["Décès quotidiens, mensuels, annuels (base du concours)", "Insee, publication 9053719 (T79JDEC, T79MDEC, T80DEC, T1DEC)", "insee9053719"],
       ["Population par département, sexe et âge, 1975--2026", "Insee, publication 8721456", "inseepop"],
       ["Fichier des personnes décédées (agrégé)", "Insee, data.gouv.fr", "inseedeces"],
       ["Niveau de vie, pauvreté, superficie", "Insee, comparateur de territoires (Filosofi, RP)", "filosofi"],
       ["Incidence des syndromes grippaux", "Réseau Sentinelles (Inserm, Sorbonne Université)", "sentinelles"],
       ["Température quotidienne, nationale et départementale", "Copernicus ERA5 via Open-Meteo", "era5,openmeteo"],
       ["Arrêtés de catastrophe naturelle", "Géorisques, base GASPAR", "gaspar"],
       ["Dépense courante de santé par fonction", "Eurostat, comptes de la santé (SHA 2011)", "eurostat"],
       ["Accidents corporels de la circulation", "ONISR, fichiers BAAC", "baac"]]

INTRO = r"""\chapter{Introduction}\label{chap:intro}
\section{Contexte}
La mortalité est le risque fondateur de l'actuariat. Elle est d'ordinaire décrite par des tables annuelles, lisses et tendancielles. Pourtant, vue au jour le jour,
elle a un \emph{rythme} : un battement saisonnier, plus fort l'hiver, plus faible l'été, que viennent rompre des \emph{chocs} --- épidémies de grippe, canicules, Covid-19.
Ces chocs coûtent des milliers de vies, pèsent sur le système de santé et mettent à l'épreuve les hypothèses des assureurs et du régulateur. Le réchauffement climatique,
qui multiplie les vagues de chaleur, et l'expérience du Covid-19, choc durable de trois ans, rendent leur compréhension plus nécessaire que jamais
\cite{robine2008,fouillet2006,vestergaard2020}.

\section{Problématique}
\begin{retenir}[Problématique]
\large La mortalité française suit un rythme prévisible, brisé par des chocs : pourquoi ces chocs surviennent-ils, qui frappent-ils, et que coûtent-ils à la société, aux assureurs et au régulateur ?
\end{retenir}
Le fil rouge de l'étude tient en une phrase : \textbf{le rythme se tarife, les chocs se provisionnent, la chaleur doit entrer dans nos modèles}. Le thème retenu,
la \emph{gestion du risque de mortalité journalière}, place la démarche actuarielle au centre : mesurer le risque au pas quotidien, en expliquer les chocs, en chiffrer le coût
et en déduire le capital et la couverture nécessaires. Le tableau de bord qui l'accompagne, «~le pouls de la France~», lit la mortalité comme un tracé cardiaque dont on étudie les irrégularités.

\section{Objectifs}
\begin{itemize}
\item \textbf{Mesurer} le rythme normal de la mortalité et l'évolution de sa saisonnalité depuis 1946.
\item \textbf{Détecter} les chocs et les \textbf{expliquer} : chaleur, froid, grippe, Covid-19.
\item \textbf{Caractériser} leur nature : forme, effet moisson, récurrence.
\item \textbf{Localiser} les populations et territoires exposés, en lien avec l'âge, le niveau de vie et le climat.
\item \textbf{Chiffrer} leur coût pour la société (santé), l'assureur (vie, non-vie, automobile) et le régulateur (Solvabilité~II), et en tirer un outil de \textbf{gestion des risques}.
\end{itemize}

\section{Intérêt pour les parties prenantes}
\begin{description}[leftmargin=0pt,font=\bfseries\color{accent}]
\item[Société.] La chaleur et les épidémies d'hiver tuent par milliers ; une partie de ces décès peut être évitée par l'action publique.
\item[Assureur.] Tarification saisonnière, provisionnement des chocs, scénarios ORSA, concentration géographique des portefeuilles, réassurance.
\item[Régulateur.] Le choc catastrophe de 0,15 point et la corrélation nulle entre vie et non-vie de la formule standard \cite{reg2015} sont-ils réalistes ?
\end{description}

\section{Données}
Toutes les données sont publiques et non propriétaires (tableau~\ref{tab:sources}). La base Insee des décès quotidiens fournie pour le concours en est le socle ; elle est
enrichie de neuf sources ouvertes qui apportent l'âge, la géographie, le climat, l'épidémiologie, la santé, les catastrophes naturelles et la route.
\begin{table}[htbp]\centering\small
\caption[Sources de données mobilisées]{\textbf{Sources de données mobilisées}}\label{tab:sources}
\begin{tabularx}{\linewidth}{>{\raggedright\arraybackslash}X>{\raggedright\arraybackslash}X l}\toprule
\textbf{Donnée} & \textbf{Producteur et fichier} & \textbf{Réf.} \\ \midrule
""" + "\n".join(f"{esc(a)} & {esc(b)} & \\cite{{{c}}} \\\\" for a, b, c in SRC) + r"""
\bottomrule\end{tabularx}
\par\smallskip{\footnotesize\itshape Collecte automatisée par \texttt{recuperer\_donnees.py} ; toutes les estimations sont recalculées par \texttt{analyse.py}.}
\end{table}

\section{Démarche}
La démarche enchaîne sept étapes, chacune alimentant la suivante : (1) données ; (2) référence de mortalité attendue, modèle quasi-Poisson \cite{mccullagh1989,farrington1996,noufaily2013} ;
(3) détection des chocs et régimes de Markov caché \cite{hamilton1989} ; (4) attribution des causes par modèle à retards distribués non linéaires \cite{gasparrini2010,gasparrini2015} ;
(5) nature des chocs : typologie par mélange gaussien \cite{mclachlan2000,schwarz1978}, effet moisson \cite{toulemon2008}, récurrence \cite{weibull1951} ;
(6) territoires : SMR, autocorrélation spatiale \cite{moran1950,anselin1995} ; (7) risque : modèle collectif Poisson $\times$ Pareto généralisée \cite{pickands1975,embrechts1997,mcneil2015},
Solvabilité~II, ORSA, santé et simulateur de capital. Les formules sont rassemblées en annexe~\ref{chap:methodo}.

\section{Plan du rapport}
Le chapitre~\ref{chap:synthese} résume les résultats. Les chapitres~\ref{chap:rythme} à \ref{chap:assurance} détaillent les analyses, regroupées par thème ; le chapitre~\ref{chap:risque}
présente le simulateur de gestion des risques ; le chapitre~\ref{chap:conclusion} conclut et formule des recommandations. Chaque section s'ouvre sur une \emph{note de lecture}
(question, données, modèle, lecture), présente les indicateurs clés, les figures et tableaux, puis un encadré \emph{À retenir}.
"""

CHAPS = [("Rythme et chocs", "rythme", ["rythme", "chocs"],
          "Ce chapitre établit la référence : la mortalité attendue jour par jour, sa saisonnalité et son évolution, puis détecte les écarts durables à cette référence et les attribue à leurs causes."),
         ("Nature des chocs", "nature", ["signature", "moisson", "recurrence"],
          "Tous les chocs ne se ressemblent pas. Ce chapitre en étudie la forme, ce qu'ils laissent derrière eux (effet moisson) et leur rythme d'apparition."),
         ("Chaleur et action publique", "chaleur", ["ete", "plan"],
          "La chaleur est le choc qui progresse. Ce chapitre mesure l'exposition croissante et la vulnérabilité décroissante, et évalue le Plan canicule de 2004."),
         ("Territoires et niveau de vie", "territoires", ["territoires", "niveau"],
          "Ce chapitre localise la surmortalité à âge égal et teste son lien avec la pauvreté, la densité, l'âge et le climat."),
         ("Assurance, régulation et coûts", "assurance", ["solva", "catnat", "sante", "route"],
          "Ce chapitre traduit les chocs en langage assurantiel et budgétaire : choc catastrophe de Solvabilité~II, scénario ORSA, lien vie / non-vie par les catastrophes naturelles, dépense de santé et mortalité routière.")]


def synth():
    p = PAGES["synthese"]
    rows = [["Axe", "Indicateur", "Valeur", "Lecture"]] + [[a, c, b, re.sub("<[^>]+>", "", d)] for a, b, c, d in p.get("gauges", [])]
    t = ("\\begin{table}[htbp]\\centering\\small\n\\caption[Les chiffres clés, axe par axe]{\\textbf{Les chiffres clés, axe par axe}}\\label{tab:synth}\n"
         "\\begin{tabularx}{\\linewidth}{>{\\raggedright\\arraybackslash}p{3.1cm}>{\\raggedright\\arraybackslash}p{3.9cm}r>{\\raggedright\\arraybackslash}X}\\toprule\n"
         + " & ".join(f"\\textbf{{{x}}}" for x in rows[0]) + " \\\\ \\midrule\n"
         + "\n".join(" & ".join(esc(x) for x in r) + " \\\\" for r in rows[1:]) + "\n\\bottomrule\\end{tabularx}\n"
         "\\par\\smallskip{\\footnotesize\\itshape Dans le tableau de bord, chaque chiffre est présenté sous forme de cadran à aiguille et renvoie à l'analyse détaillée.}\\end{table}\n")
    figs = []
    for bl in p["blocks"]:
        if bl["t"] == "card":
            for it in bl["items"]:
                if it["k"] in ("plot", "img"):
                    figs.append(figure(it, bl["h"], bl["s"], bl.get("leg")))
    return ("\\chapter{Synthèse des résultats}\\label{chap:synthese}\n"
            "Le tableau~\\ref{tab:synth} rassemble le résultat principal de chaque axe ; les figures qui suivent montrent d'où vient la surmortalité, quels chocs la portent et où va la dépense de santé, puis la carte de synthèse des risques par département.\n"
            + t + "".join(figs) + "\\FloatBarrier\n")


def risque():
    S = sim
    prow = [["Profil d'assurés", "Décès attendus", "Charge moyenne", "VaR 99,5 %", "Capital interne", "Formule standard", "Ratio"]]
    for pr in S["profils"]:
        kk = pr["kpis"]; sf, ci = pr["cap"][0], pr["cap"][1]
        prow.append([pr["prof"], kk[0][0], kk[1][0], kk[2][0], kk[3][0], nf(sf, 1) + " M€", nf(100 * ci / sf) + " %"])
    trow = [["Traité (portefeuille seniors)", "Capital net", "Capital libéré", "Verdict"]]
    base = S["traites"][0]["cap"][1]
    for t in S["traites"][1:]:
        v = t["verdict"].split(":")[0]
        trow.append([t["tr"], nf(t["cap"][2], 1) + " M€", nf(base - t["cap"][2], 1) + " M€", v])
    intro = r"""\chapter{Gestion des risques : simuler le capital de mortalité}\label{chap:risque}
Les chapitres précédents décrivent le risque ; celui-ci le \emph{gère}. Nous avons construit un simulateur de modèle interne, intégré au tableau de bord, qui traduit les résultats de
l'étude en décisions d'assureur : combien de capital immobiliser pour le risque de mortalité d'un portefeuille donné, et comment le réduire par la réassurance ou la prévention.

\section{Principe du simulateur}
L'utilisateur décrit un portefeuille : profil d'âge (population générale, prévoyance collective 25--64~ans, emprunteur 30--69~ans, obsèques et seniors 60~ans et plus), nombre d'assurés,
capital décès moyen, département d'implantation. Il choisit un scénario (fréquence des chocs multipliée de 1 à 2 pour le climat ou de nouvelles épidémies ; prévention réduisant la sévérité des chocs
de 0 à 50~\%) et un traité de réassurance. Un bouton «~Lancer la simulation~» déclenche le calcul de 20\,000 années possibles :
\begin{itemize}
\item la \textbf{mortalité de base} par âge quinquennal vient du fichier des décès et des estimations de population (2015--2019), corrigée du SMR du département ;
\item les \textbf{chocs} sont tirés du modèle collectif Poisson $\times$ Pareto généralisée calibré au chapitre~\ref{chap:assurance} sur 58~ans d'épisodes ;
\item chaque choc frappe les âges selon leur \textbf{vulnérabilité observée} : les 85~ans et plus subissent 1,36~fois la surmortalité moyenne, les moins de 65~ans 0,44~fois ;
\item le \textbf{capital du modèle interne} est la VaR à 99,5~\% de la charge annuelle moins son espérance, comparé à une formule standard simplifiée (mortalité +15~\% et catastrophe +0,15~point, corrélation 0,25) \cite{reg2015}.
\end{itemize}
Les formules figurent en annexe (section~\ref{m-risque}).

\section{Capital requis selon le profil du portefeuille}
Le tableau~\ref{tab:profils} compare quatre portefeuilles de 500\,000 assurés et 50\,000~\texteuro{} de capital moyen, sans réassurance.
""" + table(prow, "\\textbf{Capital requis selon le profil d'assurés}", "500\\,000 assurés, capital moyen 50\\,000~\\texteuro{}, France entière, sans réassurance ; ratio = capital interne / formule standard.", "\\label{tab:profils}", "\\footnotesize") + r"""
Pour des actifs, le choc réglementaire de 0,15~point est très prudent : le capital calibré sur l'histoire française n'en représente qu'une petite fraction. Pour un portefeuille âgé,
l'écart se resserre fortement, car les chocs frappent d'abord les grands âges. L'âge du portefeuille est donc le premier déterminant du risque de choc, avant sa taille.

\section{Le portefeuille seniors en détail}
"""
    body = section("risque", "Résultats détaillés : obsèques et seniors, 500\\,000 assurés")
    body = body.replace("\\section{", "\\subsection{", 1)
    rea = r"""\section{La réassurance est-elle rentable ?}
Un traité est rentable lorsque le capital qu'il libère, rémunéré au coût du capital de 6~\% (marge de risque de Solvabilité~II), dépasse la marge prise par le réassureur
(chargement de 35~\% de l'espérance cédée).
""" + table(trow, "\\textbf{Effet des traités de réassurance sur le portefeuille seniors}", "Capital brut du modèle interne : " + nf(base, 1) + "~M\\texteuro{}.", "\\label{tab:traites}", "\\small") + r"""
Les quotes-parts cèdent l'espérance autant que la queue : elles libèrent du capital mais coûtent bien plus qu'elles ne rapportent. Le stop-loss à priorité 110~\% coupe la queue de distribution,
là où se calcule le capital, pour une marge minime : c'est le traité efficace pour un risque de choc. Placé trop haut (priorité 120~\%), il ne sert plus à rien.
\FloatBarrier
"""
    return intro + body + rea


def conclusion():
    a = k
    return rf"""\chapter{{Conclusion et recommandations}}\label{{chap:conclusion}}
\section{{Ce que retiennent cinquante-huit ans de décès quotidiens}}
\textbf{{Le rythme se tarife.}} La saisonnalité est stable et mesurable ($\times${nf(a['amp']['amp'], 2)} entre hiver et été en 2025) et se ré-accentue depuis trente ans.
Une table annuelle lisse masque un risque concentré sur décembre--février : tarification et provisions gagnent à être saisonnalisées.

\textbf{{Les chocs se provisionnent.}} {a['B']['n']} chocs en 58~ans, majoritairement hivernaux, aux signatures reconnaissables dès leurs premiers jours. Le Covid-19 a duré trois ans
({nf(a['I']['cum']['pt'], 2)}~point cumulés, au-delà des 0,15~point du choc catastrophe) et coûté {nf(a['S']['exc_cov'], 0)}~Md\texteuro{{}} de soins supplémentaires : les chocs doivent être
provisionnés et scénarisés sur plusieurs années.

\textbf{{La chaleur doit entrer dans nos modèles.}} Choc bref et violent, sans effet moisson, la chaleur tue des années de vie. Le Plan canicule a réduit l'effet d'un degré de
{a['H']['reduc']}~\%, mais les jours extrêmes se multiplient ({nf(a['F']['j_av'], 1)} $\rightarrow$ {nf(a['F']['j_ap'], 1)} par an) et la sécheresse indemnisée suit la même chaleur :
le risque climatique relie désormais vie et non-vie.

\section{{Recommandations}}
\begin{{description}}[leftmargin=0pt,font=\bfseries\color{{accent}}]
\item[Société et pouvoirs publics.] Cibler l'alerte canicule sur les plus de 85~ans et les départements modestes ; traiter l'hiver comme un risque majeur (vaccination, capacités hospitalières) ;
suivre la mortalité quotidienne en temps réel avec la référence proposée.
\item[Assureurs.] Saisonnaliser tarification et provisions ; retenir dans l'ORSA un scénario «~2003 en 2026~» couplé à un choc de frais de santé et un choc persistant sur trois ans ;
mesurer la concentration géographique et l'âge des portefeuilles ; privilégier un stop-loss pour couvrir le risque de choc (chapitre~\ref{{chap:risque}}).
\item[Régulateur.] Compléter le choc instantané de 0,15~point par un choc pluriannuel ; tester la corrélation vie / non-vie sur des portefeuilles régionaux exposés à la chaleur ;
intégrer la température dans les scénarios de stress de mortalité.
\end{{description}}

\section{{Limites et prolongements}}
\begin{{itemize}}
\item La base Insee du concours est nationale, sans âge ni cause : l'âge et la géographie viennent du fichier des décès (2015--2025) et des estimations de population.
\item Les décès départementaux sont comptés au lieu de décès et non de domicile (les SMR isolés, comme celui du Territoire de Belfort, peuvent refléter un grand hôpital).
\item L'effet du Plan canicule est observationnel : d'autres changements coïncident avec 2004 ; les décès évités sont une borne haute.
\item La température nationale est une moyenne de huit villes ; les données 2024--2025 sont provisoires et les arrêtés CatNat récents incomplets.
\item Le simulateur utilise la mortalité de la population générale (et non une table d'assurés) et une formule standard réduite aux modules mortalité et catastrophe.
\item Prolongements : causes médicales de décès (CépiDc), mortalité par catégorie sociale, projections climatiques des vagues de chaleur, données de portefeuilles réels.
\end{{itemize}}
"""


BIB = r"""\begin{thebibliography}{99}\addcontentsline{toc}{chapter}{Bibliographie}\markboth{Bibliographie}{Bibliographie}
\small
\bibitem{anselin1995} Anselin, L. (1995). Local indicators of spatial association --- LISA. \emph{Geographical Analysis}, 27(2), 93--115.
\bibitem{bernal2017} Bernal, J. L., Cummins, S. et Gasparrini, A. (2017). Interrupted time series regression for the evaluation of public health interventions: a tutorial. \emph{International Journal of Epidemiology}, 46(1), 348--355.
\bibitem{embrechts1997} Embrechts, P., Klüppelberg, C. et Mikosch, T. (1997). \emph{Modelling Extremal Events for Insurance and Finance}. Springer.
\bibitem{farrington1996} Farrington, C. P., Andrews, N. J., Beale, A. D. et Catchpole, M. A. (1996). A statistical algorithm for the early detection of outbreaks of infectious disease. \emph{Journal of the Royal Statistical Society A}, 159(3), 547--563.
\bibitem{fouillet2006} Fouillet, A., Rey, G., Laurent, F. et al. (2006). Excess mortality related to the August 2003 heat wave in France. \emph{International Archives of Occupational and Environmental Health}, 80(1), 16--24.
\bibitem{fouillet2008} Fouillet, A., Rey, G., Wagner, V. et al. (2008). Has the impact of heat waves on mortality changed in France since the European heat wave of summer 2003? A study of the 2006 heat wave. \emph{International Journal of Epidemiology}, 37(2), 309--317.
\bibitem{gasparrini2010} Gasparrini, A., Armstrong, B. et Kenward, M. G. (2010). Distributed lag non-linear models. \emph{Statistics in Medicine}, 29(21), 2224--2234.
\bibitem{gasparrini2015} Gasparrini, A., Guo, Y., Hashizume, M. et al. (2015). Mortality risk attributable to high and low ambient temperature: a multicountry observational study. \emph{The Lancet}, 386(9991), 369--375.
\bibitem{hamilton1989} Hamilton, J. D. (1989). A new approach to the economic analysis of nonstationary time series and the business cycle. \emph{Econometrica}, 57(2), 357--384.
\bibitem{hersbach2020} Hersbach, H., Bell, B., Berrisford, P. et al. (2020). The ERA5 global reanalysis. \emph{Quarterly Journal of the Royal Meteorological Society}, 146(730), 1999--2049.
\bibitem{mccullagh1989} McCullagh, P. et Nelder, J. A. (1989). \emph{Generalized Linear Models}, 2\textsuperscript{e} éd. Chapman \& Hall.
\bibitem{mclachlan2000} McLachlan, G. et Peel, D. (2000). \emph{Finite Mixture Models}. Wiley.
\bibitem{mcneil2015} McNeil, A. J., Frey, R. et Embrechts, P. (2015). \emph{Quantitative Risk Management: Concepts, Techniques and Tools}, éd. révisée. Princeton University Press.
\bibitem{moran1950} Moran, P. A. P. (1950). Notes on continuous stochastic phenomena. \emph{Biometrika}, 37(1/2), 17--23.
\bibitem{noufaily2013} Noufaily, A., Enki, D. G., Farrington, P. et al. (2013). An improved algorithm for outbreak detection in multiple surveillance systems. \emph{Statistics in Medicine}, 32(7), 1206--1222.
\bibitem{pascal2006} Pascal, M., Laaidi, K., Ledrans, M. et al. (2006). France's heat health watch warning system. \emph{International Journal of Biometeorology}, 50(3), 144--153.
\bibitem{pickands1975} Pickands, J. (1975). Statistical inference using extreme order statistics. \emph{The Annals of Statistics}, 3(1), 119--131.
\bibitem{quinet2013} Quinet, É. (2013). \emph{L'évaluation socioéconomique des investissements publics}. Commissariat général à la stratégie et à la prospective.
\bibitem{reg2015} Règlement délégué (UE) 2015/35 de la Commission du 10 octobre 2014 complétant la directive 2009/138/CE (Solvabilité~II). \emph{Journal officiel de l'Union européenne}, L~12, 17 janvier 2015.
\bibitem{robine2008} Robine, J.-M., Cheung, S. L. K., Le Roy, S. et al. (2008). Death toll exceeded 70,000 in Europe during the summer of 2003. \emph{Comptes Rendus Biologies}, 331(2), 171--178.
\bibitem{schwarz1978} Schwarz, G. (1978). Estimating the dimension of a model. \emph{The Annals of Statistics}, 6(2), 461--464.
\bibitem{toulemon2008} Toulemon, L. et Barbieri, M. (2008). The mortality impact of the August 2003 heat wave in France: investigating the ``harvesting'' effect and other long-term consequences. \emph{Population Studies}, 62(1), 39--53.
\bibitem{vestergaard2020} Vestergaard, L. S., Nielsen, J., Richter, L. et al. (2020). Excess all-cause mortality during the COVID-19 pandemic in Europe: preliminary pooled estimates from the EuroMOMO network. \emph{Eurosurveillance}, 25(26), 2001214.
\bibitem{weibull1951} Weibull, W. (1951). A statistical distribution function of wide applicability. \emph{Journal of Applied Mechanics}, 18, 293--297.
\par\medskip\textbf{Sources de données}
\bibitem{insee9053719} Insee (2026). Nombre de décès quotidiens, mensuels et annuels --- France (séries T79JDEC, T79MDEC, T80DEC, T1DEC), publication 9053719. \url{https://www.insee.fr}
\bibitem{inseepop} Insee (2026). Estimations de population par département, sexe et âge, 1975--2026, publication 8721456.
\bibitem{inseedeces} Insee. Fichier des personnes décédées depuis 1970. \url{https://www.data.gouv.fr}
\bibitem{filosofi} Insee. Comparateur de territoires : niveau de vie, pauvreté (Filosofi), population et superficie (recensement).
\bibitem{sentinelles} Réseau Sentinelles, Inserm et Sorbonne Université. Incidence hebdomadaire des syndromes grippaux. \url{https://www.sentiweb.fr}
\bibitem{era5} Copernicus Climate Change Service. ERA5 hourly data on single levels from 1940 to present (voir aussi \cite{hersbach2020}).
\bibitem{openmeteo} Zippenfenig, P. (2023). Open-Meteo.com Weather API. Zenodo. \url{https://open-meteo.com}
\bibitem{gaspar} Ministère de la Transition écologique, Géorisques. Base GASPAR : arrêtés de reconnaissance de l'état de catastrophe naturelle. \url{https://www.georisques.gouv.fr}
\bibitem{eurostat} Eurostat. Health care expenditure by financing scheme and by function (\texttt{hlth\_sha11\_hf}, \texttt{hlth\_sha11\_hc}).
\bibitem{baac} Observatoire national interministériel de la sécurité routière. Bases de données annuelles des accidents corporels de la circulation routière (BAAC). \url{https://www.data.gouv.fr}
\end{thebibliography}
"""


def methodo():
    src = (H.parent / "methodo.html").read_text(encoding="utf-8")
    out = [r"\chapter{Annexe : méthodologie et modèles mathématiques}\label{chap:methodo}" + "\n"
           r"Chaque modèle répond à une question précise ; les notations sont définies sous chaque formule. Les estimations sont recalculées par \texttt{analyse.py} à partir des sources publiques." + "\n"]
    for m in re.finditer(r'<section class="msec" id="(m-[a-z]+)"><h3><small>(.*?)</small>(.*?)</h3>(.*?)</section>', src, re.S):
        sid, axe, title, body = m.groups()
        title = re.sub(r"^\s*\d+( bis)?\.\s*", "", title)
        out.append(f"\\section{{{h2l(title)}}}\\label{{{sid}}}\n{{\\footnotesize\\color{{accent}}\\scshape {esc(axe)}}}\\par\n")
        for blk in re.finditer(r'<p>(.*?)</p>|<div class="eq">(.*?)</div>|<div class="nt">(.*?)</div>', body, re.S):
            p_, eq, nt = blk.groups()
            if p_:
                out.append(h2l(p_.strip()) + "\n\n")
            elif eq:
                for f in re.findall(r"\$\$(.+?)\$\$", eq, re.S):
                    out.append("\\begin{center}\\begin{adjustbox}{max width=\\linewidth}$\\displaystyle " + f.strip().replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&") + "$\\end{adjustbox}\\end{center}\n")
            elif nt:
                sp = re.findall(r"<span>(.*?)</span>", nt, re.S)
                rows = [f"{h2l(sp[i])} & {h2l(sp[i + 1])} \\\\" for i in range(0, len(sp) - 1, 2)]
                out.append("{\\small\\begin{tabularx}{\\linewidth}{>{\\raggedright\\arraybackslash}p{2.6cm}>{\\raggedright\\arraybackslash}X}\n" + "\n".join(rows) + "\n\\end{tabularx}}\n\n")
    return "".join(out)


REPRO = r"""\chapter{Annexe : données et reproductibilité}\label{chap:repro}
L'ensemble de l'étude est reproductible à partir des sources publiques, en trois commandes :
\begin{enumerate}
\item \texttt{python recuperer\_donnees.py} télécharge et agrège les dix sources (bibliothèque standard uniquement, reprise sur erreur) ;
\item \texttt{python analyse.py} estime tous les modèles et produit \texttt{data.json} ;
\item \texttt{python build.py data.json} assemble le tableau de bord HTML autonome (graphiques Plotly, carte vectorielle, formules MathML), sans dépendance externe à l'ouverture.
\end{enumerate}
Le présent rapport est généré par \texttt{docs/extract.py} (extraction des graphiques vectoriels et des textes depuis le tableau de bord) et \texttt{docs/rapport.py} (composition \LaTeX{}),
ce qui garantit que chaque chiffre du rapport est identique à celui affiché dans l'application.

L'application intègre enfin \textbf{DRSN}, un assistant conversationnel hors ligne : il répond aux questions sur les résultats (chiffres lus dans les mêmes données que les graphiques),
sur un département ou une année, et définit plus de trente-cinq concepts techniques (SMR, VaR, SCR, DLNM, GPD, effet moisson, stop-loss…). Les décès sont ceux de la France métropolitaine ; les années 2024 et 2025 sont provisoires.
"""


def main():
    parts = [PREAMBLE, TITLE, "\\pagenumbering{roman}\n", RESUME, "\\tableofcontents\n\\listoffigures\n\\listoftables\n\\cleardoublepage\\pagenumbering{arabic}\n", INTRO, synth()]
    for t, lab, ids, txt in CHAPS:
        parts.append(f"\\chapter{{{t}}}\\label{{chap:{lab}}}\n{txt}\n\n" + "".join(section(i) for i in ids))
    parts += [risque(), conclusion(), BIB, "\\appendix\n", methodo(), REPRO, "\\end{document}\n"]
    tex = check("".join(parts).replace("\u202f", "\\,"))
    (B / "rapport.tex").write_text(tex, encoding="utf-8")
    print("rapport.tex :", len(tex) // 1000, "ko")


main()
