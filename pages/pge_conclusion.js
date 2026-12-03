// ================================================================ CONCLUSION
RENDER.conclusion = () => {
  const I = D.I || {}, A = D.A || {}, H = D.H || {}, T = D.T || {};
  app("conclusion", pband("conclusion") + `<div class="hero"${heroAttr("conclusion")}><div class="crumb"><b>Conclusion</b></div><div class="ph"><div><h2>Le rythme se tarife, les chocs se provisionnent, la chaleur doit entrer dans nos modèles</h2>
    <p class="q">Ce que 58 ans de décès quotidiens enseignent à la société, à l'assureur et au régulateur.</p></div>
    <div class="acts noprint"><button class="btn pri" id="pdf2">${icon("dl")}${PDFS.rapport ? "Rapport complet (PDF)" : "Exporter en PDF"}</button> ${PDFS.note ? `<button class="btn sec" id="pdf4">${icon("dl")}Note de synthèse (PDF)</button>` : ""}</div></div></div>
  <div class="pill3">
    <div class="pill rv"><span class="pt">Le rythme</span><p>Une saisonnalité stable et mesurable${ok("A") ? ` (×${nf(A.k.amp, 2)} entre hiver et été)` : ""}, qui se ré-accentue depuis trente ans. Elle se <b>tarife</b> : tables saisonnalisées, primes et provisions infra-annuelles.</p></div>
    <div class="pill rv"><span class="pt">Les chocs</span><p>${nf(M.n_ep)} chocs en 58 ans, surtout hivernaux, aux signatures reconnaissables. Le Covid-19 a duré trois ans${ok("I") ? ` (${nf(I.cum.pt, 2)} pt cumulés)` : ""} : les chocs se <b>provisionnent</b> et se scénarisent.</p></div>
    <div class="pill rv"><span class="pt">La chaleur</span><p>Choc bref et violent, rarement rattrapé ensuite. ${ok("H") && H.temp ? `Depuis 2004, chaque degré tue ${nf(H.temp.reduc, 0)} % de moins (Plan canicule, climatisation, soins), ` : ""}mais les jours extrêmes se multiplient : elle doit <b>entrer dans nos modèles</b>.</p></div>
  </div>
  ${marteauAnnote()}
  <h3 style="margin:26px 0 12px;font-family:var(--serif);font-weight:400;font-size:24px">Recommandations</h3>
  <div class="who">
    <div class="card rv"><h3>${icon("landmark")}Société et pouvoirs publics</h3>${li(["Cibler l'alerte canicule sur les 85 ans et plus et les grandes villes denses (Effet moisson, La chaleur) ; le niveau de vie du département n'y change rien (Territoires).", "Traiter l'hiver comme un risque majeur : vaccination, capacités hospitalières (Chocs et causes).", "Suivre la mortalité quotidienne en temps réel avec la référence proposée."])}</div>
    <div class="card rv"><h3>${icon("shield")}Assureurs</h3>${li(["Saisonnaliser tarification et provisions (Rythme saisonnier).", "Scénario ORSA « 2003 en 2026 » ; choc persistant sur trois ans ; pandémie sévère de type 1918 (Solvabilité II).", ok("T") && T.k.amelio_recent != null ? `Justifier la période de projection de la baisse de mortalité : elle est passée à ${nf(T.k.amelio_recent, 1)} % par an depuis ${T.k.recent_de}, et ce choix change nettement le risque de longévité des rentes (Tendance, Tables réglementaires).` : "Justifier la période de projection de la baisse de mortalité (Tendance, Tables réglementaires).", "Mesurer la concentration géographique et sociale des portefeuilles (Territoires)."])}</div>
    <div class="card rv"><h3>${icon("scale")}Régulateur</h3>${li([I.g1918 && I.g1918.pt > I.seuil ? "Garder le choc catastrophe de 0,15 pt : aucun choc depuis 1968 ne l'atteint, mais une pandémie de type 1918 le dépasserait." : "Le choc catastrophe de 0,15 pt couvre les chocs observés, grippe de 1918 comprise.",
    "Le choc de mortalité de +15 % couvre une pandémie longue comme le Covid-19 : un modèle interne doit garder les deux chocs, ponctuel et durable.",
      I.catnat && I.catnat.p < .05 && I.catnat.rho > 0 ? "Réexaminer la corrélation vie / non-vie nulle : sécheresse et surmortalité vont de pair." : "La corrélation vie / non-vie nulle tient au niveau national annuel ; la tester sur des portefeuilles régionaux.",
      "Intégrer la température dans les scénarios de stress de mortalité."])}</div>
  </div>
  <div class="card rv mt"><h3>Limites et prolongements</h3>${li(["La base Insee du concours est nationale, sans âge ni cause : l'âge et la géographie viennent du fichier des décès (1990-2025 pour la tendance, 2015-2025 pour les âges des chocs) et des estimations de population.",
    "La pire année sur 200 repose sur 58 ans de chocs : son intervalle est large, et aucune pandémie de type 1918 n'y figure.",
    "Les intervalles statistiques de la référence sont trop étroits : c'est le seuil d'excès minimal (+6 %) qui décide en pratique d'un choc (voir Méthodologie).",
    "Les effets du Plan canicule sont observationnels : d'autres changements coïncident avec 2004.", "Les décès départementaux sont comptés au lieu de décès, et non de domicile.",
    "Prolongements : causes médicales de décès (CépiDc), mortalité par catégorie sociale, projections climatiques des vagues de chaleur."])}</div>
  <div class="card rv mt"><h3>Équipe et reproductibilité</h3><p class="s" style="margin:4px 0 0">${MARQUE.nom} : Deselie, Razak, Serges, Nils. Tous les chiffres sont recalculés par <code>recuperer_donnees.py</code> (collecte), <code>analyse.py</code> (modèles) et <code>build.py</code> (ce fichier HTML autonome). Données au ${fmtD(M.fin)}.</p></div>`);
  $("#pdf2").onclick = () => dl("rapport"); if ($("#pdf4")) $("#pdf4").onclick = () => dl("note");
  oaActiver("oa-marteau");
};
