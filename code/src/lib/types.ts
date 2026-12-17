export type Role = 'admin' | 'membre'

export type Membre = {
  id: string
  email: string
  nom: string | null
  role: Role
  telephone: string | null
  pole: string | null
}

export type Evenement = {
  id: number
  nom: string
  date_debut: string | null
  horaires: string | null
  lieu: string | null
  ville: string | null
  description: string | null
  participants_prevus: number | null
  objectif_sponsoring: number | null
  reserve_pct: number
  site_web: string | null
}

// Ligne d'un module : colonnes variables selon la table.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Ligne = { id: number; [cle: string]: any }

export type Commentaire = {
  id: number
  table_nom: string
  ligne_id: number
  texte: string
  auteur: string | null
  cree_le: string
}

export type Journal = {
  id: number
  table_nom: string
  ligne_id: number
  champ: string
  avant: string | null
  apres: string | null
  par: string | null
  le: string
}

export type Ton = 'gris' | 'rose' | 'ambre' | 'bleu' | 'vert' | 'rouge' | 'violet'

// Boîte mail (lecture seule) : métadonnées + analyse, pas le texte complet.
export type SuggestionMail = {
  n: number
  type: 'statut' | 'champ' | 'commentaire' | 'tache' | 'agenda'
  table: string | null
  ligne_id: number | null
  champ: string | null
  valeur: string | null
  titre: string | null
  date: string | null
  texte: string
  etat: 'proposée' | 'appliquée' | 'ignorée'
  par?: string | null
  le?: string | null
}

export type Mail = {
  id: number
  gmail_id: string
  fil_id: string | null
  sens: 'reçu' | 'envoyé'
  de: string | null
  de_nom: string | null
  a: string | null
  objet: string | null
  recu_le: string
  extrait: string | null
  pieces_jointes: string[]
  resume: string | null
  categorie: string | null
  importance: 'action' | 'info' | 'hors sujet'
  rattachements: { table: string; id: number }[]
  suggestions: SuggestionMail[]
  etat_analyse: 'faite' | 'sans IA' | 'erreur'
  analyse_erreur: string | null
  traite: boolean
  traite_par: string | null
  traite_le: string | null
}

export type Synchro = {
  compte: string | null
  branche_le: string | null
  derniere: string | null
  dernier_ok: string | null
  nb_dernier: number | null
  erreur: string | null
}
