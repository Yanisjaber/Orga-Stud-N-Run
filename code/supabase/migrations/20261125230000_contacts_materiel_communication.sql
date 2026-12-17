-- Rubriques ajoutées : annuaire des contacts extérieurs, matériel du jour J, plan de communication.
create table if not exists public.contacts (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  nom text not null check (btrim(nom) <> ''),
  organisme text,
  fonction text,
  categorie text,
  email text,
  telephone text,
  notes text,
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

create table if not exists public.materiel (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  nom text not null check (btrim(nom) <> ''),
  quantite numeric,
  categorie text,
  source text,
  fournisseur text,
  statut text not null default 'à trouver',
  responsable uuid references public.membres(id) on delete set null,
  besoin_le date,
  cout numeric,
  remarques text,
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

create table if not exists public.communication (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  titre text not null check (btrim(titre) <> ''),
  canal text,
  date_pub date,
  statut text not null default 'idée',
  responsable uuid references public.membres(id) on delete set null,
  cible text,
  lien text,
  contenu text,
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

do $$
declare t text;
begin
  foreach t in array array['contacts','materiel','communication'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "%s : lecture équipe" on public.%I', t, t);
    execute format('create policy "%s : lecture équipe" on public.%I for select to authenticated using (public.est_membre())', t, t);
    execute format('drop policy if exists "%s : ajout équipe" on public.%I', t, t);
    execute format('create policy "%s : ajout équipe" on public.%I for insert to authenticated with check (public.est_membre())', t, t);
    execute format('drop policy if exists "%s : suppression admin ou créateur" on public.%I', t, t);
    execute format('create policy "%s : suppression admin ou créateur" on public.%I for delete to authenticated using (public.est_admin() or (public.est_membre() and cree_par = auth.uid()))', t, t);
    execute format('drop policy if exists "%s : modification équipe" on public.%I', t, t);
    execute format('create policy "%s : modification équipe" on public.%I for update to authenticated using (public.est_membre()) with check (public.est_membre())', t, t);
    execute format('drop trigger if exists z_suivi_modif on public.%I', t);
    execute format('create trigger z_suivi_modif before update on public.%I for each row execute function public.suivi_modif()', t);
    execute format('drop trigger if exists z_suivi_creation on public.%I', t);
    execute format('create trigger z_suivi_creation after insert on public.%I for each row execute function public.suivi_creation()', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    begin execute format('alter publication supabase_realtime add table public.%I', t); exception when duplicate_object then null; end;
  end loop;
end $$;
