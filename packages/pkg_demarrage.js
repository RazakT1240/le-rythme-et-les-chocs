const HAS = k => k === "rapport" || !!PDFS[k];
[["#sp-guide","guide"],["#pdf3","note"]].forEach(([sel, k]) => { if (!HAS(k)) $(sel).remove(); });
$("#home-dl").innerHTML = `<span>Télécharger :</span>` + [["rapport","Rapport complet"],["note","Note de synthèse"],["guide","Guide d'utilisation"]].filter(([k]) => HAS(k)).map(([k, l]) => `<button data-k="${k}">${icon("dl")}${l}</button>`).join("");
$$("#home-dl button").forEach(b => b.onclick = () => dl(b.dataset.k));
splashInit();
try { boutonLangue(); traduire(document.body); } catch(e) { console.error(e); }
try { thumbs(); } catch(e) { console.error(e); }   // vignettes qui défilent derrière l'accueil
/*__DRSN__*/
themeButtons();

if (location.hash && PG(location.hash.slice(1))){ $("#splash").classList.add("hidden"); enter(location.hash.slice(1)); }
