// ================================================================ MÉTHODOLOGIE
// tableau des valeurs externes (G8) : valeur, unité, source, nature
const refsTable = () => { const R = D.refs || {}, ty = {reglementaire:"Réglementaire", reference:"Référence publique", hypothese:"Hypothèse de l'équipe"};
  return Object.keys(R).length ? `<div class="card rv mt"><h3>Valeurs externes et leurs sources</h3><p class="s">Une seule source de vérité : config/references.yaml, lue par analyse.py</p>
    <div class="tw"><table class="t"><thead><tr><th>Valeur</th><th>Montant</th><th>Source</th><th>Nature</th></tr></thead><tbody>${Object.values(R).map(v =>
      `<tr><td>${v.libelle}</td><td class="num">${nf(v.valeur, v.valeur % 1 ? 2 : 0)} ${v.unite}</td><td>${v.source}</td><td>${ty[v.type] || v.type}</td></tr>`).join("")}</tbody></table></div></div>` : ""; };
const validationCartes = () => {
  if (!ok("Q")) return "";
  const Q = D.Q, d0 = Q.detection[0];
  const lig = Q.ans.map(a => `<tr><td>${a.an}</td><td class="num">${nf(a.obs)}</td><td class="num">${nf(a.att)}</td><td class="num">${sgn(a.err, 1)} %</td><td class="num">${sgn(a.err_hc, 1)} %</td></tr>`).join("");
  const det = Q.detection.map((x, i) => `<tr${i === 0 ? ' class="hl"' : ""}><td>${i === 0 ? "Règle retenue : " : ""}${nf(x.z, 1)} écarts-types, +${nf(x.pct, 0)} %, ${nf(x.jours, 0)} jours</td><td class="num">${nf(x.n)}</td><td class="num">${nf(x.majeurs)}</td><td class="num">${nf(x.part_hiver, 0)} %</td></tr>`).join("");
  return `<div class="g g2 mt"><div class="card rv"><h3>Le rythme attendu prévoit-il une année qu'il n'a pas vue ?</h3>
    <p class="s">Pour chaque année, la référence est ajustée sur les seules années précédentes, puis prolongée comme pour l'année en cours ; on compare ensuite à ce qui s'est passé (années Covid exclues).</p>
    <div class="tw"><table class="t"><thead><tr><th>Année</th><th>Décès observés</th><th>Décès prévus</th><th>Écart</th><th>Écart hors chocs</th></tr></thead><tbody>${lig}</tbody></table></div>
    <p class="s" style="margin-top:8px">Erreur moyenne : ${nf(Q.mae, 1)} % sur l'année, ${nf(Q.mae_hc, 1)} % hors des chocs (biais ${sgn(Q.biais_hc, 1)} %). Les intervalles statistiques purs sont trop étroits : seules ${nf(Q.couverture, 0)} % des semaines sans choc y tombent, au lieu de 95 %. C'est pourquoi un choc doit aussi dépasser l'attendu d'un pourcentage minimal : c'est ce seuil qui décide.</p></div>
    <div class="card rv"><h3>La règle de détection change-t-elle les conclusions ?</h3>
    <p class="s">Chocs détectés selon la règle : écart en écarts-types, excès minimal, durée minimale. Un choc majeur dépasse ${nf(Q.seuil_majeur)} décès en excès pour 100 000 habitants.</p>
    <div class="tw"><table class="t"><thead><tr><th>Règle</th><th>Chocs</th><th>Chocs majeurs</th><th>Part de l'hiver dans l'excès</th></tr></thead><tbody>${det}</tbody></table></div>
    <p class="s" style="margin-top:8px">Le nombre de petits chocs dépend de la règle ; les chocs majeurs (de ${nf(Math.min(...Q.detection.map(x => x.majeurs)))} à ${nf(Math.max(...Q.detection.map(x => x.majeurs)))}) et le poids de l'hiver (${nf(Math.min(...Q.detection.map(x => x.part_hiver)), 0)} à ${nf(Math.max(...Q.detection.map(x => x.part_hiver)), 0)} %) changent peu : les conclusions tiennent.</p></div></div>`;
};
const methodoSources = () => {
  const S = M.sources || {};
  const SRC = [["insee","Décès quotidiens, mensuels, annuels (base du concours)","Insee 9053719 : T79JDEC, T79MDEC, T80DEC, T1DEC","Tous"],
    ["pop","Population par département, sexe et âge, 1975-2026","Insee 8721456","G, I, S"], ["grippe","Incidence des syndromes grippaux","Réseau Sentinelles (Inserm)","B"],
    ["temp","Température quotidienne nationale 1968-2025","Copernicus ERA5 via Open-Meteo","B, F, H"], ["temp_dep","Température quotidienne par département","Copernicus ERA5 via Open-Meteo","G"],
    ["deces","Fichier des personnes décédées (agrégé)","Insee, data.gouv.fr","D, G"], ["comparateur","Niveau de vie, pauvreté, population, superficie","Insee, comparateur de territoires (Filosofi, RP)","G"],
    ["catnat","Arrêtés de catastrophe naturelle","Géorisques, base GASPAR","I"], ["sante","Dépense courante de santé par fonction","Eurostat, comptes de la santé (SHA)","S"],
    ["route","Accidents corporels de la circulation","ONISR, fichiers BAAC","J"]];
  return `<div class="card rv mt"><h3>Sources de données</h3><p class="s">Toutes publiques et non propriétaires. Statut de la collecte au moment de la construction du tableau de bord.</p>
    <table class="t"><thead><tr><th>Statut</th><th>Donnée</th><th>Producteur et fichier</th><th>Axes</th></tr></thead><tbody>
    ${SRC.map(([k, a, b, c]) => `<tr><td><span class="st ${S[k] ? "ok" : "no"}">${S[k] ? "collectée" : "à collecter"}</span></td><td>${a}</td><td>${b}</td><td>${c}</td></tr>`).join("")}</tbody></table></div>
  ${Object.keys(PHOTOS).length ? `<div class="card rv mt"><h3>Crédits photographiques</h3><p class="s">Photos libres de Wikimedia Commons, recadrées ; une par partie du récit.</p>
    <table class="t"><thead><tr><th>Illustre</th><th>Photo</th><th>Auteur</th><th>Licence</th></tr></thead><tbody>${Object.values(PHOTOS).map(p =>
      `<tr><td>${p.sujet}</td><td><a href="${p.source}" target="_blank" rel="noopener">${p.titre}</a></td><td>${p.auteur}</td><td>${p.url_licence ? `<a href="${p.url_licence}" target="_blank" rel="noopener">${p.licence}</a>` : p.licence}</td></tr>`).join("")}</tbody></table></div>` : ""}`;
};
RENDER.methodo = () => { app("methodo", pband("methodo") + METHODO_HTML.replace('<div class="ph">', `<div class="hero"${heroAttr("methodo")}><div class="crumb"><b>Méthodologie</b></div><div class="ph">`).replace('<div class="mth">', '</div>\n<div class="mth">') + validationCartes() + refsTable() + methodoSources()); };

