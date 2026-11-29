-- =====================================================================
-- Chat de cada tabla compartida: mensajes que solo ven sus miembros.
-- Necesita compartidos.sql. Pegar en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
-- =====================================================================

create table if not exists public.mensajes (
  id         uuid primary key default gen_random_uuid(),
  tablero_id uuid not null references public.tableros (id) on delete cascade,
  user_id    uuid references auth.users (id) on delete set null default auth.uid(),
  texto      text not null check (length(trim(texto)) > 0 and length(texto) <= 2000),
  creado     timestamptz not null default now()
);
create index if not exists mensajes_tablero_idx on public.mensajes (tablero_id, creado desc);

-- El autor y la fecha los pone el servidor; un mensaje no se puede editar ni cambiar de tabla
create or replace function public.proteger_mensaje()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.creado := now();
    return new;
  end if;
  raise exception 'Los mensajes no se pueden editar';
end;
$$;
revoke all on function public.proteger_mensaje() from public, anon, authenticated;

drop trigger if exists proteger_mensaje on public.mensajes;
create trigger proteger_mensaje
  before insert or update on public.mensajes
  for each row execute function public.proteger_mensaje();

-- ---------- Seguridad (RLS) ----------
alter table public.mensajes enable row level security;

drop policy if exists "ver mensajes" on public.mensajes;
create policy "ver mensajes" on public.mensajes
  for select to authenticated using (public.es_miembro(tablero_id));

drop policy if exists "escribir mensajes" on public.mensajes;
create policy "escribir mensajes" on public.mensajes
  for insert to authenticated
  with check (user_id = auth.uid() and public.es_miembro(tablero_id));

-- Cada uno borra los suyos; el propietario de la tabla puede borrar cualquiera
drop policy if exists "borrar mensajes" on public.mensajes;
create policy "borrar mensajes" on public.mensajes
  for delete to authenticated
  using (public.es_miembro(tablero_id) and (user_id = auth.uid() or public.es_propietario(tablero_id)));

-- Sin política de update: nadie puede editar mensajes
revoke update on public.mensajes from anon, authenticated;
revoke all on public.mensajes from anon;

-- ---------- Tiempo real ----------
-- (con RLS, al borrar solo llega el id del mensaje: la app lo quita de la lista si lo tiene)
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'mensajes') then
    alter publication supabase_realtime add table public.mensajes;
  end if;
end $$;

-- Que la API vea la tabla nueva al momento (si no, puede tardar en aparecer)
notify pgrst, 'reload schema';
