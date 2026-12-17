import { useState } from 'react'
import { useD } from '../lib/donnees'
import { avancement, enRetard } from '../lib/calculs'
import { pct } from '../lib/format'
import { Carton, EnTete, Stat } from '../components/Bloc'
import Module from '../components/Module'
import { Jauge } from '../components/Pastille'

export default function Organisation() {
  const { d, moi } = useD()
  const [miennes, setMiennes] = useState(false)
  const a = avancement('taches', d.taches)
  const ouvertes = d.taches.filter(t => t.statut !== 'fait')
  const poles = [...new Set(d.taches.map(t => t.pole || 'Sans pôle'))].map(p => {
    const l = d.taches.filter(t => (t.pole || 'Sans pôle') === p)
    return { p, faits: l.filter(t => t.statut === 'fait').length, total: l.length }
  }).sort((x, y) => y.total - x.total)
  const lignes = miennes ? d.taches.filter(t => t.responsable === moi.id) : d.taches

  return (
    <div className="page">
      <EnTete titre="Tâches" sous="Le rétroplanning : toutes les étapes jusqu'au jour J, par pôle et par responsable." />
      <div className="stats">
        <Stat label="Avancement" valeur={`${pct(a.faits, a.total)} %`} detail={`${a.faits} tâches terminées sur ${a.total}`} icone="organisation" ton="violet" />
        <Stat label="En cours" valeur={d.taches.filter(t => t.statut === 'en cours').length} icone="horloge" ton="ambre" />
        <Stat label="En retard" valeur={ouvertes.filter(t => enRetard(t.echeance)).length} icone="alerte" ton={ouvertes.some(t => enRetard(t.echeance)) ? 'rouge' : undefined} />
        <Stat label="Sans responsable" valeur={ouvertes.filter(t => !t.responsable).length} icone="benevoles" />
      </div>
      <Carton titre="Par pôle" className="poles">
        <div className="grille-poles">
          {poles.map(x => (
            <div key={x.p} className="pole">
              <span>{x.p}</span><b>{x.faits}/{x.total}</b>
              <Jauge valeur={x.faits} total={x.total} ton="violet" fine />
            </div>
          ))}
        </div>
      </Carton>
      <Module table="taches" lignes={lignes} vues={['cartes', 'tableau', 'kanban']} groupeInitial="echeance"
        outils={<label className="interrupteur"><input type="checkbox" checked={miennes} onChange={e => setMiennes(e.target.checked)} /> Mes tâches</label>} />
    </div>
  )
}
