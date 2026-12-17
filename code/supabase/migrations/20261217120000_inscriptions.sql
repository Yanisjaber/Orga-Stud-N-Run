-- Inscriptions des coureurs (site public). Écrites et lues uniquement par la fonction « inscription » (clé service).
-- Les administrateurs de l'asso peuvent lire la table pour vérifier les titres de participation avant le retrait des dossards.
-- Les justificatifs étudiants sont dans le dépôt privé « justificatifs » (jamais publics).

create table if not exists public.inscriptions (
  id uuid primary key default gen_random_uuid(),
  suivi text not null default replace(gen_random_uuid()::text, '-', ''),  -- secret du coureur pour suivre sa commande
  cree_le timestamptz not null default now(),
  statut text not null default 'en_attente' check (statut in ('en_attente', 'payee', 'abandonnee', 'annulee')),
  paye_le timestamptz,
  distance int not null check (distance in (5, 10)),
  montant_centimes int not null default 1000,
  prenom text not null,
  nom text not null,
  naissance date not null,
  sexe text not null check (sexe in ('Femme', 'Homme')),
  email text not null,
  telephone text,
  contact_urgence text,
  ecole text not null,
  titre text not null check (titre in ('licence', 'pps')),
  numero_titre text not null,
  refus_affichage boolean not null default false,
  justificatif_chemin text,
  titre_verifie boolean not null default false,       -- coché à la main après vérification sur pps.athle.fr ou athle.fr
  justificatif_verifie boolean not null default false,
  ha_checkout_id bigint,
  ha_commande_id bigint
);
create index if not exists inscriptions_statut on public.inscriptions (statut, cree_le desc);
create index if not exists inscriptions_email on public.inscriptions (lower(email));

alter table public.inscriptions enable row level security;
drop policy if exists inscriptions_lecture on public.inscriptions;
create policy inscriptions_lecture on public.inscriptions for select to authenticated using (public.est_admin());
drop policy if exists inscriptions_maj on public.inscriptions;
create policy inscriptions_maj on public.inscriptions for update to authenticated using (public.est_admin()) with check (public.est_admin());
revoke all on public.inscriptions from anon, authenticated;
grant select on public.inscriptions to authenticated;
grant update (titre_verifie, justificatif_verifie) on public.inscriptions to authenticated;

-- Dépôt privé des justificatifs (5 Mo max, PDF/JPG/PNG).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('justificatifs', 'justificatifs', false, 5242880, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png'];
