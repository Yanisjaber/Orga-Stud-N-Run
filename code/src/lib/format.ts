const auJour = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

export const aujourdhui = () => auJour(new Date())

// « 2027-02-12 » → Date locale (sans décalage de fuseau)
export function dateISO(s: string | null | undefined): Date | null {
  if (!s) return null
  const [a, m, j] = s.slice(0, 10).split('-').map(Number)
  return a && m && j ? new Date(a, m - 1, j) : null
}

export const versISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function joursAvant(d: Date | string | null): number | null {
  const x = typeof d === 'string' ? dateISO(d) : d
  return x ? Math.round((auJour(x).getTime() - aujourdhui().getTime()) / 864e5) : null
}

export const dateFr = (s: string | null | undefined) => dateISO(s)?.toLocaleDateString('fr-FR') ?? ''
export const dateLongue = (s: string | null | undefined) =>
  dateISO(s)?.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) ?? ''
export const dateCourte = (s: string | null | undefined) =>
  dateISO(s)?.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) ?? ''
export const moisAnnee = (d: Date) => {
  const t = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}
export const heure = (h: string | null | undefined) => (h ? h.slice(0, 5).replace(':', 'h') : '')

export function quand(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) +
    ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

export function ilya(iso: string): string {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return "à l'instant"
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`
  if (s < 7 * 86400) return `il y a ${Math.floor(s / 86400)} j`
  return 'le ' + new Date(iso).toLocaleDateString('fr-FR')
}

const fmtE = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const fmtE2 = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 })
export const euros = (n: number | null | undefined, precis = false) =>
  n == null ? '' : (precis && !Number.isInteger(n) ? fmtE2 : fmtE).format(n)
export const nombre = (n: number | null | undefined) => (n == null ? '' : n.toLocaleString('fr-FR'))
export const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0)
export const somme = <T,>(l: T[], f: (x: T) => number | null | undefined) => l.reduce((s, x) => s + (Number(f(x)) || 0), 0)

// Pour la recherche : sans accents ni majuscules.
export const cle = (s: unknown) =>
  String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export const initiales = (nom: string | null | undefined, email?: string) =>
  (nom || email || '?').split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(x => x[0]!.toUpperCase()).join('')
