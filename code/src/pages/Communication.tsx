// Plan de communication : les publications prévues, par canal et par date.
import { useD } from '../lib/donnees'
import { EnTete, Stat } from '../components/Bloc'
import Module from '../components/Module'

export default function Communication() {
  const { d } = useD()
  const c = d.communication
  const n = (s: string) => c.filter(x => x.statut === s).length
  const aVenir = c.filter(x => x.statut !== 'publié' && x.date_pub).sort((a, b) => String(a.date_pub).localeCompare(String(b.date_pub)))[0]
  return (
    <div className="page">
      <EnTete titre="Plan de com" sous="Ce qu'on publie, où et quand : réseaux sociaux, site, affiches, presse, mails aux écoles." />
      <div className="stats">
        <Stat label="Idées" valeur={n('idée')} icone="communication" />
        <Stat label="En préparation" valeur={n('en préparation')} ton="ambre" />
        <Stat label="Programmées" valeur={n('programmé')} ton="bleu" />
        <Stat label="Prochaine" valeur={aVenir ? new Date(String(aVenir.date_pub)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '—'}
          detail={aVenir ? String(aVenir.titre) : undefined} ton="vert" />
      </div>
      <Module table="communication" vues={['kanban', 'tableau', 'cartes']}
        vide="Aucune publication prévue. Note les idées de posts et les annonces clés (date, ouverture des inscriptions, partenaires, parcours…)." />
    </div>
  )
}
