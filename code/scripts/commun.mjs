// Outils partagés des scripts d'administration (import, invitations).
// Lit .env.local à la racine du site. La clé service_role ne sort jamais de cet ordinateur.
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const racine = new URL('..', import.meta.url)
export const env = Object.fromEntries(
  readFileSync(new URL('.env.local', racine), 'utf8').split('\n')
    .map(l => l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/)).filter(Boolean).map(m => [m[1], m[2]]))

for (const k of ['VITE_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']) {
  if (!env[k]) { console.error(`✗ ${k} manquant dans .env.local`); process.exit(1) }
}

export const admin = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})
export const SITE_URL = env.SITE_URL || 'http://localhost:5173'

// CSV avec guillemets et retours à la ligne dans les cellules (export Google Sheets).
export function lireCSV(txt) {
  const lignes = []; let ligne = [], cell = '', q = false
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i]
    if (q) {
      if (c === '"' && txt[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') q = false
      else cell += c
    } else if (c === '"') q = true
    else if (c === ',') { ligne.push(cell); cell = '' }
    else if (c === '\n') { ligne.push(cell); lignes.push(ligne); ligne = []; cell = '' }
    else if (c !== '\r') cell += c
  }
  if (cell || ligne.length) { ligne.push(cell); lignes.push(ligne) }
  return lignes
}

// « 12/02/2027 » → « 2027-02-12 » (première date trouvée), sinon null.
export function dateFrVersISO(s) {
  const m = String(s ?? '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null
}
