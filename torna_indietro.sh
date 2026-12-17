#!/bin/bash
# Uso: ./torna_indietro.sh            -> elenca le versioni pubblicate
#      ./torna_indietro.sh <etichetta> -> rimette online quella versione (nuovo commit, nulla viene cancellato dalla storia)
set -e; cd "$(dirname "$0")"
if [ -z "$1" ]; then git tag -l 'versione-*' | sort; exit 0; fi
git restore --source="$1" --staged --worktree -- .
git -c user.name="MinervaLab Art" -c user.email="minervalabart-lab@users.noreply.github.com" commit -qm "Ritorno alla versione $1"
git push origin main
echo "Online di nuovo la versione $1"
