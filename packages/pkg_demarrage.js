const HAS = k => k === "rapport" || !!PDFS[k];
[["#sp-guide","guide"],["#pdf3","note"]].forEach(([sel, k]) => { if (!HAS(k)) $(sel).remove(); });
// sans rapport LaTeX intégré, le bouton exporte le tableau de bord lui-même en PDF (impression du navigateur)
const LAB_RAPPORT = PDFS.rapport ? "Rapport complet" : "Exporter en PDF";
if (!PDFS.rapport && $("#pdf1 span")) $("#pdf1 span").textContent = "Exporter en PDF";
$("#home-dl").innerHTML = `<span>Télécharger :</span>` + [["rapport",LAB_RAPPORT],["note","Note de synthèse"],["guide","Guide d'utilisation"]].filter(([k]) => HAS(k)).map(([k, l]) => `<button data-k="${k}">${icon("dl")}${l}</button>`).join("");
$$("#home-dl button").forEach(b => b.onclick = () => dl(b.dataset.k));
splashInit();
try { boutonLangue(); traduire(document.body); } catch(e) { console.error(e); }
try { thumbs(); } catch(e) { console.error(e); }   // vignettes qui défilent derrière l'accueil
/*__DRSN__*/
themeButtons();

if (location.hash && PG(location.hash.slice(1))){ $("#splash").classList.add("hidden"); enter(location.hash.slice(1)); }
