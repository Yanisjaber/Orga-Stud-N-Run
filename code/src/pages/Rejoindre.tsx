// Page ouverte par un lien d'invitation (…?invitation=CODE) : la personne crée son compte elle-même.
import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

type Etat = { charge: true } | { charge: false; ok: true; role: string } | { charge: false; ok: false; erreur: string }

const appeler = async (corps: Record<string, unknown>): Promise<{ ok?: boolean; role?: string; erreur?: string }> => {
  const { data, error } = await supabase.functions.invoke('rejoindre', { body: corps })
  if (error) {
    const ctx = (error as { context?: Response }).context
    const j = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null
    return { erreur: j?.erreur ?? 'Connexion au serveur impossible, réessaie.' }
  }
  return data
}

export default function Rejoindre({ code, onFini }: { code: string; onFini: () => void }) {
  const [etat, setEtat] = useState<Etat>({ charge: true })
  const [v, setV] = useState({ prenom: '', nom: '', email: '', mdp: '', mdp2: '' })
  const [erreur, setErreur] = useState('')
  const [encours, setEncours] = useState(false)

  useEffect(() => {
    appeler({ action: 'verifier', code }).then(r =>
      setEtat(r.ok ? { charge: false, ok: true, role: r.role ?? 'membre' } : { charge: false, ok: false, erreur: r.erreur ?? 'Lien invalide.' }))
  }, [code])

  const quitter = () => { window.history.replaceState(null, '', window.location.pathname); onFini() }

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    setErreur('')
    if (v.mdp.length < 8) return setErreur('Le mot de passe doit faire au moins 8 caractères.')
    if (v.mdp !== v.mdp2) return setErreur('Les deux mots de passe ne sont pas identiques.')
    setEncours(true)
    const r = await appeler({ action: 'creer', code, prenom: v.prenom, nom: v.nom, email: v.email, mdp: v.mdp })
    if (!r.ok) { setEncours(false); return setErreur(r.erreur ?? "Le compte n'a pas pu être créé.") }
    await supabase.auth.signOut()
    const { error } = await supabase.auth.signInWithPassword({ email: v.email.trim().toLowerCase(), password: v.mdp })
    setEncours(false)
    if (error) return setErreur('Compte créé ! Connecte-toi maintenant avec ton adresse et ton mot de passe.')
    quitter()
  }

  const champ = (cle: keyof typeof v, label: string, type = 'text', auto = 'off') => (
    <label>{label}<input type={type} autoComplete={auto} required value={v[cle]} onChange={e => setV({ ...v, [cle]: e.target.value })} /></label>
  )

  return (
    <div className="centre">
      <div className="boite">
        <div className="marque-connexion"><span className="logo">SR</span><div><b>Organisation de l'événement</b><small>Stud'N Run</small></div></div>
        {etat.charge ? <div className="chargement"><span className="rond" /> Vérification du lien…</div>
          : !etat.ok ? <>
              <h1>Lien d'invitation</h1>
              <p className="erreur">{etat.erreur}</p>
              <button type="button" className="btn plein" onClick={quitter}>Aller à la connexion</button>
            </>
          : <form onSubmit={envoyer}>
              <h1>Rejoindre l'équipe</h1>
              <p className="muted">Crée ton compte pour accéder à l'organisation de la course{etat.role === 'admin' ? ' (accès admin)' : ''}.</p>
              <div className="deux-champs">
                {champ('prenom', 'Prénom', 'text', 'given-name')}
                {champ('nom', 'Nom', 'text', 'family-name')}
              </div>
              {champ('email', 'Adresse mail', 'email', 'email')}
              {champ('mdp', 'Mot de passe (8 caractères minimum)', 'password', 'new-password')}
              {champ('mdp2', 'Confirmation du mot de passe', 'password', 'new-password')}
              {erreur && <p className="erreur">{erreur}</p>}
              <button className="btn plein" disabled={encours}>{encours ? 'Création du compte…' : 'Créer mon compte'}</button>
              <p className="muted petit">Lien personnel à usage unique. Ton adresse servira à te connecter.</p>
            </form>}
      </div>
    </div>
  )
}
