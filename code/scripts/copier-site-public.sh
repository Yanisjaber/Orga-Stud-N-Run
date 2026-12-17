#!/usr/bin/env bash
# Copie le site public (dernière version publiée = dernier commit de ../site/dist) dans public/site/,
# pour qu'il fasse partie du site d'orga (page « Site web »). À relancer après chaque « publie » du site public.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf public/site && mkdir -p public/site
git -C ../site archive HEAD dist | tar -x -C public/site --strip-components=1
find public/site -name '.DS_Store' -delete
echo "✓ Site public copié ($(git -C ../site log -1 --format='%h du %ad' --date=short)) : $(find public/site -type f | wc -l | tr -d ' ') fichiers"
