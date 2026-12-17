import { useMemo, useState } from 'react'
import { useD } from '../lib/donnees'
import { SOURCES, echeances, type Echeance } from '../lib/calculs'
import { TONS_SOURCE } from '../lib/modules'
import { dateISO, joursAvant, moisAnnee } from '../lib/format'
import { EnTete, Stat } from '../components/Bloc'
import ListeEcheances from '../components/ListeEcheances'

export default function Echeances() {
  const { d, moi } = useD()
  const [faites, setFaites] = useState(false)
  const [miennes, setMiennes] = useState(false)
  const [masques, setMasques] = useState<string[]>([])
  const toutes = useMemo(() => echeances(d), [d])
  const liste = toutes.filter(e => (faites || !e.fait) && !masques.includes(e.table) && (!miennes || e.responsable === moi.id))
  const j = (e: Echeance) => joursAvant(e.date) ?? 0
  const retard = liste.filter(e => !e.fait && j(e) < 0)
  const semaine = liste.filter(e => (e.fait || j(e) >= 0) && j(e) <= 7)
  const plusTard = liste.filter(e => (e.fait || j(e) >= 0) && j(e) > 7)
  const parMois = new Map<string, Echeance[]>()
  for (const e of plusTard) { const k = moisAnnee(dateISO(e.date)!); parMois.set(k, [...(parMois.get(k) ?? []), e]) }
  const ouvertes = toutes.filter(e => !e.fait)

  return (
    <div className="page">
      <EnTete titre="Échéances" sous="Ce qui doit être fait, et pour quand. Clique sur une ligne pour l'ouvrir." />
      <div className="stats">
        <Stat label="En retard" valeur={ouvertes.filter(e => j(e) < 0).length} ton={ouvertes.some(e => j(e) < 0) ? 'rouge' : undefined} icone="alerte" />
        <Stat label="Sous 7 jours" valeur={ouvertes.filter(e => j(e) >= 0 && j(e) <= 7).length} ton="ambre" icone="horloge" />
        <Stat label="Sous 30 jours" valeur={ouvertes.filter(e => j(e) >= 0 && j(e) <= 30).length} icone="calendrier" />
        <Stat label="À venir en tout" valeur={ouvertes.filter(e => j(e) >= 0).length} icone="echeances" />
      </div>
      <div className="filtres">
        {SOURCES.map(s => (
          <button key={s.table} className={`t-${TONS_SOURCE[s.table]}${masques.includes(s.table) ? '' : ' on'}`}
            onClick={() => setMasques(m => m.includes(s.table) ? m.filter(x => x !== s.table) : [...m, s.table])}>
            <i className="point" />{s.table === 'agenda' ? 'Rendez-vous' : s.label}
          </button>
        ))}
        <span className="espace" />
        <label className="interrupteur"><input type="checkbox" checked={miennes} onChange={e => setMiennes(e.target.checked)} /> Seulement les miennes</label>
        <label className="interrupteur"><input type="checkbox" checked={faites} onChange={e => setFaites(e.target.checked)} /> Afficher les terminées</label>
      </div>

      {retard.length > 0 && <section className="bloc-ech retard"><h2>En retard <span>{retard.length}</span></h2><ListeEcheances items={retard} /></section>}
      {semaine.length > 0 && <section className="bloc-ech"><h2>Cette semaine <span>{semaine.length}</span></h2><ListeEcheances items={semaine} /></section>}
      {[...parMois.entries()].map(([m, items]) => (
        <section key={m} className="bloc-ech"><h2>{m} <span>{items.length}</span></h2><ListeEcheances items={items} /></section>
      ))}
      {liste.length === 0 && <p className="vide">Aucune échéance.</p>}
    </div>
  )
}
