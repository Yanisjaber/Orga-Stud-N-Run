import { useD } from '../lib/donnees'
import type { Echeance } from '../lib/calculs'
import { dateISO, heure, initiales } from '../lib/format'
import BadgeJ from './BadgeJ'
import { Avatar, Pastille } from './Pastille'

export default function ListeEcheances({ items, compacte }: { items: Echeance[]; compacte?: boolean }) {
  const { ouvrir, nomMembre } = useD()
  return (
    <ul className={'echeances' + (compacte ? ' compacte' : '')}>
      {items.map(e => {
        const dt = dateISO(e.date)!
        return (
          <li key={e.table + e.id} className={e.fait ? 'faite' : ''} onClick={() => ouvrir(e.table, e.id)} tabIndex={0}
            onKeyDown={k => { if (k.key === 'Enter') ouvrir(e.table, e.id) }}>
            <span className="ech-date"><b>{dt.getDate()}</b><small>{dt.toLocaleDateString('fr-FR', { month: 'short' })}</small></span>
            <span className="ech-corps">
              <span className="ech-titre">{e.titre}</span>
              <span className="ech-meta"><Pastille ton={e.ton} petite>{e.source}</Pastille>{e.heure && <span>{heure(e.heure)}</span>}{e.statut && e.table !== 'agenda' && <span className="muted">{e.statut}</span>}</span>
            </span>
            {e.responsable && !compacte && <Avatar nom={initiales(nomMembre(e.responsable))} titre={nomMembre(e.responsable)} />}
            <BadgeJ date={e.date} fait={e.fait} />
          </li>
        )
      })}
    </ul>
  )
}
