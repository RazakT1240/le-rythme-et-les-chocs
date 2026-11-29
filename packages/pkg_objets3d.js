// ================================================================ OBJETS 3D (SVG) LIÉS AUX DONNÉES
// Dans l'esprit des véhicules isométriques de « Risque routier » : un objet par cause de choc, en relief (dégradés,
// reflet, ombre portée), aux couleurs du thème. Ils accompagnent un chiffre calculé, jamais seuls.
let O3 = 0;
// teintes des objets (verre, graduations, ombre) : variables CSS de assets/css/composants.css (règle G9)
const O3C = k => cssv("--o3-" + k);
const o3id = p => `o3${p}${++O3}`;
function sphere3d(col, id){ return `<radialGradient id="${id}" cx=".36" cy=".32" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".18" stop-color="${col}" stop-opacity=".95"/>
  <stop offset=".75" stop-color="${mixHex(col, O3C("noir"), .35)}"/><stop offset="1" stop-color="${mixHex(col, O3C("noir"), .6)}"/></radialGradient>`; }
// virus : sphère et spicules (grippe : spicules fins ; coronavirus : spicules en massue)
function virus3d(col, couronne){
  const g = o3id("v"), s = o3id("s"); let pics = "";
  for (let i = 0; i < 16; i++){ const a = i / 16 * 2 * Math.PI + (couronne ? .1 : 0), r0 = 34, r1 = couronne ? 46 : 47, x0 = 60 + r0 * Math.cos(a), y0 = 58 + r0 * Math.sin(a), x1 = 60 + r1 * Math.cos(a), y1 = 58 + r1 * Math.sin(a);
    pics += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${mixHex(col, O3C("noir"), .25)}" stroke-width="${couronne ? 2.4 : 2}" stroke-linecap="round"/>
      <circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="${couronne ? 5 : 3}" fill="url(#${s})"/>`; }
  const tache = Array.from({length:7}, (_, i) => { const a = i * 2.3, r = 8 + (i * 7) % 17; return `<circle cx="${(60 + r * Math.cos(a)).toFixed(1)}" cy="${(58 + r * Math.sin(a)).toFixed(1)}" r="${(2.2 + i % 3).toFixed(1)}" fill="${mixHex(col, O3C("noir"), .3)}" opacity=".35"/>`; }).join("");
  return `<svg class="o3" viewBox="0 0 120 124" aria-hidden="true"><defs>${sphere3d(col, g)}${sphere3d(mixHex(col, O3C("blanc"), .15), s)}</defs>
    <ellipse cx="60" cy="114" rx="34" ry="6" fill="#000" opacity=".12"/>${pics}<circle cx="60" cy="58" r="35" fill="url(#${g})"/>${tache}
    <ellipse cx="47" cy="42" rx="11" ry="7" fill="#fff" opacity=".35" transform="rotate(-30 47 42)"/></svg>`;
}
// thermomètre : tube de verre, colonne et réservoir en relief
function thermo3d(col){
  const g = o3id("t"), v = o3id("w");
  return `<svg class="o3" viewBox="0 0 120 124" aria-hidden="true"><defs>${sphere3d(col, g)}
    <linearGradient id="${v}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".45" stop-color="${O3C("verre")}" stop-opacity=".55"/><stop offset="1" stop-color="${O3C("verre-ombre")}" stop-opacity=".8"/></linearGradient></defs>
    <ellipse cx="60" cy="114" rx="26" ry="5" fill="#000" opacity=".12"/>
    <rect x="50" y="8" width="20" height="78" rx="10" fill="url(#${v})" stroke="${O3C("verre-bord")}"/>
    <rect x="55.5" y="30" width="9" height="62" rx="4.5" fill="${col}"/><rect x="57" y="32" width="2.6" height="56" rx="1.3" fill="#fff" opacity=".45"/>
    ${[22, 34, 46, 58, 70].map(y => `<line x1="70" y1="${y}" x2="76" y2="${y}" stroke="${O3C("graduation")}" stroke-width="1.6"/>`).join("")}
    <circle cx="60" cy="94" r="17" fill="url(#${g})"/><ellipse cx="54" cy="88" rx="5" ry="3.4" fill="#fff" opacity=".5" transform="rotate(-30 54 88)"/></svg>`;
}
// bande « qui pèse dans les chocs » : un objet par cause, sa part de l'excès et le nombre d'épisodes (calculés)
function bandeCauses(){
  const ty = [["hiver", "Épidémies d'hiver", () => virus3d(C.hiver, false)], ["chaleur", "Chaleur", () => thermo3d(C.chaleur)], ["covid", "Covid-19", () => virus3d(C.covid, true)]];
  const tot = EPS.reduce((t, e) => t + e.exces, 0) || 1, part = t => 100 * EPS.filter(e => e.typ === t).reduce((a, e) => a + e.exces, 0) / tot;
  const tri = [...ty].sort((a, b) => part(b[0]) - part(a[0])), tete = tri[0];
  return `<div class="card rv b3d"><h3>${tete[1]} : ${nf(part(tete[0]), 0)} % de l'excès de mortalité des chocs depuis 1968</h3>
    <p class="s">Part des décès en excès des ${nf(EPS.length)} chocs détectés, par cause ; le reste relève d'épisodes d'été sans chaleur marquée</p>
    <div class="b3d-row">${ty.map(([t, nom, f]) => `<div class="b3d-it${t === tete[0] ? " fort" : ""}" style="--c:${C[t]}">${f()}<b>${nf(part(t), 0)} %</b><span>${nom}</span>
      <em>${nf(EPS.filter(e => e.typ === t).length)} épisodes</em></div>`).join("")}</div></div>`;
}
