# Organisation d'événement (Stud'N Run)

Site React (Vite + TypeScript) qui réunit toute l'organisation d'un événement : vue d'ensemble, calendrier, échéances,
rétroplanning, formalités, règlement, procédures, site & lieu (programme, implantation, liens), bénévoles, budget,
subventions, sponsors, équipe. Plusieurs événements possibles. Chaque fiche a ses commentaires et son historique. Données et comptes dans Supabase
(projet sur le compte de l'association). Accès réservé aux membres invités (mail + mot de passe).

## Lancer en local
1. `cp .env.example .env.local` puis remplir les valeurs (Supabase > Project Settings > API).
2. `npm install` puis `npm run dev` → http://localhost:5173

## Base de données
- Schéma : `supabase/migrations/` (événements, modules, commentaires, journal automatique, règles d'accès RLS).
- Appliquer un fichier SQL : `python3 scripts/sql.py fichier.sql` (API de gestion Supabase, token dans `~/.supabase-studnrun`).
- Import initial des Sheets du Drive (25/11/2026) : `scripts/importer_drive.py`.

## Administration (scripts, utilisent la clé service_role de .env.local)
- Importer le Sheet « Suivi des démarches » (export CSV) : `node scripts/importer-demarches.mjs export.csv [--remplacer]`
- Inviter un membre : `node scripts/inviter.mjs adresse@mail.fr "Prénom" [--admin]` → affiche le lien à lui envoyer
- Mot de passe oublié : `node scripts/lien-mot-de-passe.mjs adresse@mail.fr` → affiche le lien à lui envoyer

Les liens sont générés sans envoi de mail (le service mail intégré de Supabase est limité) :
on les transmet soi-même au membre.

## Boîte mail (Gmail de l'asso, lecture seule)

Page « Boîte mail » : les mails de studnrun@gmail.com relevés toutes les 15 min, résumés par Claude,
rattachés aux fiches, avec des suggestions (statut, montant, date, commentaire, tâche, rendez-vous)
qu'un membre applique ou ignore. Rien n'est modifié sans clic, et rien n'est jamais envoyé, supprimé ni marqué lu
(scope `gmail.readonly`). Seuls expéditeur, objet, date, extrait (280 caractères) et analyse sont stockés.

- Fonction : `supabase/functions/mails/index.ts` (déploiement : `supabase functions deploy mails --project-ref ymgmeaxiojflovcohfrh --use-api --no-verify-jwt`, avec `SUPABASE_ACCESS_TOKEN` chargé depuis `~/.supabase-studnrun`)
- Tables : `mails`, `synchro_mails` (migration `20261125180000_mails.sql`). L'équipe ne peut modifier que `traite*` et `suggestions`.
- Modèle : `claude-haiku-5-5` en effort `low` (peu cher) ; changer avec le secret Supabase `MODELE_IA` (ex. `claude-sonnet-5-5` ou `claude-opus-5-5` pour des analyses plus fines).

### Brancher (une fois, par l'admin)
1. **Google Cloud** (connecté avec studnrun@gmail.com) : créer un projet, activer l'**API Gmail**, configurer l'écran de consentement (Externe),
   puis **Publier l'application** (sinon l'accès expire au bout de 7 jours), et créer un **ID client OAuth** de type « Application de bureau ».
   Télécharger le fichier JSON.
2. **Clé Claude** (console.anthropic.com, compte de l'asso) : créer une clé, la copier, puis `pbpaste > ~/.studnrun-anthropic && chmod 600 ~/.studnrun-anthropic`.
3. `node scripts/brancher-gmail.mjs ~/Downloads/client_secret_XXXX.json` : ouvre l'autorisation Google (accepter avec studnrun),
   vérifie compte + droit lecture seule, enregistre les secrets dans Supabase, programme la relève (pg_cron) et lance la première.

Débrancher : `node scripts/brancher-gmail.mjs --debrancher`, puis retirer l'accès sur myaccount.google.com/permissions.


## Invitations (lien à usage unique)

Dans **Équipe → Accès au site**, un admin clique sur « Créer le lien » (rôle membre ou admin) et envoie le lien à la personne.
Elle y choisit prénom, nom, adresse et mot de passe ; la fonction `rejoindre` (supabase/functions/rejoindre) crée le compte,
l'ajoute à l'équipe et à l'organigramme (sans pôle). Le lien ne sert qu'une fois et expire au bout de 7 jours ; on peut l'annuler.
Déploiement : `supabase functions deploy rejoindre --project-ref ymgmeaxiojflovcohfrh --use-api --no-verify-jwt`.
Les scripts `scripts/inviter.mjs` et `scripts/lien-mot-de-passe.mjs` restent utilisables en secours.

## Inscriptions et paiement HelloAsso
Fonction `supabase/functions/inscription`, table `inscriptions`, dépôt privé `justificatifs` (migration `20261217120000_inscriptions.sql`).
Brancher (une fois) : `bash scripts/brancher-helloasso.sh sandbox` (clés tapées au clavier, jamais stockées), puis `prod` avec la vraie clé une fois le compte HelloAsso validé.
Le webhook HelloAsso est un filet de sécurité : la page de confirmation revérifie le paiement auprès de HelloAsso.
