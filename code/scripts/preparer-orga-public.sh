#!/usr/bin/env bash
# Prépare le dossier du dépôt PUBLIC « site d'orga » (build seulement, sans code source) dans ../orga-public.
# Usage : bash scripts/preparer-orga-public.sh
# Le site public de la course n'est pas copié : l'onglet « Site public » charge https://studnrun.fr.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=../orga-public
VITE_URL_SITE_PUBLIC=https://studnrun.fr/ npm run build >/dev/null
# Contrôle : aucune vraie clé secrète dans le build (clé « sb_secret_… » ou jeton de rôle service_role).
python3 - <<'PY'
import re,glob,base64,sys
bad=[]
for f in glob.glob("dist/**/*",recursive=True):
    try: t=open(f,errors="ignore").read()
    except: continue
    if re.search(r"sb_secret_[A-Za-z0-9_\-]{20,}",t): bad.append(f)
    for m in re.finditer(r"eyJ[A-Za-z0-9_\-]{10,}\.([A-Za-z0-9_\-]{10,})\.",t):
        try:
            if b"service_role" in base64.urlsafe_b64decode(m.group(1)+"=="): bad.append(f)
        except Exception: pass
if bad: print("✗ clé secrète trouvée dans", set(bad)); sys.exit(1)
PY
rm -rf dist/site
mkdir -p "$OUT/.github/workflows"
# On garde .git s'il existe déjà
find "$OUT" -mindepth 1 -maxdepth 1 ! -name .git ! -name .github -exec rm -rf {} +
# Code source (dans code/) : sans secrets, sans node_modules, sans copie du site public, sans le script d'import du Drive.
mkdir -p "$OUT/code"
rsync -a --exclude node_modules --exclude dist --exclude '.env.local' --exclude '.DS_Store' --exclude 'public/site' --exclude 'scripts/importer_drive.py' ./ "$OUT/code/"
# Noms de membres et adresse personnelle retirés des migrations de la copie publique.
python3 - <<'PY'
import re,io
p="../orga-public/code/supabase/migrations/20261125210000_equipe_poles.sql"
s=open(p).read()
i=s.index("insert into public.equipe")
s=s[:i]+"-- (Les premières lignes de l'équipe sont saisies dans l'application ; retirées de cette copie publique.)\n"
open(p,"w").write(s)
PY
cp -R dist/. "$OUT/"
# Contrôle final sur tout le dossier public : clés, e-mails personnels, liens Drive.
if grep -rIlE "sb_secret_[A-Za-z0-9_-]{20,}|sk-ant-|yanisjaber23|docs.google.com/(document|spreadsheets)/d/|drive.google.com/drive/folders" "$OUT" --exclude-dir=.git --exclude=preparer-orga-public.sh >/dev/null 2>&1; then echo "✗ donnée sensible trouvée dans le dossier public :"; grep -rIlE "sb_secret_[A-Za-z0-9_-]{20,}|sk-ant-|yanisjaber23|docs.google.com/(document|spreadsheets)/d/|drive.google.com/drive/folders" "$OUT" --exclude-dir=.git --exclude=preparer-orga-public.sh; exit 1; fi
touch "$OUT/.nojekyll"
cat > "$OUT/.github/workflows/pages.yml" <<'Y'
name: Deploy GitHub Pages
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: false
jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/configure-pages@v5
      - name: Préparer le site (sans le code source ni les fichiers du dépôt)
        run: |
          mkdir _site
          rsync -a --exclude _site --exclude code --exclude .git --exclude .github --exclude README.md ./ _site/
      - uses: actions/upload-pages-artifact@v3
        with:
          path: _site
      - id: deployment
        uses: actions/deploy-pages@v4
Y
cat > "$OUT/README.md" <<'R'
# Site d'organisation Stud'N Run (version compilée)
Version compilée à la racine ; le code source est dans `code/`. L'accès aux données exige une connexion (comptes Supabase, membres invités).
R
echo "✓ Dossier prêt : $(cd "$OUT" && pwd) ($(find "$OUT" -type f ! -path '*/.git/*' | wc -l | tr -d ' ') fichiers)"
