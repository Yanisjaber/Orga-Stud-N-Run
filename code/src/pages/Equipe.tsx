// Équipe : organigramme (bureau → pôles → responsables et membres) et accès au site.
// Les personnes de l'organigramme n'ont pas forcément de compte ; on peut les relier à un compte depuis leur fiche.
import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { useD } from '../lib/donnees'
import { initiales } from '../lib/format'
import type { Ligne } from '../lib/types'
import { EnTete, Carton } from '../components/Bloc'
import { Avatar, Pastille } from '../components/Pastille'
import Icone from '../components/Icone'
import { supabase } from '../lib/supabase'
import { useToast } from '../components/Toast'

const TERMINES = ['fait', 'envoyé', 'accepté', 'refusé', 'acceptée', 'refusée']
const parOrdre = (a: Ligne, b: Ligne) => (Number(a.ordre) || 0) - (Number(b.ordre) || 0) || String(a.nom).localeCompare(String(b.nom), 'fr')

export default function Equipe() {
  const { membres, moi, maj, d, ouvrir } = useD()
  const admin = moi.role === 'admin'
  const personnes = [...d.equipe].sort(parOrdre)
  const poles = [...d.poles].sort(parOrdre)
  const nomsPoles = new Set(poles.map(p => String(p.nom)))

  const bureau = personnes.filter(p => p.niveau === 'Bureau')
  const horsBureau = personnes.filter(p => p.niveau !== 'Bureau')
  const sansPole = horsBureau.filter(p => !p.pole || !nomsPoles.has(String(p.pole)))
  const chargeCompte = (id: string) => [...d.taches, ...d.demarches, ...d.sponsors, ...d.subventions]
    .filter(l => l.responsable === id && !TERMINES.includes(String(l.statut))).length
  const tachesPole = (nom: string) => d.taches.filter(t => t.pole === nom && t.statut !== 'fait').length
  const personneDe = (membreId: string) => personnes.find(p => p.membre_id === membreId)

  const ajouter = (defauts: Record<string, unknown> = {}) => ouvrir('equipe', null, defauts)

  const carte = (p: Ligne, grande = false) => (
    <button key={p.id} type="button" className={'org-personne' + (grande ? ' grande' : '')} onClick={() => ouvrir('equipe', p.id)}>
      <Avatar nom={initiales(String(p.nom))} />
      <span className="org-personne-txt">
        <b>{String(p.nom)}</b>
        <small>{String(p.fonction || (p.niveau === 'Responsable' ? 'Responsable' : 'Membre'))}</small>
      </span>
      {p.membre_id ? <span className="org-acces" title="A un accès au site"><Icone n="check" t={12} /></span> : null}
    </button>
  )

  const colonne = (cle: string, titre: string, mission: string | null, ton: string, gens: Ligne[], pole: Ligne | null) => {
    const resp = gens.filter(p => p.niveau === 'Responsable')
    const autres = gens.filter(p => p.niveau !== 'Responsable')
    const n = pole ? tachesPole(titre) : 0
    return (
      <div key={cle} className="org-pole" style={{ '--c': `var(--${ton})`, '--cbg': `var(--${ton}-bg)` } as CSSProperties}>
        <button type="button" className="org-pole-tete" onClick={() => pole && ouvrir('poles', pole.id)} disabled={!pole}>
          <b>{titre}</b>
          {mission && <small>{mission}</small>}
        </button>
        <div className="org-pole-corps">
          {resp.length ? resp.map(p => carte(p, true)) : pole && (
            <button type="button" className="org-vacant" onClick={() => ajouter({ pole: titre, niveau: 'Responsable' })}>
              <Icone n="plus" t={14} /> Responsable à trouver
            </button>
          )}
          {autres.map(p => carte(p))}
          <button type="button" className="org-ajout" onClick={() => ajouter(pole ? { pole: titre } : {})}><Icone n="plus" t={14} /> Ajouter</button>
        </div>
        {pole && <a className="org-pole-pied" href="#/organisation">{n ? `${n} tâche${n > 1 ? 's' : ''} en cours` : 'Aucune tâche en cours'}</a>}
      </div>
    )
  }

  return (
    <div className="page">
      <EnTete titre="Organigramme" sous="Qui fait quoi : le bureau, les pôles, leurs responsables et leurs membres."
        actions={<>
          <button type="button" className="btn clair" onClick={() => ouvrir('poles', null)}><Icone n="plus" t={16} />Pôle</button>
          <button type="button" className="btn" onClick={() => ajouter()}><Icone n="plus" t={16} />Personne</button>
        </>} />

      <div className="org-chiffres">
        <span><b>{personnes.length}</b> personne{personnes.length > 1 ? 's' : ''}</span>
        <span><b>{poles.length}</b> pôle{poles.length > 1 ? 's' : ''}</span>
        <span><b>{poles.filter(p => !horsBureau.some(x => x.pole === p.nom && x.niveau === 'Responsable')).length}</b> sans responsable</span>
        <span><b>{membres.length}</b> accès au site</span>
      </div>

      <section className="organigramme" aria-label="Organigramme">
        <div className="org-bureau">
          <span className="org-etiquette">Bureau</span>
          <div className="org-bureau-cartes">
            {bureau.map(p => carte(p, true))}
            {!bureau.length && <button type="button" className="org-vacant" onClick={() => ajouter({ niveau: 'Bureau' })}><Icone n="plus" t={14} /> Ajouter le bureau</button>}
          </div>
        </div>
        <div className="org-tronc" aria-hidden />
        <div className="org-poles">
          {poles.map(p => colonne('p' + p.id, String(p.nom), (p.mission as string) || null, String(p.couleur || 'rose'),
            horsBureau.filter(x => x.pole === p.nom), p))}
          {sansPole.length > 0 && colonne('sans', 'Sans pôle', 'Personnes à rattacher à un pôle.', 'gris', sansPole, null)}
        </div>
      </section>

      <Carton titre="Accès au site">
        <div className="acces-liste">
          {membres.map(m => {
            const p = personneDe(m.id)
            return (
              <div key={m.id} className="acces-ligne">
                <Avatar nom={initiales(m.nom, m.email)} />
                <div className="acces-txt">
                  <b>{m.nom || m.email}{m.id === moi.id && <span className="muted"> (toi)</span>}</b>
                  <small>{m.email}{p ? ` · ${p.fonction || p.niveau}${p.pole ? ' · ' + p.pole : ''}` : ' · pas encore dans l\'organigramme'}</small>
                </div>
                <small className="muted acces-charge">{chargeCompte(m.id)} en cours</small>
                {admin && m.id !== moi.id ? (
                  <select className="select-petit" value={m.role} onChange={e => maj('membres', m.id, { role: e.target.value })} aria-label={`Rôle de ${m.nom || m.email}`}>
                    <option value="membre">Membre</option><option value="admin">Admin</option>
                  </select>
                ) : <Pastille ton={m.role === 'admin' ? 'violet' : 'gris'}>{m.role === 'admin' ? 'Admin' : 'Membre'}</Pastille>}
              </div>
            )
          })}
        </div>
        {admin ? <Invitations /> : <p className="muted petit acces-aide">Pour donner un accès à quelqu'un, demande à un admin un lien d'invitation.</p>}
      </Carton>
    </div>
  )
}

// ─── Invitations (admins) : un lien à usage unique, la personne crée elle-même son compte ───
type Invitation = { id: number; code: string; role: string; pour: string | null; expire_le: string; annule: boolean; utilise_le: string | null; utilise_par: string | null; cree_le: string }
const BASE_LIEN = import.meta.env.DEV ? 'https://yanisjaber.github.io/Orga-Stud-N-Run/' : window.location.origin + window.location.pathname
const lienDe = (i: Invitation) => `${BASE_LIEN}?invitation=${i.code}`

function Invitations() {
  const { evt, nomMembre } = useD()
  const toast = useToast()
  const [liste, setListe] = useState<Invitation[]>([])
  const [pour, setPour] = useState('')
  const [role, setRole] = useState('membre')
  const [encours, setEncours] = useState(false)

  const charger = useCallback(() => {
    supabase.from('invitations').select('*').order('cree_le', { ascending: false }).limit(30)
      .then(({ data }) => setListe((data ?? []) as Invitation[]))
  }, [])
  useEffect(() => { charger() }, [charger])

  const copier = async (i: Invitation) => {
    try { await navigator.clipboard.writeText(lienDe(i)); toast('Lien copié : envoie-le à la personne') }
    catch { toast('Copie impossible : sélectionne le lien à la main') }
  }

  async function creer() {
    setEncours(true)
    const { data, error } = await supabase.from('invitations')
      .insert({ role, pour: pour.trim() || null, evenement_id: evt?.id ?? null }).select().single()
    setEncours(false)
    if (error || !data) return toast("Le lien n'a pas pu être créé")
    setPour(''); setRole('membre'); charger()
    copier(data as Invitation)
  }

  async function annuler(i: Invitation) {
    await supabase.from('invitations').update({ annule: true }).eq('id', i.id)
    charger()
  }

  const maintenant = new Date()
  const etat = (i: Invitation): ['vert' | 'gris' | 'rouge' | 'ambre', string] =>
    i.utilise_le ? ['vert', `Utilisé par ${nomMembre(i.utilise_par ?? '') || 'un compte supprimé'}`]
      : i.annule ? ['gris', 'Annulé']
      : new Date(i.expire_le) < maintenant ? ['rouge', 'Expiré']
      : ['ambre', `En attente · expire le ${new Date(i.expire_le).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}`]

  return (
    <div className="acces-aide">
      <b>Inviter quelqu'un</b>
      <p className="muted petit">Crée un lien et envoie-le à la personne (WhatsApp, mail…). Elle y choisit son prénom, son nom, son adresse et son mot de passe. Le lien ne sert qu'une fois et expire au bout de 7 jours.</p>
      <div className="invit-creer">
        <input placeholder="Pour qui ? (facultatif, ex. un prénom)" value={pour} onChange={e => setPour(e.target.value)} aria-label="Pour qui" />
        <select className="select-petit" value={role} onChange={e => setRole(e.target.value)} aria-label="Rôle">
          <option value="membre">Membre</option><option value="admin">Admin</option>
        </select>
        <button type="button" className="btn" onClick={creer} disabled={encours}><Icone n="lien" t={16} />{encours ? 'Création…' : 'Créer le lien'}</button>
      </div>
      {liste.length > 0 && (
        <div className="invit-liste">
          {liste.map(i => {
            const [ton, txt] = etat(i)
            const actif = ton === 'ambre'
            return (
              <div key={i.id} className="invit-ligne">
                <div className="invit-txt">
                  <b>{i.pour || 'Invitation'} <span className="muted">· {i.role === 'admin' ? 'admin' : 'membre'}</span></b>
                  {actif ? <span className="invit-lien">{lienDe(i)}</span> : <small>{new Date(i.cree_le).toLocaleDateString('fr-FR')}</small>}
                </div>
                <Pastille ton={ton}>{txt}</Pastille>
                {actif && <>
                  <button type="button" className="btn clair" onClick={() => copier(i)}>Copier le lien</button>
                  <button type="button" className="btn clair" onClick={() => annuler(i)}>Annuler</button>
                </>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
