"""Note de synthèse au format Beamer (8 pages) : docs/build/note.tex."""
import json
from pathlib import Path
from latexlib import esc

H = Path(__file__).resolve().parent
B = H / "build"
C = json.load(open(B / "content.json", encoding="utf-8"))
k = C["data"]["k"]; META = C["data"]["meta"]; sim = C["sim"]
nf = lambda x, d=0: f"{x:,.{d}f}".replace(",", " ").replace(".", ",")
at = k["attrib"]; tot = sum(max(0, v) for v in at.values()); pc = {a: 100 * max(0, v) / tot for a, v in at.items()}
E = lambda s: esc(s)

prof = sim["profils"]; tr = sim["traites"]
rows = "\n".join(f"{E(p['prof'].split(',')[0])} & {E(p['kpis'][0][0])} & {E(p['kpis'][3][0])} & {E(nf(p['cap'][0], 1) + ' M€')} & {nf(100 * p['cap'][1] / p['cap'][0])}\\,\\% \\\\" for p in prof)
sl = tr[3]

TEX = r"""\documentclass[aspectratio=169,10pt]{beamer}
\usetheme[progressbar=frametitle,numbering=fraction,block=fill]{metropolis}
\usepackage{polyglossia}\setdefaultlanguage{french}
\usepackage{booktabs,tikz,tabularx}
\definecolor{accent}{RGB}{163,39,29}\definecolor{ink}{RGB}{35,42,51}\definecolor{soft}{RGB}{248,244,238}\definecolor{muted}{RGB}{110,114,120}
\setbeamercolor{frametitle}{bg=ink,fg=white}\setbeamercolor{progress bar}{fg=accent,bg=accent!20}
\setbeamercolor{alerted text}{fg=accent}\setbeamercolor{normal text}{fg=ink,bg=white}
\setbeamercolor{block title}{bg=accent!12,fg=accent}\setbeamercolor{block body}{bg=soft}
\setbeamertemplate{itemize item}{\color{accent}\textbullet}
\graphicspath{{fig/}}
\newcommand{\chiffre}[2]{\begin{minipage}[t]{0.47\linewidth}\centering{\Large\bfseries\color{accent}#1}\par\vspace{2pt}{\scriptsize\color{muted}#2}\end{minipage}}
\title{Gestion du risque de mortalité journalière}
\subtitle{Quand la mortalité française perd le rythme : chaleur, épidémies et solvabilité, 1968--2025}
\begin{document}

% 1 ----------------------------------------------------------------
{\setbeamercolor{background canvas}{bg=ink}
\begin{frame}[plain]
\begin{tikzpicture}[remember picture,overlay]
\draw[accent!80,line width=1.2pt] ([xshift=0.8cm,yshift=-3.0cm]current page.north west) -- ++(3.2,0) -- ++(0.2,0.3) -- ++(0.2,-0.3) -- ++(0.6,0) -- ++(0.2,1.0) -- ++(0.25,-1.9) -- ++(0.2,0.9)
 -- ++(1.1,0) -- ++(0.2,1.3) -- ++(0.25,-2.2) -- ++(0.2,0.9) -- ++(1.4,0) -- ++(0.15,0.25) -- ++(0.15,-0.25) -- ++(6.5,0);
\end{tikzpicture}
\color{white}
{\scshape\large Institut des Actuaires}\par{\scriptsize\color{accent!60}CHALLENGE DATA VISUALISATION EN ACTUARIAT 2026 \textperiodcentered{} NOTE DE SYNTHÈSE}\par
\vspace{1.6cm}
{\fontsize{30}{33}\selectfont\bfseries Gestion du risque de\\ mortalité journalière}\par\vspace{8pt}
{\large Analyse des chocs de mortalité en France, 1968--2025 :\\ causes, populations exposées, coûts et capital de solvabilité}\par\vspace{10pt}
{\small\itshape\color{white!75} « Le rythme se tarife, les chocs se provisionnent, la chaleur doit entrer dans nos modèles. »}\par
\vfill
{\bfseries ACTUAVIZ {\color{accent!70}DRS}} \quad {\small Deselie \textperiodcentered{} Razak \textperiodcentered{} Serges \textperiodcentered{} Nils}
\end{frame}}

% 2 ----------------------------------------------------------------
\begin{frame}{Problématique, données et démarche}
\begin{columns}[T]
\begin{column}{0.56\textwidth}
\begin{block}{Problématique}\small La mortalité française suit un rythme prévisible, brisé par des chocs : \alert{pourquoi} ces chocs surviennent-ils, \alert{qui} frappent-ils, et que \alert{coûtent}-ils à la société, aux assureurs et au régulateur ?\end{block}
\vspace{4pt}\footnotesize
\textbf{Données} : base Insee des décès quotidiens ("""+nf(META['total']/1e6,1)+r"""~M de décès, 1968--2025) enrichie de 9 sources ouvertes : population et fichier des décès, Filosofi, Réseau Sentinelles, ERA5, Géorisques (CatNat), Eurostat (santé), ONISR (route).\par\smallskip
\textbf{Démarche} : référence quasi-Poisson $\rightarrow$ détection des chocs et Markov caché $\rightarrow$ attribution (DLNM, grippe, Covid) $\rightarrow$ typologie, moisson, récurrence $\rightarrow$ SMR et Moran $\rightarrow$ Poisson $\times$ GPD, Solvabilité~II, ORSA $\rightarrow$ simulateur de capital.
\end{column}
\begin{column}{0.42\textwidth}
\centering\vspace{4pt}
\chiffre{"""+str(k['B']['n'])+r"""}{chocs détectés en 58 ans}\hfill\chiffre{"""+str(k['B']['part_hiver'])+r"""\,\%}{de l'excès dû aux épidémies d'hiver}\\[14pt]
\chiffre{+56\,\%}{de décès en 3 semaines, août 2003}\hfill\chiffre{"""+nf(k['I']['cum']['pt'],2)+r"""\,pt}{Covid 2020--22, choc SII = 0,15 pt}\\[14pt]
\chiffre{×"""+nf(k['dl']['rr_h5'],2)+r"""}{risque un jour d'été à +5\,°C}\hfill\chiffre{"""+nf(k['R']['ecart'],1)+r"""\,pts}{d'écart de SMR entre quintiles de niveau de vie}
\end{column}
\end{columns}
\end{frame}

% 3 ----------------------------------------------------------------
\begin{frame}{1. Un rythme régulier, brisé par des chocs identifiables}
\begin{columns}[T]
\begin{column}{0.58\textwidth}\centering
\includegraphics[width=\linewidth,height=0.62\textheight,keepaspectratio]{chocs-b-attr.pdf}\par
{\tiny\color{muted}Décès attribuables par cause et par an, 1985--2025 : chaleur, froid, grippe, Covid-19, non expliqué ; courbe = excès total.}
\end{column}
\begin{column}{0.40\textwidth}\small
\begin{itemize}
\item \textbf{Le rythme} : amplitude hiver/été $\times"""+nf(k['amp']['amp50'],2)+r"""$ (1950) $\rightarrow \times"""+nf(k['amp']['ampmin'],2)+r"""$ $\rightarrow \times"""+nf(k['amp']['amp20'],2)+r"""$ : la saisonnalité \alert{se ré-accentue}.
\item \textbf{Les chocs} : """+str(k['B']['n_h'])+r""" hivernaux, """+str(k['B']['n_c'])+r""" de chaleur, """+str(k['B']['n_v'])+r""" Covid.
\item \textbf{Les causes} (1985--2025) : grippe """+nf(pc.get('grippe',0))+r"""\,\%, Covid """+nf(pc.get('covid',0))+r"""\,\%, froid """+nf(pc.get('froid',0))+r"""\,\%, chaleur """+nf(pc.get('chaleur',0))+r"""\,\%.
\item \textbf{Température} : +5\,°C en été $\Rightarrow$ risque $\times"""+nf(k['dl']['rr_h5'],2)+r"""$ ; $-$5\,°C en hiver $\Rightarrow \times"""+nf(k['dl']['rr_c5'],2)+r"""$.
\end{itemize}
\end{column}
\end{columns}
\end{frame}

% 4 ----------------------------------------------------------------
\begin{frame}{2. La nature des chocs, et la chaleur qui progresse}
\begin{columns}[T]
\begin{column}{0.5\textwidth}\centering
\includegraphics[width=\linewidth,height=0.6\textheight,keepaspectratio]{ete-f-ete.pdf}\par
{\tiny\color{muted}Surmortalité de juin à septembre ; couleur vive : après le Plan canicule.}
\end{column}
\begin{column}{0.48\textwidth}\small
\begin{itemize}
\item \textbf{Signatures} : """+str(k['C']['k'])+r""" groupes trouvés sans connaître la cause, """+nf(k['C']['pur'])+r"""\,\% d'accord avec elle : été \alert{bref et pointu}, hiver \alert{long et étalé}.
\item \textbf{Pas d'effet moisson} après les canicules : des années de vie réellement perdues.
\item \textbf{Récurrence} : Weibull $k = """+nf(k['E']['k'],2)+r"""$ ; probabilité d'un choc majeur sous 12 mois : """+nf(k['E']['p12_weibull'])+r"""\,\%.
\item \textbf{Chaleur} : """+nf(k['F']['j_av'],1)+r""" $\rightarrow$ """+nf(k['F']['j_ap'],1)+r""" jours extrêmes par an, mais l'effet d'un degré a baissé de """+str(k['H']['reduc'])+r"""\,\% après le Plan canicule (au plus """+nf(k['H']['evites'])+r""" décès évités).
\end{itemize}
\end{column}
\end{columns}
\end{frame}

% 5 ----------------------------------------------------------------
\begin{frame}{3. Territoires et niveau de vie}
\begin{columns}[T]
\begin{column}{0.6\textwidth}\centering
\includegraphics[width=\linewidth,height=0.6\textheight,keepaspectratio]{territoires-g-pipe.pdf}\par
{\tiny\color{muted}SMR 2015--2019 des 96 départements en tuyaux d'orgue ; couleur : quintile de niveau de vie.}
\end{column}
\begin{column}{0.38\textwidth}\small
\begin{itemize}
\item À âge égal, le SMR va de \alert{"""+nf(k['G']['k']['smr_min'])+r"""} à \alert{"""+nf(k['G']['k']['smr_max'])+r"""}.
\item Grappes régionales : I de Moran $= """+nf(k['G']['moran']['I'],2)+r"""$ ; le Nord au-dessus, l'Ouest francilien et les Alpes en dessous.
\item Pauvreté et SMR : $\rho = """+nf(k['R']['cor']['rho'],2)+r"""$ ; """+nf(k['R']['ecart'],1)+r""" points d'écart (""" + nf(k['R']['ecart_cov'],1) + r""" pendant le Covid).
\item Les chocs de chaleur ne suivent pas le niveau de vie départemental : \alert{l'âge et la densité} priment.
\end{itemize}
\end{column}
\end{columns}
\end{frame}

% 6 ----------------------------------------------------------------
\begin{frame}{4. Assurance, régulation et coûts}
\begin{columns}[T]
\begin{column}{0.5\textwidth}\centering
\includegraphics[width=\linewidth,height=0.6\textheight,keepaspectratio]{solva-i-sii.pdf}\par
{\tiny\color{muted}Chocs observés comparés au choc catastrophe de Solvabilité~II (0,15 point).}
\end{column}
\begin{column}{0.48\textwidth}\small
\begin{itemize}
\item \textbf{Solvabilité~II} : aucun choc annuel ne dépasse 0,15 pt, mais le Covid a \alert{cumulé """+nf(k['I']['cum']['pt'],2)+r""" pt} sur trois ans.
\item \textbf{CatNat} : la sécheresse reconnue suit la chaleur ($\rho = """+nf(k['N']['temp']['rho'],2)+r"""$) ; 2003 et 2022 sont extrêmes en vie \emph{et} en non-vie.
\item \textbf{Santé} : """+nf(k['S']['exc_cov'])+r"""~Md€ de dépense en excès en 2020--22, soit """+nf(k['S']['par_deces'])+r"""~k€ par décès en excès.
\item \textbf{ORSA} : scénario « 2003 en 2026 » à intégrer, couplé à un choc de frais de santé.
\end{itemize}
\end{column}
\end{columns}
\end{frame}

% 7 ----------------------------------------------------------------
\begin{frame}{5. Gestion des risques : un simulateur de capital}
\small Portefeuille de 500\,000 assurés, capital moyen 50\,000\,€, 20\,000 années simulées (mortalité par âge + chocs Poisson $\times$ GPD + vulnérabilité par âge).\par\medskip
\centering\footnotesize
\begin{tabular}{lrrrr}\toprule
\textbf{Profil} & \textbf{Décès / an} & \textbf{Capital interne} & \textbf{Formule std.} & \textbf{Ratio}\\\midrule
""" + rows + r"""
\bottomrule\end{tabular}\par\medskip
\begin{columns}[T]
\begin{column}{0.48\textwidth}
\begin{block}{L'âge avant la taille}\footnotesize Pour des actifs, le choc de 0,15 pt est très prudent ; pour des seniors, l'écart se resserre : les chocs frappent d'abord les 85 ans et plus (×1,36).\end{block}
\end{column}
\begin{column}{0.48\textwidth}
\begin{block}{Réassurance}\footnotesize """ + E(sl['verdict']) + r""" Les quotes-parts, elles, coûtent plus qu'elles ne libèrent.\end{block}
\end{column}
\end{columns}
\end{frame}

% 8 ----------------------------------------------------------------
\begin{frame}{Conclusion et recommandations}
\begin{columns}[T]
\begin{column}{0.32\textwidth}
\begin{block}{Le rythme se tarife}\footnotesize Saisonnaliser tarification et provisions ; suivre la mortalité quotidienne avec la référence proposée.\end{block}
\end{column}
\begin{column}{0.32\textwidth}
\begin{block}{Les chocs se provisionnent}\footnotesize Choc pluriannuel en complément des 0,15 pt ; scénario ORSA « 2003 en 2026 » ; stop-loss pour la queue de distribution.\end{block}
\end{column}
\begin{column}{0.32\textwidth}
\begin{block}{La chaleur entre dans les modèles}\footnotesize Température dans les stress tests ; corrélation vie / non-vie à tester ; alerte ciblée sur les 85 ans et plus.\end{block}
\end{column}
\end{columns}
\vspace{8pt}\footnotesize
\textbf{Limites} : décès au lieu de décès ; Plan canicule évalué de façon observationnelle (borne haute) ; 2024--2025 provisoires ; simulateur fondé sur la mortalité générale.\par\smallskip
\textbf{Pour aller plus loin} : le tableau de bord interactif (fichier HTML autonome) et le rapport complet, avec sommaire cliquable, annexes méthodologiques et bibliographie.
\end{frame}
\end{document}
"""
(B / "note.tex").write_text(TEX.replace("\u202f", "\\,"), encoding="utf-8")
print("note.tex écrit")
