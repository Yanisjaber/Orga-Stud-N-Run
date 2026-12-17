// Génère un lien pour qu'un membre choisisse un nouveau mot de passe (mot de passe oublié).
// Usage : node scripts/lien-mot-de-passe.mjs adresse@mail.fr
import { admin, SITE_URL } from './commun.mjs'

const email = process.argv[2]
if (!email) { console.error('Usage : node scripts/lien-mot-de-passe.mjs adresse@mail.fr'); process.exit(1) }
const { data, error } = await admin.auth.admin.generateLink({ type: 'recovery', email, options: { redirectTo: SITE_URL } })
if (error) { console.error('✗', error.message); process.exit(1) }
console.log(`✓ Lien à envoyer à ${email} (valable 24 h, une seule fois) :\n${data.properties.action_link}`)
