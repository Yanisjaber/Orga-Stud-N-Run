import { useMemo, useState } from 'react'
import { useD } from '../lib/donnees'
import { SOURCES, echeances, type Echeance } from '../lib/calculs'
import { TONS_SOURCE } from '../lib/modules'
import { aujourdhui, dateISO, dateLongue, heure, moisAnnee, versISO } from '../lib/format'
import { EnTete } from '../components/Bloc'
import Icone from '../components/Icone'
import ListeEcheances from '../components/ListeEcheances'

const JOURS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.']

export default function Calendrier() {
  const { d, evt, ouvrir } = useD()
  const [mois, setMois] = useState(() => { const a = aujourdhui(); return new Date(a.getFullYear(), a.getMonth(), 1) })
  const [choisi, setChoisi] = useState(() => versISO(aujourdhui()))
  const [masques, setMasques] = useState<string[]>([])
  const toutes = useMemo(() => echeances(d).filter(e => !masques.includes(e.table)), [d, masques])
  const parJour = useMemo(() => {
    const m = new Map<string, Echeance[]>()
    for (const e of toutes) m.set(e.date, [...(m.get(e.date) ?? []), e])
    return m
  }, [toutes])

  const debut = new Date(mois.getFullYear(), mois.getMonth(), 1 - ((mois.getDay() + 6) % 7))
  const nbSemaines = Math.ceil((((mois.getDay() + 6) % 7) + new Date(mois.getFullYear(), mois.getMonth() + 1, 0).getDate()) / 7)
  const cases = Array.from({ length: nbSemaines * 7 }, (_, i) => new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() + i))
  const auj = versISO(aujourdhui())
  const jourJ = evt?.date_debut ?? null
  const decaler = (n: number) => setMois(new Date(mois.getFullYear(), mois.getMonth() + n, 1))
  const allerA = (iso: string) => { const x = dateISO(iso)!; setMois(new Date(x.getFullYear(), x.getMonth(), 1)); setChoisi(iso) }

  return (
    <div className="page">
      <EnTete titre="Calendrier" sous="Toutes les dates de l'organisation : formalités, tâches, subventions, relances sponsors et rendez-vous."
        actions={<button className="btn" onClick={() => ouvrir('agenda', null, { jour: choisi })}><Icone n="plus" t={16} /> Rendez-vous</button>} />

      <div className="cal-barre">
        <div className="cal-nav">
          <button className="icone-btn" onClick={() => decaler(-1)} aria-label="Mois précédent"><Icone n="gauche" /></button>
          <h2>{moisAnnee(mois)}</h2>
          <button className="icone-btn" onClick={() => decaler(1)} aria-label="Mois suivant"><Icone n="droite" /></button>
          <button className="btn clair petit-btn" onClick={() => allerA(auj)}>Aujourd'hui</button>
          {jourJ && <button className="btn clair petit-btn" onClick={() => allerA(jourJ)}>Jour J</button>}
        </div>
        <div className="legende">
          {SOURCES.map(s => (
            <button key={s.table} className={`t-${TONS_SOURCE[s.table]}${masques.includes(s.table) ? ' off' : ''}`}
              onClick={() => setMasques(m => m.includes(s.table) ? m.filter(x => x !== s.table) : [...m, s.table])}>
              <i className="point" />{s.table === 'agenda' ? 'Rendez-vous' : s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="cal-zone">
        <div className="cal">
          {JOURS.map(j => <div key={j} className="cal-jour-nom">{j}</div>)}
          {cases.map(c => {
            const iso = versISO(c)
            const items = parJour.get(iso) ?? []
            const hors = c.getMonth() !== mois.getMonth()
            return (
              <div key={iso} className={'cal-case' + (hors ? ' hors' : '') + (iso === auj ? ' auj' : '') + (iso === choisi ? ' choisi' : '') + (iso === jourJ ? ' jourj' : '')}
                onClick={() => setChoisi(iso)} onDoubleClick={() => ouvrir('agenda', null, { jour: iso })}>
                <span className="cal-num">{c.getDate()}{iso === jourJ && <em>Jour J</em>}</span>
                <div className="cal-items">
                  {items.slice(0, 3).map(e => (
                    <button key={e.table + e.id} className={`cal-item t-${e.ton}${e.fait ? ' fait' : ''}`} title={e.titre}
                      onClick={ev => { ev.stopPropagation(); ouvrir(e.table, e.id) }}>
                      {e.heure && <b>{heure(e.heure)}</b>}{e.titre}
                    </button>
                  ))}
                  {items.length > 3 && <span className="cal-plus">+{items.length - 3}</span>}
                </div>
                {items.length > 0 && <div className="cal-points">{items.slice(0, 4).map(e => <i key={e.table + e.id} className={`point t-${e.ton}`} />)}</div>}
              </div>
            )
          })}
        </div>

        <aside className="cal-detail">
          <h3>{dateLongue(choisi)}</h3>
          {(parJour.get(choisi) ?? []).length ? <ListeEcheances items={parJour.get(choisi)!} compacte />
            : <p className="muted petit">Rien ce jour-là.</p>}
          <button className="btn clair" onClick={() => ouvrir('agenda', null, { jour: choisi })}><Icone n="plus" t={16} /> Ajouter un rendez-vous</button>
        </aside>
      </div>
    </div>
  )
}
