// Branche la boîte Gmail de l'asso au site, en LECTURE SEULE.
//
//   node scripts/brancher-gmail.mjs ~/Downloads/client_secret_XXXX.json
//
// 1. Ouvre la page d'autorisation Google : tu te connectes avec studnrun@gmail.com et tu acceptes
//    l'accès « Afficher vos e-mails » (gmail.readonly : ni envoi, ni suppression, ni modification).
// 2. Vérifie que c'est bien le bon compte et le seul droit de lecture.
// 3. Enregistre les secrets dans Supabase (jamais affichés, jamais écrits dans le projet) :
//    identifiants Google, jeton de lecture, clé de l'IA lue dans ~/.studnrun-anthropic.
// 4. Programme la relève toutes les 15 minutes et lance la première.
//
// Pour débrancher : révoquer l'accès sur https://myaccount.google.com/permissions (compte studnrun),
// puis `node scripts/brancher-gmail.mjs --debrancher`.
import { createServer } from 'node:http'
import { createHash, randomBytes } from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { execFile } from 'node:child_process'

const REF = 'ymgmeaxiojflovcohfrh'
const COMPTE = 'studnrun@gmail.com'
const SCOPE = 'https://www.googleapis.com/auth/gmail.readonly'
const FONCTION = `https://${REF}.supabase.co/functions/v1/mails`

const lireCle = (f, nom) => {
  const p = f.replace(/^~/, homedir())
  if (!existsSync(p)) return null
  const t = readFileSync(p, 'utf8')
  return (t.match(new RegExp(`^\\s*${nom}\\s*=\\s*(\\S+)`, 'm'))?.[1] ?? t.trim().split(/\s+/)[0]) || null
}
const tokenSupabase = lireCle('~/.supabase-studnrun', 'SUPABASE_ACCESS_TOKEN')
if (!tokenSupabase) { console.error('✗ Token Supabase introuvable dans ~/.supabase-studnrun'); process.exit(1) }

async function api(chemin, corps, methode = 'POST') {
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}${chemin}`, {
    method: methode,
    headers: { Authorization: `Bearer ${tokenSupabase}`, 'Content-Type': 'application/json', 'User-Agent': 'tableau-de-bord' },
    body: corps === undefined ? undefined : JSON.stringify(corps),
  })
  if (!r.ok) throw new Error(`API Supabase ${r.status} : ${(await r.text()).slice(0, 300)}`)
  const t = await r.text()
  return t ? JSON.parse(t) : null
}
const sql = q => api('/database/query', { query: q })
const lit = s => `'${String(s).replace(/'/g, "''")}'`

// ─── Débrancher ─────────────────────────────────────────────────────────────────
if (process.argv[2] === '--debrancher') {
  await sql(`select cron.unschedule('releve-mails') where exists (select 1 from cron.job where jobname = 'releve-mails')`).catch(() => {})
  await api('/secrets', ['GMAIL_REFRESH_TOKEN', 'GOOGLE_CLIENT_SECRET'], 'DELETE')
  await sql(`update synchro_mails set compte = null, branche_le = null, erreur = 'Gmail débranché.' where id = 1`)
  console.log('✓ Relève arrêtée et jeton Gmail supprimé de Supabase.')
  console.log('  Pense à retirer aussi l\'accès sur https://myaccount.google.com/permissions (compte studnrun).')
  process.exit(0)
}

// ─── Identifiants Google (fichier téléchargé depuis Google Cloud) ───────────────
const fichier = process.argv[2]?.replace(/^~/, homedir())
if (!fichier || !existsSync(fichier)) {
  console.error('Usage : node scripts/brancher-gmail.mjs ~/Downloads/client_secret_XXXX.json')
  process.exit(1)
}
const client = (() => { const j = JSON.parse(readFileSync(fichier, 'utf8')); return j.installed ?? j.web })()
if (!client?.client_id || !client?.client_secret) { console.error('✗ Ce fichier ne contient pas d\'identifiants OAuth (client_id / client_secret).'); process.exit(1) }

const cleIA = lireCle('~/.studnrun-anthropic', 'ANTHROPIC_API_KEY')
if (!cleIA) console.warn('⚠ Pas de clé dans ~/.studnrun-anthropic : les mails seront relevés sans résumé ni suggestion.')

// ─── Autorisation Google (PKCE, redirection locale) ─────────────────────────────
const b64url = b => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const verifier = b64url(randomBytes(48))
const etat = b64url(randomBytes(16))

const code = await new Promise((ok, ko) => {
  const serveur = createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1')
    if (u.pathname !== '/') { res.writeHead(404).end(); return }
    const fin = (msg, erreur) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(`<meta charset="utf-8"><body style="font:16px system-ui;padding:40px"><h2>${erreur ? '✗' : '✓'} ${msg}</h2><p>Tu peux fermer cet onglet et revenir au terminal.</p>`)
      serveur.close()
    }
    if (u.searchParams.get('state') !== etat) { fin('Réponse inattendue.', true); return ko(new Error('state différent')) }
    if (u.searchParams.get('error')) { fin('Autorisation refusée.', true); return ko(new Error(u.searchParams.get('error'))) }
    fin('Autorisation reçue.')
    ok(u.searchParams.get('code'))
  })
  serveur.listen(0, '127.0.0.1', () => {
    const port = serveur.address().port
    globalThis.redirection = `http://127.0.0.1:${port}`
    const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
      client_id: client.client_id, redirect_uri: globalThis.redirection, response_type: 'code', scope: SCOPE,
      access_type: 'offline', prompt: 'consent', login_hint: COMPTE, state: etat,
      code_challenge: b64url(createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256',
    })
    console.log('\n→ Une page Google va s\'ouvrir. Connecte-toi avec ' + COMPTE + ' et accepte la lecture des mails.')
    console.log('  (Google affiche « application non vérifiée » : clique sur « Paramètres avancés » puis « Accéder à… ».)')
    console.log('  Si rien ne s\'ouvre, copie ce lien dans ton navigateur :\n  ' + url + '\n')
    execFile('open', [url], () => {})
  })
  setTimeout(() => { serveur.close(); ko(new Error('Pas de réponse au bout de 10 minutes.')) }, 600_000).unref()
})

const rj = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ code, client_id: client.client_id, client_secret: client.client_secret, redirect_uri: globalThis.redirection, grant_type: 'authorization_code', code_verifier: verifier }),
})
const jetons = await rj.json()
if (!rj.ok) { console.error('✗ Échange refusé par Google :', jetons.error, jetons.error_description ?? ''); process.exit(1) }
if (!jetons.refresh_token) { console.error('✗ Google n\'a pas donné de jeton durable. Retire l\'accès sur myaccount.google.com/permissions puis relance.'); process.exit(1) }
const droits = String(jetons.scope ?? '').split(' ').filter(Boolean)
if (droits.length !== 1 || droits[0] !== SCOPE) { console.error('✗ Droits inattendus :', droits.join(', '), '— seule la lecture est acceptée. Rien n\'a été enregistré.'); process.exit(1) }

const profil = await (await fetch('https://gmail.googleapis.com/gmail/v1/users/me/profile', { headers: { Authorization: `Bearer ${jetons.access_token}` } })).json()
if (String(profil.emailAddress).toLowerCase() !== COMPTE) {
  console.error(`✗ Compte autorisé : ${profil.emailAddress}. Il faut ${COMPTE}. Rien n'a été enregistré.`)
  process.exit(1)
}
console.log(`✓ Accès en lecture seule à ${COMPTE} (${profil.messagesTotal} mails dans la boîte).`)

// ─── Secrets Supabase + relève programmée ───────────────────────────────────────
const secretSynchro = b64url(randomBytes(32))
await api('/secrets', [
  { name: 'GOOGLE_CLIENT_ID', value: client.client_id },
  { name: 'GOOGLE_CLIENT_SECRET', value: client.client_secret },
  { name: 'GMAIL_REFRESH_TOKEN', value: jetons.refresh_token },
  { name: 'SYNCHRO_SECRET', value: secretSynchro },
  ...(cleIA ? [{ name: 'ANTHROPIC_API_KEY', value: cleIA }] : []),
])
console.log('✓ Secrets enregistrés dans Supabase.')

await sql(`create extension if not exists pg_cron; create extension if not exists pg_net;`)
await sql(`
  do $$ begin
    if exists (select 1 from vault.secrets where name = 'synchro_mails')
      then perform vault.update_secret((select id from vault.secrets where name = 'synchro_mails'), ${lit(secretSynchro)});
      else perform vault.create_secret(${lit(secretSynchro)}, 'synchro_mails', 'Appel de la fonction mails par pg_cron');
    end if;
  end $$;
  select cron.unschedule('releve-mails') where exists (select 1 from cron.job where jobname = 'releve-mails');
  select cron.schedule('releve-mails', '*/15 * * * *', $c$
    select net.http_post(
      url := ${lit(FONCTION)},
      headers := jsonb_build_object('Content-Type', 'application/json',
        'x-synchro', (select decrypted_secret from vault.decrypted_secrets where name = 'synchro_mails')),
      body := '{"action":"relever"}'::jsonb,
      timeout_milliseconds := 150000)
  $c$);
  update synchro_mails set compte = ${lit(COMPTE)}, branche_le = now(), erreur = null where id = 1;
`)
console.log('✓ Relève programmée toutes les 15 minutes.')

// Les secrets mettent quelques secondes à arriver dans la fonction.
await new Promise(r => setTimeout(r, 8000))
console.log('… Première relève (jusqu\'à 2 minutes)')
const r = await fetch(FONCTION, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-synchro': secretSynchro }, body: '{"action":"relever"}' })
const res = await r.json().catch(() => ({}))
if (res.ok) console.log(`✓ ${res.nouveaux} mail(s) relevé(s)${res.reste ? `, ${res.reste} de plus aux prochaines relèves` : ''}${res.erreurs ? `, ${res.erreurs} sans analyse` : ''}.`)
else console.log('⚠ Première relève :', res.erreur ?? r.status, '— elle sera retentée dans 15 minutes.')
