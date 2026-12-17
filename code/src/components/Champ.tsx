import type { Champ as TChamp, ConfigModule } from '../lib/modules'
import { tonStatut } from '../lib/modules'
import type { Membre } from '../lib/types'
import { dateFr, euros, heure, nombre } from '../lib/format'
import Icone from './Icone'

// Valeur affichée (cartes, tableaux, historique).
export function affiche(c: TChamp | undefined, v: unknown, nomMembre: (id: string) => string): string {
  if (v == null || v === '') return ''
  switch (c?.type) {
    case 'date': return dateFr(String(v))
    case 'heure': return heure(String(v))
    case 'euros': return euros(Number(v), true)
    case 'nombre': return nombre(Number(v))
    case 'bool': return v === true || v === 'true' ? 'oui' : 'non'
    case 'membre': return nomMembre(String(v))
    case 'lien': try { return new URL(String(v)).hostname.replace(/^www\./, '') } catch { return String(v) }
    default: return String(v)
  }
}

type Props = {
  c: TChamp
  cfg: ConfigModule
  v: string
  set: (v: string) => void
  membres: Membre[]
  suggestions?: string[]
}

// Les valeurs du formulaire sont des chaînes ; conversion à l'enregistrement.
export default function Champ({ c, cfg, v, set, membres, suggestions }: Props) {
  const id = 'ch-' + c.cle
  const etiquette = <label htmlFor={id}>{c.label}{c.requis && <i> *</i>}</label>
  let saisie
  if (c.type === 'choix' && c.cle === cfg.champStatut) {
    return (
      <div className="champ plein">
        <span className="lab">{c.label}</span>
        <div className="segments" role="radiogroup">
          {cfg.statuts.map(s => (
            <button type="button" key={s.valeur} role="radio" aria-checked={v === s.valeur}
              className={`seg t-${tonStatut(cfg, s.valeur)}${v === s.valeur ? ' on' : ''}`} onClick={() => set(s.valeur)}>
              {s.valeur}
            </button>
          ))}
        </div>
      </div>
    )
  }
  switch (c.type) {
    case 'long':
      saisie = <textarea id={id} rows={Math.min(12, Math.max(3, v.split('\n').reduce((n, l) => n + Math.ceil((l.length + 1) / 64), 0) + 1))} value={v} onChange={e => set(e.target.value)} />; break
    case 'markdown':
      saisie = <textarea id={id} className="mono" rows={18} value={v} onChange={e => set(e.target.value)} />; break
    case 'date':
      saisie = <input id={id} type="date" value={v} onChange={e => set(e.target.value)} />; break
    case 'heure':
      saisie = <input id={id} type="time" value={v.slice(0, 5)} onChange={e => set(e.target.value)} />; break
    case 'nombre': case 'euros':
      saisie = (
        <div className="avec-unite">
          <input id={id} type="number" inputMode="decimal" step={c.type === 'euros' ? '0.01' : 'any'} value={v} onChange={e => set(e.target.value)} />
          {c.type === 'euros' && <span>€</span>}
        </div>); break
    case 'choix':
      saisie = (
        <select id={id} value={v} onChange={e => set(e.target.value)}>
          {!c.defaut && <option value="">—</option>}
          {c.options?.map(o => <option key={o} value={o}>{o}</option>)}
        </select>); break
    case 'bool':
      saisie = (
        <select id={id} value={v} onChange={e => set(e.target.value)}>
          <option value="">—</option><option value="true">oui</option><option value="false">non</option>
        </select>); break
    case 'membre':
      saisie = (
        <select id={id} value={v} onChange={e => set(e.target.value)}>
          <option value="">Personne</option>
          {membres.map(m => <option key={m.id} value={m.id}>{m.nom || m.email}</option>)}
        </select>); break
    case 'lien':
      saisie = (
        <div className="avec-unite">
          <input id={id} type="url" inputMode="url" placeholder="https://…" value={v} onChange={e => set(e.target.value)} />
          {/^https?:\/\//.test(v) && <a href={v} target="_blank" rel="noopener noreferrer" title="Ouvrir"><Icone n="lien" t={16} /></a>}
        </div>); break
    default:
      saisie = (
        <>
          <input id={id} value={v} onChange={e => set(e.target.value)} list={suggestions?.length ? id + '-l' : undefined} autoComplete="off" />
          {!!suggestions?.length && <datalist id={id + '-l'}>{suggestions.map(s => <option key={s} value={s} />)}</datalist>}
        </>)
  }
  const plein = !c.demi || c.type === 'long' || c.type === 'markdown'
  return (
    <div className={'champ' + (plein ? ' plein' : '')}>
      {etiquette}
      {saisie}
      {c.aide && <small className="aide">{c.aide}</small>}
    </div>
  )
}

export function versChaine(c: TChamp, v: unknown): string {
  if (v == null) return ''
  if (c.type === 'bool') return v ? 'true' : 'false'
  if (c.type === 'heure') return String(v).slice(0, 5)
  return String(v)
}

export function depuisChaine(c: TChamp, s: string): unknown {
  const t = s.trim()
  if (t === '') return null
  if (c.type === 'nombre' || c.type === 'euros') { const n = Number(t.replace(',', '.')); return Number.isFinite(n) ? n : null }
  if (c.type === 'bool') return t === 'true'
  return c.type === 'long' || c.type === 'markdown' ? s.replace(/\s+$/, '') : t
}
