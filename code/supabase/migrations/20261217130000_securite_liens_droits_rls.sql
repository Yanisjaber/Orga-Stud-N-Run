-- Audit du 17/12/2026 : (1) liens limités à http(s), (5) fonctions internes non appelables par les visiteurs,
-- (7) état réel de la base écrit dans les migrations (RLS activée sur toutes les tables), (2) colonnes anti-abus des inscriptions.

-- (1) Un lien enregistré en base doit être une adresse http(s) (empêche « javascript:… »).
alter table public.documents    drop constraint if exists documents_lien_http,    add  constraint documents_lien_http    check (lien is null or lien ~* '^https?://');
alter table public.liens        drop constraint if exists liens_url_http,         add  constraint liens_url_http         check (url  is null or url  ~* '^https?://');
alter table public.communication drop constraint if exists communication_lien_http, add constraint communication_lien_http check (lien is null or lien ~* '^https?://');
alter table public.subventions  drop constraint if exists subventions_lien_http,  add  constraint subventions_lien_http  check (lien is null or lien ~* '^https?://');

-- (5) Fonctions internes : plus d'EXECUTE pour les visiteurs ni pour PUBLIC.
--     Les déclencheurs et les événements continuent de fonctionner (le droit n'est pas vérifié à l'exécution d'un déclencheur).
revoke execute on function public.membres_garde_role(), public.membres_protege(), public.suivi_creation(), public.suivi_modif(),
                           public.demarches_date_envoi(), public.rls_auto_enable() from public, anon, authenticated;
--     est_admin / est_membre servent aux règles RLS des utilisateurs connectés : ils gardent EXECUTE, pas les visiteurs.
revoke execute on function public.est_admin(), public.est_membre() from public, anon;
grant  execute on function public.est_admin(), public.est_membre() to authenticated, service_role;

-- (7) RLS activée partout (déjà le cas dans la base réelle ; on l'écrit pour qu'une base recréée soit identique).
do $$
declare t text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- (2) Anti-abus des inscriptions : empreinte (non réversible) de l'adresse IP pour limiter le débit.
alter table public.inscriptions add column if not exists ip_hash text;
create index if not exists inscriptions_ip_recent on public.inscriptions (ip_hash, cree_le desc);
