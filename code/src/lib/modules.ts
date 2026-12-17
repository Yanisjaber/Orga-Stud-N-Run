import type { Ligne, Ton } from './types'

export const TABLES = ['demarches', 'taches', 'sponsors', 'subventions', 'budget', 'agenda', 'documents',
  'implantation', 'liens', 'benevoles', 'besoins_benevoles', 'poles', 'equipe',
  'contacts', 'materiel', 'communication'] as const
export type NomTable = (typeof TABLES)[number]

export type TypeChamp = 'texte' | 'long' | 'markdown' | 'date' | 'heure' | 'nombre' | 'euros' | 'choix' | 'membre' | 'lien' | 'bool'

export type Champ = {
  cle: string
  label: string
  type: TypeChamp
  options?: readonly string[]
  requis?: boolean
  demi?: boolean // sur une demi-largeur dans le formulaire
  suggestions?: boolean // propose les valeurs déjà saisies
  aide?: string
  defaut?: string // valeur par défaut (pas de choix vide)
  suggestionsDe?: [NomTable, string] // propose aussi les valeurs d'une autre table (ex. noms des pôles)
}

export type Statut = { valeur: string; ton: Ton }

export type ConfigModule = {
  table: NomTable
  titre: string
  singulier: string
  nouveau: string // libellé du bouton d'ajout
  champTitre: string
  sousTitre?: (l: Ligne) => string | null
  champStatut?: string
  statuts: Statut[]
  faits: string[] // statuts considérés comme traités
  champs: Champ[]
  carte?: string[] // champs affichés sur les cartes
  colonnes?: string[] // colonnes de la vue tableau
  dateCle?: string // date d'échéance (badge J-)
  groupes?: { cle: string; label: string; mois?: boolean }[]
}

const S = (valeur: string, ton: Ton): Statut => ({ valeur, ton })

export const MODULES: Record<NomTable, ConfigModule> = {
  demarches: {
    table: 'demarches', titre: 'Démarches', singulier: 'formalité', nouveau: 'Nouvelle formalité',
    champTitre: 'nom', sousTitre: l => l.aupres_de,
    champStatut: 'statut', faits: ['envoyé', 'fait'],
    statuts: [S('à faire', 'rose'), S('en cours', 'ambre'), S('envoyé', 'bleu'), S('fait', 'vert')],
    champs: [
      { cle: 'nom', label: 'Formalité', type: 'texte', requis: true },
      { cle: 'statut', label: 'Statut', type: 'choix' },
      { cle: 'aupres_de', label: 'Auprès de', type: 'texte', demi: true },
      { cle: 'responsable', label: 'Responsable', type: 'membre', demi: true },
      { cle: 'delai', label: 'Délai indicatif', type: 'texte' },
      { cle: 'echeance', label: 'Date limite', type: 'date', demi: true },
      { cle: 'date_envoi', label: "Date d'envoi", type: 'date', demi: true, aide: "Se remplit seule au passage à « envoyé »." },
      { cle: 'reference', label: 'Référence / contact', type: 'long' },
      { cle: 'remarques', label: 'Pièces / remarques', type: 'long' },
    ],
    carte: ['echeance', 'date_envoi', 'responsable'],
    colonnes: ['nom', 'aupres_de', 'echeance', 'date_envoi', 'statut'],
    dateCle: 'echeance',
  },

  taches: {
    table: 'taches', titre: 'Rétroplanning', singulier: 'tâche', nouveau: 'Nouvelle tâche',
    champTitre: 'titre', sousTitre: l => l.pole,
    champStatut: 'statut', faits: ['fait'],
    statuts: [S('à faire', 'rose'), S('en cours', 'ambre'), S('à valider', 'violet'), S('fait', 'vert')],
    champs: [
      { cle: 'titre', label: 'Tâche', type: 'texte', requis: true },
      { cle: 'statut', label: 'Statut', type: 'choix' },
      { cle: 'pole', label: 'Pôle', type: 'texte', demi: true, suggestions: true },
      { cle: 'responsable', label: 'Responsable', type: 'membre', demi: true },
      { cle: 'echeance', label: 'Échéance', type: 'date', demi: true },
      { cle: 'priorite', label: 'Priorité', type: 'choix', options: ['haute', 'normale', 'basse'], demi: true, defaut: 'normale' },
      { cle: 'description', label: 'Notes', type: 'long' },
    ],
    carte: ['echeance', 'responsable', 'priorite'],
    colonnes: ['titre', 'pole', 'responsable', 'echeance', 'statut'],
    dateCle: 'echeance',
    groupes: [{ cle: 'echeance', label: 'Mois', mois: true }, { cle: 'pole', label: 'Pôle' }, { cle: 'responsable', label: 'Responsable' }],
  },

  sponsors: {
    table: 'sponsors', titre: 'Sponsors & partenaires', singulier: 'partenaire', nouveau: 'Nouveau partenaire',
    champTitre: 'organisme', sousTitre: l => [l.type, l.secteur].filter(Boolean).join(' · '),
    champStatut: 'statut', faits: ['accepté', 'refusé'],
    statuts: [S('à contacter', 'gris'), S('contacté', 'bleu'), S('en discussion', 'ambre'), S('accepté', 'vert'), S('refusé', 'rouge')],
    champs: [
      { cle: 'organisme', label: 'Organisme', type: 'texte', requis: true },
      { cle: 'statut', label: 'Statut', type: 'choix' },
      { cle: 'type', label: 'Type', type: 'choix', options: ['Sponsor', 'En nature', 'Partenaire sportif', 'Média', 'Mécénat'], demi: true },
      { cle: 'priorite', label: 'Priorité', type: 'choix', options: ['A', 'B', 'C'], demi: true },
      { cle: 'secteur', label: 'Secteur', type: 'texte', demi: true, suggestions: true },
      { cle: 'responsable', label: 'Suivi par', type: 'membre', demi: true },
      { cle: 'demande', label: "Ce qu'on demande", type: 'long' },
      { cle: 'contact', label: 'Contact', type: 'long' },
      { cle: 'montant', label: 'Apport financier', type: 'euros', demi: true },
      { cle: 'valeur_nature', label: 'Valeur en nature', type: 'euros', demi: true },
      { cle: 'relance', label: 'Prochaine relance', type: 'date', demi: true },
      { cle: 'remarques', label: 'Notes', type: 'long' },
    ],
    carte: ['priorite', 'relance', 'montant', 'responsable'],
    colonnes: ['organisme', 'type', 'priorite', 'relance', 'montant', 'statut'],
    dateCle: 'relance',
    groupes: [{ cle: 'type', label: 'Type' }, { cle: 'priorite', label: 'Priorité' }],
  },

  subventions: {
    table: 'subventions', titre: 'Subventions', singulier: 'subvention', nouveau: 'Nouvelle subvention',
    champTitre: 'financeur', sousTitre: l => l.dispositif,
    champStatut: 'statut', faits: ['déposée', 'acceptée', 'refusée'],
    statuts: [S('à préparer', 'gris'), S('en préparation', 'ambre'), S('déposée', 'bleu'), S('acceptée', 'vert'), S('refusée', 'rouge')],
    champs: [
      { cle: 'financeur', label: 'Financeur', type: 'texte', requis: true },
      { cle: 'statut', label: 'Statut', type: 'choix' },
      { cle: 'dispositif', label: 'Dispositif / appel à projets', type: 'texte', demi: true },
      { cle: 'responsable', label: 'Responsable', type: 'membre', demi: true },
      { cle: 'montant_prevu', label: 'Prévu au budget', type: 'euros', demi: true },
      { cle: 'montant_demande', label: 'Montant demandé', type: 'euros', demi: true },
      { cle: 'montant_obtenu', label: 'Montant obtenu', type: 'euros', demi: true },
      { cle: 'date_limite', label: 'Date limite de dépôt', type: 'date', demi: true },
      { cle: 'date_depot', label: 'Déposée le', type: 'date', demi: true },
      { cle: 'date_reponse', label: 'Réponse attendue / reçue', type: 'date', demi: true },
      { cle: 'lien', label: 'Lien (dossier, formulaire)', type: 'lien' },
      { cle: 'remarques', label: 'Remarques', type: 'long' },
    ],
    carte: ['date_limite', 'montant_prevu', 'montant_obtenu', 'responsable'],
    colonnes: ['financeur', 'dispositif', 'date_limite', 'montant_prevu', 'montant_obtenu', 'statut'],
    dateCle: 'date_limite',
  },

  budget: {
    table: 'budget', titre: 'Budget', singulier: 'ligne', nouveau: 'Nouvelle ligne',
    champTitre: 'poste', sousTitre: l => l.pole,
    champStatut: 'statut', faits: ['payé'],
    statuts: [S('estimé', 'gris'), S('devis reçu', 'bleu'), S('confirmé', 'ambre'), S('payé', 'vert')],
    champs: [
      { cle: 'poste', label: 'Poste', type: 'texte', requis: true },
      { cle: 'statut', label: 'Statut', type: 'choix' },
      { cle: 'sens', label: 'Sens', type: 'choix', options: ['dépense', 'recette'], demi: true, defaut: 'dépense' },
      { cle: 'pole', label: 'Pôle', type: 'texte', demi: true, suggestions: true },
      { cle: 'necessite', label: 'Nécessité', type: 'choix', options: ['nécessaire', 'en option'], demi: true, defaut: 'nécessaire', aide: 'Les options ne comptent pas dans le total.' },
      { cle: 'fournisseur', label: 'Fournisseur', type: 'texte', demi: true },
      { cle: 'quantite', label: 'Quantité', type: 'nombre', demi: true },
      { cle: 'unite', label: 'Unité', type: 'texte', demi: true },
      { cle: 'prix_unitaire', label: 'Prix unitaire TTC', type: 'euros', demi: true },
      { cle: 'devis', label: 'Devis reçu TTC', type: 'euros', demi: true },
      { cle: 'prevu', label: 'Montant prévu', type: 'euros', demi: true, requis: true },
      { cle: 'reel', label: 'Montant réel (payé / encaissé)', type: 'euros', demi: true },
      { cle: 'detail', label: 'Détail', type: 'long' },
      { cle: 'remarques', label: 'Remarques', type: 'long' },
    ],
    colonnes: ['poste', 'quantite', 'prix_unitaire', 'devis', 'prevu', 'reel', 'statut'],
    groupes: [{ cle: 'pole', label: 'Pôle' }, { cle: 'statut', label: 'Statut' }],
  },

  agenda: {
    table: 'agenda', titre: 'Agenda', singulier: 'rendez-vous', nouveau: 'Nouveau rendez-vous',
    champTitre: 'titre', sousTitre: l => l.lieu,
    champStatut: 'type', faits: [],
    statuts: [S('réunion', 'bleu'), S('rendez-vous', 'violet'), S('jour J', 'rose'), S('échéance', 'ambre'), S('autre', 'gris')],
    champs: [
      { cle: 'titre', label: 'Titre', type: 'texte', requis: true },
      { cle: 'type', label: 'Type', type: 'choix' },
      { cle: 'jour', label: 'Date', type: 'date', requis: true, demi: true },
      { cle: 'lieu', label: 'Lieu', type: 'texte', demi: true },
      { cle: 'heure_debut', label: 'Début', type: 'heure', demi: true },
      { cle: 'heure_fin', label: 'Fin', type: 'heure', demi: true },
      { cle: 'description', label: 'Description', type: 'long' },
    ],
    dateCle: 'jour',
  },

  documents: {
    table: 'documents', titre: 'Documents', singulier: 'document', nouveau: 'Nouveau document',
    champTitre: 'titre',
    champStatut: 'statut', faits: ['validé'],
    statuts: [S('brouillon', 'gris'), S('à relire', 'ambre'), S('validé', 'vert')],
    champs: [
      { cle: 'titre', label: 'Titre', type: 'texte', requis: true },
      { cle: 'statut', label: 'Statut', type: 'choix' },
      { cle: 'categorie', label: 'Catégorie', type: 'choix', options: ['règlement', 'procédure', 'organisation', 'autre'], demi: true, defaut: 'procédure' },
      { cle: 'lien', label: 'Lien vers le fichier (Drive…)', type: 'lien', demi: true },
      { cle: 'contenu', label: 'Contenu', type: 'markdown' },
    ],
  },

  implantation: {
    table: 'implantation', titre: 'Implantation', singulier: 'élément', nouveau: 'Nouvel élément',
    champTitre: 'element', sousTitre: l => l.zone,
    champStatut: 'statut', faits: ['confirmé'],
    statuts: [S('à prévoir', 'gris'), S('demandé', 'bleu'), S('réservé', 'ambre'), S('confirmé', 'vert')],
    champs: [
      { cle: 'element', label: 'Élément', type: 'texte', requis: true },
      { cle: 'statut', label: 'Statut', type: 'choix' },
      { cle: 'code', label: 'Repère sur le plan', type: 'texte', demi: true },
      { cle: 'zone', label: 'Zone', type: 'texte', demi: true, suggestions: true },
      { cle: 'quantite', label: 'Quantité', type: 'nombre', demi: true },
      { cle: 'fournisseur', label: 'Fournisseur / prêt', type: 'texte', demi: true },
      { cle: 'remarques', label: 'Remarques', type: 'long' },
    ],
    colonnes: ['code', 'element', 'zone', 'quantite', 'fournisseur', 'statut'],
    groupes: [{ cle: 'zone', label: 'Zone' }],
  },

  liens: {
    table: 'liens', titre: 'Liens utiles', singulier: 'lien', nouveau: 'Nouveau lien',
    champTitre: 'titre', statuts: [], faits: [],
    champs: [
      { cle: 'titre', label: 'Titre', type: 'texte', requis: true },
      { cle: 'url', label: 'Adresse', type: 'lien', requis: true },
      { cle: 'categorie', label: 'Catégorie', type: 'texte', suggestions: true },
    ],
  },

  contacts: {
    table: 'contacts', titre: 'Contacts', singulier: 'contact', nouveau: 'Nouveau contact',
    champTitre: 'nom', sousTitre: l => [l.fonction, l.organisme].filter(Boolean).join(' · '), statuts: [], faits: [],
    champs: [
      { cle: 'nom', label: 'Nom', type: 'texte', requis: true, demi: true },
      { cle: 'organisme', label: 'Organisme', type: 'texte', demi: true, suggestions: true, aide: 'ex. Mairie de Toulouse, Croix-Rouge, Chrono-Start' },
      { cle: 'fonction', label: 'Fonction', type: 'texte', demi: true, suggestions: true },
      { cle: 'categorie', label: 'Catégorie', type: 'choix', demi: true, options: ['Ville / mairie', 'Préfecture / État', 'Secours & sécurité', 'Fédération / sport', 'Prestataire', 'Partenaire / sponsor', 'École / BDE', 'Média', 'Association', 'Autre'] },
      { cle: 'email', label: 'Mail', type: 'texte', demi: true },
      { cle: 'telephone', label: 'Téléphone', type: 'texte', demi: true },
      { cle: 'notes', label: 'Notes', type: 'long' },
    ],
    carte: ['organisme', 'categorie', 'telephone', 'email'],
    colonnes: ['nom', 'organisme', 'fonction', 'categorie', 'telephone', 'email'],
    groupes: [{ cle: 'categorie', label: 'Catégorie' }, { cle: 'organisme', label: 'Organisme' }],
  },

  materiel: {
    table: 'materiel', titre: 'Matériel', singulier: 'matériel', nouveau: 'Nouveau matériel',
    champTitre: 'nom', sousTitre: l => [l.quantite ? `× ${l.quantite}` : null, l.fournisseur].filter(Boolean).join(' · '),
    champStatut: 'statut', faits: ['reçu', 'rendu'],
    statuts: [S('à trouver', 'rose'), S('réservé', 'ambre'), S('reçu', 'vert'), S('rendu', 'gris')],
    dateCle: 'besoin_le',
    champs: [
      { cle: 'nom', label: 'Matériel', type: 'texte', requis: true, demi: true, aide: 'ex. Barrières, talkies, arche d\'arrivée' },
      { cle: 'quantite', label: 'Quantité', type: 'nombre', demi: true },
      { cle: 'statut', label: 'Statut', type: 'choix' },
      { cle: 'categorie', label: 'Catégorie', type: 'choix', demi: true, options: ['Signalisation & balisage', 'Course & chrono', 'Village & stands', 'Ravitaillement', 'Sécurité & secours', 'Son & animation', 'Communication', 'Autre'] },
      { cle: 'source', label: 'Comment l\'obtenir', type: 'choix', demi: true, options: ['Achat', 'Location', 'Prêt', 'Fourni par un partenaire', 'Déjà à l\'asso'] },
      { cle: 'fournisseur', label: 'Fournisseur / prêteur', type: 'texte', demi: true, suggestions: true },
      { cle: 'responsable', label: 'Responsable', type: 'membre', demi: true },
      { cle: 'besoin_le', label: 'À avoir pour le', type: 'date', demi: true },
      { cle: 'cout', label: 'Coût', type: 'euros', demi: true },
      { cle: 'remarques', label: 'Remarques', type: 'long' },
    ],
    carte: ['quantite', 'categorie', 'source', 'fournisseur', 'responsable'],
    colonnes: ['nom', 'quantite', 'categorie', 'source', 'fournisseur', 'besoin_le', 'statut'],
    groupes: [{ cle: 'categorie', label: 'Catégorie' }, { cle: 'source', label: 'Source' }, { cle: 'responsable', label: 'Responsable' }],
  },

  communication: {
    table: 'communication', titre: 'Plan de com', singulier: 'publication', nouveau: 'Nouvelle publication',
    champTitre: 'titre', sousTitre: l => [l.canal, l.cible].filter(Boolean).join(' · '),
    champStatut: 'statut', faits: ['publié'],
    statuts: [S('idée', 'gris'), S('en préparation', 'ambre'), S('programmé', 'bleu'), S('publié', 'vert')],
    dateCle: 'date_pub',
    champs: [
      { cle: 'titre', label: 'Sujet', type: 'texte', requis: true, aide: 'ex. Annonce de la date, ouverture des inscriptions' },
      { cle: 'statut', label: 'Statut', type: 'choix' },
      { cle: 'canal', label: 'Canal', type: 'choix', demi: true, options: ['Instagram', 'TikTok', 'LinkedIn', 'Site web', 'Affiche / flyer', 'Presse', 'Mail', 'Autre'] },
      { cle: 'date_pub', label: 'Date de publication', type: 'date', demi: true },
      { cle: 'cible', label: 'Pour qui', type: 'texte', demi: true, suggestions: true, aide: 'ex. Étudiants, écoles, partenaires' },
      { cle: 'responsable', label: 'Responsable', type: 'membre', demi: true },
      { cle: 'lien', label: 'Lien (visuel, post publié…)', type: 'lien' },
      { cle: 'contenu', label: 'Texte / idée', type: 'long' },
    ],
    carte: ['canal', 'date_pub', 'cible', 'responsable'],
    colonnes: ['titre', 'canal', 'date_pub', 'cible', 'responsable', 'statut'],
    groupes: [{ cle: 'date_pub', label: 'Mois', mois: true }, { cle: 'canal', label: 'Canal' }],
  },

  poles: {
    table: 'poles', titre: 'Pôles', singulier: 'pôle', nouveau: 'Nouveau pôle',
    champTitre: 'nom', sousTitre: l => l.mission, statuts: [], faits: [],
    champs: [
      { cle: 'nom', label: 'Nom du pôle', type: 'texte', requis: true, demi: true },
      { cle: 'couleur', label: 'Couleur', type: 'choix', options: ['rose', 'ambre', 'bleu', 'vert', 'violet', 'gris'], demi: true, defaut: 'rose' },
      { cle: 'mission', label: 'Mission', type: 'long' },
    ],
  },

  equipe: {
    table: 'equipe', titre: 'Équipe', singulier: 'personne', nouveau: 'Ajouter une personne',
    champTitre: 'nom', sousTitre: l => [l.fonction, l.pole].filter(Boolean).join(' · '), statuts: [], faits: [],
    champs: [
      { cle: 'nom', label: 'Prénom et nom', type: 'texte', requis: true, demi: true },
      { cle: 'fonction', label: 'Fonction', type: 'texte', demi: true, suggestions: true, aide: 'ex. Co-président, Trésorière, Responsable sponsors' },
      { cle: 'niveau', label: 'Place dans l\'organigramme', type: 'choix', options: ['Bureau', 'Responsable', 'Membre'], demi: true, defaut: 'Membre' },
      { cle: 'pole', label: 'Pôle', type: 'texte', demi: true, suggestions: true, suggestionsDe: ['poles', 'nom'], aide: 'Vide pour le bureau' },
      { cle: 'membre_id', label: 'Compte sur le site', type: 'membre', demi: true, aide: 'Si la personne a un accès au site' },
      { cle: 'ecole', label: 'École', type: 'texte', demi: true, suggestions: true },
      { cle: 'telephone', label: 'Téléphone', type: 'texte', demi: true },
      { cle: 'email', label: 'E-mail', type: 'texte', demi: true },
      { cle: 'notes', label: 'Notes', type: 'long' },
    ],
  },

  benevoles: {
    table: 'benevoles', titre: 'Bénévoles', singulier: 'bénévole', nouveau: 'Nouveau bénévole',
    champTitre: 'nom', sousTitre: l => [l.role, l.ecole].filter(Boolean).join(' · '),
    champStatut: 'statut', faits: ['confirmé'],
    statuts: [S('inscrit', 'bleu'), S('confirmé', 'vert'), S('désisté', 'gris')],
    champs: [
      { cle: 'prenom', label: 'Prénom', type: 'texte', demi: true },
      { cle: 'nom', label: 'Nom', type: 'texte', requis: true, demi: true },
      { cle: 'statut', label: 'Statut', type: 'choix' },
      { cle: 'role', label: 'Rôle', type: 'texte', demi: true, suggestions: true },
      { cle: 'poste', label: 'Poste / n° signaleur', type: 'texte', demi: true },
      { cle: 'ecole', label: 'École', type: 'texte', demi: true, suggestions: true },
      { cle: 'taille', label: 'Taille t-shirt', type: 'choix', options: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], demi: true },
      { cle: 'telephone', label: 'Téléphone', type: 'texte', demi: true },
      { cle: 'email', label: 'Mail', type: 'texte', demi: true },
      { cle: 'majeur', label: 'Majeur', type: 'bool', demi: true },
      { cle: 'permis', label: 'Permis B', type: 'bool', demi: true },
      { cle: 'remarques', label: 'Remarques', type: 'long' },
    ],
    colonnes: ['prenom', 'nom', 'role', 'poste', 'ecole', 'telephone', 'statut'],
    groupes: [{ cle: 'role', label: 'Rôle' }],
  },

  besoins_benevoles: {
    table: 'besoins_benevoles', titre: 'Besoins par rôle', singulier: 'rôle', nouveau: 'Nouveau rôle',
    champTitre: 'role', statuts: [], faits: [],
    champs: [
      { cle: 'role', label: 'Rôle', type: 'texte', requis: true },
      { cle: 'besoin', label: 'Nombre de personnes nécessaires', type: 'nombre', requis: true },
      { cle: 'remarques', label: 'Remarques', type: 'long' },
    ],
  },
}

export const TONS_SOURCE: Record<string, Ton> = {
  demarches: 'bleu', taches: 'violet', subventions: 'vert', sponsors: 'ambre', agenda: 'rose',
}

export function tonStatut(cfg: ConfigModule, v: string | null | undefined): Ton {
  return cfg.statuts.find(s => s.valeur === v)?.ton ?? 'gris'
}

export const champDe = (cfg: ConfigModule, cle: string) => cfg.champs.find(c => c.cle === cle)
