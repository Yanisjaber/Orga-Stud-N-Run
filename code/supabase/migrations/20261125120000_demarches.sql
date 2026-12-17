-- Tableau de bord Stud'N Run : membres de l'équipe + démarches administratives.
-- Accès réservé aux comptes invités (table membres) : aucune donnée n'est lisible sans connexion.

-- ---------- Membres ----------
create table public.membres (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  nom text,
  role text not null default 'membre' check (role in ('admin', 'membre')),
  cree_le timestamptz not null default now()
);

create or replace function public.est_membre()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.membres where id = auth.uid()) $$;

create or replace function public.est_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.membres where id = auth.uid() and role = 'admin') $$;

alter table public.membres enable row level security;
create policy "membres : lecture par l'équipe" on public.membres
  for select to authenticated using (public.est_membre());
create policy "membres : chacun modifie son nom" on public.membres
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "membres : gestion par les admins" on public.membres
  for all to authenticated using (public.est_admin()) with check (public.est_admin());

-- Empêche un membre de se promouvoir admin lui-même.
create or replace function public.membres_garde_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and not public.est_admin() then
    raise exception 'Seul un admin peut changer un rôle.';
  end if;
  return new;
end $$;
create trigger membres_garde_role before update on public.membres
  for each row execute function public.membres_garde_role();

-- ---------- Démarches ----------
create table public.demarches (
  id bigint generated always as identity primary key,
  ordre int not null default 0,
  nom text not null,
  aupres_de text,
  delai text,
  echeance date,                      -- date limite tirée du délai, quand il y en a une
  remarques text,
  statut text not null default 'à faire' check (statut in ('à faire', 'en cours', 'envoyé', 'fait')),
  date_envoi date,
  reference text,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres (id) on delete set null
);

create table public.demarches_notes (
  id bigint generated always as identity primary key,
  demarche_id bigint not null references public.demarches (id) on delete cascade,
  texte text not null check (length(trim(texte)) > 0),
  auteur uuid references public.membres (id) on delete set null default auth.uid(),
  cree_le timestamptz not null default now()
);
create index on public.demarches_notes (demarche_id, cree_le desc);

-- Journal automatique de chaque changement (qui, quand, quoi).
create table public.demarches_journal (
  id bigint generated always as identity primary key,
  demarche_id bigint references public.demarches (id) on delete cascade,
  champ text not null,
  avant text,
  apres text,
  par uuid references public.membres (id) on delete set null,
  le timestamptz not null default now()
);
create index on public.demarches_journal (demarche_id, le desc);

create or replace function public.demarches_avant_maj()
returns trigger language plpgsql security definer set search_path = public as $$
declare c text;
begin
  new.modifie_le := now();
  new.modifie_par := auth.uid();
  -- Date d'envoi remplie au premier passage à « envoyé » ou « fait ».
  if new.statut in ('envoyé', 'fait') and old.statut not in ('envoyé', 'fait') and new.date_envoi is null then
    new.date_envoi := (now() at time zone 'Europe/Paris')::date;
  end if;
  foreach c in array array['nom','aupres_de','delai','echeance','remarques','statut','date_envoi','reference'] loop
    if (to_jsonb(old) ->> c) is distinct from (to_jsonb(new) ->> c) then
      insert into public.demarches_journal (demarche_id, champ, avant, apres, par)
      values (new.id, c, to_jsonb(old) ->> c, to_jsonb(new) ->> c, auth.uid());
    end if;
  end loop;
  return new;
end $$;
create trigger demarches_avant_maj before update on public.demarches
  for each row execute function public.demarches_avant_maj();

alter table public.demarches enable row level security;
alter table public.demarches_notes enable row level security;
alter table public.demarches_journal enable row level security;

create policy "démarches : lecture équipe" on public.demarches for select to authenticated using (public.est_membre());
create policy "démarches : ajout équipe" on public.demarches for insert to authenticated with check (public.est_membre());
create policy "démarches : modification équipe" on public.demarches for update to authenticated using (public.est_membre()) with check (public.est_membre());
create policy "démarches : suppression admin" on public.demarches for delete to authenticated using (public.est_admin());

create policy "notes : lecture équipe" on public.demarches_notes for select to authenticated using (public.est_membre());
create policy "notes : ajout équipe" on public.demarches_notes for insert to authenticated with check (public.est_membre() and auteur = auth.uid());
create policy "notes : suppression par l'auteur" on public.demarches_notes for delete to authenticated using (auteur = auth.uid());

create policy "journal : lecture équipe" on public.demarches_journal for select to authenticated using (public.est_membre());

-- Mises à jour en direct pour toute l'équipe.
alter publication supabase_realtime add table public.demarches, public.demarches_notes;
