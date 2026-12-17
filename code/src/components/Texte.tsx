// Texte avec retours à la ligne, liens et adresses mail cliquables.
const MOTIF = /(https?:\/\/[^\s)]+|[\w.+-]+@[\w-]+\.[\w.-]+)/g

export default function Texte({ t }: { t: string }) {
  const morceaux = t.split(MOTIF)
  return (
    <span className="texte">
      {morceaux.map((m, i) =>
        i % 2 === 1
          ? <a key={i} href={m.startsWith('http') ? m : 'mailto:' + m} target="_blank" rel="noopener noreferrer">{m}</a>
          : m)}
    </span>
  )
}
