import { useEffect, useState } from 'react'

export type Page = 'accueil' | 'mails' | 'calendrier' | 'echeances' | 'organisation' | 'formalites' | 'reglement' | 'procedures'
  | 'site' | 'web' | 'benevoles' | 'budget' | 'subventions' | 'sponsors' | 'equipe' | 'evenement' | 'compte'
  | 'contacts' | 'materiel' | 'communication'

const PAGES: Page[] = ['accueil', 'mails', 'calendrier', 'echeances', 'organisation', 'formalites', 'reglement', 'procedures',
  'site', 'web', 'benevoles', 'budget', 'subventions', 'sponsors', 'equipe', 'evenement', 'compte', 'contacts', 'materiel', 'communication']

const lire = (): Page => {
  const p = window.location.hash.match(/^#\/([a-z]+)/)?.[1] as Page | undefined
  return p && PAGES.includes(p) ? p : 'accueil'
}

export function usePage(): Page {
  const [p, setP] = useState(lire)
  useEffect(() => {
    const f = () => { setP(lire()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return p
}

export const aller = (p: Page) => { window.location.hash = '/' + p }
