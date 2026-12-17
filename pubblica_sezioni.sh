#!/bin/bash
# Pubblica questa cartella su GitHub Pages (minervalabart-lab/sezioni).
# Ogni pubblicazione lascia un'etichetta «versione-AAAAMMGG-HHMM»: con torna_indietro.sh si rimette una versione precedente.
set -e; cd "$(dirname "$0")"
REPO="https://minervalabart-lab@github.com/minervalabart-lab/sezioni.git"
[ -d .git ] || { git init -q -b main; git remote add origin "$REPO"; }
git config credential.helper store
python3 "$HOME/Cantiere_Minerva/strumenti_pubblicazione/prepara.py" || true
git add -A
git -c user.name="MinervaLab Art" -c user.email="minervalabart-lab@users.noreply.github.com" commit -qm "Pubblicazione sezioni $(date '+%Y-%m-%d %H:%M')" || echo "Niente di nuovo da pubblicare"
T="versione-$(date +%Y%m%d-%H%M)"; git tag -f "$T"
git push -u origin main --tags
echo "Pubblicato. Etichetta: $T"
echo "Indirizzo: https://minervalabart-lab.github.io/sezioni/"
