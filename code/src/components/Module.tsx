// Liste générique d'un module : recherche, filtres par statut, regroupement, vues cartes / tableau / kanban.
import { useMemo, useState, type ReactNode } from 'react'
import { useD } from '../lib/donnees'
import { MODULES, champDe, tonStatut, type NomTable } from '../lib/modules'
import type { Ligne } from '../lib/types'
import { cle, dateISO, euros, initiales, moisAnnee, somme } from '../lib/format'
import { affiche } from './Champ'
import BadgeJ from './BadgeJ'
import Icone from './Icone'
import { Avatar, ChoixStatut, Pastille } from './Pastille'

export type Vue = 'cartes' | 'tableau' | 'kanban'

type Props = {
  table: NomTable
  lignes?: Ligne[]
  vues?: Vue[]
  defauts?: Record<string, unknown>
  tri?: (a: Ligne, b: Ligne) => number
  outils?: ReactNode
  vide?: ReactNode
  groupeInitial?: string
  carteExtra?: (l: Ligne) => ReactNode
  attenue?: (l: Ligne) => boolean
  titre?: string
}

const lireLS = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const ecrireLS = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* rien */ } }

export default function Module({ table, lignes, vues = ['cartes', 'tableau'], defauts, tri, outils, vide, groupeInitial, carteExtra, attenue, titre }: Props) {
  const { d, ouvrir, maj, commentaires, nomMembre } = useD()
  const cfg = MODULES[table]
  const source = lignes ?? d[table]
  const [statut, setStatut] = useState('')
  const [q, setQ] = useState('')
  const [vue, setVueEtat] = useState<Vue>(() => {
    const v = lireLS('vue-' + table) as Vue | null
    return v && vues.includes(v) ? v : vues[0]!
  })
  const setVue = (v: Vue) => { setVueEtat(v); ecrireLS('vue-' + table, v) }
  const [groupe, setGroupe] = useState(groupeInitial ?? '')

  const nbCom = useMemo(() => {
    const m = new Map<number, number>()
    for (const c of commentaires) if (c.table_nom === table) m.set(c.ligne_id, (m.get(c.ligne_id) ?? 0) + 1)
    return m
  }, [commentaires, table])

  const triees = useMemo(() => {
    const fait = (l: Ligne) => (cfg.faits.includes(l[cfg.champStatut ?? '']) ? 1 : 0)
    const parDate = (a: Ligne, b: Ligne) => {
      if (!cfg.dateCle) return 0
      const x = a[cfg.dateCle] as string | null, y = b[cfg.dateCle] as string | null
      return x && y ? x.localeCompare(y) : x ? -1 : y ? 1 : 0
    }
    return [...source].sort((a, b) => tri ? tri(a, b) : (fait(a) - fait(b)) || parDate(a, b) || (a.ordre - b.ordre) || (a.id - b.id))
  }, [source, tri, cfg])

  const cherchees = useMemo(() => {
    const k = cle(q.trim())
    if (!k) return triees
    return triees.filter(l => cfg.champs.some(c => cle(affiche(c, l[c.cle], nomMembre)).includes(k)))
  }, [triees, q, cfg, nomMembre])

  const visibles = statut ? cherchees.filter(l => l[cfg.champStatut!] === statut) : cherchees

  const groupes = useMemo(() => {
    if (!groupe || vue === 'kanban') return [{ nom: '', lignes: visibles }]
    const g = cfg.groupes?.find(x => x.cle === groupe)
    const c = champDe(cfg, groupe)
    const m = new Map<string, Ligne[]>()
    const cles: Record<string, string> = {}
    for (const l of visibles) {
      let nom: string, k: string
      if (g?.mois) {
        const dt = dateISO(l[groupe])
        nom = dt ? moisAnnee(dt) : 'Sans date'
        k = dt ? `${dt.getFullYear()}-${String(dt.getMonth()).padStart(2, '0')}` : '9999'
      } else {
        nom = affiche(c, l[groupe], nomMembre) || 'Non renseigné'
        k = nom === 'Non renseigné' ? '￿' : nom
      }
      cles[nom] = k
      m.set(nom, [...(m.get(nom) ?? []), l])
    }
    const ordre = [...m.keys()]
    if (g?.mois) ordre.sort((a, b) => cles[a]!.localeCompare(cles[b]!))
    else if (groupe !== 'pole' || table !== 'budget') ordre.sort((a, b) => cles[a]!.localeCompare(cles[b]!, 'fr'))
    return ordre.map(nom => ({ nom, lignes: m.get(nom)! }))
  }, [visibles, groupe, vue, cfg, nomMembre, table])

  const changerStatut = (l: Ligne, v: string) => maj(table, l.id, { [cfg.champStatut!]: v })
  const nouveau = () => ouvrir(table, null, { ...defauts, ...(statut && cfg.champStatut ? { [cfg.champStatut]: statut } : {}) })

  return (
    <section className="module">
      <div className="barre-outils">
        {titre && <h2 className="titre-module">{titre}</h2>}
        <div className="recherche">
          <Icone n="recherche" t={16} />
          <input type="search" placeholder="Rechercher…" value={q} onChange={e => setQ(e.target.value)} aria-label="Rechercher" />
        </div>
        {outils}
        {cfg.groupes && vue !== 'kanban' && (
          <label className="select-mini">
            <span>Grouper</span>
            <select value={groupe} onChange={e => setGroupe(e.target.value)}>
              <option value="">Aucun</option>
              {cfg.groupes.map(g => <option key={g.cle} value={g.cle}>{g.label}</option>)}
            </select>
          </label>
        )}
        {vues.length > 1 && (
          <div className="bascule" role="tablist" aria-label="Affichage">
            {vues.map(v => (
              <button key={v} role="tab" aria-selected={vue === v} className={vue === v ? 'on' : ''} onClick={() => setVue(v)} title={v}>
                <Icone n={v} t={16} /><span>{v === 'cartes' ? 'Cartes' : v === 'tableau' ? 'Tableau' : 'Colonnes'}</span>
              </button>
            ))}
          </div>
        )}
        <button className="btn" onClick={nouveau}><Icone n="plus" t={16} /> <span>{cfg.nouveau}</span></button>
      </div>

      {cfg.champStatut && cfg.statuts.length > 0 && vue !== 'kanban' && (
        <div className="filtres" role="tablist">
          <button className={!statut ? 'on' : ''} onClick={() => setStatut('')}>Tout <b>{cherchees.length}</b></button>
          {cfg.statuts.map(s => {
            const n = cherchees.filter(l => l[cfg.champStatut!] === s.valeur).length
            return (
              <button key={s.valeur} className={`t-${s.ton}${statut === s.valeur ? ' on' : ''}`} onClick={() => setStatut(statut === s.valeur ? '' : s.valeur)}>
                <i className="point" />{s.valeur} <b>{n}</b>
              </button>)
          })}
        </div>
      )}

      {visibles.length === 0 ? (
        <div className="vide">{q || statut ? 'Aucun résultat.' : vide ?? `Rien pour l'instant.`}
          {!q && !statut && <div><button className="btn clair" onClick={nouveau}><Icone n="plus" t={16} /> {cfg.nouveau}</button></div>}
        </div>
      ) : vue === 'kanban' ? (
        <Kanban table={table} lignes={visibles} nbCom={nbCom} onStatut={changerStatut} />
      ) : vue === 'tableau' ? (
        <Tableau table={table} groupes={groupes} onStatut={changerStatut} attenue={attenue} />
      ) : (
        groupes.map(g => (
          <div key={g.nom || 'tout'} className="groupe">
            {g.nom && <h3 className="titre-groupe">{g.nom} <span>{g.lignes.length}</span></h3>}
            <div className="cartes">
              {g.lignes.map(l => <Carte key={l.id} table={table} l={l} nbCom={nbCom.get(l.id) ?? 0} onStatut={changerStatut} extra={carteExtra?.(l)} attenue={attenue?.(l)} />)}
            </div>
          </div>
        ))
      )}
    </section>
  )
}

function Carte({ table, l, nbCom, onStatut, extra, attenue, compacte }: {
  table: NomTable; l: Ligne; nbCom: number; onStatut: (l: Ligne, v: string) => void; extra?: ReactNode; attenue?: boolean; compacte?: boolean
}) {
  const { ouvrir, nomMembre } = useD()
  const cfg = MODULES[table]
  const st = cfg.champStatut ? (l[cfg.champStatut] as string) : null
  const fait = st ? cfg.faits.includes(st) : false
  const sous = cfg.sousTitre?.(l)
  const meta = (cfg.carte ?? []).filter(k => k !== cfg.dateCle && k !== 'responsable' && l[k] != null && l[k] !== '' && !(k === 'priorite' && l[k] === 'normale'))
  return (
    <article className={'carte' + (fait ? ' faite' : '') + (attenue ? ' attenuee' : '') + (compacte ? ' compacte' : '')}
      draggable={compacte} onDragStart={e => e.dataTransfer.setData('text/plain', String(l.id))}
      onClick={() => ouvrir(table, l.id)} tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') ouvrir(table, l.id) }}>
      <div className="carte-haut">
        <div className="carte-titres">
          <h3>{l[cfg.champTitre] || 'Sans titre'}</h3>
          {sous && <p>{sous}</p>}
        </div>
        {st && !compacte && <ChoixStatut valeur={st} options={cfg.statuts} ton={tonStatut(cfg, st)} onChange={v => onStatut(l, v)} />}
      </div>
      {(meta.length > 0 || (cfg.dateCle && l[cfg.dateCle])) && (
        <div className="carte-meta">
          {cfg.dateCle && l[cfg.dateCle] && <span className="meta-date"><Icone n="horloge" t={14} />{affiche(champDe(cfg, cfg.dateCle), l[cfg.dateCle], nomMembre)} <BadgeJ date={l[cfg.dateCle]} fait={fait} /></span>}
          {meta.map(k => {
            const c = champDe(cfg, k)
            return <span key={k}><em>{c?.label}</em> {affiche(c, l[k], nomMembre)}</span>
          })}
        </div>
      )}
      {extra}
      {(nbCom > 0 || l.responsable) && (
        <div className="carte-pied">
          {nbCom > 0 && <span className="muted petit"><Icone n="bulle" t={14} /> {nbCom}</span>}
          <span className="espace" />
          {l.responsable && <Avatar nom={initiales(nomMembre(l.responsable))} titre={nomMembre(l.responsable)} />}
        </div>
      )}
    </article>
  )
}

function Tableau({ table, groupes, onStatut, attenue }: {
  table: NomTable; groupes: { nom: string; lignes: Ligne[] }[]; onStatut: (l: Ligne, v: string) => void; attenue?: (l: Ligne) => boolean
}) {
  const { ouvrir, nomMembre } = useD()
  const cfg = MODULES[table]
  const cols = cfg.colonnes ?? [cfg.champTitre, ...(cfg.champStatut ? [cfg.champStatut] : [])]
  const sommables = cols.filter(k => champDe(cfg, k)?.type === 'euros' && !k.startsWith('prix'))
  const total = (ls: Ligne[], k: string) => euros(somme(ls.filter(l => !attenue?.(l)), l => l[k]))
  const toutes = groupes.flatMap(g => g.lignes)
  return (
    <div className="table-wrap">
      <table className="tab">
        <thead><tr>{cols.map(k => <th key={k} className={champDe(cfg, k)?.type === 'euros' || champDe(cfg, k)?.type === 'nombre' ? 'num' : ''}>{champDe(cfg, k)?.label ?? k}</th>)}</tr></thead>
        {groupes.map(g => (
          <tbody key={g.nom || 'tout'}>
            {g.nom && (
              <tr className="ligne-groupe">
                {cols.map((k, i) => <td key={k} className={sommables.includes(k) ? 'num' : ''}>{i === 0 ? <>{g.nom} <span className="muted">· {g.lignes.length}</span></> : sommables.includes(k) ? total(g.lignes, k) : ''}</td>)}
              </tr>
            )}
            {g.lignes.map(l => (
              <tr key={l.id} onClick={() => ouvrir(table, l.id)} className={attenue?.(l) ? 'attenuee' : ''}>
                {cols.map(k => {
                  const c = champDe(cfg, k)
                  if (k === cfg.champStatut) return <td key={k}><ChoixStatut valeur={l[k]} options={cfg.statuts} ton={tonStatut(cfg, l[k])} onChange={v => onStatut(l, v)} /></td>
                  if (k === cfg.champTitre) return <td key={k} className="col-titre"><b>{l[k]}</b>{attenue?.(l) && <Pastille ton="gris" petite>option</Pastille>}</td>
                  const val = affiche(c, l[k], nomMembre)
                  return <td key={k} className={c?.type === 'euros' || c?.type === 'nombre' ? 'num' : ''}>
                    {k === cfg.dateCle && l[k] ? <span className="nowrap">{val} <BadgeJ date={l[k]} fait={cfg.faits.includes(l[cfg.champStatut ?? ''])} /></span> : val}
                  </td>
                })}
              </tr>
            ))}
          </tbody>
        ))}
        {sommables.length > 0 && (
          <tfoot><tr>{cols.map((k, i) => <td key={k} className={sommables.includes(k) ? 'num' : ''}>{i === 0 ? 'Total' : sommables.includes(k) ? total(toutes, k) : ''}</td>)}</tr></tfoot>
        )}
      </table>
    </div>
  )
}

function Kanban({ table, lignes, nbCom, onStatut }: { table: NomTable; lignes: Ligne[]; nbCom: Map<number, number>; onStatut: (l: Ligne, v: string) => void }) {
  const cfg = MODULES[table]
  const [survol, setSurvol] = useState('')
  const aMontant = cfg.champs.some(c => c.cle === 'montant')
  return (
    <div className="kanban">
      {cfg.statuts.map(s => {
        const col = lignes.filter(l => l[cfg.champStatut!] === s.valeur)
        return (
          <div key={s.valeur} className={'colonne' + (survol === s.valeur ? ' survol' : '')}
            onDragOver={e => { e.preventDefault(); setSurvol(s.valeur) }} onDragLeave={() => setSurvol('')}
            onDrop={e => {
              e.preventDefault(); setSurvol('')
              const l = lignes.find(x => x.id === Number(e.dataTransfer.getData('text/plain')))
              if (l && l[cfg.champStatut!] !== s.valeur) onStatut(l, s.valeur)
            }}>
            <div className="colonne-tete">
              <Pastille ton={s.ton}>{s.valeur}</Pastille><b>{col.length}</b>
              {aMontant && somme(col, l => l.montant) > 0 && <span className="muted petit">{euros(somme(col, l => l.montant))}</span>}
            </div>
            <div className="colonne-corps">
              {col.map(l => <Carte key={l.id} table={table} l={l} nbCom={nbCom.get(l.id) ?? 0} onStatut={onStatut} compacte />)}
            </div>
          </div>
        )
      })}
    </div>
  )
}
