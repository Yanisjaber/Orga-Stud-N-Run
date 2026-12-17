# Exécute du SQL sur le projet Supabase via l'API de gestion (token dans ~/.supabase-studnrun).
# Usage : python3 scripts/sql.py fichier.sql   ou   python3 scripts/sql.py -c "select 1"
import json, os, sys, urllib.request, urllib.error
REF = "ymgmeaxiojflovcohfrh"
if "SUPABASE_ACCESS_TOKEN" not in os.environ:
    for l in open(os.path.expanduser("~/.supabase-studnrun")):
        k, _, v = l.strip().partition("=")
        if k: os.environ[k] = v
def q(s):
    r = urllib.request.Request(f"https://api.supabase.com/v1/projects/{REF}/database/query",
        data=json.dumps({"query": s}).encode(),
        headers={"Authorization": "Bearer " + os.environ["SUPABASE_ACCESS_TOKEN"], "Content-Type": "application/json", "User-Agent": "tableau-de-bord"})
    try: return json.loads(urllib.request.urlopen(r).read() or b"null")
    except urllib.error.HTTPError as e: print("ERREUR", e.code, e.read().decode()[:1500]); sys.exit(1)
if __name__ == "__main__":
    s = sys.argv[2] if sys.argv[1] == "-c" else open(sys.argv[1]).read()
    print(json.dumps(q(s), ensure_ascii=False, indent=1, default=str))
