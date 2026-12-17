// Invite un membre : crée son compte et affiche le lien à lui envoyer (il y choisit son mot de passe).
// Usage : node scripts/inviter.mjs adresse@mail.fr "Prénom" [--admin]
import { admin, SITE_URL } from './commun.mjs'

const args = process.argv.slice(2)
const email = args.find(a => a.includes('@'))
const role = args.includes('--admin') ? 'admin' : 'membre'
const nom = args.find(a => !a.includes('@') && !a.startsWith('--')) ?? null
if (!email) { console.error('Usage : node scripts/inviter.mjs adresse@mail.fr "Prénom" [--admin]'); process.exit(1) }

const { data, error } = await admin.auth.admin.generateLink({ type: 'invite', email, options: { redirectTo: SITE_URL } })
if (error) { console.error('✗', error.message); process.exit(1) }
const { error: e2 } = await admin.from('membres').upsert({ id: data.user.id, email, nom, role })
if (e2) { console.error('✗', e2.message); process.exit(1) }
console.log(`✓ ${email} invité (${role}). Lien personnel à lui envoyer (valable 24 h, une seule fois) :\n${data.properties.action_link}`)
