// ================================================================ IDENTITÉ DE L'ÉQUIPE (charte : docs/CHARTE.md)
// Le nom n'est écrit qu'ici : tous les emplacements [data-marque] le reçoivent, ainsi que le titre de l'onglet.
const MARQUE = {nom:"DSR", base:"actuariat et données", membres:"Deselie · Razak · Serges · Nils"};
// Logo : le monogramme DSR, dans la capitale de titre de l'étude, posé sur un trait de pouls dont le pic remonte
// sous la lettre centrale (le rythme, puis le choc). Une seule couleur (currentColor) : il vit sur fond clair comme sur fond sombre.
const logoSVG = (cls = "logo") => `<svg class="${cls}" viewBox="0 0 48 30" aria-hidden="true">
  <text x="24" y="16.6" text-anchor="middle" font-family="'Cormorant Garamond',Georgia,serif" font-weight="700" font-size="16.5" letter-spacing=".9" fill="currentColor">DSR</text>
  <path d="M2.5 24.5H17.2l1.7-2.8 1.9 5 2.6-9.1 2.3 6.9H45.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity=".92"/></svg>`;
// logos de l'organisateur (Institut des actuaires) et de l'école (EURIA, Université de Bretagne Occidentale)
const LOGOS = /*__LOGOS__*/{};
const bandeauLogos = (cls = "") => (LOGOS.institut || LOGOS.ubo) ? `<div class="logos ${cls}">
  ${LOGOS.institut ? `<span class="lg-i" title="Institut des actuaires, organisateur du challenge"><img src="${LOGOS.institut}" alt="Institut des actuaires"></span>` : ""}
  ${LOGOS.ubo ? `<span class="lg-u" title="EURIA, Euro Institut d'Actuariat, Université de Bretagne Occidentale">${LOGOS.ubo}<em>EURIA<small>Euro Institut d'Actuariat</small></em></span>` : ""}</div>` : "";
(function(){
  document.querySelectorAll("[data-logos]").forEach(e => e.innerHTML = bandeauLogos(e.dataset.logos));
  document.querySelectorAll("[data-marque]").forEach(e => e.textContent = e.closest(".mark") ? "Équipe " + MARQUE.nom : MARQUE.nom);
  document.querySelectorAll("[data-marque-base]").forEach(e => e.textContent = MARQUE.base);
  ["mk0", "mk1", "mk2", "mk3"].forEach(id => { const e = document.getElementById(id); if (e) e.innerHTML = logoSVG(); });
  document.title = traduireTexte("Le rythme et les chocs") + " · " + MARQUE.nom;
})();
