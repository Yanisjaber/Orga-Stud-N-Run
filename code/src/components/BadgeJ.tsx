import { joursAvant } from '../lib/format'

// Compte à rebours vers une date : rouge si dépassée ou proche, ambre sous 30 jours.
export default function BadgeJ({ date, fait = false }: { date: string | null | undefined; fait?: boolean }) {
  const j = joursAvant(date ?? null)
  if (j == null) return null
  if (fait) return <span className="badge b-ok">{j < 0 ? 'passé' : `J-${j}`}</span>
  const c = j < 0 ? 'b-retard' : j <= 14 ? 'b-urgent' : j <= 45 ? 'b-proche' : 'b-ok'
  const t = j < 0 ? `en retard de ${-j} j` : j === 0 ? "aujourd'hui" : j === 1 ? 'demain' : `J-${j}`
  return <span className={'badge ' + c}>{t}</span>
}
