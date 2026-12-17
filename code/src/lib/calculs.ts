import type { Donnees } from './donnees'
import { MODULES, TONS_SOURCE, type NomTable } from './modules'
import type { Evenement, Ligne, Ton } from './types'
import { aujourdhui, dateISO, somme, versISO } from './format'

// ─── Échéances : toutes les dates de tous les modules ─────────────────────────
export type Echeance = {
  date: string
  titre: string
  table: NomTable
  id: number
  source: string
  statut: string | null
  fait: boolean
  ton: Ton
  heure?: string | null
  responsable?: string | null
}

export const SOURCES: { table: NomTable; label: string; cle: string }[] = [
  { table: 'demarches', label: 'Formalité', cle: 'echeance' },
  { table: 'taches', label: 'Tâche', cle: 'echeance' },
  { table: 'subventions', label: 'Subvention', cle: 'date_limite' },
  { table: 'sponsors', label: 'Relance sponsor', cle: 'relance' },
  { table: 'agenda', label: 'Agenda', cle: 'jour' },
]

export function echeances(d: Donnees): Echeance[] {
  const r: Echeance[] = []
  const auj = versISO(aujourdhui())
  for (const s of SOURCES) {
    const cfg = MODULES[s.table]
    for (const l of d[s.table]) {
      const date = l[s.cle] as string | null
      if (!date) continue
      const statut = cfg.champStatut ? (l[cfg.champStatut] as string) : null
      r.push({
        date, titre: l[cfg.champTitre], table: s.table, id: l.id, source: s.table === 'agenda' ? (statut ?? 'Agenda') : s.label,
        statut, fait: s.table === 'agenda' ? date < auj : cfg.faits.includes(statut ?? ''),
        ton: TONS_SOURCE[s.table] ?? 'gris', heure: l.heure_debut ?? null, responsable: l.responsable ?? null,
      })
    }
  }
  return r.sort((a, b) => a.date.localeCompare(b.date) || (a.heure ?? '').localeCompare(b.heure ?? ''))
}

// ─── Avancement d'un module ───────────────────────────────────────────────────
export function avancement(table: NomTable, lignes: Ligne[]) {
  const cfg = MODULES[table]
  const faits = lignes.filter(l => cfg.faits.includes(l[cfg.champStatut ?? 'statut'])).length
  return { faits, total: lignes.length }
}

// ─── Budget ───────────────────────────────────────────────────────────────────
export function budget(d: Donnees, evt: Evenement | null) {
  const dep = d.budget.filter(l => l.sens === 'dépense')
  const depComptees = dep.filter(l => l.necessite !== 'en option')
  const sousTotal = somme(depComptees, l => l.prevu)
  const reservePct = Number(evt?.reserve_pct ?? 0)
  const reserve = (sousTotal * reservePct) / 100
  const depenses = sousTotal + reserve
  const paye = somme(dep, l => l.reel)
  const rec = d.budget.filter(l => l.sens === 'recette')
  const subv = d.subventions.filter(s => s.statut !== 'refusée')
  const subvPrevu = somme(subv, s => s.montant_prevu)
  const subvObtenu = somme(d.subventions, s => s.montant_obtenu)
  const recLignes = somme(rec, l => l.prevu)
  const recettes = recLignes + subvPrevu
  const recConfirmees = somme(rec, l => l.reel) + subvObtenu
  const avecDevis = depComptees.filter(l => l.devis != null).length
  const poles = new Map<string, number>()
  for (const l of depComptees) poles.set(l.pole || 'Sans pôle', (poles.get(l.pole || 'Sans pôle') ?? 0) + (Number(l.prevu) || 0))
  const parPole = [...poles.entries()].map(([pole, montant]) => ({ pole, montant })).sort((a, b) => b.montant - a.montant)
  return {
    sousTotal, reservePct, reserve, depenses, paye, recLignes, subvPrevu, subvObtenu, recettes, recConfirmees,
    resultat: recettes - depenses, avecDevis, nbDepenses: depComptees.length, parPole,
  }
}

export function sponsoring(d: Donnees) {
  const acceptes = d.sponsors.filter(s => s.statut === 'accepté')
  return {
    obtenu: somme(acceptes, s => s.montant),
    nature: somme(acceptes, s => s.valeur_nature),
    acceptes: acceptes.length,
    enCours: d.sponsors.filter(s => s.statut === 'contacté' || s.statut === 'en discussion').length,
    total: d.sponsors.length,
  }
}

export function benevolesParRole(d: Donnees) {
  return d.besoins_benevoles.map(b => {
    const l = d.benevoles.filter(x => (x.role ?? '').toLowerCase() === String(b.role).toLowerCase() && x.statut !== 'désisté')
    return { id: b.id, role: String(b.role), besoin: Number(b.besoin) || 0, inscrits: l.length, confirmes: l.filter(x => x.statut === 'confirmé').length }
  })
}

export const enRetard = (date: string | null | undefined) => {
  const x = dateISO(date)
  return !!x && x < aujourdhui()
}

// Éléments entre crochets à compléter dans un texte : « [à préciser] ».
export const aCompleter = (t: string | null | undefined) => (t?.match(/\[[^\]\n]{2,}\]/g) ?? []).length
