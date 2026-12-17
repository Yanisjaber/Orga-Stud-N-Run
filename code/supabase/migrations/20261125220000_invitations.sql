-- Invitations par lien : un admin crée un lien (usage unique, valable 7 jours) et l'envoie à la personne,
-- qui crée elle-même son compte (prénom, nom, adresse, mot de passe) via la fonction « rejoindre ».
create table if not exists public.invitations (
  id bigint generated always as identity primary key,
  code text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  role text not null default 'membre' check (role in ('membre', 'admin')),
  pour text,                                   -- note libre : à qui le lien est destiné
  evenement_id bigint references public.evenements(id) on delete set null,
  expire_le timestamptz not null default now() + interval '7 days',
  annule boolean not null default false,
  utilise_le timestamptz,
  utilise_par uuid references public.membres(id) on delete set null,
  cree_le timestamptz not null default now(),
  cree_par uuid default auth.uid() references public.membres(id) on delete set null
);

alter table public.invitations enable row level security;
drop policy if exists "invitations : admins" on public.invitations;
create policy "invitations : admins" on public.invitations for all to authenticated
  using (public.est_admin()) with check (public.est_admin());
revoke all on public.invitations from anon, authenticated;
grant select, insert, delete on public.invitations to authenticated;
grant update (annule) on public.invitations to authenticated;
