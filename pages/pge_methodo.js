// ================================================================ MÉTHODOLOGIE
// tableau des valeurs externes (G8) : valeur, unité, source, nature
const refsTable = () => { const R = D.refs || {}, ty = {reglementaire:"Réglementaire", reference:"Référence publique", hypothese:"Hypothèse de l'équipe"};
  return Object.keys(R).length ? `<div class="card rv mt"><h3>Valeurs externes et leurs sources</h3><p class="s">Une seule source de vérité : config/references.yaml, lue par analyse.py</p>
    <div class="tw"><table class="t"><thead><tr><th>Valeur</th><th>Montant</th><th>Source</th><th>Nature</th></tr></thead><tbody>${Object.values(R).map(v =>
      `<tr><td>${v.libelle}</td><td class="num">${nf(v.valeur, v.valeur % 1 ? 2 : 0)} ${v.unite}</td><td>${v.source}</td><td>${ty[v.type] || v.type}</td></tr>`).join("")}</tbody></table></div></div>` : ""; };
RENDER.methodo = () => { app("methodo", pband("methodo") + METHODO_HTML.replace('<div class="ph">', `<div class="hero"${heroAttr("methodo")}><div class="crumb"><b>Méthodologie</b></div><div class="ph">`).replace('<div class="mth">', '</div>\n<div class="mth">') + refsTable()); };

