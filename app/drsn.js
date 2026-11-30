// ================================================================ DRSN : ASSISTANT DE L'ÉTUDE (hors ligne)
// Base de connaissances : résultats (chiffres lus dans D) et définitions des concepts techniques.
const DRSN = (() => {
  const g = (f, d = "—") => { try { const v = f(); return v == null || (typeof v === "number" && !isFinite(v)) ? d : v; } catch(e) { return d; } };
  const n0 = v => nf(v, 0), n1 = v => nf(v, 1), n2 = v => nf(v, 2);
  const norm = t => (t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, " ").replace(/[^a-z0-9%,.\s-]/g, " ").replace(/\s+/g, " ").trim();
  const at = g(() => D.B.attrib.total, {}), atT = Object.values(at).reduce((a, b) => a + Math.max(0, b), 0) || 1, pc = k => n0(100 * Math.max(0, at[k] || 0) / atT);
  const c03 = EPS.find(e => e.lab === "Canicule d'août 2003") || EPS.filter(e => /2003/.test(e.debut) && e.typ === "chaleur").sort((a, b) => b.exces - a.exces)[0] || {};
  const E = g(() => D.E.majeurs, {}), Gk = g(() => D.G.k, {}), I_ = g(() => D.I, {}), S = g(() => D.S.k, {}), Hm = g(() => D.H.temp, {}), Ft = g(() => D.F.temp, {});
  const GP = g(() => D.I.gpd, {}), MV = g(() => D.M.vgrp, {});
  // ---------- entrées : k = mots-clés (sans accents), t = titre, a = réponse (HTML), p = page
  const KB = [
    // ===== l'étude
    {c:"etude", k:["bonjour","salut","hello","bonsoir","coucou","qui es tu","tu es qui","presente toi","drsn","aide","help"], t:"Bonjour, je suis DRSN",
     a:() => `Je suis <b>DRSN</b>, l'assistant de l'étude de l'équipe Systole (mon nom reprend les initiales de <b>D</b>eselie, <b>R</b>azak, <b>S</b>erges et <b>N</b>ils).<br>Je connais tous les résultats de l'étude et je définis les concepts techniques de l'outil. Demandez-moi par exemple :<ul><li>les résultats clés, la canicule de 2003, le Covid ;</li><li>un département (« SMR de la Creuse ») ou une année (« chocs en 1969 ») ;</li><li>une définition : SMR, VaR, SCR, DLNM, effet moisson, stop-loss…</li></ul>`},
    {c:"etude", k:["resultats cles","resultat","resultats","principaux resultats","resume","synthese","en bref","chiffres cles","que retenir","retenir"], t:"Les résultats clés", p:"synthese",
     a:() => `<ul><li><b>${g(() => D.B.k.n)}</b> chocs de mortalité détectés en 58 ans, dont ${g(() => D.B.k.part_hiver)} % de l'excès dû aux épidémies d'hiver.</li>
      <li>Causes 1985-2025 : grippe ${pc("grippe")} %, Covid ${pc("covid")} %, froid ${pc("froid")} %, chaleur ${pc("chaleur")} %.</li>
      <li>Un jour d'été à +5 °C : risque de décès ×${n2(g(() => D.B.dlnm.rr_h5, 0))}.</li>
      <li>Plan canicule : effet d'un degré −${g(() => Hm.reduc)} % (au plus ${n0(g(() => Hm.evites, 0))} décès évités).</li>
      <li>SMR départemental de ${n0(g(() => Gk.smr_min, 0))} à ${n0(g(() => Gk.smr_max, 0))} ; ${n1(g(() => D.R.ecart, 0))} points d'écart entre quintiles de niveau de vie.</li>
      <li>Covid 2020-22 : ${n2(g(() => I_.cum.pt_max_an, 0))} point sur la pire année, à comparer au choc catastrophe annuel de 0,15 point (${n2(g(() => I_.cum.pt, 0))} point cumulé sur trois ans, qui relève du risque de mortalité, art. 137).</li></ul>`},
    {c:"etude", k:["theme","sujet","titre","problematique","question de recherche","fil rouge","objectif","objectifs","but de l etude","pourquoi cette etude"], t:"Thème et problématique", p:"intro",
     a:() => `<b>Thème :</b> gestion du risque de mortalité journalière, analyse des chocs de mortalité en France de 1968 à 2025.<br><b>Problématique :</b> la mortalité française suit un rythme prévisible, brisé par des chocs : pourquoi surviennent-ils, qui frappent-ils, et que coûtent-ils à la société, aux assureurs et au régulateur ?<br><b>Fil rouge :</b> « le rythme se tarife, les chocs se provisionnent, la chaleur doit entrer dans nos modèles ».`},
    {c:"etude", k:["equipe","membres","groupe","auteurs","actuaviz","qui a fait","drs"], t:"L'équipe",
     a:() => `L'étude est réalisée par l'équipe <b>Systole</b> : <b>Deselie, Razak, Serges et Nils</b>, pour le Challenge Data Visualisation en Actuariat 2026 de l'Institut des Actuaires.`},
    {c:"etude", k:["donnees","sources","base de donnees","base insee","bases","quelles donnees","source"], t:"Les données", p:"intro",
     a:() => `Socle : la base Insee des <b>décès quotidiens</b> (${n1(g(() => M.total / 1e6, 0))} millions de décès, 1968-2025). Neuf sources ouvertes l'enrichissent : population et fichier des décès (Insee), niveau de vie et pauvreté (Filosofi), grippe (Réseau Sentinelles), température (ERA5), catastrophes naturelles (Géorisques), dépense de santé (Eurostat), accidents de la route (ONISR).`},
    {c:"etude", k:["methodologie","methode","demarche","modeles","approche","comment avez vous"], t:"La démarche", p:"methodo",
     a:() => `Sept étapes : (1) données ; (2) <b>référence</b> quasi-Poisson de la mortalité attendue ; (3) <b>détection</b> des chocs et chaîne de Markov cachée ; (4) <b>attribution</b> des causes (DLNM pour la température, grippe, Covid) ; (5) <b>nature</b> des chocs : mélange gaussien, effet moisson, loi de Weibull ; (6) <b>territoires</b> : SMR, I de Moran ; (7) <b>risque</b> : modèle Poisson × GPD, Solvabilité II, ORSA, simulateur de capital.`},
    {c:"etude", k:["recommandation","recommandations","que faire","conseils","preconisations"], t:"Recommandations", p:"conclusion",
     a:() => `<ul><li><b>Pouvoirs publics :</b> cibler l'alerte canicule sur les 85 ans et plus et les territoires modestes ; traiter l'hiver comme un risque majeur.</li><li><b>Assureurs :</b> saisonnaliser tarifs et provisions ; scénario ORSA « 2003 en 2026 » couplé à un choc de frais de santé ; stop-loss pour la queue de distribution.</li><li><b>Régulateur :</b> compléter le choc instantané de 0,15 point par un choc pluriannuel ; intégrer la température aux stress tests.</li></ul>`},
    {c:"etude", k:["limites","limite","faiblesses","biais","precautions"], t:"Limites de l'étude", p:"conclusion",
     a:() => `Décès comptés au lieu de décès (et non de domicile) ; effet du Plan canicule observationnel (borne haute) ; années 2024-2025 provisoires ; température nationale = moyenne des 96 départements pondérée par la population ; simulateur fondé sur la mortalité de la population générale et une formule standard simplifiée.`},
    {c:"etude", k:["guide","utiliser","utilisation","comment ca marche","naviguer","telecharger","rapport","pdf","note de synthese","beamer"], t:"Utiliser l'outil",
     a:() => `Le menu de gauche regroupe les pages par thème ; chaque page s'ouvre sur une note explicative. Survolez les graphiques pour les valeurs, cliquez-glissez pour zoomer, double-cliquez pour revenir. Le <b>rapport complet</b>, la <b>note de synthèse</b> et le <b>guide</b> se téléchargent depuis l'accueil ou le bas du menu.`},
    // ===== résultats par axe
    {c:"res", k:["rythme","saisonnalite","saison","amplitude","hiver ete","rythme saisonnier","cycle annuel"], t:"Le rythme saisonnier", p:"rythme",
     a:() => `L'hiver tue plus que l'été : amplitude hiver/été de <b>×${n2(g(() => D.A.k.amp50, 0))}</b> dans les années 1950, tombée à ×${n2(g(() => D.A.k.ampmin, 0))}, remontée à <b>×${n2(g(() => D.A.k.amp20, 0))}</b> dans les années 2020 : la saisonnalité se ré-accentue. Pour l'assureur, une table annuelle lisse masque un risque concentré sur décembre-février.`},
    {c:"res", k:["chocs","choc","episodes","episode","combien de chocs","detection","surmortalite detectee"], t:"Les chocs détectés", p:"chocs",
     a:() => `<b>${g(() => D.B.k.n)}</b> épisodes de surmortalité depuis 1968 : ${g(() => D.B.k.n_h)} hivernaux, ${g(() => D.B.k.n_c)} de chaleur, ${g(() => D.B.k.n_v)} vagues de Covid-19 et ${g(() => D.B.k.n_a)} autres. Les épidémies d'hiver portent <b>${g(() => D.B.k.part_hiver)} %</b> de l'excès. Critère : au moins 5 jours à plus de 3 écarts-types et 6 % au-dessus de l'attendu.`},
    {c:"res", k:["causes","attribution","pourquoi les chocs","origine","grippe","froid","part de la grippe"], t:"Les causes des chocs", p:"chocs",
     a:() => `Sur 1985-2025, la surmortalité attribuable se répartit ainsi : <b>grippe ${pc("grippe")} %</b>, Covid-19 ${pc("covid")} %, froid ${pc("froid")} %, chaleur ${pc("chaleur")} %. Le modèle à retards distribués (DLNM) mesure l'effet de la température jusqu'à 21 jours en hiver, 5 jours en été.`},
    {c:"res", k:["temperature","risque relatif chaleur","effet de la chaleur","courbe en u","froid tue","5 degres","plus 5"], t:"Température et risque de décès", p:"chocs",
     a:() => `Un jour d'été à <b>+5 °C</b> au-dessus de la normale multiplie le risque de décès par <b>${n2(g(() => D.B.dlnm.rr_h5, 0))}</b> ; un jour d'hiver à −5 °C par ${n2(g(() => D.B.dlnm.rr_c5, 0))}. L'effet du froid est plus faible mais dure plus longtemps (jusqu'à 3 semaines).`},
    {c:"res", k:["canicule 2003","2003","aout 2003","canicule d aout"], t:"La canicule d'août 2003", p:"ete",
     a:() => `Du ${g(() => sD(c03.debut))} au ${g(() => sD(c03.fin))} : <b>${n0(g(() => c03.exces, 0))} décès en excès</b> (+${n0(g(() => c03.pct, 0))} % sur l'épisode, pic à +${n0(g(() => c03.pic, 0))} %). Choc : ${nf(g(() => I_.c03.pt, 0), 3)} point de mortalité, soit 17 % du choc Solvabilité II. Période de retour estimée : environ ${n0(g(() => GP.rp_2003, 0))} ans. Rejouée en 2026 avec le vieillissement : ≈ ${n0(g(() => I_.orsa.s2, 0))} décès.`},
    {c:"res", k:["covid","covid-19","coronavirus","pandemie","2020","confinement"], t:"Le Covid-19", p:"solva",
     a:() => `Quatre vagues détectées ; <b>${n0(g(() => I_.cum.ex, 0))} décès en excès</b> sur 2020-2022, soit <b>${n2(g(() => I_.cum.pt, 0))} point</b> cumulé sur trois ans, mais <b>${n2(g(() => I_.cum.pt_max_an, 0))} point</b> sur la pire année : le choc catastrophe (0,15 point) s'apprécie sur 12 mois ; un choc qui dure relève du risque de mortalité (art. 137). Surcoût de santé : ${n0(g(() => S.exc_cov, 0))} Md€ (≈ ${n0(g(() => S.par_deces, 0))} k€ par décès en excès). Leçon : un choc peut durer trois ans.`},
    {c:"res", k:["signature","typologie","forme des chocs","groupes","clusters","classification"], t:"La signature des chocs", p:"signature",
     a:() => `Un mélange gaussien retient <b>${g(() => D.C.k)}</b> groupes (critère BIC). Sans connaître la cause, il retrouve à <b>${n0(g(() => D.C.purete, 0))} %</b> les types connus : les chocs d'été sont brefs et pointus, ceux d'hiver longs et étalés. Un choc reconnu dès ses premiers jours permet d'anticiper sa charge finale.`},
    {c:"res", k:["moisson","harvesting","compensation","deces anticipes","apres canicule"], t:"L'effet moisson", p:"moisson",
     a:() => `Compensation médiane à 90 jours : <b>${n0(g(() => D.D.med.chaleur, 0))} %</b> pour la chaleur, ${n0(g(() => D.D.med.hiver, 0))} % pour l'hiver. Après une canicule, la surmortalité se poursuit au lieu de se résorber : <b>pas d'effet moisson</b>, les décès sont des années de vie réellement perdues (une perte définitive de capitaux sous risque pour l'assureur).`},
    {c:"res", k:["recurrence","prochain choc","frequence des chocs","weibull","probabilite d un choc","tous les combien","intervalle"], t:"La récurrence des chocs", p:"recurrence",
     a:() => `${g(() => E.n, 0)} chocs majeurs (au moins ${g(() => D.E.seuils.majeur, 14)} décès en excès pour 100 000 habitants) depuis 1968, un tous les ${n1(g(() => 1 / E.lam, 2.2))} ans en moyenne. La loi de Weibull (k = ${n2(g(() => E.k, 1.49))}) bat l'exponentielle : juste après un choc, le risque est faible, puis il remonte. Probabilité d'un choc majeur dans les 12 mois : <b>${n0(g(() => E.p12_weibull, 52))} %</b>.`},
    {c:"res", k:["ete","chaleur","rechauffement","canicules","jours extremes","jours de chaleur","climat","climatique"], t:"La chaleur qui progresse", p:"ete",
     a:() => `Exposition : l'été se réchauffe de ${n1(g(() => Ft.tendance, 0))} °C par décennie ; jours de chaleur extrême : <b>${n1(g(() => Ft.j_avant, 0))} → ${n1(g(() => Ft.j_apres, 0))} par an</b>. Vulnérabilité : un degré au-dessus du seuil ajoute 6,9 % de décès (1968-1989), 3,9 % (1990-2002), 1,7 % (2004-2025). Moins de décès par degré, mais davantage de degrés.`},
    {c:"res", k:["plan canicule","action publique","politique publique","2004","deces evites","prevention canicule"], t:"Le Plan canicule", p:"plan",
     a:() => `Après 2004, l'effet d'un degré de chaleur passe de +${n1(g(() => Hm.rr_av, 0))} % à +${n1(g(() => Hm.rr_ap, 0))} % (<b>−${g(() => Hm.reduc)} %</b>, p &lt; 0,001), soit au plus <b>${n0(g(() => Hm.evites, 0))} décès évités</b> depuis 2004. C'est une borne haute : climatisation et progrès des soins jouent aussi.`},
    {c:"res", k:["territoires","departements","geographie","carte","regions","ou meurt on","inegalites territoriales","moran"], t:"Les territoires", p:"territoires",
     a:() => `À âge égal, le SMR 2015-2019 va de <b>${n0(g(() => Gk.smr_min, 0))}</b> (${g(() => Gk.dep_min)}) à <b>${n0(g(() => Gk.smr_max, 0))}</b> (${g(() => Gk.dep_max)}, probable effet hôpital). La surmortalité forme des grappes régionales (I de Moran = ${n2(g(() => D.G.moran.I, 0))}, p = 0,001). Demandez-moi un département pour son détail.`},
    {c:"res", k:["pauvrete","niveau de vie","revenu","revenus","pauvres","riches","social","inegalites sociales","quintile"], t:"Niveau de vie et mortalité", p:"niveau",
     a:() => `SMR moyen par quintile de niveau de vie : ${g(() => D.R.quint.smr.m.map(v => n1(v)).join(" · "))} (Q1 modestes → Q5 aisés). Corrélation pauvreté-SMR : ρ = ${n2(g(() => D.G.cor.pauv.rho, 0))} (p = 0,04) ; <b>${n1(g(() => D.R.ecart, 0))} points</b> d'écart entre quintiles extrêmes, ${n1(g(() => D.R.ecart_cov, 0))} pendant le Covid. À densité, âge et climat égaux : +${n2(g(() => D.R.regs.smr.b, 0))} points par écart-type de pauvreté (p = 0,056).`},
    {c:"res", k:["solvabilite","solvabilite ii","solvency","choc catastrophe","0,15","choc sii","formule standard","regulateur"], t:"Solvabilité II", p:"solva",
     a:() => `Le choc catastrophe vie de la formule standard (+0,15 point de mortalité) représente ${n0(g(() => I_.deces_choc, 0))} décès en 2025. Le pire choc annuel observé (grippe de Hong Kong 1969-70) en vaut 45 %, la canicule de 2003 17 %. Mais le Covid a cumulé <b>${n2(g(() => I_.cum.pt, 0))} point</b> sur trois ans : la formule standard ne capte pas un choc qui dure.`},
    {c:"res", k:["var 99,5","modele collectif","periode de retour","queue","extreme","tous les 200 ans","200 ans"], t:"Modèle collectif et VaR", p:"solva",
     a:() => `Chocs au-delà du seuil : ${n2(g(() => GP.lam, 0))} par an, sévérité de Pareto généralisée (ξ = ${n2(g(() => GP.xi, 0))}). <b>VaR 99,5 % = ${n0(g(() => GP.var995, 0))} décès pour 100 000</b> (IC ${n0(g(() => GP.var_lo, 0))}-${n0(g(() => GP.var_hi, 0))}), sous les 150 du choc SII. Période de retour d'un choc de 0,15 point ≈ ${n0(g(() => GP.rp_sii, 0))} ans ; celle de 2003 ≈ ${n0(g(() => GP.rp_2003, 0))} ans.`},
    {c:"res", k:["orsa","scenario","stress test","2003 en 2026","scenario orsa"], t:"Le scénario ORSA « 2003 en 2026 »", p:"solva",
     a:() => `Une canicule de l'intensité de 2003 en août 2026 ferait ≈ <b>${n0(g(() => I_.orsa.s1, 0))}</b> décès à structure constante, <b>${n0(g(() => I_.orsa.s2, 0))}</b> avec la croissance des 85 ans et plus (×${n2(g(() => I_.orsa.p85, 0))} depuis 2003), ${n0(g(() => I_.orsa.s3, 0))} avec l'effet du Plan canicule. À coupler avec un choc de frais de santé et la sinistralité sécheresse.`},
    {c:"res", k:["catnat","catastrophe naturelle","catastrophes naturelles","secheresse","non-vie","non vie","vie non vie","correlation vie","argile"], t:"CatNat et lien vie / non-vie", p:"catnat",
     a:() => `${n0(g(() => D.N.n, 0))} reconnaissances CatNat depuis 1982, dont ${n0(g(() => D.N.part_sec, 0))} % pour sécheresse. Les étés chauds produisent plus de sécheresses reconnues (<b>ρ = ${n2(g(() => D.N.temp.rho, 0))}</b>, p = 0,003), mais sécheresse et surmortalité ne vont pas ensemble en moyenne (ρ = ${n2(g(() => D.N.mort.rho, 0))}). <b>La dépendance apparaît dans la queue</b> : 2003 et 2022 sont extrêmes en vie et en non-vie. Un scénario ORSA « été 2003 » doit cumuler les deux.`},
    {c:"res", k:["sante","depense de sante","cout","couts","soins","hopital","assurance maladie","cout societal","combien coute"], t:"Dépense de santé et coût sociétal", p:"sante",
     a:() => `Dépense courante de santé : <b>${n0(g(() => S.tot, 0))} Md€</b> en 2025 (${n1(g(() => S.pib, 0))} % du PIB), +${n1(g(() => S.cagr, 0))} % par an hors crise. Surcoût Covid 2020-22 : <b>${n0(g(() => S.exc_cov, 0))} Md€</b>. En valeur statistique de la vie (3 M€), la canicule de 2003 vaut ≈ ${n0(g(() => S.c03, 0))} Md€ et le Covid ≈ ${n0(g(() => S.ccov, 0))} Md€.`},
    {c:"res", k:["route","routiere","accidents","automobile","auto","securite routiere","tues"], t:"Route et assurance auto", p:"route",
     a:() => `<b>${n0(g(() => D.J.n_last, 0))}</b> tués en ${g(() => D.J.last)}, ${n0(g(() => D.J.baisse, 0))} % depuis 2005. La route culmine en <b>été</b> quand la mortalité générale est au plus bas : les deux risques se compensent en partie. Confinement 2020 : −37 % de tués. Les jours les plus chauds comptent +3 % de tués.`},
    {c:"res", k:["simulateur","gestion des risques","capital","modele interne","scr","combien de capital","portefeuille","simulation"], t:"Le simulateur de gestion des risques", p:"risque",
     a:() => `Décrivez un portefeuille (profil d'âge, taille, capital, département), un scénario (fréquence des chocs, prévention) et un traité, puis cliquez sur <b>« Lancer la simulation »</b> : 20 000 années sont simulées. Résultat type pour 500 000 assurés à 50 000 € : capital interne ≈ <b>13 %</b> de la formule standard en prévoyance (25-64 ans), ≈ <b>58 %</b> pour des seniors. Les chocs frappent d'abord les 85 ans et plus (×${n2(g(() => MV["85+"], 0))} la surmortalité moyenne).`},
    {c:"res", k:["reassurance","traite","stop-loss rentable","quote-part rentable","reassureur","rentable"], t:"La réassurance est-elle rentable ?", p:"risque",
     a:() => `Un traité est rentable si le capital libéré, rémunéré à 6 % (coût du capital), dépasse la marge du réassureur (35 % de l'espérance cédée). Sur un portefeuille seniors, le <b>stop-loss à priorité 110 %</b> libère environ 11 M€ de capital pour moins de 0,1 M€ de marge annuelle : il coupe la queue de distribution, là où se calcule le capital. Les quotes-parts cèdent aussi l'espérance et coûtent plus qu'elles ne libèrent.`},
    // ===== définitions
    {c:"def", k:["smr","ratio standardise","mortalite standardisee","standardisation indirecte","age egal"], t:"SMR (ratio standardisé de mortalité)", p:"territoires",
     a:() => `Rapport entre les décès <b>observés</b> d'un territoire et ceux <b>attendus</b> s'il avait les taux de mortalité nationaux par âge et sexe, ×100. SMR = 120 : 20 % de décès de plus qu'attendu à structure d'âge égale. C'est la standardisation indirecte.`},
    {c:"def", k:["surmortalite","exces de mortalite","deces en exces","exces","mortalite en exces"], t:"Surmortalité (décès en excès)", p:"chocs",
     a:() => `Différence entre les décès <b>observés</b> et les décès <b>attendus</b> par le modèle de référence sur une période. Exprimée en nombre, en % de l'attendu ou en points de mortalité (décès / population ×100).`},
    {c:"def", k:["mortalite attendue","reference","baseline","modele de reference","attendu"], t:"Mortalité attendue (référence)", p:"rythme",
     a:() => `Nombre de décès qu'on aurait observé sans choc, estimé par un modèle quasi-Poisson : tendance de long terme, saisonnalité évolutive (harmoniques de Fourier), jour de la semaine et jours fériés, estimé en excluant les périodes de crise (méthode inspirée d'EuroMOMO).`},
    {c:"def", k:["quasi-poisson","quasi poisson","poisson","glm","modele lineaire generalise","surdispersion"], t:"Modèle quasi-Poisson", p:"methodo",
     a:() => `Modèle linéaire généralisé pour des comptages (ici les décès quotidiens) avec lien log. « Quasi » : la variance est autorisée à dépasser la moyenne (<b>surdispersion</b>, φ = ${n2(g(() => M.phi, 0))} ici), ce qui élargit honnêtement les intervalles de confiance.`},
    {c:"def", k:["z-score","zscore","ecart type","z7","seuil de detection"], t:"Score Z de détection", p:"chocs",
     a:() => `Écart entre observé et attendu, divisé par l'écart-type attendu. Un choc est détecté quand les décès dépassent l'attendu d'au moins 6 % et que ce score dépasse 3, pendant au moins 5 jours. Le seuil de 6 % est le plus exigeant des deux : c'est lui qui décide en pratique.`},
    {c:"def", k:["dlnm","retards distribues","distributed lag","modele a retards","lag"], t:"DLNM (modèle à retards distribués non linéaires)", p:"chocs",
     a:() => `Modèle qui décrit l'effet d'une exposition (la température) à la fois selon son <b>intensité</b> (non linéaire : courbe en U) et selon le <b>délai</b> (effet le jour même et les jours suivants). Ici : 0 à 5 jours en été, 0 à 21 jours en hiver.`},
    {c:"def", k:["risque relatif","rr","multiplie le risque"], t:"Risque relatif", p:"chocs",
     a:() => `Rapport entre le risque de décès dans une situation (ex. +5 °C) et dans une situation de référence. RR = 1,13 : 13 % de décès en plus.`},
    {c:"def", k:["fraction attribuable","deces attribuables","attribuable","an cause"], t:"Décès attribuables", p:"chocs",
     a:() => `Part des décès qu'on peut imputer à un facteur (chaleur, froid, grippe, Covid), calculée en comparant la mortalité prédite avec le facteur observé et avec le facteur à sa valeur normale.`},
    {c:"def", k:["markov","chaine de markov","markov cache","hmm","regimes","regime crise"], t:"Chaîne de Markov cachée", p:"chocs",
     a:() => `Modèle où la mortalité dépend d'un état non observé (<b>calme, tension, crise</b>) qui change selon des probabilités de transition. Il donne, semaine par semaine, la probabilité d'être en crise et la durée moyenne de chaque régime : ${n1(g(() => D.synth.B.v, 0))} % des semaines sont en régime crise.`},
    {c:"def", k:["melange gaussien","gmm","mixture","algorithme em"], t:"Mélange gaussien (GMM)", p:"signature",
     a:() => `Méthode de classification qui suppose que les épisodes proviennent de plusieurs lois normales ; chacune est un « groupe » de chocs semblables (durée, pic, saison). Le nombre de groupes est choisi par le critère BIC.`},
    {c:"def", k:["bic","critere bic","critere d information","schwarz","aic"], t:"Critère BIC", p:"signature",
     a:() => `Critère d'information bayésien : −2 × log-vraisemblance + (nombre de paramètres) × log(n). Il récompense l'ajustement mais pénalise la complexité ; on retient le modèle au BIC le plus faible. L'AIC est un critère voisin, moins pénalisant.`},
    {c:"def", k:["effet moisson definition","harvesting definition","definition moisson","c est quoi l effet moisson","moisson c est quoi"], t:"Effet moisson", p:"moisson",
     a:() => `Hypothèse selon laquelle un choc ne fait qu'<b>avancer</b> de quelques semaines des décès de personnes très fragiles, suivis d'une sous-mortalité qui compense. Mesuré ici par la compensation à 90 jours après l'épisode.`},
    {c:"def", k:["loi de weibull","weibull definition","exponentielle","processus de poisson","temps inter-arrivees","inter arrivee"], t:"Loi de Weibull", p:"recurrence",
     a:() => `Loi des durées de paramètre de forme k. Si k = 1, c'est l'exponentielle (chocs au hasard, sans mémoire) ; si k > 1, le risque augmente avec le temps écoulé depuis le dernier choc (ici k = ${n2(g(() => E.k, 1.49))}).`},
    {c:"def", k:["its","series temporelles interrompues","serie interrompue","rupture","avant apres"], t:"Séries temporelles interrompues (ITS)", p:"plan",
     a:() => `Méthode d'évaluation d'une politique : on compare le niveau et la pente d'une série avant et après la date d'intervention (ici 2004), en contrôlant si possible les facteurs de confusion (température).`},
    {c:"def", k:["i de moran","indice de moran","autocorrelation spatiale","lisa","hot spot","grappes"], t:"I de Moran et LISA", p:"territoires",
     a:() => `L'<b>I de Moran</b> mesure si des départements voisins se ressemblent (0 : hasard, 1 : très regroupés). Les <b>LISA</b> en sont la version locale : ils repèrent les grappes haut-haut et bas-bas. Significativité testée par 199 permutations.`},
    {c:"def", k:["spearman","correlation de rang","rho","correlation"], t:"Corrélation de Spearman (ρ)", p:"niveau",
     a:() => `Corrélation calculée sur les <b>rangs</b> plutôt que sur les valeurs : robuste aux valeurs extrêmes et aux relations non linéaires. Varie de −1 à 1 ; la p-valeur dit si elle diffère significativement de 0.`},
    {c:"def", k:["p-valeur","p valeur","pvalue","significatif","significativite","intervalle de confiance","ic"], t:"p-valeur et intervalle de confiance", p:"methodo",
     a:() => `La <b>p-valeur</b> est la probabilité d'observer un écart au moins aussi grand si l'effet était nul : sous 0,05, on parle d'effet significatif. L'<b>intervalle de confiance</b> à 95 % donne la plage de valeurs plausibles du paramètre.`},
    {c:"def", k:["scr","capital de solvabilite requis","capital requis","solvency capital"], t:"SCR (capital de solvabilité requis)", p:"risque",
     a:() => `Capital qu'un assureur doit détenir pour résister à une année défavorable de probabilité 1/200 (VaR à 99,5 % de la perte à un an). Il se calcule par la formule standard ou par un modèle interne approuvé.`},
    {c:"def", k:["var","value at risk","valeur a risque","quantile","99,5"], t:"VaR (Value at Risk)", p:"solva",
     a:() => `Quantile de la distribution des pertes : la VaR à 99,5 % est la perte qui n'est dépassée qu'une année sur 200. Dans le simulateur, capital du modèle interne = VaR 99,5 % − charge moyenne.`},
    {c:"def", k:["formule standard definition","choc mortalite","module mortalite","choc catastrophe definition","sii"], t:"Formule standard (risques vie)", p:"risque",
     a:() => `Méthode réglementaire de calcul du SCR. Pour la mortalité : choc permanent de <b>+15 %</b> sur les taux de mortalité, et choc <b>catastrophe</b> instantané de <b>+0,15 point</b> (1,5 décès pour 1 000 assurés) sur un an ; les modules sont agrégés par une matrice de corrélation (0,25 ici).`},
    {c:"def", k:["modele interne definition","modele interne c est quoi"], t:"Modèle interne", p:"risque",
     a:() => `Modèle propre à l'assureur, validé par le superviseur, qui remplace la formule standard pour calculer le SCR à partir de ses risques réels. Le simulateur de l'outil en est une version pédagogique.`},
    {c:"def", k:["gpd","pareto generalisee","loi de pareto","valeurs extremes","evt","pot","peaks over threshold","depassement de seuil","xi"], t:"Loi de Pareto généralisée (GPD)", p:"solva",
     a:() => `Loi des <b>dépassements d'un seuil élevé</b> (théorème de Pickands-Balkema-de Haan). Son paramètre de forme ξ mesure l'épaisseur de la queue : ξ > 0 (ici ${n2(g(() => GP.xi, 0))}) signifie que des chocs très extrêmes restent possibles.`},
    {c:"def", k:["modele collectif definition","frequence severite","poisson gpd","poisson x gpd"], t:"Modèle collectif fréquence × sévérité", p:"solva",
     a:() => `La charge annuelle est la somme d'un nombre aléatoire de chocs (fréquence, loi de Poisson) de tailles aléatoires (sévérité, loi GPD). Simulé par Monte-Carlo, il donne la distribution annuelle, la VaR et les périodes de retour.`},
    {c:"def", k:["periode de retour definition","temps de retour","retour"], t:"Période de retour", p:"solva",
     a:() => `Durée moyenne entre deux événements d'au moins une intensité donnée. Une perte « centennale » a 1 % de chances d'être dépassée chaque année ; la VaR à 99,5 % correspond à une période de retour de 200 ans.`},
    {c:"def", k:["orsa definition","own risk","evaluation interne des risques"], t:"ORSA", p:"solva",
     a:() => `<i>Own Risk and Solvency Assessment</i> : évaluation interne, par l'assureur, de ses risques et de sa solvabilité, avec des scénarios adaptés à son profil (pilier 2 de Solvabilité II).`},
    {c:"def", k:["regime catnat","catnat definition","arrete catnat","reconnaissance catnat","retrait gonflement"], t:"Régime CatNat", p:"catnat",
     a:() => `Régime français d'indemnisation des catastrophes naturelles : après un <b>arrêté interministériel</b> de reconnaissance par commune, les contrats dommages couvrent le sinistre, réassurés par la CCR avec garantie de l'État. La sécheresse correspond au retrait-gonflement des argiles.`},
    {c:"def", k:["quote-part","quote part","qp"], t:"Quote-part", p:"risque",
     a:() => `Traité de réassurance proportionnel : l'assureur cède un pourcentage fixe (20 % ou 50 %) de toutes ses primes et de tous ses sinistres.`},
    {c:"def", k:["stop-loss","stop loss","excedent de perte annuelle","priorite","portee"], t:"Stop-loss", p:"risque",
     a:() => `Traité non proportionnel : le réassureur paie la part de la charge annuelle qui dépasse une <b>priorité</b> (ex. 110 % de la charge attendue), dans la limite d'une <b>portée</b>. Il coupe la queue de distribution.`},
    {c:"def", k:["cout du capital","marge de risque","6 %","6%","coc"], t:"Coût du capital", p:"risque",
     a:() => `Rémunération exigée pour immobiliser du capital, fixée à <b>6 %</b> par an dans la marge de risque de Solvabilité II. Sert à comparer le capital libéré par un traité au coût de ce traité.`},
    {c:"def", k:["prime pure","chargement","esperance cedee","prime"], t:"Prime pure et chargement", p:"risque",
     a:() => `La <b>prime pure</b> est l'espérance des sinistres. Le <b>chargement</b> s'y ajoute pour couvrir frais, capital et marge (35 % de l'espérance cédée pour le réassureur dans le simulateur).`},
    {c:"def", k:["valeur statistique de la vie","vsl","vvs","valeur d une vie","annee de vie"], t:"Valeur statistique de la vie", p:"sante",
     a:() => `Montant que la collectivité est prête à payer pour éviter un décès statistique, utilisé en évaluation socio-économique : <b>3 M€</b> en France (rapport Quinet, 2013), soit ≈ 115 000 € par année de vie.`},
    {c:"def", k:["monte-carlo","monte carlo","simulation definition","simulations"], t:"Méthode de Monte-Carlo", p:"risque",
     a:() => `Calcul par simulation : on tire au hasard un grand nombre d'années possibles (20 000 ici) et on lit directement sur l'échantillon la moyenne, les quantiles (VaR) et les probabilités.`},
    {c:"def", k:["elasticite"], t:"Élasticité", p:"sante",
     a:() => `Variation en % d'une grandeur quand une autre augmente de 1 %. Élasticité de 1,12 de la dépense de longue durée au nombre de 85 ans et plus : +1 % de personnes âgées, +1,12 % de dépense.`},
    {c:"def", k:["taux de mortalite","qx","table de mortalite","table"], t:"Taux de mortalité et table", p:"risque",
     a:() => `Le taux de mortalité q à un âge est la probabilité de décéder dans l'année à cet âge. Une table de mortalité rassemble ces taux par âge ; le simulateur les estime par âge quinquennal sur 2015-2019 (≈ ${n0(g(() => D.M.m100k, 0))} décès pour 100 000 habitants).`},
    {c:"def", k:["era5","reanalyse","open-meteo","open meteo"], t:"ERA5", p:"intro",
     a:() => `Réanalyse climatique de Copernicus (ECMWF) : reconstitution horaire de la météo mondiale depuis 1940, sur une grille d'environ 30 km. Utilisée ici via Open-Meteo pour les températures quotidiennes.`},
    {c:"def", k:["sentinelles","reseau sentinelles","syndromes grippaux","incidence grippale"], t:"Réseau Sentinelles", p:"intro",
     a:() => `Réseau de médecins généralistes (Inserm, Sorbonne Université) qui surveille chaque semaine l'incidence des syndromes grippaux en France depuis 1984.`},
  ];
  KB.forEach(e => e.nk = e.k.map(norm));
  // ---------- départements
  const NOMS = g(() => D.G.noms, {}), DEPN = Object.entries(NOMS).map(([c, n]) => [c, n, norm(n)]).sort((a, b) => b[2].length - a[2].length);
  function depAnswer(c){
    const I = D.G.ind, nm = NOMS[c], ks = Object.keys(I.smr).sort((a, b) => I.smr[b] - I.smr[a]), rk = ks.indexOf(c) + 1, v = (k, d = 0, u = "") => I[k] && I[k][c] != null ? nf(I[k][c], d) + u : "—";
    return {t:`${nm} (${c})`, p:"territoires", a:`<ul><li>SMR 2015-2019 : <b>${v("smr")}</b> (rang ${rk}/${ks.length}, 1 = plus forte surmortalité)</li><li>SMR pendant le Covid : ${v("smr_cov")}</li><li>Niveau de vie médian : ${v("niv", 0, " €")} · pauvreté : ${v("pauv", 1, " %")}</li><li>Part des 75 ans et plus : ${v("p75", 1, " %")} · densité : ${v("dens", 0, " hab./km²")}</li><li>Température estivale moyenne : ${v("tete", 1, " °C")} · arrêtés CatNat : ${v("catnat")}</li></ul>${I.smr[c] >= 100 ? "Surmortalité" : "Sous-mortalité"} de ${nf(Math.abs(I.smr[c] - 100), 0)} % par rapport à la France, à âge égal.`};
  }
  function findDep(q, raw){
    const m = q.match(/\b(?:departement|dep|dept)\s*(\d{2}|2a|2b)\b/); if (m && NOMS[m[1].toUpperCase()] ) return m[1].toUpperCase();
    for (const [c, n, nn] of DEPN){
      if (nn.length <= 4){ if (new RegExp("(^|[^A-Za-zÀ-ÿ])" + n + "([^A-Za-zÀ-ÿ]|$)").test(raw) && raw.indexOf(n.toUpperCase()) < 0) return c; }
      else if ((" " + q + " ").includes(" " + nn + " ")) return c;
    }
    return null;
  }
  // ---------- années
  function yearAnswer(y){
    const ev = EPS.filter(e => +e.debut.slice(0, 4) === y || +e.fin.slice(0, 4) === y);
    if (!ev.length) return {t:`Année ${y}`, p:"chocs", a:`Aucun choc de mortalité détecté en ${y} : l'année est restée dans le rythme attendu.`};
    return {t:`Les chocs de ${y}`, p:"chocs", a:`${ev.length} épisode${ev.length > 1 ? "s" : ""} :<ul>${ev.map(e => `<li><b>${e.lab}</b> (${TYP[e.typ] || e.typ}) : ${sD(e.debut)} → ${sD(e.fin)}, ${e.duree} j, <b>${n0(e.exces)}</b> décès en excès (+${n0(e.pct)} %, pic +${n0(e.pic)} %)</li>`).join("")}</ul>`};
  }
  // ---------- moteur de correspondance
  function score(e, q, qt){
    let s = 0;
    e.nk.forEach(kw => {
      if ((" " + q + " ").includes(" " + kw + " ")) s += 4 + kw.split(" ").length * 3;
      else kw.split(" ").forEach(w => { if (w.length >= 5 && qt.some(t => t.length >= 5 && (t.startsWith(w.slice(0, 6)) || w.startsWith(t.slice(0, 6))))) s += 1.2; });
    });
    if (e.c === "def" && e.nk.includes(q)) s *= 2.2;
    const def = /(c est quoi|qu est ce|definition|definir|defini|signifie|veut dire|explique|ca veut dire|kezako)/.test(q);
    if (def && e.c === "def") s *= 1.6; if (def && e.c === "res") s *= .7;
    return s;
  }
  function answer(raw){
    const q = norm(raw), qt = q.split(" ");
    if (/^(merci|thanks|super|top|parfait|genial|ok merci)/.test(q)) return {t:"Avec plaisir", a:"Avec plaisir ! N'hésitez pas si vous avez une autre question sur l'étude."};
    const ranked = KB.map(e => [score(e, q, qt), e]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]);
    const dep = findDep(q, raw), ym = q.match(/\b(19[6-9]\d|20[0-2]\d)\b/);
    if (dep && !(ranked[0] && ranked[0][0] >= 10 && ranked[0][1].c === "def")) return Object.assign(depAnswer(dep), {rel:["territoires","pauvrete","smr"]});
    if (ym && !/2003|2020|2004/.test(ym[1]) || (ym && (!ranked[0] || ranked[0][0] < 7))) { const y = +ym[1]; if (y >= 1968 && y <= 2025) return Object.assign(yearAnswer(y), {rel:["chocs","causes","recurrence"]}); }
    if (!ranked.length || ranked[0][0] < 2) return null;
    const best = ranked[0][1];
    return {t:best.t, a:best.a(), p:best.p, also:ranked.slice(1, 4).filter(x => x[0] >= ranked[0][0] * .55).map(x => x[1].t)};
  }
  return {answer, KB, norm};
})();

// ---------- interface du chatbot
(function drsnUI(){
  const SUG = ["Quels sont les résultats clés ?", "Qu'est-ce que le SMR ?", "La canicule de 2003", "Le SMR de la Creuse", "C'est quoi la VaR ?", "Combien de capital pour des seniors ?", "Les chocs de 1969", "Lien entre CatNat et mortalité ?", "C'est quoi un stop-loss ?", "Effet moisson"];
  const box = document.createElement("div"); box.id = "drsn";
  box.innerHTML = `<button id="drsn-fab" title="Posez vos questions à DRSN"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h2l1.2-2.4 1.6 4.8L14 10h2" /></svg><span>DRSN</span></button>
    <div id="drsn-p" class="hidden"><div class="dh"><div class="dav">${icon("pulse")}</div><div><b>DRSN</b><small>Assistant de l'étude · résultats et définitions</small></div><button id="drsn-x" title="Fermer">×</button></div>
    <div class="dm" id="drsn-m"></div><div class="dsg" id="drsn-s"></div>
    <form class="di" id="drsn-f"><input id="drsn-i" autocomplete="off" placeholder="Posez une question sur l'étude…"><button title="Envoyer"><svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-2.5-6.5z" fill="currentColor"/></svg></button></form></div>`;
  document.body.appendChild(box);
  const M_ = $("#drsn-m"), esc_ = t => t.replace(/[&<>]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;"}[c]));
  const scroll = () => M_.scrollTop = M_.scrollHeight;
  function chips(list){ $("#drsn-s").innerHTML = list.map(t => `<button>${t}</button>`).join(""); $$("#drsn-s button").forEach(b => b.onclick = () => ask(b.textContent)); }
  function bot(html, page){
    const d = document.createElement("div"); d.className = "msg b"; d.innerHTML = `<div class="bb">${html}${page ? `<button class="go" data-p="${page}">Ouvrir la page ›</button>` : ""}</div>`; M_.appendChild(d);
    const gbtn = d.querySelector(".go"); if (gbtn) gbtn.onclick = () => { $("#splash").classList.add("hidden"); if ($("#app").classList.contains("hidden")) enter(gbtn.dataset.p); else go(gbtn.dataset.p); };
    scroll();
  }
  function ask(q){
    q = (q || "").trim(); if (!q) return; $("#drsn-i").value = "";
    const u = document.createElement("div"); u.className = "msg u"; u.innerHTML = `<div class="bb">${esc_(q)}</div>`; M_.appendChild(u);
    const t = document.createElement("div"); t.className = "msg b typing"; t.innerHTML = `<div class="bb"><i></i><i></i><i></i></div>`; M_.appendChild(t); scroll();
    setTimeout(() => { t.remove(); const r = DRSN.answer(q);
      if (!r) { bot(`Je n'ai pas trouvé de réponse précise à cette question. Je connais les <b>résultats</b> de l'étude (chocs, causes, chaleur, territoires, niveau de vie, Solvabilité II, CatNat, santé, route, simulateur), les <b>définitions</b> des concepts techniques, chaque <b>département</b> et chaque <b>année</b> depuis 1968. Essayez une des suggestions.`); chips(SUG.slice().sort(() => Math.random() - .5).slice(0, 4)); return; }
      bot(`<b class="tt">${r.t}</b><div>${r.a}</div>` + (r.also && r.also.length ? `<div class="also">Voir aussi : ${r.also.map(x => `<a>${x}</a>`).join(" · ")}</div>` : ""), r.p);
      $$("#drsn-m .msg:last-child .also a").forEach(a => a.onclick = () => ask(a.textContent));
      chips(SUG.filter(s => s !== q).sort(() => Math.random() - .5).slice(0, 3));
    }, 450 + Math.random()*350);
  }
  let opened = false;
  $("#drsn-fab").onclick = () => { $("#drsn-p").classList.toggle("hidden"); box.classList.toggle("open");
    if (!opened){ opened = true; bot(DRSN.answer("bonjour").a); chips(SUG.slice(0, 4)); } setTimeout(() => $("#drsn-i").focus(), 80); };
  $("#drsn-x").onclick = () => { $("#drsn-p").classList.add("hidden"); box.classList.remove("open"); };
  $("#drsn-f").onsubmit = e => { e.preventDefault(); ask($("#drsn-i").value); };
})();
