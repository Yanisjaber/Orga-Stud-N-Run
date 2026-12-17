// Boîte mail de l'asso (lecture seule) : résumés, rattachements aux fiches et suggestions à valider.
import { useMemo, useState } from 'react'
import { useD } from '../lib/donnees'
import { cle, ilya, initiales, quand } from '../lib/format'
import { TON_CATEGORIE, aTraiter, appelFonction, appliquer, enAttente, ficheDe, lienGmail, marquer, titreFiche } from '../lib/mails'
import type { Mail, SuggestionMail } from '../lib/types'
import { EnTete, Stat } from '../components/Bloc'
import Icone from '../components/Icone'
import { Avatar, Pastille } from '../components/Pastille'
import { useToast } from '../components/Toast'

type Filtre = 'traiter' | 'suggestions' | 'tous' | 'envoyes' | 'hors'

export default function Mails() {
  const { mails, synchro } = useD()
  const toast = useToast()
  const [filtre, setFiltre] = useState<Filtre>('traiter')
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const [releve, setReleve] = useState(false)

  const branche = !!synchro?.compte
  const utiles = mails.filter(m => m.importance !== 'hors sujet')
  const nb = {
    traiter: mails.filter(aTraiter).length,
    suggestions: mails.filter(m => enAttente(m).length > 0).length,
    tous: utiles.length,
    envoyes: mails.filter(m => m.sens === 'envoyé').length,
    hors: mails.length - utiles.length,
  }
  const categories = useMemo(() => [...new Set(utiles.map(m => m.categorie).filter(Boolean) as string[])].sort(), [utiles])
  const semaine = utiles.filter(m => m.sens === 'reçu' && Date.now() - new Date(m.recu_le).getTime() < 7 * 864e5).length

  const liste = mails.filter(m => {
    if (filtre === 'traiter' && !aTraiter(m)) return false
    if (filtre === 'suggestions' && !enAttente(m).length) return false
    if (filtre === 'tous' && m.importance === 'hors sujet') return false
    if (filtre === 'envoyes' && m.sens !== 'envoyé') return false
    if (filtre === 'hors' && m.importance !== 'hors sujet') return false
    if (cat && m.categorie !== cat) return false
    if (q && !cle([m.de, m.de_nom, m.objet, m.resume, m.extrait].join(' ')).includes(cle(q))) return false
    return true
  })

  async function relever() {
    setReleve(true)
    const r = await appelFonction({ action: 'relever' })
    setReleve(false)
    if (!r.ok) toast(r.erreur ?? 'Relève impossible', true)
    else toast(r.nouveaux ? `${r.nouveaux} nouveau(x) mail(s)${r.reste ? `, ${r.reste} de plus à la prochaine relève` : ''}` : 'Aucun nouveau mail')
  }

  const FILTRES: [Filtre, string][] = [['traiter', 'À traiter'], ['suggestions', 'Suggestions'], ['tous', 'Tous'], ['envoyes', 'Envoyés'], ['hors', 'Hors sujet']]

  return (
    <div className="page">
      <EnTete titre="Boîte mail"
        sous={branche
          ? <>{synchro?.compte} · lecture seule · {synchro?.dernier_ok ? `relevée ${ilya(synchro.dernier_ok)}` : 'pas encore relevée'}</>
          : "Les mails de l'asso, résumés et rattachés aux fiches. Lecture seule : rien n'est envoyé ni supprimé."}
        actions={branche && <button type="button" className="btn clair" onClick={relever} disabled={releve}><Icone n="rafraichir" t={16} className={releve ? 'tourne' : ''} />{releve ? 'Relève…' : 'Relever maintenant'}</button>} />

      {!branche && <Branchement />}
      {branche && synchro?.erreur && <p className="note alerte-note"><Icone n="alerte" t={16} /> {synchro.erreur}</p>}

      {(branche || mails.length > 0) && <>
        <div className="stats">
          <Stat label="À traiter" valeur={nb.traiter} ton={nb.traiter ? 'rose' : undefined} icone="alerte" />
          <Stat label="Suggestions en attente" valeur={mails.reduce((s, m) => s + enAttente(m).length, 0)} ton="violet" icone="etincelle" />
          <Stat label="Reçus cette semaine" valeur={semaine} icone="mails" />
          <Stat label="Mails relevés" valeur={mails.length} detail={nb.hors ? `dont ${nb.hors} hors sujet` : undefined} icone="historique" />
        </div>

        <div className="outils-liste">
          <div className="filtres">
            {FILTRES.map(([f, t]) => (
              <button type="button" key={f} className={filtre === f ? 'on' : ''} onClick={() => setFiltre(f)}>{t} <b>{nb[f]}</b></button>
            ))}
          </div>
          <span className="espace" />
          {categories.length > 1 && (
            <select className="select-petit" value={cat} onChange={e => setCat(e.target.value)} aria-label="Catégorie">
              <option value="">Toutes catégories</option>
              {categories.map(c => <option key={c}>{c}</option>)}
            </select>
          )}
          <label className="recherche"><Icone n="recherche" t={16} /><input type="search" placeholder="Rechercher" value={q} onChange={e => setQ(e.target.value)} /></label>
        </div>

        <div className="mails">
          {liste.map(m => <CarteMail key={m.id} m={m} />)}
          {liste.length === 0 && <p className="vide">{filtre === 'traiter' ? 'Rien à traiter. 🎉' : 'Aucun mail.'}</p>}
        </div>
      </>}
    </div>
  )
}

export function CarteMail({ m, compacte }: { m: Mail; compacte?: boolean }) {
  const { d, evt, moi, maj, ajout, majMail, ouvrir, nomMembre, synchro } = useD()
  const toast = useToast()
  const [occupe, setOccupe] = useState<number | null>(null)
  const [analyse, setAnalyse] = useState(false)

  async function valider(s: SuggestionMail) {
    setOccupe(s.n)
    const err = await appliquer(m, s, { d, evt, moi, maj, ajout })
    if (err) { setOccupe(null); toast(err, true); return }
    const suggestions = marquer(m, s.n, 'appliquée', moi.id)
    const fini = m.importance !== 'action' || suggestions.every(x => x.etat !== 'proposée')
    await majMail(m.id, { suggestions, ...(fini && !m.traite ? { traite: true, traite_par: moi.id, traite_le: new Date().toISOString() } : {}) })
    setOccupe(null)
    toast('Appliqué')
  }
  const ignorer = (s: SuggestionMail) => majMail(m.id, { suggestions: marquer(m, s.n, 'ignorée', moi.id) })
  const basculer = () => majMail(m.id, m.traite
    ? { traite: false, traite_par: null, traite_le: null }
    : { traite: true, traite_par: moi.id, traite_le: new Date().toISOString() })

  async function reanalyser() {
    setAnalyse(true)
    const r = await appelFonction({ action: 'reanalyser', id: m.id })
    setAnalyse(false)
    if (!r.ok) toast(r.erreur ?? 'Analyse impossible', true)
  }

  const qui = m.sens === 'envoyé' ? `À ${m.a?.replace(/<[^>]+>/g, '').split(',')[0]?.trim() || '…'}` : m.de_nom || m.de || '…'
  const fiches = m.rattachements.map(r => ficheDe(d, r.table, r.id)).filter(Boolean) as NonNullable<ReturnType<typeof ficheDe>>[]
  const visibles = compacte ? m.suggestions.filter(s => s.etat === 'proposée') : m.suggestions

  return (
    <article className={'mail' + (aTraiter(m) ? ' a-traiter' : '') + (m.traite || m.importance === 'hors sujet' ? ' traite' : '') + (compacte ? ' compacte' : '')}>
      <div className="mail-tete">
        <Avatar nom={m.sens === 'envoyé' ? 'SR' : initiales(m.de_nom, m.de ?? '')} />
        <div className="mail-qui">
          <b>{qui}</b>
          {!compacte && m.sens === 'reçu' && m.de_nom && <small>{m.de}</small>}
        </div>
        <span className="mail-date" title={new Date(m.recu_le).toLocaleString('fr-FR')}>{quand(m.recu_le)}</span>
      </div>
      <h3 className="mail-objet">{m.objet || '(sans objet)'}</h3>
      {m.resume ? <p className="mail-resume"><Icone n="etincelle" t={14} /> {m.resume}</p> : <p className="mail-extrait">{m.extrait}</p>}

      <div className="mail-tags">
        {aTraiter(m) && <Pastille ton="rose" petite>À traiter</Pastille>}
        {m.sens === 'envoyé' && <Pastille ton="bleu" petite>Envoyé</Pastille>}
        {m.categorie && <Pastille ton={TON_CATEGORIE[m.categorie] ?? 'gris'} petite>{m.categorie}</Pastille>}
        {m.pieces_jointes.length > 0 && <span className="petit muted" title={m.pieces_jointes.join(', ')}>📎 {m.pieces_jointes.length === 1 ? m.pieces_jointes[0] : `${m.pieces_jointes.length} pièces jointes`}</span>}
        {!compacte && fiches.map(f => (
          <button type="button" key={f.table + f.ligne.id} className="fiche-liee" onClick={() => ouvrir(f.table, f.ligne.id)}>
            <Icone n={f.table === 'demarches' ? 'formalites' : f.table === 'taches' ? 'organisation' : f.table === 'implantation' ? 'site' : f.table} t={13} />
            {titreFiche(f.table, f.ligne)}
          </button>
        ))}
      </div>

      {visibles.length > 0 && (
        <ul className="suggestions">
          {visibles.map(s => (
            <li key={s.n} className={'sug-' + (s.etat === 'proposée' ? 'att' : s.etat === 'appliquée' ? 'ok' : 'non')}>
              <span className="sug-texte">{s.texte}{s.table && s.type !== 'tache' && s.type !== 'agenda' && !ficheDe(d, s.table, s.ligne_id) && <em> (fiche introuvable)</em>}</span>
              {s.etat === 'proposée' ? (
                <span className="sug-actions">
                  <button type="button" className="btn petit-btn" disabled={occupe != null} onClick={() => valider(s)}><Icone n="check" t={14} />{occupe === s.n ? '…' : 'Appliquer'}</button>
                  <button type="button" className="btn clair petit-btn" disabled={occupe != null} onClick={() => ignorer(s)}>Ignorer</button>
                </span>
              ) : <span className="petit muted">{s.etat === 'appliquée' ? 'Appliqué' : 'Ignoré'}{s.par ? ` par ${nomMembre(s.par)}` : ''}</span>}
            </li>
          ))}
        </ul>
      )}

      {m.etat_analyse === 'erreur' && (
        <p className="petit muted"><Icone n="alerte" t={14} /> Analyse impossible{m.analyse_erreur ? ` (${m.analyse_erreur})` : ''}.{' '}
          <button type="button" className="lien" disabled={analyse} onClick={reanalyser}>{analyse ? 'Analyse…' : 'Réessayer'}</button></p>
      )}

      <div className="mail-pied">
        <a className="lien" href={lienGmail(m, synchro?.compte)} target="_blank" rel="noreferrer"><Icone n="lien" t={14} /> Ouvrir dans Gmail</a>
        {!compacte && m.etat_analyse !== 'erreur' && m.importance !== 'hors sujet' && (
          <button type="button" className="lien discret" disabled={analyse} onClick={reanalyser}>{analyse ? 'analyse…' : 'analyser à nouveau'}</button>
        )}
        <span className="espace" />
        {m.traite && m.traite_par && !compacte && <span className="petit muted">Traité par {nomMembre(m.traite_par)}</span>}
        {(m.importance === 'action' || m.traite) && (
          <button type="button" className="btn clair petit-btn" onClick={basculer}>{m.traite ? 'Remettre à traiter' : <><Icone n="check" t={14} /> Traité</>}</button>
        )}
      </div>
    </article>
  )
}

function Branchement() {
  return (
    <section className="carton branchement">
      <div className="carton-tete"><h2><Icone n="mails" /> Brancher la boîte mail de l'asso</h2></div>
      <p>Une fois branché, le site relève les mails de <b>studnrun@gmail.com</b> toutes les 15 minutes. Pour chaque mail, l'IA écrit un résumé, le rattache aux bonnes fiches (sponsor, formalité, subvention…) et propose des mises à jour que l'équipe valide d'un clic.</p>
      <ul className="garanties">
        <li><Icone n="oeil" t={16} /> <span><b>Lecture seule</b> : aucun mail n'est envoyé, supprimé, déplacé ni marqué lu.</span></li>
        <li><Icone n="equipe" t={16} /> <span>Seuls l'expéditeur, l'objet, la date et le résumé sont gardés, visibles par l'équipe connectée uniquement. Le texte complet reste dans Gmail.</span></li>
        <li><Icone n="check" t={16} /> <span>Rien n'est modifié dans le site sans qu'un membre clique sur « Appliquer ».</span></li>
      </ul>
      <p className="muted petit">Le branchement se fait une seule fois depuis l'ordinateur de l'admin (script <code>scripts/brancher-gmail.mjs</code>, voir le README).</p>
    </section>
  )
}

// Mails rattachés à une fiche (affichés dans le panneau latéral).
export function MailsFiche({ liste }: { liste: Mail[] }) {
  const [tout, setTout] = useState(false)
  if (!liste.length) return null
  const vus = tout ? liste : liste.slice(0, 3)
  return (
    <section className="section-fiche">
      <h3><Icone n="mails" t={16} /> Mails <span className="compte">{liste.length}</span></h3>
      <div className="mails">{vus.map(m => <CarteMail key={m.id} m={m} compacte />)}</div>
      {liste.length > 3 && <button type="button" className="lien" onClick={() => setTout(!tout)}>{tout ? 'Moins' : `Voir les ${liste.length} mails`}</button>}
    </section>
  )
}

