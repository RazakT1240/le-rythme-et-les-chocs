"""Assemble le dossier de dépôt pour le jury : code (fichiers suivis par git) + données (data/entree) + tableau de bord.

    python scripts/preparer_depot.py

Produit, à côté du projet : depot_jury/DSR_le_rythme_et_les_chocs/ et depot_jury/DSR_le_rythme_et_les_chocs.zip
Le tableau de bord (dist/) doit avoir été reconstruit juste avant (python executer.py).
"""
from __future__ import annotations

import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

RACINE = Path(__file__).resolve().parents[1]
NOM = "DSR_le_rythme_et_les_chocs"
DEST = RACINE.parent / "depot_jury"
DOSSIER = DEST / NOM
EXCLUS = (".claude/", ".gitignore")   # outillage interne de l'équipe, inutile au jury


def main() -> int:
    html = RACINE / "dist" / f"{NOM}.html"
    if not html.exists():
        print("dist/ absent : lancer d'abord  python executer.py"); return 1
    if not (RACINE / "data" / "entree").exists():
        print("data/entree absent : les données doivent être dans le dossier de dépôt"); return 1
    suivis = subprocess.run(["git", "ls-files"], cwd=RACINE, capture_output=True, text=True, check=True).stdout.split("\n")
    suivis = [f for f in suivis if f and not f.startswith(EXCLUS)]
    if DOSSIER.exists():
        shutil.rmtree(DOSSIER)
    for f in suivis:
        (DOSSIER / f).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(RACINE / f, DOSSIER / f)
    shutil.copytree(RACINE / "data" / "entree", DOSSIER / "data" / "entree")
    (DOSSIER / "dist").mkdir(exist_ok=True)
    shutil.copy2(html, DOSSIER / "dist" / html.name)
    z = DEST / f"{NOM}.zip"
    if z.exists():
        z.unlink()
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for p in sorted(DOSSIER.rglob("*")):
            if p.is_file():
                zf.write(p, Path(NOM) / p.relative_to(DOSSIER))
    n = sum(1 for p in DOSSIER.rglob("*") if p.is_file())
    taille = sum(p.stat().st_size for p in DOSSIER.rglob("*") if p.is_file())
    print(f"dossier : {DOSSIER}  ({n} fichiers, {taille / 1e6:.0f} Mo)")
    print(f"archive : {z}  ({z.stat().st_size / 1e6:.0f} Mo)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
