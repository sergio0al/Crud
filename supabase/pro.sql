-- =====================================================================
-- Plan Pro (2,99 €/mes o 29,99 €/año, cobrado con Stripe).
--
-- Gratis:  1 tabla compartida propia, con hasta 3 miembros (contándote a ti).
--          Modo claro / oscuro / sistema.
-- Pro:     tablas compartidas y miembros sin límite, foto de las tablas,
--          color principal y esquinas personalizados.
-- El owner de la app es siempre Pro.
--
-- Los límites se comprueban aquí, en la base de datos: la app solo los enseña.
-- La tabla "suscripciones" solo la escribe la Edge Function "stripe-webhook" (con la clave de servicio).
-- Necesita schema.sql, compartidos.sql, fotos.sql y seguridad.sql.
-- Pegar en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
-- =====================================================================

-- ---------- Suscripciones ----------
create table if not exists public.suscripciones (
  user_id                uuid primary key references auth.users (id) on delete cascade,
  stripe_customer_id     text unique,
  stripe_subscription_id text unique,
  -- El estado de Stripe: active, trialing, past_due, canceled, unpaid, incomplete...
  estado                 text not null default 'sin_suscripcion',
  periodo                text check (periodo in ('mensual', 'anual')),
  fin_periodo            timestamptz,
  cancela_al_final       boolean not null default false,
  actualizado            timestamptz not null default now()
);

alter table public.suscripciones enable row level security;

-- Cada uno ve solo la suya; nadie la puede tocar desde la app
drop policy if exists "ver mi suscripción" on public.suscripciones;
create policy "ver mi suscripción" on public.suscripciones
  for select to authenticated using (user_id = auth.uid());
revoke all on public.suscripciones from anon;
revoke insert, update, delete, truncate, references, trigger on public.suscripciones from authenticated;

-- Tiempo real: la app se entera al momento de que el pago se ha completado
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'suscripciones') then
    alter publication supabase_realtime add table public.suscripciones;
  end if;
end $$;

-- ---------- ¿Es Pro? ----------
-- past_due: Stripe está reintentando cobrar; se mantiene Pro mientras tanto (Stripe acaba cancelando si no paga)
create or replace function public.es_pro_de(u uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = u and rol = 'owner')
      or exists (select 1 from suscripciones
                 where user_id = u and estado in ('active', 'trialing', 'past_due')
                   and (fin_periodo is null or fin_periodo > now() - interval '1 day'));
$$;
-- Solo la usan otras funciones: nadie puede preguntar desde la web si otra persona es Pro
revoke all on function public.es_pro_de(uuid) from public, anon, authenticated;

-- La del usuario que llama (la usan las políticas de Storage)
create or replace function public.es_pro()
returns boolean language sql stable security definer set search_path = public as $$
  select public.es_pro_de(auth.uid());
$$;
revoke all on function public.es_pro() from public, anon;
grant execute on function public.es_pro() to authenticated;

-- ---------- Límite de tablas compartidas propias ----------
create or replace function public.crear_tablero(nombre text)
returns uuid language plpgsql security definer set search_path = public as $$
declare nuevo uuid;
begin
  if auth.uid() is null then raise exception 'Sesión no válida'; end if;
  if length(trim(coalesce(nombre, ''))) = 0 then raise exception 'El nombre es obligatorio'; end if;
  if not es_pro_de(auth.uid())
     and (select count(*) from tablero_miembros where user_id = auth.uid() and rol = 'propietario') >= 1 then
    raise exception 'PRO: Con el plan gratis puedes tener 1 tabla compartida propia. Hazte Pro para crear todas las que quieras.';
  end if;
  insert into tableros (nombre, creador) values (trim(nombre), auth.uid()) returning id into nuevo;
  insert into tablero_miembros (tablero_id, user_id, rol) values (nuevo, auth.uid(), 'propietario');
  return nuevo;
end;
$$;

-- ---------- Límite de miembros (según el plan del propietario de la tabla) ----------
create or replace function public.invitar_a_tablero(t uuid, correo text)
returns void language plpgsql security definer set search_path = public as $$
declare invitado uuid;
begin
  if not es_propietario(t) then raise exception 'Solo el propietario puede añadir miembros'; end if;
  -- Mensaje genérico: no confirma qué correos tienen cuenta
  select id into invitado from perfiles where lower(email) = lower(trim(correo));
  if invitado is null then raise exception 'No se pudo añadir a esa persona. Comprueba que el correo es el de su cuenta.'; end if;
  if exists (select 1 from tablero_miembros where tablero_id = t and user_id = invitado) then return; end if;
  if not es_pro_de(auth.uid()) and (select count(*) from tablero_miembros where tablero_id = t) >= 3 then
    raise exception 'PRO: Con el plan gratis una tabla puede tener hasta 3 miembros. Hazte Pro para añadir a más personas.';
  end if;
  insert into tablero_miembros (tablero_id, user_id) values (t, invitado) on conflict do nothing;
end;
$$;

revoke all on function public.crear_tablero(text), public.invitar_a_tablero(uuid, text) from public, anon;
grant execute on function public.crear_tablero(text), public.invitar_a_tablero(uuid, text) to authenticated;

-- ---------- Foto de las tablas: solo Pro ----------
create or replace function public.foto_tabla_pro()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and new.foto is not null and new.foto is distinct from old.foto and not es_pro_de(auth.uid()) then
    raise exception 'PRO: La foto de las tablas es del plan Pro.';
  end if;
  return new;
end;
$$;
revoke all on function public.foto_tabla_pro() from public, anon, authenticated;

drop trigger if exists foto_tabla_pro on public.tableros;
create trigger foto_tabla_pro before update of foto on public.tableros
  for each row execute function public.foto_tabla_pro();

-- Subir la imagen de una tabla al almacenamiento: también solo Pro
drop policy if exists "fotos: subir la mía" on storage.objects;
create policy "fotos: subir la mía" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (
    ((storage.foldername(name))[1] = 'perfiles' and (storage.foldername(name))[2] = auth.uid()::text)
    or ((storage.foldername(name))[1] = 'tablas' and public.es_propietario(((storage.foldername(name))[2])::uuid) and public.es_pro())
  ));

drop policy if exists "fotos: cambiar la mía" on storage.objects;
create policy "fotos: cambiar la mía" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (
    ((storage.foldername(name))[1] = 'perfiles' and (storage.foldername(name))[2] = auth.uid()::text)
    or ((storage.foldername(name))[1] = 'tablas' and public.es_propietario(((storage.foldername(name))[2])::uuid) and public.es_pro())
  ));

-- ---------- Temas: color principal y esquinas solo Pro ----------
-- Siempre se puede volver a lo de serie (color null, esquinas "suaves"); el modo claro/oscuro es gratis.
create or replace function public.tema_pro()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or es_pro_de(auth.uid()) then return new; end if;
  if (new.tema ->> 'color') is not null and (new.tema ->> 'color') is distinct from (old.tema ->> 'color') then
    raise exception 'PRO: Los colores personalizados son del plan Pro.';
  end if;
  if coalesce(new.tema ->> 'esquinas', 'suaves') <> 'suaves'
     and (new.tema ->> 'esquinas') is distinct from (old.tema ->> 'esquinas') then
    raise exception 'PRO: Cambiar las esquinas es del plan Pro.';
  end if;
  return new;
end;
$$;
revoke all on function public.tema_pro() from public, anon, authenticated;

drop trigger if exists tema_pro on public.perfiles;
create trigger tema_pro before update of tema on public.perfiles
  for each row execute function public.tema_pro();

notify pgrst, 'reload schema';
