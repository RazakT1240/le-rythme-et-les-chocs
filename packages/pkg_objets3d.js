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
  const tot = EPS.reduce((t, e) => t + e.t100k, 0) || 1, part = t => 100 * EPS.filter(e => e.typ === t).reduce((a, e) => a + e.t100k, 0) / tot;   // en taux (G5)
  const tri = [...ty].sort((a, b) => part(b[0]) - part(a[0])), tete = tri[0];
  return `<div class="card rv b3d"><h3>${tete[1]} : ${nf(part(tete[0]), 0)} % de l'excès de mortalité des chocs depuis 1968</h3>
    <p class="s">Part de l'excès des ${nf(EPS.length)} chocs détectés, en décès pour 100 000 habitants, par cause ; le reste relève d'épisodes d'été sans chaleur marquée</p>
    <div class="b3d-row">${ty.map(([t, nom, f]) => `<div class="b3d-it${t === tete[0] ? " fort" : ""}" style="--c:${C[t]}">${f()}<b>${nf(part(t), 0)} %</b><span>${nom}</span>
      <em>${nf(EPS.filter(e => e.typ === t).length)} épisodes</em></div>`).join("")}</div></div>`;
}
// dégradé vertical d'une couleur : clair en haut, sombre en bas (relief)
function relief3d(col, id){ return `<linearGradient id="${id}" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${mixHex(col, O3C("blanc"), .45)}"/><stop offset=".45" stop-color="${col}"/><stop offset="1" stop-color="${mixHex(col, O3C("noir"), .45)}"/></linearGradient>`; }
function verre3d(id){ return `<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${O3C("blanc")}" stop-opacity=".9"/><stop offset=".45" stop-color="${O3C("verre")}" stop-opacity=".5"/><stop offset="1" stop-color="${O3C("verre-ombre")}" stop-opacity=".8"/></linearGradient>`; }
const ombre3d = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="5" fill="${O3C("noir")}" opacity=".12"/>`;
// bouclier : la solvabilité, traversé par un pouls
function bouclier3d(col){
  const g = o3id("b"), h = o3id("bh");
  return `<svg class="o3" viewBox="0 0 120 124" aria-hidden="true"><defs>${relief3d(col, g)}${relief3d(mixHex(col, O3C("blanc"), .25), h)}</defs>${ombre3d(60, 116, 32)}
    <path d="M60 10 L98 22 V58 C98 84 80 102 60 112 C40 102 22 84 22 58 V22 Z" fill="${mixHex(col, O3C("noir"), .5)}" transform="translate(3 3)"/>
    <path d="M60 10 L98 22 V58 C98 84 80 102 60 112 C40 102 22 84 22 58 V22 Z" fill="url(#${g})"/>
    <path d="M60 18 L90 28 V58 C90 79 76 94 60 103 C44 94 30 79 30 58 V28 Z" fill="url(#${h})" opacity=".55"/>
    <path d="M32 62 H46 L51 50 L57 76 L63 44 L68 62 H88" fill="none" stroke="${O3C("blanc")}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M30 26 L58 17" stroke="${O3C("blanc")}" stroke-width="3" stroke-linecap="round" opacity=".5"/></svg>`;
}
// voiture vue de côté : la route
function voiture3d(col){
  const g = o3id("c"), v = o3id("cv");
  const roue = x => `<circle cx="${x}" cy="86" r="11" fill="${mixHex(O3C("graduation"), O3C("noir"), .7)}"/><circle cx="${x}" cy="86" r="5" fill="${O3C("verre")}"/><circle cx="${x - 1.5}" cy="84.5" r="1.6" fill="${O3C("blanc")}" opacity=".8"/>`;
  return `<svg class="o3" viewBox="0 0 120 124" aria-hidden="true"><defs>${relief3d(col, g)}${verre3d(v)}</defs>${ombre3d(62, 100, 50)}
    <path d="M14 78 Q14 66 26 64 L40 62 L52 46 Q56 42 64 42 L82 42 Q90 42 95 48 L104 62 Q110 64 110 72 L110 82 Q110 86 106 86 L18 86 Q14 86 14 82 Z" fill="url(#${g})"/>
    <path d="M44 62 L54 48 Q57 45 62 45 L72 45 L72 62 Z M76 45 L82 45 Q88 45 92 50 L100 62 L76 62 Z" fill="url(#${v})" stroke="${O3C("verre-bord")}" stroke-width=".8"/>
    <path d="M22 70 H104" stroke="${O3C("blanc")}" stroke-width="1.6" opacity=".45"/><ellipse cx="106" cy="70" rx="3" ry="2.4" fill="${O3C("blanc")}"/>
    ${roue(36)}${roue(90)}</svg>`;
}
// sablier : l'effet moisson (décès avancés ou années perdues)
function sablier3d(col){
  const v = o3id("s"), b = o3id("sb");
  return `<svg class="o3" viewBox="0 0 120 124" aria-hidden="true"><defs>${verre3d(v)}${relief3d(mixHex(O3C("graduation"), O3C("noir"), .35), b)}</defs>${ombre3d(60, 117, 36)}
    <path d="M36 18 C36 44 56 52 56 62 C56 72 36 80 36 106 L84 106 C84 80 64 72 64 62 C64 52 84 44 84 18 Z" fill="url(#${v})" stroke="${O3C("verre-bord")}"/>
    <path d="M44 32 C48 45 57 52 60 58 C63 52 72 45 76 32 Z" fill="${col}" opacity=".9"/>
    <path d="M60 58 V90" stroke="${col}" stroke-width="1.6"/>
    <path d="M40 104 C46 92 55 87 60 85 C65 87 74 92 80 104 Z" fill="${mixHex(col, O3C("noir"), .15)}"/>
    <rect x="28" y="18" width="4" height="88" rx="2" fill="url(#${b})"/><rect x="88" y="18" width="4" height="88" rx="2" fill="url(#${b})"/>
    <rect x="24" y="9" width="72" height="10" rx="3" fill="url(#${b})"/><rect x="24" y="105" width="72" height="10" rx="3" fill="url(#${b})"/>
    <path d="M40 24 C41 38 48 46 53 52" stroke="${O3C("blanc")}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/></svg>`;
}
// croix médicale en relief : la dépense de santé
function croix3d(col){
  const g = o3id("x"), d = "M47 20 H73 V45 H98 V71 H73 V96 H47 V71 H22 V45 H47 Z";
  return `<svg class="o3" viewBox="0 0 120 124" aria-hidden="true"><defs>${relief3d(col, g)}</defs>${ombre3d(62, 114, 36)}
    <path d="${d}" fill="${mixHex(col, O3C("noir"), .5)}" stroke="${mixHex(col, O3C("noir"), .5)}" stroke-width="6" stroke-linejoin="round" transform="translate(5 5)"/>
    <path d="${d}" fill="url(#${g})" stroke="url(#${g})" stroke-width="6" stroke-linejoin="round"/>
    <path d="M50 24 H66 M26 49 H44" stroke="${O3C("blanc")}" stroke-width="3" stroke-linecap="round" opacity=".55"/></svg>`;
}
