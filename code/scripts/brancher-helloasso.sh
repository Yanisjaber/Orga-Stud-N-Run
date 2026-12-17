#!/bin/bash
# Branche le paiement HelloAsso (une fois, par l'admin). À lancer dans un terminal :  bash scripts/brancher-helloasso.sh
# Les clés sont tapées ici (masquées), envoyées directement à Supabase, et ne sont écrites nulle part sur le disque.
# Usage : bash scripts/brancher-helloasso.sh [sandbox|prod]   (défaut : sandbox)
set -e
cd "$(dirname "$0")/.."
REF=ymgmeaxiojflovcohfrh
MODE="${1:-sandbox}"
[ -z "$SUPABASE_ACCESS_TOKEN" ] && export SUPABASE_ACCESS_TOKEN="$(grep '^SUPABASE_ACCESS_TOKEN=' ~/.supabase-studnrun | cut -d= -f2-)"
[ -z "$SUPABASE_ACCESS_TOKEN" ] && { echo "✗ Token Supabase introuvable (~/.supabase-studnrun)"; exit 1; }

echo "Mode : $MODE"
read -r -p "Identifiant de l'association HelloAsso (slug, visible dans l'adresse de sa page) : " SLUG
read -r -p "clientId : " CID
read -r -s -p "clientSecret (masqué) : " CSEC; echo
read -r -p "Adresse du site (https, sans / final) [https://studnrun.fr] : " SITE
SITE="${SITE:-https://studnrun.fr}"
case "$SITE" in https://*) ;; *) echo "✗ L'adresse du site doit commencer par https:// (appuie simplement sur Entrée pour la valeur par défaut)"; exit 1;; esac

echo "→ Tables et dépôt privé des justificatifs"
python3 scripts/sql.py supabase/migrations/20261217120000_inscriptions.sql >/dev/null && echo "  ok"

echo "→ Secrets Supabase"
supabase secrets set --project-ref "$REF" \
  HELLOASSO_ENV="$MODE" HELLOASSO_ORG_SLUG="$SLUG" HELLOASSO_CLIENT_ID="$CID" HELLOASSO_CLIENT_SECRET="$CSEC" SITE_URL="$SITE"

echo "→ Déploiement de la fonction"
supabase functions deploy inscription --project-ref "$REF" --use-api --no-verify-jwt

echo
echo "✓ Fait. Adresse de notification à renseigner dans HelloAsso (Mon compte > Intégration et API > Notifications) :"
echo "  https://$REF.supabase.co/functions/v1/inscription?webhook=1"
