// Annuaire des contacts extérieurs : mairie, préfecture, secours, prestataires, écoles, partenaires…
import { useD } from '../lib/donnees'
import { EnTete, Stat } from '../components/Bloc'
import Module from '../components/Module'

export default function Contacts() {
  const { d } = useD()
  const parCat = (c: string) => d.contacts.filter(x => x.categorie === c).length
  return (
    <div className="page">
      <EnTete titre="Contacts" sous="L'annuaire des interlocuteurs extérieurs : mairie, préfecture, secours, prestataires, écoles, partenaires, médias." />
      <div className="stats">
        <Stat label="Contacts" valeur={d.contacts.length} icone="contacts" />
        <Stat label="Ville & État" valeur={parCat('Ville / mairie') + parCat('Préfecture / État')} ton="bleu" />
        <Stat label="Prestataires" valeur={parCat('Prestataire')} ton="violet" />
        <Stat label="Écoles & BDE" valeur={parCat('École / BDE')} ton="rose" />
      </div>
      <Module table="contacts" vues={['tableau', 'cartes']} groupeInitial="categorie"
        vide="Aucun contact pour l'instant. Ajoute les personnes à qui l'asso parle : correspondants de la mairie, Croix-Rouge, chronométreur, BDE…" />
    </div>
  )
}
