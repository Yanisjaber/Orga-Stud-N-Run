-- Un membre peut modifier son nom, son pôle et son téléphone, mais pas son rôle, son adresse ni son identifiant :
-- seuls les admins changent un rôle (et jamais le leur, pour ne pas se retirer l'accès par erreur).
create or replace function public.membres_protege()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;  -- scripts serveur (clé service)
  if new.id is distinct from old.id or new.email is distinct from old.email or new.cree_le is distinct from old.cree_le then
    raise exception 'Ces informations ne peuvent pas être modifiées depuis le site.';
  end if;
  if new.role is distinct from old.role and (not public.est_admin() or old.id = auth.uid()) then
    raise exception 'Seul un admin peut changer le rôle d''un autre membre.';
  end if;
  return new;
end $$;
drop trigger if exists membres_protege on public.membres;
create trigger membres_protege before update on public.membres for each row execute function public.membres_protege();
