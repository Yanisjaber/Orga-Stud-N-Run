-- Les inscriptions des coureurs ne sont plus gérées par l'orga : le site public a sa propre base (PostgreSQL sur son serveur).
-- On retire donc la table des inscriptions (qui ne contenait que des essais). Le dépôt privé « justificatifs » est supprimé
-- via l'API de stockage (Supabase interdit de supprimer ses objets par SQL).
drop table if exists public.inscriptions cascade;
