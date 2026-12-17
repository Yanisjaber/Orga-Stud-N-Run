import { lienSur } from '../lib/lien'
import { useD } from '../lib/donnees'
import { avancement } from '../lib/calculs'
import { dateLongue, heure } from '../lib/format'
import { Carton, EnTete, Stat } from '../components/Bloc'
import Icone from '../components/Icone'
import Module from '../components/Module'

export default function Site() {
  const { d, evt, ouvrir } = useD()
  const a = avancement('implantation', d.implantation)
  const programme = d.agenda.filter(x => x.type === 'jour J').sort((x, y) => (x.jour + (x.heure_debut ?? '')).localeCompare(y.jour + (y.heure_debut ?? '')))
  const cats = [...new Set(d.liens.map(l => l.categorie || 'Divers'))]
  return (
    <div className="page">
      <EnTete titre="Lieu & programme" sous="Le lieu, le programme du jour J, l'implantation du village et les liens utiles."
        actions={<a className="btn clair" href="#/evenement"><Icone n="crayon" t={16} /> Modifier le lieu</a>} />
      <div className="stats">
        <Stat label="Lieu" valeur={evt?.lieu || '—'} detail={evt?.ville} icone="site" />
        <Stat label="Date" valeur={evt?.date_debut ? new Date(evt.date_debut).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'} detail={evt?.horaires} icone="calendrier" />
        <Stat label="Implantation" valeur={`${a.faits}/${a.total}`} detail="éléments confirmés" icone="check" ton="vert" />
        <Stat label="Participants prévus" valeur={evt?.participants_prevus?.toLocaleString('fr-FR') ?? '—'} icone="benevoles" />
      </div>

      <div className="deux-col">
        <Carton titre="Programme" actions={<button className="lien" onClick={() => ouvrir('agenda', null, { type: 'jour J', jour: evt?.date_debut })}>+ Ajouter</button>}>
          {programme.length === 0 ? <p className="vide petit">Aucun horaire.</p> : (
            <ol className="programme">
              {programme.map(p => (
                <li key={p.id} onClick={() => ouvrir('agenda', p.id)}>
                  <span className="prog-heure">{p.heure_debut ? heure(p.heure_debut) : '—'}</span>
                  <span><b>{p.titre}</b>{p.lieu && <small>{p.lieu}</small>}{p.jour !== evt?.date_debut && <small>{dateLongue(p.jour)}</small>}</span>
                </li>
              ))}
            </ol>
          )}
        </Carton>
        <Carton titre="Liens utiles" actions={<button className="lien" onClick={() => ouvrir('liens', null)}>+ Ajouter</button>}>
          {evt?.site_web && <a className="lien-carte principal" href={evt.site_web} target="_blank" rel="noopener noreferrer"><Icone n="lien" t={16} /> Site web de l'événement</a>}
          {cats.map(c => (
            <div key={c} className="liens-groupe">
              <span className="surtitre">{c}</span>
              {d.liens.filter(l => (l.categorie || 'Divers') === c).map(l => (
                <div key={l.id} className="lien-carte">
                  <a href={lienSur(l.url)} target="_blank" rel="noopener noreferrer"><Icone n="lien" t={16} /> {l.titre}</a>
                  <button className="icone-btn petit" onClick={() => ouvrir('liens', l.id)} aria-label="Modifier"><Icone n="crayon" t={14} /></button>
                </div>
              ))}
            </div>
          ))}
          {d.liens.length === 0 && !evt?.site_web && <p className="vide petit">Aucun lien.</p>}
        </Carton>
      </div>

      <Module table="implantation" titre="Implantation du village" vues={['tableau', 'cartes', 'kanban']} groupeInitial="zone"
        carteExtra={l => l.code ? <span className="repere">{l.code}</span> : null} />
    </div>
  )
}
