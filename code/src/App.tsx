import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { configManquante, supabase, typeLienInitial } from './lib/supabase'
import type { Membre } from './lib/types'
import { DonneesProvider } from './lib/donnees'
import Connexion from './pages/Connexion'
import MotDePasse from './pages/MotDePasse'
import Rejoindre from './pages/Rejoindre'
import Coque from './components/Coque'

// Code d'un lien d'invitation (…?invitation=CODE), lu une fois au chargement.
const codeInvitation = new URLSearchParams(window.location.search).get('invitation')

export default function App() {
  const [invitation, setInvitation] = useState(codeInvitation)
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [membre, setMembre] = useState<Membre | null | undefined>(undefined)
  const [choixMdp, setChoixMdp] = useState(typeLienInitial !== null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((evt, s) => {
      setSession(s)
      if (evt === 'PASSWORD_RECOVERY') setChoixMdp(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const uid = session?.user.id
  useEffect(() => {
    if (!uid) { setMembre(undefined); return }
    supabase.from('membres').select('*').eq('id', uid).maybeSingle()
      .then(({ data, error }) => setMembre(error ? null : (data as Membre | null)))
  }, [uid])

  if (configManquante) {
    return <div className="centre"><div className="boite"><h1>Configuration manquante</h1>
      <p>Le fichier <code>.env.local</code> doit contenir l'adresse et la clé publique du projet Supabase.</p></div></div>
  }
  if (invitation) return <Rejoindre code={invitation} onFini={() => setInvitation(null)} />
  if (session === undefined || (session && membre === undefined)) return <div className="centre"><div className="chargement"><span className="rond" /> Chargement…</div></div>
  if (!session) return <Connexion />
  if (choixMdp) return <MotDePasse invitation={typeLienInitial === 'invite'} onFini={() => setChoixMdp(false)} />
  if (!membre) {
    return <div className="centre"><div className="boite"><h1>Accès non autorisé</h1>
      <p>Le compte {session.user.email} n'est pas dans l'équipe. Demande à un admin de t'inviter.</p>
      <button className="btn" onClick={() => supabase.auth.signOut()}>Se déconnecter</button></div></div>
  }
  return <DonneesProvider moi={membre}><Coque /></DonneesProvider>
}
