import type { ReactNode } from 'react'
import type { Ton } from '../lib/types'
import Icone from './Icone'

export function EnTete({ titre, sous, actions }: { titre: string; sous?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="entete-page">
      <div><h1>{titre}</h1>{sous && <p>{sous}</p>}</div>
      {actions && <div className="actions-page">{actions}</div>}
    </div>
  )
}

export function Stat({ label, valeur, detail, ton, icone, href }: {
  label: string; valeur: ReactNode; detail?: ReactNode; ton?: Ton; icone?: string; href?: string
}) {
  const corps = (
    <>
      <span className="stat-label">{icone && <Icone n={icone} t={16} />}{label}</span>
      <span className={'stat-valeur' + (ton ? ' c-' + ton : '')}>{valeur}</span>
      {detail && <span className="stat-detail">{detail}</span>}
    </>
  )
  return href ? <a className="stat" href={href}>{corps}</a> : <div className="stat">{corps}</div>
}

export function Carton({ titre, actions, children, className }: { titre?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={'carton ' + (className ?? '')}>
      {(titre || actions) && <div className="carton-tete">{titre && <h2>{titre}</h2>}{actions}</div>}
      {children}
    </section>
  )
}
