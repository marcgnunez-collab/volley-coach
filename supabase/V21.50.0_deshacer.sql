-- Volley Coach V21.50.0 · Quita lo añadido por V21.50.0_enviar_solo_cambios.sql.
-- No toca los datos del club: la app vuelve sola a enviar la copia completa.
begin;
drop function if exists public.vc2150_since(text);
drop function if exists public.vc2150_push(text, text, jsonb);
drop function if exists public.vc2150_apply(jsonb, jsonb);
drop table if exists public.vc2150_changes;
commit;
notify pgrst, 'reload schema';
