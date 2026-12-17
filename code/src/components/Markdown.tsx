// Rendu Markdown simple : titres, paragraphes, listes, tableaux, gras/italique, liens.
// Les « [à compléter] » entre crochets sont surlignés.
import type { ReactNode } from 'react'

function enLigne(t: string, k: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]\n]{2,}\]\((https?:[^)\s]+)\)|https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+\.[\w.-]*\w|\[[^\]\n]{2,}\])/g
  let i = 0, m: RegExpExecArray | null, n = 0
  while ((m = re.exec(t))) {
    if (m.index > i) out.push(t.slice(i, m.index))
    const s = m[0], key = `${k}-${n++}`
    if (s.startsWith('**')) out.push(<strong key={key}>{s.slice(2, -2)}</strong>)
    else if (s.startsWith('*')) out.push(<em key={key}>{s.slice(1, -1)}</em>)
    else if (m[2]) out.push(<a key={key} href={m[2]} target="_blank" rel="noopener noreferrer">{s.slice(1, s.indexOf(']'))}</a>)
    else if (s.startsWith('http')) out.push(<a key={key} href={s} target="_blank" rel="noopener noreferrer">{s}</a>)
    else if (s.includes('@') && !s.startsWith('[')) out.push(<a key={key} href={'mailto:' + s}>{s}</a>)
    else out.push(<mark key={key} title="À compléter">{s}</mark>)
    i = m.index + s.length
  }
  if (i < t.length) out.push(t.slice(i))
  return out
}

export default function Markdown({ texte }: { texte: string }) {
  const lignes = texte.replace(/\r/g, '').split('\n')
  const blocs: ReactNode[] = []
  let i = 0
  while (i < lignes.length) {
    const l = lignes[i]!
    const k = 'b' + i
    if (!l.trim()) { i++; continue }
    const h = l.match(/^(#{1,4})\s+(.*)$/)
    if (h) {
      const niv = Math.min(4, h[1]!.length + 1)
      const Tag = `h${niv}` as 'h2'
      blocs.push(<Tag key={k}>{enLigne(h[2]!, k)}</Tag>); i++; continue
    }
    if (/^\s*\|/.test(l)) {
      const rows: string[][] = []
      while (i < lignes.length && /^\s*\|/.test(lignes[i]!)) {
        const cells = lignes[i]!.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())
        if (!cells.every(c => /^:?-{2,}:?$/.test(c) || c === '')) rows.push(cells)
        i++
      }
      const [tete, ...corps] = rows
      blocs.push(
        <div className="md-table" key={k}><table>
          {tete && <thead><tr>{tete.map((c, j) => <th key={j}>{enLigne(c, k + j)}</th>)}</tr></thead>}
          <tbody>{corps.map((r, a) => <tr key={a}>{r.map((c, j) => <td key={j}>{enLigne(c, `${k}${a}${j}`)}</td>)}</tr>)}</tbody>
        </table></div>)
      continue
    }
    const puce = /^\s*[-*•]\s+/, num = /^\s*\d+[.)]\s+/
    if (puce.test(l) || num.test(l)) {
      const ordonnee = num.test(l), re = ordonnee ? num : puce
      const items: string[] = []
      while (i < lignes.length && re.test(lignes[i]!)) { items.push(lignes[i]!.replace(re, '')); i++ }
      const Tag = ordonnee ? 'ol' : 'ul'
      blocs.push(<Tag key={k}>{items.map((x, j) => <li key={j}>{enLigne(x, k + j)}</li>)}</Tag>)
      continue
    }
    const para: string[] = []
    while (i < lignes.length && lignes[i]!.trim() && !/^(#{1,4}\s|\s*\||\s*[-*•]\s|\s*\d+[.)]\s)/.test(lignes[i]!)) { para.push(lignes[i]!); i++ }
    blocs.push(<p key={k}>{enLigne(para.join(' '), k)}</p>)
  }
  return <div className="md">{blocs}</div>
}
