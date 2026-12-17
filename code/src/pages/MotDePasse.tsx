import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

export default function MotDePasse({ invitation, onFini }: { invitation: boolean; onFini: () => void }) {
  const [mdp, setMdp] = useState('')
  const [mdp2, setMdp2] = useState('')
  const [erreur, setErreur] = useState('')
  const [encours, setEncours] = useState(false)

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    if (mdp.length < 8) return setErreur('8 caractères minimum.')
    if (mdp !== mdp2) return setErreur('Les deux mots de passe ne sont pas identiques.')
    setEncours(true); setErreur('')
    const { error } = await supabase.auth.updateUser({ password: mdp })
    setEncours(false)
    if (error) return setErreur(error.message)
    window.history.replaceState(null, '', window.location.pathname)
    onFini()
  }

  return (
    <div className="centre">
      <form className="boite" onSubmit={envoyer}>
        <h1>{invitation ? "Bienvenue dans l'équipe !" : 'Nouveau mot de passe'}</h1>
        <p className="muted">{invitation ? 'Choisis ton mot de passe pour accéder au tableau de bord.' : 'Choisis ton nouveau mot de passe.'}</p>
        <label>Mot de passe<input type="password" autoComplete="new-password" required value={mdp} onChange={e => setMdp(e.target.value)} /></label>
        <label>Confirmation<input type="password" autoComplete="new-password" required value={mdp2} onChange={e => setMdp2(e.target.value)} /></label>
        {erreur && <p className="erreur">{erreur}</p>}
        <button className="btn plein" disabled={encours}>{encours ? 'Enregistrement…' : 'Enregistrer'}</button>
      </form>
    </div>
  )
}
