import type { ReactNode } from 'react'
import type { Ton } from '../lib/types'

export function Pastille({ ton, children, petite }: { ton: Ton; children: ReactNode; petite?: boolean }) {
  return <span className={`pastille t-${ton}${petite ? ' petite' : ''}`}>{children}</span>
}

// Sélecteur de statut coloré (change le statut sans ouvrir la fiche).
export function ChoixStatut({ valeur, options, ton, onChange }: {
  valeur: string; options: { valeur: string }[]; ton: Ton; onChange: (v: string) => void
}) {
  return (
    <span className={`pastille choix t-${ton}`} onClick={e => e.stopPropagation()}>
      <select value={valeur} onChange={e => onChange(e.target.value)} aria-label="Statut">
        {options.map(o => <option key={o.valeur} value={o.valeur}>{o.valeur}</option>)}
      </select>
      {valeur}
    </span>
  )
}

export function Avatar({ nom, titre }: { nom: string; titre?: string }) {
  return <span className="avatar" title={titre}>{nom}</span>
}

export function Jauge({ valeur, total, ton = 'rose', fine }: { valeur: number; total: number; ton?: Ton; fine?: boolean }) {
  const p = total > 0 ? Math.min(100, Math.max(0, (valeur / total) * 100)) : 0
  return <span className={`jauge t-${ton}${fine ? ' fine' : ''}`}><span style={{ width: p + '%' }} /></span>
}
