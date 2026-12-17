import { useState } from 'react'
import { useD } from '../lib/donnees'
import { sponsoring } from '../lib/calculs'
import { euros, pct } from '../lib/format'
import { EnTete, Stat } from '../components/Bloc'
import Module from '../components/Module'
import { Jauge } from '../components/Pastille'

export default function Sponsors() {
  const { d, evt } = useD()
  const [prio, setPrio] = useState('')
  const s = sponsoring(d)
  const obj = Number(evt?.objectif_sponsoring) || 0
  const lignes = prio ? d.sponsors.filter(x => x.priorite === prio) : d.sponsors
  return (
    <div className="page">
      <EnTete titre="Sponsors & partenaires" sous="Démarchage des sponsors, partenaires en nature et médias. Glisse les cartes d'une colonne à l'autre pour changer leur statut." />
      <div className="stats">
        <Stat label="Sponsoring obtenu" valeur={euros(s.obtenu)} ton="vert" detail={obj ? <><Jauge valeur={s.obtenu} total={obj} ton="vert" fine /> {pct(s.obtenu, obj)} % de l'objectif ({euros(obj)})</> : undefined} />
        <Stat label="En nature" valeur={euros(s.nature)} detail="valeur des apports acceptés" />
        <Stat label="En cours" valeur={s.enCours} ton="ambre" detail="contactés ou en discussion" />
        <Stat label="Acceptés" valeur={`${s.acceptes}/${s.total}`} ton="vert" />
      </div>
      <Module table="sponsors" lignes={lignes} vues={['kanban', 'cartes', 'tableau']}
        tri={(a, b) => (a.priorite ?? 'Z').localeCompare(b.priorite ?? 'Z') || a.ordre - b.ordre}
        outils={
          <label className="select-mini"><span>Priorité</span>
            <select value={prio} onChange={e => setPrio(e.target.value)}><option value="">Toutes</option><option>A</option><option>B</option><option>C</option></select>
          </label>} />
    </div>
  )
}
