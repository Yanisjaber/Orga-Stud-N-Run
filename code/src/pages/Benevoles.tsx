import { useD } from '../lib/donnees'
import { benevolesParRole } from '../lib/calculs'
import { somme } from '../lib/format'
import { Carton, EnTete, Stat } from '../components/Bloc'
import Module from '../components/Module'
import { Jauge } from '../components/Pastille'

export default function Benevoles() {
  const { d, ouvrir } = useD()
  const roles = benevolesParRole(d)
  const besoin = somme(roles, r => r.besoin)
  const actifs = d.benevoles.filter(b => b.statut !== 'désisté')
  const confirmes = actifs.filter(b => b.statut === 'confirmé').length
  return (
    <div className="page">
      <EnTete titre="Bénévoles" sous="Les besoins par rôle et la liste des bénévoles et signaleurs." />
      <div className="stats">
        <Stat label="Besoin total" valeur={besoin} icone="benevoles" />
        <Stat label="Inscrits" valeur={actifs.length} ton="bleu" detail={`manque ${Math.max(0, besoin - actifs.length)}`} />
        <Stat label="Confirmés" valeur={confirmes} ton="vert" />
        <Stat label="Mineurs / non renseigné" valeur={actifs.filter(b => b.majeur !== true).length} detail="les signaleurs doivent être majeurs" />
      </div>
      <Carton titre="Besoins par rôle" actions={<button className="lien" onClick={() => ouvrir('besoins_benevoles', null)}>+ Rôle</button>}>
        <div className="besoins">
          {roles.map(r => (
            <button key={r.id} className="besoin" onClick={() => ouvrir('besoins_benevoles', r.id)}>
              <span className="besoin-tete"><b>{r.role}</b><span>{r.inscrits}/{r.besoin}</span></span>
              <Jauge valeur={r.inscrits} total={r.besoin} ton={r.inscrits >= r.besoin ? 'vert' : 'rose'} />
              <small>{r.confirmes} confirmé(s) · manque {Math.max(0, r.besoin - r.inscrits)}</small>
            </button>
          ))}
        </div>
      </Carton>
      <Module table="benevoles" titre="Liste des bénévoles" vues={['tableau', 'cartes']}
        vide="Aucun bénévole inscrit pour l'instant. Ajoute-les ici au fur et à mesure (le rôle doit correspondre à un des besoins)." />
    </div>
  )
}
