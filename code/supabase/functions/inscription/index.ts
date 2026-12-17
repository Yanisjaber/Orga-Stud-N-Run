// Inscription à la Stud'N Run : reçoit le formulaire du site public, enregistre le coureur et son justificatif,
// crée le paiement HelloAsso (Checkout) et renvoie l'adresse de la page de paiement.
// La clé HelloAsso (clientId / clientSecret) reste ici, jamais dans la page du site.
//
// Appels :
//   POST multipart  (action=creer)            → { redirectUrl } ou { erreur }
//   POST json       { action:"statut", id, suivi } → { statut }
//   POST json       ?webhook=1  (notification HelloAsso) → vérifie auprès de HelloAsso, puis marque payé
//
// Secrets Supabase : HELLOASSO_CLIENT_ID, HELLOASSO_CLIENT_SECRET, HELLOASSO_ORG_SLUG,
//   HELLOASSO_ENV ("sandbox" pour les tests, "prod" pour de vrai), SITE_URL (ex. https://…/site, sans « / » final),
//   INSCRIPTIONS_MAX (facultatif : nombre de places).
import { createClient } from 'npm:@supabase/supabase-js@2.119.2'

const env = (k: string) => Deno.env.get(k) ?? ''
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } })

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (corps: unknown, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

const PRIX = 1000 // centimes : 10 €, tarif unique 5 km et 10 km
const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const NUM_LICENCE = /^[A-Za-z0-9 \-]{5,20}$/
const NUM_PPS = /^[A-Za-z0-9]{6,20}$/
const TEL = /^[0-9 +().\-]{8,}$/

// ——— HelloAsso ———
const base = () => (env('HELLOASSO_ENV') === 'prod' ? 'https://api.helloasso.com' : 'https://api.helloasso-sandbox.com')
let jeton: { v: string; fin: number } | null = null
async function tokenHA(): Promise<string> {
  if (jeton && jeton.fin > Date.now() + 60_000) return jeton.v
  const r = await fetch(`${base()}/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: env('HELLOASSO_CLIENT_ID'), client_secret: env('HELLOASSO_CLIENT_SECRET') }),
  })
  if (!r.ok) throw new Error('HelloAsso token ' + r.status + ' ' + (await r.text()).slice(0, 150))
  const j = await r.json()
  jeton = { v: j.access_token, fin: Date.now() + (j.expires_in ?? 1700) * 1000 }
  return jeton.v
}
const org = () => `${base()}/v5/organizations/${env('HELLOASSO_ORG_SLUG')}`

// Interroge HelloAsso (source de vérité) : la commande n'existe que si le paiement est autorisé.
async function reconcilier(id: string) {
  const { data: ins } = await db.from('inscriptions').select('id, statut, ha_checkout_id, cree_le').eq('id', id).maybeSingle()
  if (!ins) return null
  if (ins.statut === 'payee') return 'payee'
  if (!ins.ha_checkout_id) return ins.statut
  const r = await fetch(`${org()}/checkout-intents/${ins.ha_checkout_id}`, { headers: { Authorization: `Bearer ${await tokenHA()}` } })
  if (!r.ok) return ins.statut
  const ci = await r.json()
  if (ci.order?.id) {
    await db.from('inscriptions').update({ statut: 'payee', paye_le: new Date().toISOString(), ha_commande_id: ci.order.id }).eq('id', id).neq('statut', 'payee')
    return 'payee'
  }
  // Pas de paiement au bout de 45 minutes : abandonné (HelloAsso).
  if (ins.statut === 'en_attente' && Date.now() - new Date(ins.cree_le).getTime() > 45 * 60_000) {
    await db.from('inscriptions').update({ statut: 'abandonnee' }).eq('id', id).eq('statut', 'en_attente')
    return 'abandonnee'
  }
  return ins.statut
}

// ——— Validation du formulaire (mêmes règles que la page, refaites côté serveur) ———
function texte(f: FormData, k: string, max = 200) { return String(f.get(k) ?? '').trim().slice(0, max) }

function validerChamps(f: FormData) {
  const distance = Number(f.get('distance'))
  const prenom = texte(f, 'prenom', 80), nom = texte(f, 'nom', 80)
  const naissance = texte(f, 'naissance', 10), sexe = texte(f, 'sexe', 10)
  const email = texte(f, 'email').toLowerCase()
  const ecole = texte(f, 'ecole'), titre = texte(f, 'titre', 10)
  const numero = texte(f, 'numero_titre', 20)
  const tel = texte(f, 'tel', 30), urgence = texte(f, 'urgence', 30)
  if (![5, 10].includes(distance)) return { erreur: 'Distance invalide.' }
  if (!prenom || !nom) return { erreur: 'Indique ton prénom et ton nom.' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(naissance) || isNaN(Date.parse(naissance))) return { erreur: 'Date de naissance invalide.' }
  if (naissance > '2009-06-12') return { erreur: 'La course est réservée aux personnes majeures le 12 juin 2027.' }
  if (naissance < '2001-01-01') return { erreur: 'La course est réservée aux étudiants de 26 ans maximum.' }
  if (!['Femme', 'Homme'].includes(sexe)) return { erreur: 'Indique ton sexe.' }
  if (!MAIL.test(email)) return { erreur: 'Adresse e-mail invalide.' }
  if (!ecole) return { erreur: 'Indique ton école ou ton université.' }
  if (titre === 'licence' ? !NUM_LICENCE.test(numero) : titre === 'pps' ? !NUM_PPS.test(numero) : true) return { erreur: 'Numéro de licence ou de PPS invalide.' }
  if (tel && !TEL.test(tel)) return { erreur: 'Numéro de téléphone invalide.' }
  if (urgence && !TEL.test(urgence)) return { erreur: 'Numéro du contact d’urgence invalide.' }
  if (f.get('reglement') !== 'on' || f.get('donnees') !== 'on') return { erreur: 'Il faut accepter le règlement et le traitement des données.' }
  return { ok: { distance, prenom, nom, naissance, sexe, email, ecole, titre, numero, tel, urgence, refus: f.get('refus_affichage') === 'on' } }
}

// Type réel du fichier (on ne se fie pas au nom ni au type envoyé).
function typeFichier(o: Uint8Array): { ext: string; mime: string } | null {
  if (o[0] === 0x25 && o[1] === 0x50 && o[2] === 0x44 && o[3] === 0x46) return { ext: 'pdf', mime: 'application/pdf' }
  if (o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' }
  if (o[0] === 0x89 && o[1] === 0x50 && o[2] === 0x4e && o[3] === 0x47) return { ext: 'png', mime: 'image/png' }
  return null
}

// ——— Anti-abus ———
// Empreinte non réversible de l'adresse IP (sert seulement à limiter le débit ; supprimée avec l'inscription).
async function empreinte(req: Request): Promise<string | null> {
  const ip = (req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || '').split(',')[0].trim()
  if (!ip) return null
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip + env('SUPABASE_SERVICE_ROLE_KEY')))
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('')
}

const ILYA = (min: number) => new Date(Date.now() - min * 60_000).toISOString()

// Supprime les inscriptions jamais payées (et leur justificatif) au bout de 24 h. Une inscription dont HelloAsso
// confirme le paiement est conservée (reconcilier la marque « payée » d'abord).
async function purger() {
  const { data } = await db.from('inscriptions').select('id, statut, justificatif_chemin')
    .in('statut', ['en_attente', 'annulee', 'abandonnee']).lt('cree_le', ILYA(24 * 60)).limit(25)
  for (const l of data ?? []) {
    try {
      if (l.statut === 'en_attente' && (await reconcilier(l.id)) === 'payee') continue
      if (l.justificatif_chemin) await db.storage.from('justificatifs').remove([l.justificatif_chemin])
      await db.from('inscriptions').delete().eq('id', l.id).neq('statut', 'payee')
    } catch (e) { console.error('purge', l.id, e) }
  }
}

async function tropDeDemandes(ip: string | null, email: string): Promise<boolean> {
  const depuis = ILYA(60)
  if (ip) {
    const { count } = await db.from('inscriptions').select('id', { count: 'exact', head: true }).eq('ip_hash', ip).gte('cree_le', depuis)
    if ((count ?? 0) >= 6) return true
  }
  const { count: parMail } = await db.from('inscriptions').select('id', { count: 'exact', head: true }).ilike('email', email).neq('statut', 'payee').gte('cree_le', depuis)
  if ((parMail ?? 0) >= 4) return true
  const { count: total } = await db.from('inscriptions').select('id', { count: 'exact', head: true }).gte('cree_le', depuis)
  return (total ?? 0) >= 300
}

async function creer(req: Request) {
  const f = await req.formData()
  // Champ piège, invisible pour une personne : un robot le remplit.
  if (String(f.get('site_web') ?? '').trim() !== '') return json({ erreur: 'Demande refusée.' }, 400)
  const v = validerChamps(f)
  if (!v.ok) return json(v, 400)
  const c = v.ok
  const ip = await empreinte(req)
  if (await tropDeDemandes(ip, c.email)) return json({ erreur: 'Trop de tentatives. Réessaie dans une heure.' }, 429)
  // Nettoyage en arrière-plan (l'exécution continue après la réponse si la plateforme le permet).
  const nettoyage = purger().catch(e => console.error(e))
  ;(globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime?.waitUntil(nettoyage)
  const fichier = f.get('justificatif')
  if (!(fichier instanceof File) || fichier.size === 0) return json({ erreur: 'Ajoute ton justificatif étudiant.' }, 400)
  if (fichier.size > 5 * 1024 * 1024) return json({ erreur: 'Justificatif trop lourd : 5 Mo maximum.' }, 400)
  const octets = new Uint8Array(await fichier.arrayBuffer())
  const type = typeFichier(octets)
  if (!type) return json({ erreur: 'Format du justificatif non accepté : PDF, JPG ou PNG.' }, 400)

  // Déjà inscrit(e) et payé(e) ?
  const { data: deja } = await db.from('inscriptions').select('id').ilike('email', c.email).eq('naissance', c.naissance).eq('statut', 'payee').limit(1)
  if (deja?.length) return json({ erreur: 'Une inscription payée existe déjà pour cette personne.' }, 409)

  // Jauge (facultative).
  const max = Number(env('INSCRIPTIONS_MAX'))
  if (max > 0) {
    const { count } = await db.from('inscriptions').select('id', { count: 'exact', head: true }).in('statut', ['payee', 'en_attente'])
    if ((count ?? 0) >= max) return json({ erreur: 'Les inscriptions sont complètes.' }, 409)
  }

  const { data: ins, error } = await db.from('inscriptions').insert({
    distance: c.distance, montant_centimes: PRIX, prenom: c.prenom, nom: c.nom, naissance: c.naissance, sexe: c.sexe, email: c.email,
    telephone: c.tel || null, contact_urgence: c.urgence || null, ecole: c.ecole, titre: c.titre, numero_titre: c.numero, refus_affichage: c.refus, ip_hash: ip,
  }).select('id, suivi').single()
  if (error || !ins) { console.error(error); return json({ erreur: "L'inscription n'a pas pu être enregistrée." }, 500) }

  const chemin = `${ins.id}/justificatif.${type.ext}`
  const { error: eUp } = await db.storage.from('justificatifs').upload(chemin, octets, { contentType: type.mime, upsert: true })
  if (eUp) { console.error(eUp); await db.from('inscriptions').delete().eq('id', ins.id); return json({ erreur: "Le justificatif n'a pas pu être enregistré." }, 500) }
  await db.from('inscriptions').update({ justificatif_chemin: chemin }).eq('id', ins.id)

  const site = env('SITE_URL')
  const r = await fetch(`${org()}/checkout-intents`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await tokenHA()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      totalAmount: PRIX, initialAmount: PRIX, itemName: `Inscription Stud’N Run 2027 · ${c.distance} km`,
      backUrl: `${site}/inscriptions.html`,
      errorUrl: `${site}/inscription-confirmee.html?erreur=1`,
      returnUrl: `${site}/inscription-confirmee.html?i=${ins.id}&s=${ins.suivi}`,
      containsDonation: false,
      payer: { firstName: c.prenom, lastName: c.nom, email: c.email, dateOfBirth: c.naissance },
      metadata: { inscription_id: ins.id },
    }),
  })
  const ha = await r.json().catch(() => ({}))
  if (!r.ok || !ha.redirectUrl) {
    console.error('HelloAsso checkout', r.status, JSON.stringify(ha))
    await db.from('inscriptions').update({ statut: 'annulee' }).eq('id', ins.id)
    return json({ erreur: "Le paiement n'a pas pu être préparé. Réessaie dans un instant." }, 502)
  }
  await db.from('inscriptions').update({ ha_checkout_id: ha.id }).eq('id', ins.id)
  return json({ ok: true, redirectUrl: ha.redirectUrl })
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ erreur: 'POST attendu' }, 405)
  const url = new URL(req.url)
  try {
    // Notification HelloAsso : on ne fait pas confiance au contenu, on revérifie auprès de HelloAsso.
    if (url.searchParams.get('webhook')) {
      const n = await req.json().catch(() => ({}))
      const id = n?.metadata?.inscription_id
      if (typeof id === 'string' && /^[0-9a-f-]{36}$/.test(id)) await reconcilier(id)
      return json({ ok: true })
    }
    const ct = req.headers.get('content-type') ?? ''
    if (ct.includes('multipart/form-data')) return await creer(req)
    const c = await req.json().catch(() => ({}))
    if (c.action === 'statut') {
      const id = String(c.id ?? ''), suivi = String(c.suivi ?? '')
      if (!/^[0-9a-f-]{36}$/.test(id) || !/^[0-9a-f]{32}$/.test(suivi)) return json({ erreur: 'Lien invalide.' }, 400)
      const { data } = await db.from('inscriptions').select('id').eq('id', id).eq('suivi', suivi).maybeSingle()
      if (!data) return json({ erreur: 'Inscription introuvable.' }, 404)
      return json({ statut: await reconcilier(id) })
    }
    return json({ erreur: 'Action inconnue' }, 400)
  } catch (e) {
    console.error(e)
    return json({ erreur: 'Erreur du serveur, réessaie dans un instant.' }, 500)
  }
})
