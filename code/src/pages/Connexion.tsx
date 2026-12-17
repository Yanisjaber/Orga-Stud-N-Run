import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

export default function Connexion() {
  const [email, setEmail] = useState('')
  const [mdp, setMdp] = useState('')
  const [erreur, setErreur] = useState('')
  const [oubli, setOubli] = useState(false)
  const [encours, setEncours] = useState(false)

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    setEncours(true); setErreur('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: mdp })
    setEncours(false)
    if (error) setErreur(error.message === 'Invalid login credentials' ? 'Adresse ou mot de passe incorrect.' : error.message)
  }

  return (
    <div className="centre">
      <form className="boite" onSubmit={envoyer}>
        <div className="marque-connexion"><span className="logo">SR</span><div><b>Organisation de l'événement</b><small>Stud'N Run</small></div></div>
        <label>Adresse mail<input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Mot de passe<input type="password" autoComplete="current-password" required value={mdp} onChange={e => setMdp(e.target.value)} /></label>
        {erreur && <p className="erreur">{erreur}</p>}
        <button className="btn plein" disabled={encours}>{encours ? 'Connexion…' : 'Se connecter'}</button>
        <button type="button" className="lien" onClick={() => setOubli(!oubli)}>Mot de passe oublié ?</button>
        {oubli && <p className="muted petit">Demande à un admin de l'équipe un lien de réinitialisation : il te l'envoie, tu cliques dessus et tu choisis un nouveau mot de passe.</p>}
        <p className="muted petit">Accès réservé à l'équipe, sur invitation.</p>
      </form>
    </div>
  )
}
