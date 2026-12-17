import { useD } from '../lib/donnees'
import { avancement, enRetard } from '../lib/calculs'
import { pct } from '../lib/format'
import { EnTete, Stat } from '../components/Bloc'
import Module from '../components/Module'

export default function Formalites() {
  const { d } = useD()
  const a = avancement('demarches', d.demarches)
  const ouvertes = d.demarches.filter(x => !['envoyé', 'fait'].includes(x.statut))
  const prochaine = ouvertes.filter(x => x.echeance && !enRetard(x.echeance)).sort((x, y) => x.echeance.localeCompare(y.echeance))[0]
  return (
    <div className="page">
      <EnTete titre="Démarches & autorisations" sous="Déclarations, autorisations, assurances, secours : tout l'administratif obligatoire." />
      <div className="stats">
        <Stat label="Avancement" valeur={`${pct(a.faits, a.total)} %`} detail={`${a.faits} envoyées ou faites sur ${a.total}`} icone="formalites" ton="bleu" />
        <Stat label="À faire" valeur={d.demarches.filter(x => x.statut === 'à faire').length} ton="rose" />
        <Stat label="En attente de réponse" valeur={d.demarches.filter(x => x.statut === 'envoyé').length} ton="bleu" />
        <Stat label="Prochaine date limite" valeur={prochaine ? new Date(prochaine.echeance).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—'}
          detail={prochaine?.nom} icone="horloge" ton="ambre" />
      </div>
      <Module table="demarches" vues={['cartes', 'tableau', 'kanban']} />
    </div>
  )
}
