import { useState } from 'react'
import { useD } from '../lib/donnees'
import { budget } from '../lib/calculs'
import { euros, pct } from '../lib/format'
import { Carton, EnTete, Stat } from '../components/Bloc'
import Module from '../components/Module'

export default function Budget() {
  const { d, evt } = useD()
  const [sens, setSens] = useState<'dépense' | 'recette'>('dépense')
  const b = budget(d, evt)
  const max = Math.max(1, ...b.parPole.map(p => p.montant))
  return (
    <div className="page">
      <EnTete titre="Budget" sous={`Budget prévisionnel et suivi des dépenses. Réserve pour imprévus : ${b.reservePct} % (modifiable dans Événement).`} />
      <div className="stats">
        <Stat label="Dépenses prévues" valeur={euros(b.depenses)} detail={`dont réserve ${euros(b.reserve)}`} icone="budget" />
        <Stat label="Recettes prévues" valeur={euros(b.recettes)} detail={`dont subventions ${euros(b.subvPrevu)}`} icone="euro" />
        <Stat label="Résultat prévisionnel" valeur={(b.resultat >= 0 ? '+' : '') + euros(b.resultat)} ton={b.resultat >= 0 ? 'vert' : 'rouge'}
          detail={b.resultat >= 0 ? 'excédent' : 'il manque cette somme'} />
        <Stat label="Déjà payé" valeur={euros(b.paye)} detail={`${pct(b.paye, b.depenses)} % des dépenses`} />
        <Stat label="Recettes confirmées" valeur={euros(b.recConfirmees)} detail={`${pct(b.recConfirmees, b.recettes)} % des recettes`} ton="vert" />
        <Stat label="Devis reçus" valeur={`${b.avecDevis}/${b.nbDepenses}`} detail="lignes couvertes par un devis" ton="bleu" />
      </div>

      <Carton titre="Dépenses par pôle">
        <div className="barres">
          {b.parPole.map(p => (
            <div key={p.pole} className="barre">
              <span className="barre-nom">{p.pole}</span>
              <span className="barre-piste"><span style={{ width: (p.montant / max) * 100 + '%' }} /></span>
              <span className="barre-val">{euros(p.montant)} <small>{pct(p.montant, b.sousTotal)} %</small></span>
            </div>
          ))}
        </div>
      </Carton>

      <div className="onglets">
        <button className={sens === 'dépense' ? 'on' : ''} onClick={() => setSens('dépense')}>Dépenses <b>{d.budget.filter(l => l.sens === 'dépense').length}</b></button>
        <button className={sens === 'recette' ? 'on' : ''} onClick={() => setSens('recette')}>Recettes <b>{d.budget.filter(l => l.sens === 'recette').length}</b></button>
      </div>
      {sens === 'recette' && (
        <p className="note">Les subventions ({euros(b.subvPrevu)} prévus, {euros(b.subvObtenu)} obtenus) sont suivies dans <a href="#/subventions">Subventions</a> et s'ajoutent automatiquement aux recettes.</p>
      )}
      <Module key={sens} table="budget" lignes={d.budget.filter(l => l.sens === sens)} vues={['tableau', 'cartes']} defauts={{ sens }}
        groupeInitial="pole" attenue={l => l.necessite === 'en option'} tri={(a, c) => a.ordre - c.ordre || a.id - c.id} />
    </div>
  )
}
