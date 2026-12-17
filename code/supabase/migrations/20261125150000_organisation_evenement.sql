-- Site d'organisation d'événement : tous les modules (calendrier, tâches, formalités, budget,
-- subventions, sponsors, site/lieu, règlement, procédures, bénévoles), plusieurs événements possibles.
-- Reprend les démarches déjà saisies ; notes et journal des démarches deviennent génériques.

-- ─── Événements ───────────────────────────────────────────────────────────────
create table public.evenements (
  id bigint generated always as identity primary key,
  nom text not null check (btrim(nom) <> ''),
  date_debut date,
  horaires text,
  lieu text,
  ville text,
  description text,
  participants_prevus int,
  objectif_sponsoring numeric(12,2),
  reserve_pct numeric(5,2) not null default 10,
  site_web text,
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

alter table public.membres add column if not exists telephone text, add column if not exists pole text;

-- ─── Démarches (formalités) : rattachement à l'événement ───────────────────────
insert into public.evenements (nom, date_debut, horaires, lieu, ville, description, participants_prevus, objectif_sponsoring)
values ('Stud''N Run 2027', '2027-06-12', '13h – minuit', 'Place Saint-Pierre', 'Toulouse',
        'Course solidaire étudiante : 5 km à 17h30, 10 km à 18h45, village dès 13h, podium 20h45, after 21h30 – minuit.',
        3000, 20000);

alter table public.demarches
  add column evenement_id bigint references public.evenements(id) on delete cascade,
  add column responsable uuid references public.membres(id) on delete set null,
  add column cree_le timestamptz not null default now(),
  add column cree_par uuid default auth.uid() references public.membres(id) on delete set null;
update public.demarches set evenement_id = (select min(id) from public.evenements);
alter table public.demarches alter column evenement_id set not null;

-- ─── Commentaires et journal génériques ───────────────────────────────────────
create table public.commentaires (
  id bigint generated always as identity primary key,
  table_nom text not null,
  ligne_id bigint not null,
  texte text not null check (btrim(texte) <> ''),
  auteur uuid default auth.uid() references public.membres(id) on delete set null,
  cree_le timestamptz not null default now()
);
create index on public.commentaires (table_nom, ligne_id);

create table public.journal (
  id bigint generated always as identity primary key,
  table_nom text not null,
  ligne_id bigint not null,
  champ text not null,
  avant text,
  apres text,
  par uuid references public.membres(id) on delete set null,
  le timestamptz not null default now()
);
create index on public.journal (table_nom, ligne_id);
create index on public.journal (le desc);

insert into public.commentaires (table_nom, ligne_id, texte, auteur, cree_le)
  select 'demarches', demarche_id, texte, auteur, cree_le from public.demarches_notes;
insert into public.journal (table_nom, ligne_id, champ, avant, apres, par, le)
  select 'demarches', demarche_id, champ, avant, apres, par, le from public.demarches_journal;

drop trigger if exists demarches_avant_maj on public.demarches;
drop function if exists public.demarches_avant_maj();
drop table public.demarches_notes;
drop table public.demarches_journal;

-- ─── Modules ──────────────────────────────────────────────────────────────────
-- Colonnes communes : id, evenement_id, ordre, cree_le, cree_par, modifie_le, modifie_par.
create table public.taches (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  titre text not null check (btrim(titre) <> ''),
  pole text,
  responsable uuid references public.membres(id) on delete set null,
  echeance date,
  statut text not null default 'à faire' check (statut in ('à faire','en cours','à valider','fait')),
  priorite text not null default 'normale' check (priorite in ('haute','normale','basse')),
  description text,
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

create table public.sponsors (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  organisme text not null check (btrim(organisme) <> ''),
  type text,
  secteur text,
  priorite text check (priorite in ('A','B','C')),
  demande text,
  contact text,
  statut text not null default 'à contacter' check (statut in ('à contacter','contacté','en discussion','accepté','refusé')),
  montant numeric(12,2),
  valeur_nature numeric(12,2),
  relance date,
  responsable uuid references public.membres(id) on delete set null,
  remarques text,
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

create table public.subventions (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  financeur text not null check (btrim(financeur) <> ''),
  dispositif text,
  montant_prevu numeric(12,2),
  montant_demande numeric(12,2),
  montant_obtenu numeric(12,2),
  date_limite date,
  date_depot date,
  date_reponse date,
  statut text not null default 'à préparer' check (statut in ('à préparer','en préparation','déposée','acceptée','refusée')),
  lien text,
  responsable uuid references public.membres(id) on delete set null,
  remarques text,
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

create table public.budget (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  sens text not null default 'dépense' check (sens in ('dépense','recette')),
  pole text,
  poste text not null check (btrim(poste) <> ''),
  detail text,
  necessite text not null default 'nécessaire' check (necessite in ('nécessaire','en option')),
  quantite numeric(12,2),
  unite text,
  prix_unitaire numeric(12,2),
  devis numeric(12,2),
  prevu numeric(12,2) not null default 0,
  reel numeric(12,2),
  fournisseur text,
  statut text not null default 'estimé' check (statut in ('estimé','devis reçu','confirmé','payé')),
  remarques text,
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

create table public.agenda (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  titre text not null check (btrim(titre) <> ''),
  jour date not null,
  heure_debut time,
  heure_fin time,
  type text not null default 'réunion' check (type in ('réunion','rendez-vous','jour J','échéance','autre')),
  lieu text,
  description text,
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

create table public.documents (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  categorie text not null default 'procédure' check (categorie in ('règlement','procédure','organisation','autre')),
  titre text not null check (btrim(titre) <> ''),
  contenu text,
  lien text,
  statut text not null default 'brouillon' check (statut in ('brouillon','à relire','validé')),
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

create table public.implantation (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  code text,
  zone text,
  element text not null check (btrim(element) <> ''),
  quantite numeric(12,2),
  fournisseur text,
  statut text not null default 'à prévoir' check (statut in ('à prévoir','demandé','réservé','confirmé')),
  remarques text,
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

create table public.liens (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  titre text not null check (btrim(titre) <> ''),
  url text not null,
  categorie text,
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

create table public.benevoles (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  nom text not null check (btrim(nom) <> ''),
  prenom text,
  ecole text,
  telephone text,
  email text,
  role text,
  poste text,
  majeur boolean,
  permis boolean,
  taille text,
  statut text not null default 'inscrit' check (statut in ('inscrit','confirmé','désisté')),
  remarques text,
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

create table public.besoins_benevoles (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  role text not null check (btrim(role) <> ''),
  besoin int not null default 0,
  remarques text,
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

-- ─── Suivi automatique : qui a modifié quoi ───────────────────────────────────
create or replace function public.suivi_modif() returns trigger
language plpgsql security definer set search_path = public as $$
declare a jsonb := to_jsonb(OLD); n jsonb; k text;
begin
  NEW.modifie_le := now();
  NEW.modifie_par := coalesce(auth.uid(), NEW.modifie_par);
  n := to_jsonb(NEW);
  for k in select jsonb_object_keys(n) loop
    if k not in ('modifie_le','modifie_par','ordre','cree_le','cree_par') and (a -> k) is distinct from (n -> k) then
      insert into journal (table_nom, ligne_id, champ, avant, apres, par)
      values (TG_TABLE_NAME, (n ->> 'id')::bigint, k, a ->> k, n ->> k, auth.uid());
    end if;
  end loop;
  return NEW;
end $$;

create or replace function public.suivi_creation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into journal (table_nom, ligne_id, champ, par) values (TG_TABLE_NAME, NEW.id, '(création)', auth.uid());
  return NEW;
end $$;

-- Démarches : la date d'envoi se remplit seule au premier passage à « envoyé » ou « fait ».
create or replace function public.demarches_date_envoi() returns trigger
language plpgsql as $$
begin
  if NEW.statut in ('envoyé','fait') and OLD.statut not in ('envoyé','fait') and NEW.date_envoi is null then
    NEW.date_envoi := (now() at time zone 'Europe/Paris')::date;
  end if;
  return NEW;
end $$;
create trigger a_demarches_date_envoi before update on public.demarches
  for each row execute function public.demarches_date_envoi();

-- ─── Droits : équipe = lecture/écriture ; suppression = admin ou créateur ─────
do $$
declare t text; p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'demarches' loop
    execute format('drop policy %I on public.demarches', p.policyname);
  end loop;
  foreach t in array array['evenements','demarches','taches','sponsors','subventions','budget','agenda',
                           'documents','implantation','liens','benevoles','besoins_benevoles'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "%s : lecture équipe" on public.%I for select to authenticated using (public.est_membre())', t, t);
    if t = 'evenements' then
      execute format('create policy "%s : ajout admin" on public.%I for insert to authenticated with check (public.est_admin())', t, t);
      execute format('create policy "%s : suppression admin" on public.%I for delete to authenticated using (public.est_admin())', t, t);
    else
      execute format('create policy "%s : ajout équipe" on public.%I for insert to authenticated with check (public.est_membre())', t, t);
      execute format('create policy "%s : suppression admin ou créateur" on public.%I for delete to authenticated using (public.est_admin() or (public.est_membre() and cree_par = auth.uid()))', t, t);
    end if;
    execute format('create policy "%s : modification équipe" on public.%I for update to authenticated using (public.est_membre()) with check (public.est_membre())', t, t);
    execute format('create trigger z_suivi_modif before update on public.%I for each row execute function public.suivi_modif()', t);
    execute format('create trigger z_suivi_creation after insert on public.%I for each row execute function public.suivi_creation()', t);
    if t <> 'demarches' then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

alter table public.commentaires enable row level security;
create policy "commentaires : lecture équipe" on public.commentaires for select to authenticated using (public.est_membre());
create policy "commentaires : ajout équipe" on public.commentaires for insert to authenticated with check (public.est_membre() and auteur = auth.uid());
create policy "commentaires : suppression par l'auteur" on public.commentaires for delete to authenticated using (auteur = auth.uid());

alter table public.journal enable row level security;
create policy "journal : lecture équipe" on public.journal for select to authenticated using (public.est_membre());

alter publication supabase_realtime add table public.commentaires, public.journal, public.membres;
