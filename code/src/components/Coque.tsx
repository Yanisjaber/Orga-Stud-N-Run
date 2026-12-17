// Structure : menu latéral (ordinateur) ou tiroir (mobile), contenu pleine largeur.
import { useEffect, useMemo, useState } from 'react'
import { useD } from '../lib/donnees'
import { usePage, type Page } from '../lib/route'
import { echeances } from '../lib/calculs'
import { initiales, joursAvant } from '../lib/format'
import { supabase } from '../lib/supabase'
import Icone from './Icone'
import { Avatar } from './Pastille'
import Panneau from './Panneau'
import Accueil from '../pages/Accueil'
import Calendrier from '../pages/Calendrier'
import Echeances from '../pages/Echeances'
import Organisation from '../pages/Organisation'
import Formalites from '../pages/Formalites'
import Documents from '../pages/Documents'
import Site from '../pages/Site'
import Benevoles from '../pages/Benevoles'
import Budget from '../pages/Budget'
import Subventions from '../pages/Subventions'
import Sponsors from '../pages/Sponsors'
import Equipe from '../pages/Equipe'
import Parametres from '../pages/Parametres'
import Mails from '../pages/Mails'
import SiteWeb from '../pages/SiteWeb'
import Compte from '../pages/Compte'
import Contacts from '../pages/Contacts'
import Materiel from '../pages/Materiel'
import Communication from '../pages/Communication'
import { aTraiter } from '../lib/mails'

// Menu : rangé comme la vie du projet (piloter → l'équipe → l'administratif → le terrain → l'argent → la com).
// Chaque entrée a une courte explication, affichée au survol.
export const NAV: { groupe: string; items: [Page, string, string][] }[] = [
  { groupe: 'Pilotage', items: [
    ['accueil', "Vue d'ensemble", "L'essentiel en un coup d'œil : alertes, avancement, prochaines dates"],
    ['echeances', 'Échéances', 'Tout ce qui a une date limite, du plus urgent au plus lointain'],
    ['calendrier', 'Calendrier', 'Toutes les dates sur un calendrier : rendez-vous, tâches, dossiers'],
    ['mails', 'Boîte mail', "Les mails de l'asso, résumés par l'IA, avec des mises à jour à valider"],
    ['contacts', 'Contacts', 'Annuaire : mairie, préfecture, secours, prestataires, écoles, partenaires'],
  ] },
  { groupe: 'Équipe', items: [
    ['equipe', 'Organigramme', 'Le bureau, les pôles, qui est responsable de quoi, et les accès au site'],
    ['organisation', 'Tâches', "Le rétroplanning : toutes les tâches jusqu'au jour J, par pôle"],
    ['benevoles', 'Bénévoles', 'Besoins par poste, inscrits et signaleurs'],
  ] },
  { groupe: 'Administratif', items: [
    ['formalites', 'Démarches', 'Déclarations, autorisations, assurances, secours : tout ce qui est obligatoire'],
    ['reglement', 'Règlement', 'Le règlement officiel de la course'],
    ['procedures', 'Procédures', 'Les marches à suivre écrites : sécurité, jour J, accueil…'],
  ] },
  { groupe: 'Jour J', items: [
    ['site', 'Lieu & programme', "Le lieu, le déroulé de la journée, l'implantation du village"],
    ['materiel', 'Matériel', 'Barrières, signalisation, arche, talkies… et comment on les obtient'],
  ] },
  { groupe: 'Argent', items: [
    ['budget', 'Budget', 'Dépenses et recettes prévues et réelles'],
    ['sponsors', 'Sponsors', 'Partenaires démarchés, en discussion ou signés'],
    ['subventions', 'Subventions', 'Dossiers de subvention, dates limites, montants'],
  ] },
  { groupe: 'Communication', items: [
    ['communication', 'Plan de com', 'Les publications prévues : réseaux, site, affiches, presse'],
    ['web', 'Site public', 'Le site de la course, tel que le voient les coureurs'],
  ] },
  { groupe: 'Réglages', items: [
    ['evenement', 'Événement', 'Nom, date, lieu, objectifs : les infos utilisées partout'],
  ] },
]

export const TITRES = { ...Object.fromEntries(NAV.flatMap(g => g.items.map(([p, t]) => [p, t]))), compte: 'Mon compte' } as Record<Page, string>

export default function Coque() {
  const page = usePage()
  const { moi, evt, evenements, choisirEvt, d, charge, mails } = useD()
  const nbMails = mails.filter(aTraiter).length
  const [menu, setMenu] = useState(false)
  useEffect(() => { setMenu(false) }, [page])
  useEffect(() => { document.title = `${TITRES[page]} · ${evt?.nom ?? 'Organisation'}` }, [page, evt])

  const retard = useMemo(() => echeances(d).filter(e => !e.fait && (joursAvant(e.date) ?? 0) < 0).length, [d])
  const jj = joursAvant(evt?.date_debut ?? null)

  const contenu = () => {
    if (!evt) return <div className="vide">Aucun événement. Crée-en un dans <a href="#/evenement">Événement</a>.</div>
    if (charge) return <div className="chargement"><span className="rond" /> Chargement…</div>
    switch (page) {
      case 'accueil': return <Accueil />
      case 'mails': return <Mails />
      case 'calendrier': return <Calendrier />
      case 'echeances': return <Echeances />
      case 'organisation': return <Organisation />
      case 'formalites': return <Formalites />
      case 'reglement': return <Documents categorie="règlement" />
      case 'procedures': return <Documents categorie="procédure" />
      case 'site': return <Site />
      case 'web': return <SiteWeb />
      case 'benevoles': return <Benevoles />
      case 'budget': return <Budget />
      case 'subventions': return <Subventions />
      case 'sponsors': return <Sponsors />
      case 'equipe': return <Equipe />
      case 'evenement': return <Parametres />
      case 'compte': return <Compte />
      case 'contacts': return <Contacts />
      case 'materiel': return <Materiel />
      case 'communication': return <Communication />
    }
  }

  return (
    <div className={'coque' + (menu ? ' menu-ouvert' : '')}>
      <aside className="lateral">
        <div className="marque">
          <span className="logo">{initiales(evt?.nom ?? 'Orga')}</span>
          <div className="marque-txt">
            <small>Organisation</small>
            {evenements.length > 1 ? (
              <select value={evt?.id ?? ''} onChange={e => choisirEvt(Number(e.target.value))} aria-label="Événement">
                {evenements.map(x => <option key={x.id} value={x.id}>{x.nom}</option>)}
              </select>
            ) : <b>{evt?.nom ?? 'Événement'}</b>}
          </div>
          <button className="icone-btn fermer-menu" onClick={() => setMenu(false)} aria-label="Fermer le menu"><Icone n="x" /></button>
        </div>
        {jj != null && (
          <div className="decompte">
            <span>{jj > 0 ? <>J-<b>{jj}</b></> : jj === 0 ? <b>Jour J</b> : <>Terminé</>}</span>
            <small>{evt?.date_debut ? new Date(evt.date_debut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}</small>
          </div>
        )}
        <nav>
          {NAV.map(g => (
            <div key={g.groupe} className="nav-groupe">
              <span className="nav-titre">{g.groupe}</span>
              {g.items.map(([p, t, aide]) => (
                <a key={p} href={'#/' + p} className={page === p ? 'on' : ''} aria-current={page === p ? 'page' : undefined} title={aide}>
                  <Icone n={p} t={18} /><span>{t}</span>
                  {p === 'echeances' && retard > 0 && <em className="compteur-rouge" title="En retard">{retard}</em>}
                  {p === 'mails' && nbMails > 0 && <em className="compteur-rose" title="Mails à traiter">{nbMails}</em>}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <div className="moi">
          <a href="#/compte" className={'moi-lien' + (page === 'compte' ? ' on' : '')} title="Mon compte" aria-current={page === 'compte' ? 'page' : undefined}>
            <Avatar nom={initiales(moi.nom, moi.email)} />
            <div><b>{moi.nom || moi.email}</b><small>{moi.role === 'admin' ? 'Admin' : 'Membre'} · Mon compte</small></div>
          </a>
          <button className="icone-btn" title="Se déconnecter" onClick={() => supabase.auth.signOut()}><Icone n="sortie" /></button>
        </div>
      </aside>
      <div className="voile-menu" onClick={() => setMenu(false)} />

      <div className="principal">
        <header className="barre-mobile">
          <button className="icone-btn" onClick={() => setMenu(true)} aria-label="Menu"><Icone n="menu" /></button>
          <b>{TITRES[page]}</b>
          {jj != null && jj >= 0 && <span className="jj-mini">J-{jj}</span>}
        </header>
        <main className="contenu">{contenu()}</main>
      </div>
      <Panneau />
    </div>
  )
}

