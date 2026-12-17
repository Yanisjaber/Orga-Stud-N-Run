// Fiche latérale : voir et modifier une ligne de n'importe quel module, avec commentaires et historique.
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useD } from '../lib/donnees'
import { MODULES, champDe, tonStatut, type NomTable } from '../lib/modules'
import { supabase } from '../lib/supabase'
import type { Commentaire, Journal, Ligne } from '../lib/types'
import { ilya, initiales, quand } from '../lib/format'
import { useToast } from './Toast'
import Champ, { affiche, depuisChaine, versChaine } from './Champ'
import Icone from './Icone'
import { Avatar, Pastille } from './Pastille'
import Texte from './Texte'
import { MailsFiche } from '../pages/Mails'
import { mailsDe } from '../lib/mails'

export default function Panneau() {
  const { ouvert, fermer } = useD()
  useEffect(() => {
    if (!ouvert) return
    document.body.classList.add('bloque')
    return () => document.body.classList.remove('bloque')
  }, [ouvert])
  if (!ouvert) return null
  return <Fiche key={`${ouvert.table}-${ouvert.id ?? 'nouveau'}`} table={ouvert.table} id={ouvert.id} defauts={ouvert.defauts} onFermer={fermer} />
}

function Fiche({ table, id, defauts, onFermer }: { table: NomTable; id: number | null; defauts?: Record<string, unknown>; onFermer: () => void }) {
  const { d, membres, moi, evt, maj, ajout, suppr, commentaires, nomMembre, mails } = useD()
  const toast = useToast()
  const cfg = MODULES[table]
  const ligne: Ligne | undefined = id != null ? d[table].find(x => x.id === id) : undefined

  const initial = useMemo(() => Object.fromEntries(cfg.champs.map(c => {
    const v = ligne ? ligne[c.cle] : defauts?.[c.cle]
    const def = c.cle === cfg.champStatut ? cfg.statuts[0]?.valeur ?? '' : c.defaut ?? ''
    return [c.cle, v == null ? (ligne ? (c.defaut ?? '') : def) : versChaine(c, v)]
  })) as Record<string, string>, [cfg, ligne, defauts])

  const [v, setV] = useState(initial)
  const [encours, setEncours] = useState(false)
  const [confirmSuppr, setConfirmSuppr] = useState(false)
  const [erreur, setErreur] = useState('')
  const modifie = cfg.champs.some(c => (v[c.cle] ?? '') !== (initial[c.cle] ?? ''))

  // Une modification faite par quelqu'un d'autre arrive en direct si on n'a rien changé soi-même.
  useEffect(() => { if (!modifie) setV(initial) }, [initial]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && !modifie) onFermer() }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [modifie, onFermer])

  const suggestions = (cle: string) => {
    const autre = cfg.champs.find(c => c.cle === cle)?.suggestionsDe
    const valeurs = [...d[table].map(x => x[cle]), ...(autre ? d[autre[0]].map(x => x[autre[1]]) : [])]
    return [...new Set(valeurs.filter((x): x is string => typeof x === 'string' && !!x.trim()))].sort((a, b) => a.localeCompare(b, 'fr'))
  }

  async function enregistrer(e: FormEvent) {
    e.preventDefault()
    setErreur('')
    const manquant = cfg.champs.find(c => c.requis && !String(v[c.cle] ?? '').trim())
    if (manquant) return setErreur(`« ${manquant.label} » est obligatoire.`)
    const valeurs: Record<string, unknown> = {}
    for (const c of cfg.champs) {
      if (ligne && (v[c.cle] ?? '') === (initial[c.cle] ?? '')) continue
      valeurs[c.cle] = depuisChaine(c, v[c.cle] ?? '')
    }
    setEncours(true)
    if (ligne) {
      const ok = Object.keys(valeurs).length ? await maj(table, ligne.id, valeurs) : true
      setEncours(false)
      if (ok) { toast('Enregistré'); onFermer() }
    } else {
      const propres = Object.fromEntries(Object.entries({ ...defauts, ...valeurs }).filter(([, x]) => x != null))
      const ordre = Math.max(0, ...d[table].map(x => Number(x.ordre) || 0)) + 1
      const r = await ajout(table, { ...propres, evenement_id: evt?.id, ordre })
      setEncours(false)
      if (r) { toast('Ajouté'); onFermer() }
    }
  }

  async function supprimer() {
    if (!ligne) return
    if (await suppr(table, ligne.id)) { toast('Supprimé'); onFermer() }
  }

  const titre = ligne ? String(ligne[cfg.champTitre] ?? '') : cfg.nouveau
  const statut = cfg.champStatut ? v[cfg.champStatut] : ''

  return (
    <div className="voile" onMouseDown={e => { if (e.target === e.currentTarget && !modifie) onFermer() }}>
      <aside className="panneau" role="dialog" aria-modal="true" aria-label={titre}>
        <header>
          <div>
            <span className="surtitre">{cfg.titre}</span>
            <h2>{titre || 'Sans titre'}</h2>
            {ligne && statut && <Pastille ton={tonStatut(cfg, statut)}>{statut}</Pastille>}
          </div>
          <button className="icone-btn" onClick={onFermer} aria-label="Fermer"><Icone n="x" /></button>
        </header>

        {id != null && !ligne ? <p className="vide">Cet élément n'existe plus.</p> : (
          <form className="corps" onSubmit={enregistrer} id="fiche">
            <div className="grille-champs">
              {cfg.champs.map(c => (
                <Champ key={c.cle} c={c} cfg={cfg} v={v[c.cle] ?? ''} membres={membres}
                  set={x => setV(p => ({ ...p, [c.cle]: x }))} suggestions={c.suggestions ? suggestions(c.cle) : undefined} />
              ))}
            </div>
            {ligne && (
              <p className="trace">
                {ligne.modifie_par ? <>Modifié {ilya(ligne.modifie_le)} par {nomMembre(ligne.modifie_par)}</> : ligne.modifie_le ? <>Modifié {ilya(ligne.modifie_le)}</> : null}
              </p>
            )}
            {ligne && <Commentaires table={table} id={ligne.id} liste={commentaires.filter(c => c.table_nom === table && c.ligne_id === ligne.id)} moi={moi.id} />}
            {ligne && <MailsFiche liste={mailsDe(mails, table, ligne.id)} />}
            {ligne && <Historique table={table} id={ligne.id} />}
          </form>
        )}

        <footer>
          {erreur && <p className="erreur">{erreur}</p>}
          <div className="rangee">
            {ligne && (confirmSuppr
              ? <><span className="petit">Supprimer définitivement ?</span>
                  <button type="button" className="btn danger" onClick={supprimer}>Oui, supprimer</button>
                  <button type="button" className="btn clair" onClick={() => setConfirmSuppr(false)}>Non</button></>
              : <button type="button" className="icone-btn rouge" title="Supprimer" onClick={() => setConfirmSuppr(true)}><Icone n="poubelle" /></button>)}
            <span className="espace" />
            <button type="button" className="btn clair" onClick={onFermer}>{modifie ? 'Annuler' : 'Fermer'}</button>
            {(id == null || ligne) && <button className="btn" form="fiche" disabled={encours || (!!ligne && !modifie)}>{encours ? 'Enregistrement…' : ligne ? 'Enregistrer' : 'Ajouter'}</button>}
          </div>
        </footer>
      </aside>
    </div>
  )
}

function Commentaires({ liste, moi: moiId, table: t, id: i }: { liste: Commentaire[]; moi: string; table: string; id: number }) {
const { ajout, suppr, nomMembre } = useD()
  const [texte, setTexte] = useState('')
  async function envoyer() {
    if (!texte.trim()) return
    const r = await ajout('commentaires', { table_nom: t, ligne_id: i, texte: texte.trim(), auteur: moiId })
    if (r) setTexte('')
  }
  return (
    <section className="section-fiche">
      <h3><Icone n="bulle" t={16} /> Commentaires {liste.length > 0 && <span className="compte">{liste.length}</span>}</h3>
      {liste.map(c => (
        <div className="commentaire" key={c.id}>
          <Avatar nom={initiales(nomMembre(c.auteur))} titre={nomMembre(c.auteur)} />
          <div>
            <div className="petit muted"><b>{nomMembre(c.auteur) || 'Ancien membre'}</b> · {quand(c.cree_le)}
              {c.auteur === moiId && <button type="button" className="lien discret" onClick={() => suppr('commentaires', c.id)}>supprimer</button>}
            </div>
            <Texte t={c.texte} />
          </div>
        </div>
      ))}
      <div className="ajout-com">
        <textarea rows={2} placeholder="Ajouter un commentaire…" value={texte} onChange={e => setTexte(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); envoyer() } }} />
        <button type="button" className="btn clair" disabled={!texte.trim()} onClick={envoyer}>Publier</button>
      </div>
    </section>
  )
}

function Historique({ table: t, id: i }: { table: NomTable; id: number }) {
const { nomMembre } = useD()
const cfg = MODULES[t]
  const [h, setH] = useState<Journal[] | null>(null)
  async function charger() {
    const { data } = await supabase.from('journal').select('*').eq('table_nom', t).eq('ligne_id', i).order('le', { ascending: false }).limit(60)
    setH((data ?? []) as Journal[])
  }
  return (
    <section className="section-fiche">
      <h3><Icone n="historique" t={16} /> Historique</h3>
      {h === null ? <button type="button" className="lien" onClick={charger}>Voir qui a modifié quoi</button>
        : h.length === 0 ? <p className="muted petit">Aucune modification enregistrée.</p>
        : <ul className="journal">{h.map(j => {
            const c = champDe(cfg, j.champ)
            return (
              <li key={j.id}>
                <span className="muted">{quand(j.le)} · {nomMembre(j.par) || 'import'}</span>
                {j.champ === '(création)' ? <span>a créé la fiche</span>
                  : <span><b>{c?.label ?? j.champ}</b> : <s>{affiche(c, j.avant, nomMembre) || 'vide'}</s> → {affiche(c, j.apres, nomMembre) || 'vide'}</span>}
              </li>)
          })}</ul>}
    </section>
  )
}
