-- =====================================================================
-- Arreglos de seguridad para una base de datos que ya está en marcha.
-- Pegar en Supabase → SQL Editor → Run, DESPUÉS de los demás scripts. Se puede ejecutar más de una vez.
-- (Los mismos cambios ya están en schema.sql, compartidos.sql, correo.sql... para instalaciones nuevas.)
-- =====================================================================

-- ---------- 1. Permisos de las funciones ----------
-- PostgreSQL deja ejecutar cualquier función nueva a PUBLIC, y anon/authenticated lo heredan:
-- quitarlo solo a anon/authenticated no sirve. Las funciones internas no las puede llamar nadie desde la web.
do $$
declare f text;
begin
  foreach f in array array[
    'public.encolar_correo(uuid,text,uuid,text)', 'public.encolar_entregas()', 'public.interesados(public.proyectos)',
    'public.nombre_de(uuid)', 'public.nombre_estado(text)',
    'public.crear_perfil()', 'public.apuntar_cambio_estado()', 'public.comprobar_asignado()', 'public.desasignar_al_salir()',
    'public.correo_tarea_nueva()', 'public.correo_asignacion()', 'public.correo_cambio_estado()', 'public.correo_comentario()'
  ] loop
    if to_regprocedure(f) is not null then
      execute format('revoke all on function %s from public, anon, authenticated', f);
    end if;
  end loop;

  -- Las que usa la web (o las políticas RLS): solo usuarios con sesión
  foreach f in array array[
    'public.es_owner()', 'public.es_miembro(uuid)', 'public.es_propietario(uuid)', 'public.crear_tablero(text)',
    'public.invitar_a_tablero(uuid,text)', 'public.miembros_tablero(uuid)', 'public.companeros()'
  ] loop
    if to_regprocedure(f) is not null then
      execute format('revoke all on function %s from public, anon', f);
      execute format('grant execute on function %s to authenticated', f);
    end if;
  end loop;
end $$;

-- ---------- 2. Owner: solo la primera cuenta de todas ----------
-- Si la cuenta del owner se borra, nadie se convierte en owner registrándose con ese correo.
-- Además: desactiva los registros públicos en Supabase → Authentication → Sign In / Providers → "Allow new users to sign up".
create or replace function public.crear_perfil()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  -- Solo se crean cuentas desde la página Usuarios (Edge Function admin-usuarios, que pone
  -- app_metadata.creado_por_owner). Un signUp con la clave pública no puede poner app_metadata,
  -- así que se rechaza aunque esté activado "Allow new users to sign up" en Supabase.
  -- Excepción: la primera cuenta de todas, si es la del owner.
  if coalesce((new.raw_app_meta_data ->> 'creado_por_owner')::boolean, false) is not true
     and not (lower(new.email) = 'hola@alonso.com' and not exists (select 1 from perfiles)) then
    raise exception 'Registro desactivado: las cuentas las crea el owner';
  end if;

  insert into perfiles (id, email, nombre, rol)
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data ->> 'nombre', ''), split_part(new.email, '@', 1)),
    case when lower(new.email) = 'hola@alonso.com' and not exists (select 1 from perfiles)
         then 'owner' else 'usuario' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ---------- 3. Enlaces: solo https (se pintan como enlaces en la app) ----------
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'proyectos_origen_enlace_https') then
    alter table public.proyectos add constraint proyectos_origen_enlace_https
      check (origen is null or coalesce(origen ->> 'enlace', '') = '' or origen ->> 'enlace' ~ '^https://') not valid;
  end if;
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'proyectos' and column_name = 'repositorio')
     and not exists (select 1 from pg_constraint where conname = 'proyectos_repositorio_github') then
    alter table public.proyectos add constraint proyectos_repositorio_github
      check (repositorio is null or repositorio ~ '^https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$') not valid;
  end if;
end $$;

-- ---------- 4. Tablas compartidas (solo si ya se ejecutó compartidos.sql) ----------
create or replace function public.proteger_proyecto()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if; -- lo hace el servidor (Edge Functions con la clave de servicio)
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
  else
    if new.user_id is distinct from old.user_id then
      raise exception 'No se puede cambiar quién creó la tarea';
    end if;
    if new.tablero_id is distinct from old.tablero_id and old.user_id <> auth.uid()
       and not (old.tablero_id is not null and es_propietario(old.tablero_id)) then
      raise exception 'Solo quien creó la tarea o el propietario de la tabla puede moverla de tabla';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.proteger_proyecto() from public, anon, authenticated;

do $$
begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'proyectos' and column_name = 'tablero_id') then
    return;
  end if;

  -- Mensaje genérico al invitar: no confirma qué correos tienen cuenta
  create or replace function public.invitar_a_tablero(t uuid, correo text)
  returns void language plpgsql security definer set search_path = public as $f$
  declare invitado uuid;
  begin
    if not es_propietario(t) then raise exception 'Solo el propietario puede añadir miembros'; end if;
    select id into invitado from perfiles where lower(email) = lower(trim(correo));
    if invitado is null then raise exception 'No se pudo añadir a esa persona. Comprueba que el correo es el de su cuenta.'; end if;
    insert into tablero_miembros (tablero_id, user_id) values (t, invitado) on conflict do nothing;
  end;
  $f$;

  -- Una política por acción: borrar una tarea de una tabla solo quien la creó o el propietario de la tabla
  drop policy if exists "mis proyectos" on public.proyectos;
  drop policy if exists "ver proyectos" on public.proyectos;
  create policy "ver proyectos" on public.proyectos
    for select to authenticated
    using ((tablero_id is null and user_id = auth.uid()) or (tablero_id is not null and public.es_miembro(tablero_id)));

  drop policy if exists "crear proyectos" on public.proyectos;
  create policy "crear proyectos" on public.proyectos
    for insert to authenticated
    with check ((tablero_id is null and user_id = auth.uid()) or (tablero_id is not null and public.es_miembro(tablero_id)));

  drop policy if exists "editar proyectos" on public.proyectos;
  create policy "editar proyectos" on public.proyectos
    for update to authenticated
    using ((tablero_id is null and user_id = auth.uid()) or (tablero_id is not null and public.es_miembro(tablero_id)))
    with check ((tablero_id is null and user_id = auth.uid()) or (tablero_id is not null and public.es_miembro(tablero_id)));

  drop policy if exists "borrar proyectos" on public.proyectos;
  create policy "borrar proyectos" on public.proyectos
    for delete to authenticated
    using (
      (tablero_id is null and user_id = auth.uid())
      or (tablero_id is not null and public.es_miembro(tablero_id) and (user_id = auth.uid() or public.es_propietario(tablero_id)))
    );

  drop trigger if exists proteger_proyecto on public.proyectos;
  create trigger proteger_proyecto
    before insert or update on public.proyectos
    for each row execute function public.proteger_proyecto();
end $$;

-- ---------- 5. Límite de correos de prueba (lo usa la Edge Function "correo") ----------
create table if not exists public.correo_pruebas (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ultima  timestamptz not null default now()
);
alter table public.correo_pruebas enable row level security;
revoke all on public.correo_pruebas from anon, authenticated;

-- Comprobación: debe devolver false
-- select has_function_privilege('authenticated', 'public.encolar_correo(uuid,text,uuid,text)', 'execute');
