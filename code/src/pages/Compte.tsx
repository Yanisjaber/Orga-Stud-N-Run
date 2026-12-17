// Espace personnel : profil, mot de passe, ce qui m'est confié, déconnexion.
// S'ouvre en cliquant sur son nom en bas du menu.
import { useState, type FormEvent } from 'react'
import { useD } from '../lib/donnees'
import { initiales, dateFr, joursAvant } from '../lib/format'
import { MODULES, tonStatut, type NomTable } from '../lib/modules'
import { supabase } from '../lib/supabase'
import { Carton, EnTete } from '../components/Bloc'
import { Avatar, Pastille } from '../components/Pastille'
import Icone from '../components/Icone'
import { useToast } from '../components/Toast'

const SUIVIS: NomTable[] = ['taches', 'demarches', 'sponsors', 'subventions']

export default function Compte() {
  const { moi, maj, d, ouvrir } = useD()
  const toast = useToast()
  const [profil, setProfil] = useState({ nom: moi.nom ?? '', pole: moi.pole ?? '', telephone: moi.telephone ?? '' })
  const [mdp, setMdp] = useState({ actuel: '', nouveau: '', confirmation: '' })
  const [erreurMdp, setErreurMdp] = useState('')
  const [encours, setEncours] = useState(false)

  const confie = SUIVIS.flatMap(t => {
    const cfg = MODULES[t]
    return d[t].filter(l => l.responsable === moi.id && !cfg.faits.includes(String(l[cfg.champStatut ?? 'statut'] ?? '')))
      .map(l => ({ t, l, cfg, date: (cfg.dateCle ? l[cfg.dateCle] : null) as string | null }))
  }).sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999'))

  async function enregistrerProfil(e: FormEvent) {
    e.preventDefault()
    const v = Object.fromEntries(Object.entries(profil).map(([k, x]) => [k, x.trim() || null]))
    if (await maj('membres', moi.id, v)) toast('Profil enregistré')
  }

  async function changerMdp(e: FormEvent) {
    e.preventDefault()
    setErreurMdp('')
    if (mdp.nouveau.length < 8) return setErreurMdp('8 caractères minimum.')
    if (mdp.nouveau !== mdp.confirmation) return setErreurMdp('Les deux nouveaux mots de passe ne sont pas identiques.')
    if (mdp.nouveau === mdp.actuel) return setErreurMdp("Le nouveau mot de passe doit être différent de l'actuel.")
    setEncours(true)
    // On vérifie d'abord le mot de passe actuel, pour qu'un ordinateur resté ouvert ne suffise pas à le changer.
    const { error: e1 } = await supabase.auth.signInWithPassword({ email: moi.email, password: mdp.actuel })
    if (e1) { setEncours(false); return setErreurMdp('Mot de passe actuel incorrect.') }
    const { error: e2 } = await supabase.auth.updateUser({ password: mdp.nouveau })
    setEncours(false)
    if (e2) return setErreurMdp(e2.message)
    setMdp({ actuel: '', nouveau: '', confirmation: '' })
    toast('Mot de passe changé')
  }

  return (
    <div className="page">
      <EnTete titre="Mon compte" />

      <div className="carte-moi">
        <Avatar nom={initiales(moi.nom, moi.email)} />
        <div>
          <b>{moi.nom || moi.email}</b>
          <small>{moi.email}</small>
        </div>
        <Pastille ton={moi.role === 'admin' ? 'violet' : 'gris'}>{moi.role === 'admin' ? 'Admin' : 'Membre'}</Pastille>
      </div>

      <div className="deux-col">
        <Carton titre="Mon profil">
          <form onSubmit={enregistrerProfil}>
            <div className="grille-champs">
              <div className="champ"><label htmlFor="c-nom">Nom affiché</label><input id="c-nom" value={profil.nom} onChange={e => setProfil({ ...profil, nom: e.target.value })} /></div>
              <div className="champ"><label htmlFor="c-pole">Pôle</label><input id="c-pole" value={profil.pole} placeholder="ex. Partenariats" onChange={e => setProfil({ ...profil, pole: e.target.value })} /></div>
              <div className="champ"><label htmlFor="c-tel">Téléphone</label><input id="c-tel" type="tel" value={profil.telephone} onChange={e => setProfil({ ...profil, telephone: e.target.value })} /></div>
              <div className="champ"><label htmlFor="c-mail">Adresse de connexion</label><input id="c-mail" value={moi.email} disabled /></div>
            </div>
            <div className="rangee fin"><button className="btn">Enregistrer</button></div>
          </form>
        </Carton>

        <Carton titre="Mot de passe">
          <form onSubmit={changerMdp}>
            <input type="email" autoComplete="username" value={moi.email} readOnly hidden />
            <div className="grille-champs">
              <div className="champ"><label htmlFor="c-mdp0">Mot de passe actuel</label><input id="c-mdp0" type="password" autoComplete="current-password" required value={mdp.actuel} onChange={e => setMdp({ ...mdp, actuel: e.target.value })} /></div>
              <div className="champ"><label htmlFor="c-mdp1">Nouveau mot de passe</label><input id="c-mdp1" type="password" autoComplete="new-password" required value={mdp.nouveau} onChange={e => setMdp({ ...mdp, nouveau: e.target.value })} /></div>
              <div className="champ"><label htmlFor="c-mdp2">Confirmation</label><input id="c-mdp2" type="password" autoComplete="new-password" required value={mdp.confirmation} onChange={e => setMdp({ ...mdp, confirmation: e.target.value })} /></div>
            </div>
            {erreurMdp && <p className="erreur">{erreurMdp}</p>}
            <div className="rangee fin"><button className="btn" disabled={encours}>{encours ? 'Vérification…' : 'Changer le mot de passe'}</button></div>
          </form>
        </Carton>
      </div>

      <Carton titre={`Ce qui m'est confié${confie.length ? ` (${confie.length})` : ''}`}>
        {confie.length === 0
          ? <p className="muted">Rien en cours à ton nom. Tu peux te mettre responsable d'une tâche, d'une formalité, d'un sponsor ou d'une subvention depuis sa fiche.</p>
          : <ul className="liste-confie">
              {confie.map(({ t, l, cfg, date }) => {
                const j = joursAvant(date)
                const statut = String(l[cfg.champStatut ?? 'statut'] ?? '')
                return (
                  <li key={t + l.id}>
                    <button type="button" onClick={() => ouvrir(t, l.id)}>
                      <span className="confie-type">{cfg.singulier}</span>
                      <b>{String(l[cfg.champTitre] ?? '')}</b>
                      {date && <small className={j != null && j < 0 ? 'retard' : ''}>{dateFr(date)}</small>}
                      {statut && <Pastille ton={tonStatut(cfg, statut)}>{statut}</Pastille>}
                    </button>
                  </li>
                )
              })}
            </ul>}
      </Carton>

      <div className="rangee fin">
        <button type="button" className="btn clair" onClick={() => supabase.auth.signOut()}><Icone n="sortie" t={16} />Se déconnecter</button>
      </div>
    </div>
  )
}
