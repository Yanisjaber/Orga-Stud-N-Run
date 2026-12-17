// Boîte mail : application des suggestions de l'IA, toujours validées par un membre.
// Chaque suggestion est revérifiée ici (fiche existante, champ modifiable, statut connu) avant d'être appliquée ;
// la modification passe par les mêmes règles d'accès et le même historique que si on l'avait faite à la main.
import { depuisChaine } from '../components/Champ'
import { supabase } from './supabase'
import { MODULES, TABLES, champDe, type NomTable } from './modules'
import type { Donnees } from './donnees'
import type { Evenement, Ligne, Mail, Membre, SuggestionMail, Ton } from './types'
import { dateFr } from './format'

export const TON_CATEGORIE: Record<string, Ton> = {
  sponsor: 'ambre', subvention: 'vert', 'formalité': 'bleu', 'Ville / administration': 'bleu',
  'prestataire / devis': 'violet', 'école / BDE': 'rose', 'bénévoles': 'rose', coureurs: 'rose',
  'équipe': 'gris', 'association bénéficiaire': 'vert', notification: 'gris', autre: 'gris',
}

export const aTraiter = (m: Mail) => m.importance === 'action' && !m.traite
export const enAttente = (m: Mail) => m.suggestions.filter(s => s.etat === 'proposée')

export const lienGmail = (m: Mail, compte?: string | null) =>
  `https://mail.google.com/mail/u/?authuser=${encodeURIComponent(compte || 'studnrun@gmail.com')}#all/${m.fil_id ?? m.gmail_id}`

export const mailsDe = (mails: Mail[], table: string, id: number) =>
  mails.filter(m => m.rattachements.some(r => r.table === table && r.id === id))

export function ficheDe(d: Donnees, table: string | null, id: number | null): { table: NomTable; ligne: Ligne } | null {
  if (!table || id == null || !(TABLES as readonly string[]).includes(table)) return null
  const ligne = d[table as NomTable].find(x => x.id === id)
  return ligne ? { table: table as NomTable, ligne } : null
}

export const titreFiche = (t: NomTable, l: Ligne) => String(l[MODULES[t].champTitre] ?? '')

type Ctx = {
  d: Donnees
  evt: Evenement | null
  moi: Membre
  maj: (table: string, id: number | string, champs: Record<string, unknown>) => Promise<boolean>
  ajout: (table: string, valeurs: Record<string, unknown>) => Promise<Ligne | null>
}

// Renvoie null si tout s'est bien passé, sinon le message à afficher.
export async function appliquer(m: Mail, s: SuggestionMail, c: Ctx): Promise<string | null> {
  const source = `Mail du ${dateFr(m.recu_le)} de ${m.de_nom || m.de}`
  const ordre = (t: NomTable) => Math.max(0, ...c.d[t].map(x => Number(x.ordre) || 0)) + 1

  if (s.type === 'statut' || s.type === 'champ') {
    const f = ficheDe(c.d, s.table, s.ligne_id)
    if (!f) return "Cette fiche n'existe plus."
    const cfg = MODULES[f.table]
    const cle = s.type === 'statut' ? cfg.champStatut : s.champ
    const champ = cle ? champDe(cfg, cle) : undefined
    if (!champ || champ.type === 'membre') return "Ce champ ne peut pas être modifié depuis un mail."
    if (s.type === 'statut' && !cfg.statuts.some(x => x.valeur === s.valeur)) return 'Statut inconnu.'
    const v = depuisChaine(champ, s.valeur ?? '')
    if (v == null) return 'Valeur vide ou invalide.'
    return (await c.maj(f.table, f.ligne.id, { [champ.cle]: v })) ? null : "La modification n'a pas pu être faite."
  }
  if (s.type === 'commentaire') {
    const f = ficheDe(c.d, s.table, s.ligne_id)
    if (!f) return "Cette fiche n'existe plus."
    const r = await c.ajout('commentaires', { table_nom: f.table, ligne_id: f.ligne.id, texte: `${source} : ${s.valeur ?? s.texte}`, auteur: c.moi.id })
    return r ? null : "Le commentaire n'a pas pu être ajouté."
  }
  if (s.type === 'tache') {
    const r = await c.ajout('taches', {
      titre: s.titre, echeance: s.date, statut: 'à faire', priorite: 'normale',
      description: `${source} (« ${m.objet ?? ''} »).`, evenement_id: c.evt?.id, ordre: ordre('taches'),
    })
    return r ? null : "La tâche n'a pas pu être créée."
  }
  if (s.type === 'agenda') {
    const h = s.valeur && /^\d{1,2}[:h]\d{2}$/.test(s.valeur) ? s.valeur.replace('h', ':').padStart(5, '0') : null
    const r = await c.ajout('agenda', {
      titre: s.titre, jour: s.date, heure_debut: h, type: 'rendez-vous',
      description: `${source} (« ${m.objet ?? ''} »).`, evenement_id: c.evt?.id, ordre: ordre('agenda'),
    })
    return r ? null : "Le rendez-vous n'a pas pu être ajouté."
  }
  return 'Suggestion inconnue.'
}

export const marquer = (m: Mail, n: number, etat: SuggestionMail['etat'], moi: string) =>
  m.suggestions.map(s => (s.n === n ? { ...s, etat, par: moi, le: new Date().toISOString() } : s))

export async function appelFonction(corps: Record<string, unknown>): Promise<{ ok: boolean; erreur?: string; nouveaux?: number; reste?: number; erreurs?: number }> {
  const { data, error } = await supabase.functions.invoke('mails', { body: corps })
  if (error) {
    const ctx = (error as { context?: Response }).context
    const j = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null
    return { ok: false, erreur: j?.erreur ?? error.message }
  }
  return data
}
