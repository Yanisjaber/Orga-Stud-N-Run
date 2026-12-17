// Importe le Sheet « Suivi des démarches » (export CSV) dans la table demarches.
// Usage : node scripts/importer-demarches.mjs chemin/vers/export.csv [--remplacer]
import { readFileSync } from 'node:fs'
import { admin, dateFrVersISO, lireCSV } from './commun.mjs'

const [fichier, option] = process.argv.slice(2)
if (!fichier) { console.error('Usage : node scripts/importer-demarches.mjs export.csv [--remplacer]'); process.exit(1) }

const L = lireCSV(readFileSync(fichier, 'utf8'))
const h = L.findIndex(r => (r[0] ?? '').trim() === 'Démarche')
if (h < 0) throw new Error('En-tête « Démarche » introuvable')
const H = L[h].map(s => s.trim())
const col = n => { const i = H.indexOf(n); if (i < 0) throw new Error('Colonne manquante : ' + n); return i }
const C = { nom: col('Démarche'), aupres: col('Auprès de'), delai: col('Délai indicatif'), rem: col('Pièces / remarques'),
  statut: col('Statut'), date: col("Date d'envoi"), ref: col('Référence / contact') }
const STATUTS = ['à faire', 'en cours', 'envoyé', 'fait']
const vide = s => (s ?? '').trim() || null

const lignes = L.slice(h + 1).filter(r => (r[C.nom] ?? '').trim()).map((r, i) => {
  const statut = (r[C.statut] ?? '').trim().toLowerCase()
  if (statut && !STATUTS.includes(statut)) throw new Error(`Statut inconnu « ${statut} » pour ${r[C.nom]}`)
  return {
    ordre: i + 1, nom: r[C.nom].trim(), aupres_de: vide(r[C.aupres]), delai: vide(r[C.delai]),
    echeance: dateFrVersISO(r[C.delai]), remarques: vide(r[C.rem]), statut: statut || 'à faire',
    date_envoi: dateFrVersISO(r[C.date]), reference: vide(r[C.ref]),
  }
})

const { data: evts } = await admin.from('evenements').select('id').order('id').limit(1)
const EVT = Number(process.env.EVENEMENT_ID) || evts?.[0]?.id
if (!EVT) throw new Error('Aucun événement en base')
for (const l of lignes) l.evenement_id = EVT
const { count } = await admin.from('demarches').select('*', { count: 'exact', head: true }).eq('evenement_id', EVT)
if (count && option !== '--remplacer') {
  console.error(`✗ La table contient déjà ${count} démarches. Relance avec --remplacer pour tout effacer et réimporter.`)
  process.exit(1)
}
if (count) {
  const { error } = await admin.from('demarches').delete().eq('evenement_id', EVT)
  if (error) throw error
}
const { error } = await admin.from('demarches').insert(lignes)
if (error) throw error
console.log(`✓ ${lignes.length} démarches importées`)
for (const l of lignes) console.log(`  ${String(l.ordre).padStart(2)} · ${l.statut.padEnd(8)} · ${l.echeance ?? '          '} · ${l.nom}`)
