// ================================================================ IDENTITÉ DE L'ÉQUIPE (charte : docs/CHARTE.md)
// Le nom n'est écrit qu'ici : tous les emplacements [data-marque] le reçoivent, ainsi que le titre de l'onglet.
const MARQUE = {nom:"Systole", base:"actuariat et données", membres:"Deselie · Razak · Serges · Nils"};
// Logo : un cercle (le cycle des saisons, le rythme) traversé par un tracé de pouls dont le pic sort du cercle (le choc).
const logoSVG = (cls = "logo") => `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="18.5" r="10" fill="none" stroke="currentColor" stroke-width="2" opacity=".55"/>
  <path d="M1.5 18.5H10l2.4-4.6 2.6 9.6L18.4 2.5l2.6 16H30.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
// logos de l'organisateur (Institut des actuaires) et de l'école (EURIA, Université de Bretagne Occidentale)
const LOGOS = /*__LOGOS__*/{};
const bandeauLogos = (cls = "") => (LOGOS.institut || LOGOS.ubo) ? `<div class="logos ${cls}">
  ${LOGOS.institut ? `<span class="lg-i" title="Institut des actuaires, organisateur du challenge"><img src="${LOGOS.institut}" alt="Institut des actuaires"></span>` : ""}
  ${LOGOS.ubo ? `<span class="lg-u" title="EURIA, Euro Institut d'Actuariat, Université de Bretagne Occidentale">${LOGOS.ubo}<em>EURIA<small>Euro Institut d'Actuariat</small></em></span>` : ""}</div>` : "";
(function(){
  document.querySelectorAll("[data-logos]").forEach(e => e.innerHTML = bandeauLogos(e.dataset.logos));
  document.querySelectorAll("[data-marque]").forEach(e => e.textContent = MARQUE.nom);
  document.querySelectorAll("[data-marque-base]").forEach(e => e.textContent = MARQUE.base);
  ["mk0", "mk1", "mk2", "mk3"].forEach(id => { const e = document.getElementById(id); if (e) e.innerHTML = logoSVG(); });
  document.title = traduireTexte("Le rythme et les chocs") + " · " + MARQUE.nom;
})();
