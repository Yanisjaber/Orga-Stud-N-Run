import { useD } from '../lib/donnees'
import { euros, somme } from '../lib/format'
import { EnTete, Stat } from '../components/Bloc'
import Module from '../components/Module'

export default function Subventions() {
  const { d } = useD()
  const s = d.subventions
  return (
    <div className="page">
      <EnTete titre="Subventions" sous="Dossiers de subvention : dates limites, montants demandés et obtenus. Les montants « prévus » alimentent le budget." />
      <div className="stats">
        <Stat label="Prévu au budget" valeur={euros(somme(s.filter(x => x.statut !== 'refusée'), x => x.montant_prevu))} icone="budget" />
        <Stat label="Demandé" valeur={euros(somme(s, x => x.montant_demande))} ton="bleu" detail={`${s.filter(x => ['déposée', 'acceptée', 'refusée'].includes(x.statut)).length} dossier(s) déposé(s)`} />
        <Stat label="Obtenu" valeur={euros(somme(s, x => x.montant_obtenu))} ton="vert" detail={`${s.filter(x => x.statut === 'acceptée').length} acceptée(s)`} />
        <Stat label="À préparer" valeur={s.filter(x => ['à préparer', 'en préparation'].includes(x.statut)).length} ton="ambre" icone="horloge" />
      </div>
      <Module table="subventions" vues={['cartes', 'tableau', 'kanban']} />
    </div>
  )
}
