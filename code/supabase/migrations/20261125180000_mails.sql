-- Boîte mail de l'asso, en lecture seule : seuls l'expéditeur, l'objet, la date, un court extrait,
-- le résumé de l'IA et ses suggestions sont stockés. Le texte complet reste dans Gmail.
-- Les lignes sont écrites uniquement par la fonction « mails » (clé service) ; l'équipe peut
-- seulement marquer un mail traité et valider ou ignorer une suggestion.

create table if not exists public.mails (
  id bigint generated always as identity primary key,
  gmail_id text not null unique,
  fil_id text,
  sens text not null default 'reçu' check (sens in ('reçu', 'envoyé')),
  de text,
  de_nom text,
  a text,
  objet text,
  recu_le timestamptz not null,
  extrait text,
  pieces_jointes text[] not null default '{}',
  resume text,
  categorie text,
  importance text not null default 'info' check (importance in ('action', 'info', 'hors sujet')),
  rattachements jsonb not null default '[]'::jsonb,  -- [{table, id}]
  suggestions jsonb not null default '[]'::jsonb,    -- [{n, type, table, ligne_id, champ, valeur, titre, date, texte, etat, par, le}]
  etat_analyse text not null default 'faite' check (etat_analyse in ('faite', 'sans IA', 'erreur')),
  analyse_erreur text,
  traite boolean not null default false,
  traite_par uuid references auth.users(id) on delete set null,
  traite_le timestamptz,
  evenement_id bigint references public.evenements(id) on delete set null,
  cree_le timestamptz not null default now()
);
create index if not exists mails_recu_le on public.mails (recu_le desc);

-- État de la relève (une seule ligne), affiché dans le site.
create table if not exists public.synchro_mails (
  id int primary key default 1 check (id = 1),
  compte text,
  branche_le timestamptz,
  derniere timestamptz,
  dernier_ok timestamptz,
  nb_dernier int,
  erreur text
);
insert into public.synchro_mails (id) values (1) on conflict do nothing;

alter table public.mails enable row level security;
alter table public.synchro_mails enable row level security;

drop policy if exists mails_lecture on public.mails;
create policy mails_lecture on public.mails for select to authenticated using (public.est_membre());
drop policy if exists mails_maj on public.mails;
create policy mails_maj on public.mails for update to authenticated using (public.est_membre()) with check (public.est_membre());
drop policy if exists mails_suppr on public.mails;
create policy mails_suppr on public.mails for delete to authenticated using (public.est_admin());
drop policy if exists synchro_lecture on public.synchro_mails;
create policy synchro_lecture on public.synchro_mails for select to authenticated using (public.est_membre());

-- L'équipe ne peut modifier que ces colonnes (pas le contenu analysé).
revoke insert, update, delete on public.mails from anon, authenticated;
grant select on public.mails to authenticated;
grant update (traite, traite_par, traite_le, suggestions) on public.mails to authenticated;
grant delete on public.mails to authenticated;
revoke insert, update, delete on public.synchro_mails from anon, authenticated;
grant select on public.synchro_mails to authenticated;

do $$ begin
  begin alter publication supabase_realtime add table public.mails; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.synchro_mails; exception when duplicate_object then null; end;
end $$;
