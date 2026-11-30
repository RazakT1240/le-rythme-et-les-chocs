// ================================================================ TR. TABLES RÉGLEMENTAIRES
// La population générale face aux tables des assureurs : rapport décès observés / décès prévus (A/E), par table.
RENDER.tables = () => {
  const T = D.TR;
  const k = T && T.k;
  const deces = k && k.ae_th < 100 && k.ae_tf < 100, rentes = k && k.ae_tgh > 100 && k.ae_tgf > 100;
  const titre = deces && rentes ? "La population meurt moins que la table des contrats décès, plus que la table des rentes"
    : deces ? "La population meurt moins que les tables des contrats décès" : "La population face aux tables réglementaires des assureurs";
  app("tables", head("tables", titre, "Les tables imposées aux assureurs français collent-elles encore à la mortalité d'aujourd'hui ?"));
  if (!ok("TR")){ app("tables", `<div id="tr-x"></div>`); miss("tr-x", "Nécessite les tables TH/TF 00-02 et TGH/TGF05 (scripts/preparer_donnees.py)."); return; }
  const S = T.serie, P = T.prof, Ch = T.choc;
  app("tables", kpis([[nf(k.ae_th, 0) + " %", `des décès prévus par la table TH 00-02 : hommes de ${k.ages_mom} ans, ${k.an}`, 1],
    [nf(k.ae_tf, 0) + " %", `même mesure, femmes, table TF 00-02`],
    [nf(k.ae_tgh, 0) + " %", `des décès prévus par la table des rentes TGH05 : hommes de ${k.ages_tg} ans, ${k.an}`],
    [sgn(k.covid_rel_th, 1) + " %", `de décès en 2020 par rapport à 2019, en % de la table (hommes), contre +${nf(k.choc15, 0)} % pour le choc de mortalité de Solvabilité II`]], KN.tables) +
    `<div class="card rv mt"><h3>Comment lire cette page</h3><p class="s">Chaque année, on compte les décès réellement observés et ceux qu'aurait prévus la table pour la même population (même âge, même sexe). Le rapport des deux, en %, est l'outil de base de l'actuaire (rapport A/E, « actual / expected ») : à cent, la table colle ; en dessous, la population meurt moins que la table ; au-dessus, plus.</p>
      <ul class="lst"><li><b>TH 00-02 / TF 00-02</b> : tables du moment, construites sur la population de 2000-2002 ; utilisées pour les contrats en cas de <b>décès</b> (prévoyance, emprunteur).</li>
      <li><b>TGH05 / TGF05</b> : tables par génération, construites sur des rentiers et projetées dans le futur ; obligatoires au minimum pour les <b>rentes viagères</b>.</li></ul></div>
    <div class="g g21 mt">${card("tr-serie", "Les décès observés, en % de ce que prévoit chaque table", `France entière ; hommes et femmes de ${k.ages_mom} ans pour TH/TF 00-02, de ${k.ages_tg} ans pour TGH/TGF05 (trait pointillé : la table colle)`, "ch lg",
      legend([[C.accent, "TH 00-02 (hommes)"], [C.hiver, "TF 00-02 (femmes)"], [C.ink2, "TGH05 (hommes)"], [C.muted, "TGF05 (femmes)"]]))}
      ${card("tr-choc", "Le choc catastrophe, rapporté au taux de la table", "Taux de décès de la table TH 00-02 augmenté de " + nf(D.I ? D.I.seuil : 0, 2) + " point, en multiple du taux de départ, selon l'âge", "ch")}</div>
    <div class="mt">${card("tr-prof", `Selon l'âge, ${k.an} : décès observés en % de la table`, `Par classe d'âge quinquennale ; TGH/TGF05 à partir de ${k.ages_tg.split("-")[0]} ans (âge des rentes)`, "ch lg",
      legend([[C.accent, "TH 00-02 (hommes)"], [C.hiver, "TF 00-02 (femmes)"], [C.ink2, "TGH05 (hommes)"], [C.muted, "TGF05 (femmes)"]]))}</div>
    <div class="card rv mt assures"><h3>Ce que l'actuaire doit faire, et ne pas faire</h3>
      <div class="g g2"><div><h4>À faire</h4><ul class="lst">
        <li>Mesurer son propre rapport A/E, par âge et par sexe, sur son portefeuille ; c'est lui qui justifie un abattement ou une table d'expérience certifiée.</li>
        <li>En décès, vérifier chaque année que la marge prise par TH/TF 00-02 reste justifiée : elle grandit à mesure que la mortalité baisse.</li>
        <li>En rentes, tester une baisse plus rapide que celle prévue par TGH/TGF05 (risque de longévité, voir Tendance).</li>
        <li>Exprimer les chocs en % de la table du portefeuille, par âge : un même choc ne pèse pas pareil chez les jeunes et chez les très âgés.</li>
        <li>Corriger pour la région et le profil social du portefeuille (voir Territoires) : c'est le risque de base.</li></ul></div>
      <div><h4>À ne pas faire</h4><ul class="lst">
        <li>Appliquer directement nos rapports, calculés sur la population générale, à un portefeuille d'assurés sélectionnés.</li>
        <li>Utiliser une table du moment (TH/TF) pour des rentes : elle surestime la mortalité future, donc sous-provisionne.</li>
        <li>Lire un rapport A/E sur une année isolée : 2020-2022 (Covid) ou un été de canicule le déforment.</li>
        <li>Compter le gain de mortalité des dernières années comme acquis pour baisser les provisions de rentes.</li></ul></div></div></div>
    <div class="mt">` +
    ins([`En ${k.an}, les hommes de ${k.ages_mom} ans meurent <b>${nf(100 - k.ae_th, 0)} % de moins</b> que ne le prévoit TH 00-02, les femmes ${nf(100 - k.ae_tf, 0)} % de moins que TF 00-02. En ${k.an_debut}, ils mouraient ${nf(k.ae_th_debut - 100, 0)} % de plus : la table colle à ses propres années (2000-2002), puis l'écart se creuse d'environ ${nf(-k.derive_an, 1)} % par an.`,
      `[[assur]]Pour un contrat <b>décès</b>, une table qui surestime la mortalité est prudente : la marge de TH/TF 00-02 grandit chaque année. C'est pourquoi les assureurs font certifier des tables d'expérience, ou appliquent des abattements, pour rester compétitifs.`,
      `À ${k.ages_tg} ans, la population générale meurt <b>${nf(k.ae_tgh - 100, 0)} % de plus</b> que la table des rentes TGH05 (femmes : ${nf(k.ae_tgf - 100, 0)} % de plus que TGF05). C'est attendu : la table est bâtie sur des rentiers, en meilleure santé, et intègre les progrès futurs.`,
      k.tg_derive_h < 0 && `[[alerte]]Mais l'écart se resserre : de ${nf(k.tgh_1996, 0)} % en 1996 à ${nf(k.tgh_2019, 0)} % en 2019 pour les hommes (${sgn(k.tg_derive_h, 1)} % par an, ${sgn(k.tg_derive_f, 1)} % pour les femmes). La mortalité baisse un peu plus vite que la projection de TGH/TGF05 : c'est le <b>risque de longévité</b> d'un assureur de rentes.`,
      `[[regle]]Le Covid a relevé la mortalité de ${sgn(k.covid_rel_th, 1)} % chez les hommes et ${sgn(k.covid_rel_tf, 1)} % chez les femmes en 2020, par rapport à 2019 : moins de la moitié du choc de mortalité de Solvabilité II (+${nf(k.choc15, 0)} % des taux, page Solvabilité II).`,
      `[[info]]Le choc catastrophe ajoute ${nf(D.I ? D.I.seuil : 0, 2)} point au taux de décès, quel que soit l'âge : il multiplie par ${nf(k.choc_mult40, 1)} le taux de la table à ${Ch.ages[1]} ans, mais ne le change presque pas à ${Ch.ages[5]} ans (×${nf(k.choc_mult80, 1)}). Il pèse surtout sur les portefeuilles jeunes (emprunteur, prévoyance).`,
      `[[carte]]À âge égal, la mortalité varie de ${D.G && D.G.k ? nf(D.G.k.smr_min, 0) : "–"} à ${D.G && D.G.k ? nf(D.G.k.smr_max, 0) : "–"} (100 = France) selon le département : une table nationale peut se tromper de plus d'un tiers pour un portefeuille régional.`]) + `</div>`);
  const seri = (y, nom, col, dash) => ({x:S.an, y, type:"scatter", mode:"lines", connectgaps:false, name:nom, line:{color:col, width:2.2, dash:dash || "solid"}, hovertemplate:`%{x} : %{y:.0f} %<extra>${nom}</extra>`});
  plot("tr-serie", [seri(S.th, "TH 00-02", C.accent), seri(S.tf, "TF 00-02", C.hiver), seri(S.tgh, "TGH05", C.ink2, "dot"), seri(S.tgf, "TGF05", C.muted, "dot")],
    {yaxis:{ticksuffix:" %", title:T_("décès observés / prévus")}, showlegend:false, hovermode:"x unified",
     shapes:[{type:"line", xref:"paper", x0:0, x1:1, y0:100, y1:100, line:{color:C.muted, dash:"dot", width:1}},
       {type:"rect", x0:2019.5, x1:2022.5, yref:"paper", y0:0, y1:1, fillcolor:rgba(C.covid, .08), line:{width:0}}],
     annotations:[{x:2021, y:1, yref:"paper", text:"Covid-19", showarrow:false, yanchor:"bottom", font:{size:10.5, color:C.muted}}]});
  const ia = P.ages.map((a, i) => i), lab = P.ages.map(a => a >= 95 ? "95+" : `${a}-${a + 4}`), a0 = +k.ages_tg.split("-")[0], tg = v => P.ages.map((a, i) => a >= a0 ? v[i] : null);
  plot("tr-prof", [{x:lab, y:P.th, type:"scatter", mode:"lines+markers", name:"TH 00-02", line:{color:C.accent, width:2.2}, hovertemplate:"%{x} ans : %{y:.0f} %<extra>TH 00-02</extra>"},
    {x:lab, y:P.tf, type:"scatter", mode:"lines+markers", name:"TF 00-02", line:{color:C.hiver, width:2.2}, hovertemplate:"%{x} ans : %{y:.0f} %<extra>TF 00-02</extra>"},
    {x:lab, y:tg(P.tgh), type:"scatter", mode:"lines+markers", name:"TGH05", line:{color:C.ink2, width:2, dash:"dot"}, hovertemplate:"%{x} ans : %{y:.0f} %<extra>TGH05</extra>"},
    {x:lab, y:tg(P.tgf), type:"scatter", mode:"lines+markers", name:"TGF05", line:{color:C.muted, width:2, dash:"dot"}, hovertemplate:"%{x} ans : %{y:.0f} %<extra>TGF05</extra>"}],
    {yaxis:{ticksuffix:" %", title:T_("décès observés / prévus")}, xaxis:{title:T_("âge")}, showlegend:false,
     shapes:[{type:"line", xref:"paper", x0:0, x1:1, y0:100, y1:100, line:{color:C.muted, dash:"dot", width:1}}]});
  plot("tr-choc", [{x:Ch.ages.map(a => a + " ans"), y:Ch.mult, type:"bar", marker:{color:Ch.mult.map(v => v >= 1.5 ? C.accent : C.line)},
    text:Ch.mult.map(v => "×" + nf(v, 1)), textposition:"outside", cliponaxis:false, customdata:Ch.q, hovertemplate:"%{x} : taux de la table %{customdata:.3f} %, ×%{y:.1f} avec le choc<extra></extra>"}],
    {yaxis:{title:T_("taux avec choc / taux de la table"), range:[0, Math.max(...Ch.mult) * 1.2]}, bargap:.35});
};
