import { useEffect, useState } from 'react'
import { useD } from '../lib/donnees'
import { Carton, EnTete } from '../components/Bloc'
import Icone from '../components/Icone'
import { useToast } from '../components/Toast'

const CHAMPS: { cle: string; label: string; type?: string; plein?: boolean }[] = [
  { cle: 'nom', label: "Nom de l'événement", plein: true },
  { cle: 'date_debut', label: 'Date', type: 'date' },
  { cle: 'horaires', label: 'Horaires' },
  { cle: 'lieu', label: 'Lieu' },
  { cle: 'ville', label: 'Ville' },
  { cle: 'participants_prevus', label: 'Participants prévus', type: 'number' },
  { cle: 'objectif_sponsoring', label: 'Objectif de sponsoring (€)', type: 'number' },
  { cle: 'reserve_pct', label: 'Réserve pour imprévus (%)', type: 'number' },
  { cle: 'site_web', label: 'Site web', type: 'url' },
  { cle: 'description', label: 'Description', plein: true },
]
const NUM = ['participants_prevus', 'objectif_sponsoring', 'reserve_pct']

export default function Parametres() {
  const { evt, maj, ajout, moi, choisirEvt, evenements } = useD()
  const toast = useToast()
  const init = () => Object.fromEntries(CHAMPS.map(c => [c.cle, evt ? String((evt as Record<string, unknown>)[c.cle] ?? '') : '']))
  const [v, setV] = useState<Record<string, string>>(init)
  useEffect(() => { setV(init()) }, [evt?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function enregistrer() {
    if (!evt) return
    if (!v.nom?.trim()) return toast('Le nom est obligatoire.', true)
    const out: Record<string, unknown> = {}
    for (const c of CHAMPS) {
      const x = (v[c.cle] ?? '').trim()
      out[c.cle] = x === '' ? (c.cle === 'reserve_pct' ? 0 : null) : NUM.includes(c.cle) ? Number(x.replace(',', '.')) : x
    }
    if (await maj('evenements', evt.id, out)) toast('Événement enregistré')
  }
  async function nouvel() {
    const r = await ajout('evenements', { nom: 'Nouvel événement' })
    if (r) { choisirEvt(r.id); toast('Événement créé : complète ses informations') }
  }

  return (
    <div className="page">
      <EnTete titre="Événement" sous="Les informations générales, utilisées partout dans le site (compte à rebours, budget, sponsoring)."
        actions={moi.role === 'admin' && <button className="btn clair" onClick={nouvel}><Icone n="plus" t={16} /> Nouvel événement</button>} />
      <Carton>
        <div className="grille-champs">
          {CHAMPS.map(c => (
            <div key={c.cle} className={'champ' + (c.plein ? ' plein' : '')}>
              <label htmlFor={'e-' + c.cle}>{c.label}</label>
              {c.cle === 'description'
                ? <textarea id={'e-' + c.cle} rows={3} value={v[c.cle]} onChange={e => setV({ ...v, [c.cle]: e.target.value })} />
                : <input id={'e-' + c.cle} type={c.type ?? 'text'} value={v[c.cle]} onChange={e => setV({ ...v, [c.cle]: e.target.value })} />}
            </div>
          ))}
        </div>
        <div className="rangee fin"><button className="btn" onClick={enregistrer}>Enregistrer</button></div>
      </Carton>
      {evenements.length > 1 && <p className="muted petit">Plusieurs événements : choisis celui à afficher en haut du menu.</p>}
    </div>
  )
}
