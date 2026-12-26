-- Volley Coach V21.50.0 · Enviar a la nube solo lo que cambia.
--
-- Se ejecuta una vez en Supabase: SQL Editor > New query > pegar todo > Run.
-- Se puede ejecutar más de una vez sin problema.
--
-- NO modifica ni borra ningún dato del club. Añade una tabla auxiliar (los
-- cambios del último día, para que otro dispositivo baje solo esos) y tres
-- funciones. `volley_state` sigue siendo la única copia de los datos, siempre
-- completa, así que las versiones anteriores de la app funcionan igual.
-- Para deshacerlo: supabase/V21.50.0_deshacer.sql

begin;

create table if not exists public.vc2150_changes (
  user_id    uuid        not null default auth.uid(),
  from_stamp text        not null,
  to_stamp   text        not null,
  patch      jsonb       not null,
  created_at timestamptz not null default now(),
  primary key (user_id, from_stamp)
);

alter table public.vc2150_changes enable row level security;
revoke all on public.vc2150_changes from public, anon, authenticated;
grant select, insert, delete on public.vc2150_changes to authenticated;

drop policy if exists vc2150_own_select on public.vc2150_changes;
drop policy if exists vc2150_own_insert on public.vc2150_changes;
drop policy if exists vc2150_own_delete on public.vc2150_changes;
create policy vc2150_own_select on public.vc2150_changes for select to authenticated using (user_id = (select auth.uid()));
create policy vc2150_own_insert on public.vc2150_changes for insert to authenticated with check (user_id = (select auth.uid()));
create policy vc2150_own_delete on public.vc2150_changes for delete to authenticated using (user_id = (select auth.uid()));

-- Aplica un cambio sobre un dato. Cualquier referencia que no exista es un
-- error: se cancela todo y la app envía entonces la copia completa.
--   Objeto: {"k":{campo:valor}, "d":[campos quitados], "p":{campo:cambio}}
--   Lista:  {"a":[ [desde,cuántos] | {"v":valor nuevo} | {"i":posición,"p":cambio} ]}
create or replace function public.vc2150_apply(p_base jsonb, p_patch jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  v_item jsonb; v_key text; v_out jsonb[] := '{}'; v_nested jsonb := '{}';
  v_size int; v_from int; v_count int;
begin
  if p_patch ? 'a' then
    if jsonb_typeof(p_base) is distinct from 'array' then raise exception 'vc2150: se esperaba una lista'; end if;
    v_size := jsonb_array_length(p_base);
    for v_item in select value from jsonb_array_elements(p_patch->'a') loop
      if jsonb_typeof(v_item) = 'array' then
        v_from := (v_item->>0)::int; v_count := (v_item->>1)::int;
        if v_from is null or v_count is null or v_from < 0 or v_count < 1 or v_from + v_count > v_size then raise exception 'vc2150: tramo inexistente'; end if;
        v_out := v_out || array(select e.value from jsonb_array_elements(p_base) with ordinality e(value, n)
          where e.n > v_from and e.n <= v_from + v_count order by e.n);
      elsif v_item ? 'v' then
        v_out := array_append(v_out, v_item->'v');
      else
        v_from := (v_item->>'i')::int;
        if v_from is null or v_from < 0 or v_from >= v_size then raise exception 'vc2150: posición inexistente'; end if;
        v_out := array_append(v_out, public.vc2150_apply(p_base->v_from, v_item->'p'));
      end if;
    end loop;
    return to_jsonb(v_out);
  end if;
  if jsonb_typeof(p_base) is distinct from 'object' or jsonb_typeof(p_patch) is distinct from 'object' then raise exception 'vc2150: se esperaba un objeto'; end if;
  for v_key, v_item in select key, value from jsonb_each(coalesce(p_patch->'p', '{}')) loop
    if not p_base ? v_key then raise exception 'vc2150: campo inexistente'; end if;
    v_nested := v_nested || jsonb_build_object(v_key, public.vc2150_apply(p_base->v_key, v_item));
  end loop;
  return (p_base - array(select jsonb_array_elements_text(coalesce(p_patch->'d', '[]'))))
    || coalesce(p_patch->'k', '{}') || v_nested;
end $$;

-- Sube un cambio. Solo se aplica si la nube sigue en la versión `p_from`,
-- con la misma comprobación atómica que ya usa la app.
create or replace function public.vc2150_push(p_from text, p_to text, p_patch jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_user  public.volley_state.user_id%type := auth.uid();
  v_from  public.volley_state.updated_at%type := p_from;
  v_to    public.volley_state.updated_at%type := p_to;
  v_state jsonb;
begin
  if v_user is null then raise exception 'vc2150: sin sesión' using errcode = '42501'; end if;
  select s.state into v_state from public.volley_state s
    where s.user_id = v_user and s.updated_at = v_from for update;
  if not found then return jsonb_build_object('conflict', true); end if;
  v_state := public.vc2150_apply(v_state, p_patch);
  update public.volley_state s set state = v_state, updated_at = v_to
    where s.user_id = v_user returning s.updated_at into v_to;
  if not found then raise exception 'vc2150: no se ha podido guardar' using errcode = '42501'; end if;
  delete from public.vc2150_changes c where c.user_id = auth.uid()
    and (c.from_stamp = to_jsonb(v_from) #>> '{}' or c.created_at < now() - interval '1 day');
  insert into public.vc2150_changes (user_id, from_stamp, to_stamp, patch)
    values (auth.uid(), to_jsonb(v_from) #>> '{}', to_jsonb(v_to) #>> '{}', p_patch);
  return jsonb_build_object('stamp', to_jsonb(v_to));
end $$;

-- Cambios desde la versión `p_from`. Si falta alguno (por ejemplo, porque ha
-- escrito una versión anterior de la app) pide bajar la copia completa.
create or replace function public.vc2150_since(p_from text)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  v_from  public.volley_state.updated_at%type := p_from;
  v_now   text; v_at text; v_next record; v_size bigint := 0; v_out jsonb[] := '{}';
begin
  select to_jsonb(s.updated_at) #>> '{}' into v_now from public.volley_state s where s.user_id = auth.uid();
  v_at := to_jsonb(v_from) #>> '{}';
  if v_now is null then return jsonb_build_object('full', true); end if;
  while v_at <> v_now loop
    select c.to_stamp, c.patch into v_next from public.vc2150_changes c where c.user_id = auth.uid() and c.from_stamp = v_at;
    if not found then return jsonb_build_object('full', true); end if;
    v_out := array_append(v_out, v_next.patch); v_at := v_next.to_stamp;
    v_size := v_size + length(v_next.patch::text);
    if v_size > 2000000 or cardinality(v_out) > 500 then return jsonb_build_object('full', true); end if;
  end loop;
  return jsonb_build_object('stamp', v_now, 'patches', to_jsonb(v_out));
end $$;

revoke all on function public.vc2150_apply(jsonb, jsonb), public.vc2150_push(text, text, jsonb), public.vc2150_since(text) from public, anon;
grant execute on function public.vc2150_apply(jsonb, jsonb), public.vc2150_push(text, text, jsonb), public.vc2150_since(text) to authenticated;

commit;

notify pgrst, 'reload schema';
