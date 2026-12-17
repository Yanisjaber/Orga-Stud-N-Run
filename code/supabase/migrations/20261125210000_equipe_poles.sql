-- Organigramme : les pôles de l'événement et les personnes de l'équipe (avec ou sans accès au site).
create table if not exists public.poles (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  nom text not null check (btrim(nom) <> ''),
  mission text,
  couleur text not null default 'rose' check (couleur in ('rose','ambre','bleu','vert','violet','gris')),
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

create table if not exists public.equipe (
  id bigint generated always as identity primary key,
  evenement_id bigint not null references public.evenements(id) on delete cascade,
  nom text not null check (btrim(nom) <> ''),
  fonction text,
  niveau text not null default 'Membre' check (niveau in ('Bureau','Responsable','Membre')),
  pole text,
  membre_id uuid references public.membres(id) on delete set null,
  telephone text,
  email text,
  ecole text,
  notes text,
  ordre int not null default 0,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null,
  modifie_le timestamptz not null default now(),
  modifie_par uuid references public.membres(id) on delete set null
);

do $$
declare t text;
begin
  foreach t in array array['poles','equipe'] loop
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
    begin execute format('alter publication supabase_realtime add table public.%I', t); exception when duplicate_object then null; end;
  end loop;
end $$;
grant select, insert, update, delete on public.poles, public.equipe to authenticated;

-- Point de départ : les pôles déjà utilisés dans les tâches, et le bureau connu.
insert into public.poles (evenement_id, nom, mission, couleur, ordre)
select e.id, p.nom, p.mission, p.couleur, p.ordre
from public.evenements e
cross join (values
  ('Administratif', 'Déclarations, assurances, conventions, statuts.', 'bleu', 1),
  ('Partenaires', 'Sponsors, mécènes, partenaires médias, subventions.', 'ambre', 2),
  ('Course', 'Parcours, chronométrage, inscriptions, dossards.', 'rose', 3),
  ('Logistique', 'Matériel, village, ravitaillements, montage.', 'violet', 4),
  ('Sécurité', 'Secours, signaleurs, plan de sécurité.', 'vert', 5),
  ('Communication', 'Réseaux sociaux, site, affiches, presse.', 'rose', 6),
  ('Écoles', 'Relations avec les écoles et les BDE, défis inter-écoles.', 'bleu', 7)
) as p(nom, mission, couleur, ordre)
where e.nom = 'Stud''N Run 2027' and not exists (select 1 from public.poles x where x.evenement_id = e.id);

-- (Les premières lignes de l'équipe sont saisies dans l'application ; retirées de cette copie publique.)
