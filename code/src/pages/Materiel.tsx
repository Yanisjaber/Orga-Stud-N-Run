// Matériel du jour J : quoi, combien, d'où (achat, location, prêt), et où on en est.
import { useD } from '../lib/donnees'
import { somme, euros } from '../lib/format'
import { EnTete, Stat } from '../components/Bloc'
import Module from '../components/Module'

export default function Materiel() {
  const { d } = useD()
  const m = d.materiel
  const n = (s: string) => m.filter(x => x.statut === s).length
  return (
    <div className="page">
      <EnTete titre="Matériel" sous="Tout le matériel du jour J : barrières, signalisation, arche, talkies, ravitaillement… et comment on l'obtient." />
      <div className="stats">
        <Stat label="À trouver" valeur={n('à trouver')} ton="rose" icone="materiel" />
        <Stat label="Réservé" valeur={n('réservé')} ton="ambre" />
        <Stat label="Reçu" valeur={n('reçu')} ton="vert" />
        <Stat label="Coût prévu" valeur={euros(somme(m, x => Number(x.cout) || 0))} detail="à reporter dans le budget" />
      </div>
      <Module table="materiel" vues={['kanban', 'tableau', 'cartes']} groupeInitial="categorie"
        vide="Aucun matériel pour l'instant. Liste ce qu'il faut pour le jour J (barrières, gilets, talkies, tables, arche…) et d'où il viendra." />
    </div>
  )
}
