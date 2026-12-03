"""Le rythme et les chocs (équipe DSR) — tout reconstruire en une commande.

    python executer.py              recalcule tous les chiffres à partir des données (data/entree), puis reconstruit le tableau de bord
    python executer.py --rapide     reconstruit le tableau de bord à partir des chiffres déjà calculés (build/data.json), en quelques secondes
    python executer.py --installer  installe d'abord les bibliothèques Python nécessaires (requirements.txt)
    python executer.py --tests      lance aussi les tests automatiques à la fin

Windows : double-cliquer sur Lancer.bat. Mac / Linux : bash lancer.sh.
Résultat : dist/DSR_le_rythme_et_les_chocs.html, ouvert dans le navigateur à la fin.
"""
from __future__ import annotations

import importlib.util
import os
import subprocess
import sys
import time
import webbrowser
from pathlib import Path

RACINE = Path(__file__).resolve().parent
SORTIE = RACINE / "dist" / "DSR_le_rythme_et_les_chocs.html"
# nom importé -> nom du paquet à installer
BIBLIOTHEQUES = {"numpy": "numpy", "pandas": "pandas", "scipy": "scipy", "statsmodels": "statsmodels", "patsy": "patsy",
                 "openpyxl": "openpyxl", "xlrd": "xlrd", "sklearn": "scikit-learn", "yaml": "pyyaml",
                 "latex2mathml": "latex2mathml", "PIL": "pillow"}


def titre(t: str) -> None:
    print(f"\n=== {t} ===", flush=True)


def lancer(args: list[str], nom: str) -> None:
    env = dict(os.environ, PYTHONUTF8="1", PYTHONIOENCODING="utf-8")
    t0 = time.time()
    r = subprocess.run([sys.executable, *args], cwd=RACINE, env=env)
    if r.returncode != 0:
        sys.exit(f"\nÉCHEC : {nom} (code {r.returncode}). Voir les messages ci-dessus.")
    print(f"   {nom} : terminé en {time.time() - t0:.0f} s", flush=True)


def console_utf8() -> None:
    """Accents lisibles dans la console Windows, quel que soit son réglage."""
    if os.name == "nt":
        try:
            import ctypes
            ctypes.windll.kernel32.SetConsoleOutputCP(65001)
        except Exception:
            pass
    for flux in (sys.stdout, sys.stderr):
        try:
            flux.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def main() -> None:
    console_utf8()
    opts = set(sys.argv[1:])
    titre("Le rythme et les chocs (équipe DSR)")
    if sys.version_info < (3, 10):
        sys.exit(f"Python 3.10 ou plus est nécessaire (version trouvée : {sys.version.split()[0]}).")
    print(f"Python {sys.version.split()[0]} : {sys.executable}")

    if "--installer" in opts:
        titre("Installation des bibliothèques")
        lancer(["-m", "pip", "install", "-r", "requirements.txt"], "installation")
    manque = [paquet for module, paquet in BIBLIOTHEQUES.items() if importlib.util.find_spec(module) is None]
    if manque:
        sys.exit("Bibliothèques manquantes : " + ", ".join(manque) +
                 "\nRelancer avec :  python executer.py --installer   (ou : python -m pip install -r requirements.txt)")

    donnees = RACINE / "data" / "entree"
    if "--rapide" in opts or not donnees.exists():
        if not donnees.exists():
            print("data/entree absent : on reconstruit à partir des chiffres déjà calculés (build/data.json).")
        if not (RACINE / "build" / "data.json").exists():
            sys.exit("Ni data/entree ni build/data.json : impossible de construire le tableau de bord.")
    else:
        titre("1/2 Calcul de tous les chiffres (src/analyse.py) — quelques minutes")
        lancer(["src/analyse.py"], "calcul")

    titre("2/2 Assemblage du tableau de bord (src/build.py)")
    lancer(["src/build.py"], "assemblage")

    if "--tests" in opts:
        titre("Tests automatiques")
        if importlib.util.find_spec("pytest") is None:
            print("   pytest absent : tests ignorés (python -m pip install pytest pour les lancer).")
        else:
            lancer(["-m", "pytest", "-q"], "tests")

    titre("Terminé")
    print(f"Tableau de bord : {SORTIE}")
    print("Un seul fichier HTML autonome : il s'ouvre dans n'importe quel navigateur, sans connexion.")
    if "--pas-de-navigateur" not in opts:
        try:
            webbrowser.open(SORTIE.as_uri())
        except Exception:
            pass


if __name__ == "__main__":
    main()
