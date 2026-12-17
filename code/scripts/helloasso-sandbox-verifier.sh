#!/bin/bash
# SANDBOX UNIQUEMENT : remplit et fait valider avec des données fictives le dossier de vérification de l'asso de test HelloAsso
# (API Toolbox : folder/send puis verify). Ne marche pas en production.
# Usage : bash scripts/helloasso-sandbox-verifier.sh   (clé tapée au clavier, masquée, jamais écrite sur le disque)
set -e
read -r -p "Slug de l'asso de test [stud-n-run] : " SLUG; SLUG="${SLUG:-stud-n-run}"
read -r -p "clientId : " CID
read -r -s -p "clientSecret (masqué) : " CSEC; echo
TOK=$(curl -s https://api.helloasso-sandbox.com/oauth2/token -d grant_type=client_credentials --data-urlencode "client_id=$CID" --data-urlencode "client_secret=$CSEC" | python3 -c 'import sys,json; print(json.load(sys.stdin).get("access_token",""))')
[ -z "$TOK" ] && { echo "✗ Clé refusée (vérifie clientId, clientSecret et que c'est bien la clé de la sandbox)"; exit 1; }
B="https://toolbox.helloasso-sandbox.com/organizations/$SLUG/compliance"
for e in folder/send verify; do
  c=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$B/$e" -H "Authorization: Bearer $TOK"); echo "$e → HTTP $c"
  [ "$c" != 200 ] && { echo "✗ échec"; exit 1; }
done
echo "✓ Asso de test vérifiée. Recharge la page Vérification dans HelloAsso."
