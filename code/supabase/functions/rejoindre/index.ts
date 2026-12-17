// Création de compte par lien d'invitation (page « Rejoindre l'équipe »).
// Le lien contient un code à usage unique (table invitations, créé par un admin, valable 7 jours).
// La personne choisit elle-même prénom, nom, adresse et mot de passe ; le compte est créé ici avec la clé service,
// ajouté à l'équipe (rôle prévu par l'invitation) et à l'organigramme (sans pôle, à placer par un admin).
import { createClient } from 'npm:@supabase/supabase-js@2.119.2'

const env = (k: string) => Deno.env.get(k) ?? ''
const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } })

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (corps: unknown, status = 200) =>
  new Response(JSON.stringify(corps), { status, headers: { ...CORS, 'Content-Type': 'application/json' } })

const CODE = /^[0-9a-f]{48}$/
const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

async function lireInvitation(code: string) {
  if (!CODE.test(code)) return { erreur: "Ce lien d'invitation n'est pas valide." }
  const { data } = await db.from('invitations').select('role, expire_le, annule, utilise_le').eq('code', code).maybeSingle()
  if (!data) return { erreur: "Ce lien d'invitation n'est pas valide." }
  if (data.utilise_le) return { erreur: 'Ce lien a déjà servi. Connecte-toi avec ton adresse et ton mot de passe.' }
  if (data.annule) return { erreur: 'Ce lien a été annulé. Demande un nouveau lien à un admin.' }
  if (new Date(data.expire_le) < new Date()) return { erreur: 'Ce lien a expiré. Demande un nouveau lien à un admin.' }
  return { ok: true, role: data.role }
}

async function creer(c: Record<string, unknown>) {
  const code = String(c.code ?? '')
  const prenom = String(c.prenom ?? '').trim().slice(0, 60)
  const nom = String(c.nom ?? '').trim().slice(0, 60)
  const email = String(c.email ?? '').trim().toLowerCase().slice(0, 200)
  const mdp = String(c.mdp ?? '')
  if (!prenom || !nom) return { erreur: 'Indique ton prénom et ton nom.' }
  if (!MAIL.test(email)) return { erreur: 'Adresse mail invalide.' }
  if (mdp.length < 8 || mdp.length > 72) return { erreur: 'Le mot de passe doit faire entre 8 et 72 caractères.' }
  const v = await lireInvitation(code)
  if (!v.ok) return v

  // Réserve le lien (une seule création possible, même en cas de double clic).
  const { data: inv } = await db.from('invitations').update({ utilise_le: new Date().toISOString() })
    .eq('code', code).is('utilise_le', null).eq('annule', false).gt('expire_le', new Date().toISOString())
    .select('id, role, evenement_id').maybeSingle()
  if (!inv) return { erreur: 'Ce lien vient de servir ou a expiré.' }
  const liberer = () => db.from('invitations').update({ utilise_le: null }).eq('id', inv.id)

  const { data: cree, error: e1 } = await db.auth.admin.createUser({
    email, password: mdp, email_confirm: true, user_metadata: { prenom, nom },
  })
  if (e1 || !cree.user) {
    await liberer()
    const deja = /already|registered|exists/i.test(e1?.message ?? '')
    return { erreur: deja ? 'Un compte existe déjà avec cette adresse. Connecte-toi, ou demande à un admin de réinitialiser ton mot de passe.' : "Le compte n'a pas pu être créé." }
  }
  const id = cree.user.id
  const nomComplet = `${prenom} ${nom}`
  const { error: e2 } = await db.from('membres').insert({ id, email, nom: nomComplet, role: inv.role })
  if (e2) {
    await db.auth.admin.deleteUser(id)
    await liberer()
    return { erreur: "Le compte n'a pas pu être ajouté à l'équipe." }
  }
  await db.from('invitations').update({ utilise_par: id }).eq('id', inv.id)

  const evt = inv.evenement_id ?? (await db.from('evenements').select('id').order('id').limit(1).maybeSingle()).data?.id
  if (evt) {
    const { data: o } = await db.from('equipe').select('ordre').eq('evenement_id', evt).order('ordre', { ascending: false }).limit(1).maybeSingle()
    await db.from('equipe').insert({ evenement_id: evt, nom: nomComplet, niveau: 'Membre', membre_id: id, email, ordre: (o?.ordre ?? 0) + 1 })
  }
  return { ok: true }
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ erreur: 'POST attendu' }, 405)
  const c = await req.json().catch(() => ({}))
  try {
    if (c.action === 'verifier') return json(await lireInvitation(String(c.code ?? '')))
    if (c.action === 'creer') return json(await creer(c))
    return json({ erreur: 'Action inconnue' }, 400)
  } catch (e) {
    console.error(e)
    return json({ erreur: 'Erreur du serveur, réessaie dans un instant.' }, 500)
  }
})
