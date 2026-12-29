-- =====================================================================
-- Invitaciones a las tablas compartidas: la otra persona tiene que ACEPTAR.
--
-- Antes, el propietario metía a cualquiera en su tabla solo con su correo, sin preguntarle,
-- y el resultado (funciona / da error, y luego su nombre, correo y foto en la lista de miembros)
-- decía qué correos tienen cuenta. Con el registro abierto, cualquier desconocido podía hacerlo.
--
-- Ahora:
--   - invitar_a_tablero solo apunta una invitación para ese CORREO. Responde igual exista la cuenta
--     o no (no confirma quién usa Trazenda) y el propietario solo ve el correo que escribió.
--   - La persona ve la invitación al entrar (con el nombre de la tabla y de quien invita) y decide:
--     aceptar_invitacion la mete en la tabla; si la rechaza, se borra.
--   - Hasta aceptar no es miembro: no ve la tabla, no aparece en la lista y no le llegan avisos.
--   - Las invitaciones caducan a los 14 días y cada persona puede tener como mucho 20 sin responder.
--
-- Necesita compartidos.sql y pro.sql. Pegar en Supabase → SQL Editor → Run, DESPUÉS de los demás.
-- Se puede ejecutar más de una vez.
-- =====================================================================

-- ---------- Tabla ----------
create table if not exists public.invitaciones (
  id           uuid primary key default gen_random_uuid(), -- clave aleatoria: los borrados en tiempo real solo dejan ver esto
  tablero_id   uuid not null references public.tableros (id) on delete cascade,
  email        text not null check (email = lower(email) and length(email) between 3 and 254),
  invitado_por uuid not null references auth.users (id) on delete cascade,
  creado       timestamptz not null default now(),
  unique (tablero_id, email)
);
create index if not exists invitaciones_email_idx on public.invitaciones (email);
create index if not exists invitaciones_invitado_por_idx on public.invitaciones (invitado_por);

-- ---------- Correo de quien llama (el de su sesión, ya confirmado) ----------
create or replace function public.mi_correo()
returns text language sql stable security definer set search_path = public as $$
  select nullif(lower(auth.jwt() ->> 'email'), '');
$$;

-- ---------- Seguridad (RLS) ----------
alter table public.invitaciones enable row level security;
revoke all on public.invitaciones from anon;
revoke insert, update, truncate, references, trigger on public.invitaciones from authenticated;
grant select, delete on public.invitaciones to authenticated;

-- Las ve el propietario de la tabla (las que ha enviado) y la persona invitada (las suyas)
drop policy if exists "ver invitaciones" on public.invitaciones;
create policy "ver invitaciones" on public.invitaciones
  for select to authenticated
  using (public.es_propietario(tablero_id) or email = public.mi_correo());

-- El propietario la cancela; la persona invitada la rechaza
drop policy if exists "cancelar o rechazar invitaciones" on public.invitaciones;
create policy "cancelar o rechazar invitaciones" on public.invitaciones
  for delete to authenticated
  using (public.es_propietario(tablero_id) or email = public.mi_correo());

-- Nadie las crea ni las cambia a mano: solo invitar_a_tablero (sin políticas de insert ni update)

-- ---------- Invitar (solo el propietario) ----------
create or replace function public.invitar_a_tablero(t uuid, correo text)
returns void language plpgsql security definer set search_path = public as $$
declare c text := lower(trim(coalesce(correo, '')));
begin
  if not es_propietario(t) then raise exception 'Solo el propietario puede invitar a la tabla'; end if;
  if length(c) > 254 or c !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'El correo no es válido'; end if;

  -- Una invitación cada vez por tabla (para que los límites no se salten con peticiones a la vez)
  perform pg_advisory_xact_lock(hashtext('invitar:' || t::text));
  delete from invitaciones where creado < now() - interval '14 days';

  -- Ya es miembro (o eres tú): no se hace nada y no se dice nada distinto
  if exists (select 1 from tablero_miembros m join perfiles p on p.id = m.user_id
             where m.tablero_id = t and lower(p.email) = c) then
    return;
  end if;

  -- Ya estaba invitada: se renueva la fecha
  if exists (select 1 from invitaciones i where i.tablero_id = t and i.email = c) then
    update invitaciones set creado = now() where tablero_id = t and email = c;
    return;
  end if;

  if (select count(*) from invitaciones where invitado_por = auth.uid()) >= 20 then
    raise exception 'Tienes 20 invitaciones sin responder. Espera a que las acepten o cancela alguna.';
  end if;

  -- Plan gratis: hasta 3 miembros contando las invitaciones pendientes
  if not es_pro_de(auth.uid())
     and (select count(*) from tablero_miembros where tablero_id = t)
       + (select count(*) from invitaciones where tablero_id = t) >= 3 then
    raise exception 'PRO: Con el plan gratis una tabla puede tener hasta 3 miembros (contando las invitaciones pendientes). Hazte Pro para añadir a más personas.';
  end if;

  insert into invitaciones (tablero_id, email, invitado_por) values (t, c, auth.uid());
end;
$$;

-- ---------- Mis invitaciones (con el nombre de la tabla y de quien invita) ----------
create or replace function public.mis_invitaciones()
returns table (id uuid, tablero_id uuid, nombre text, foto text, invitado_por text, creado timestamptz)
language sql stable security definer set search_path = public as $$
  select i.id, i.tablero_id, tb.nombre, tb.foto, nombre_de(i.invitado_por), i.creado
  from invitaciones i join tableros tb on tb.id = i.tablero_id
  where i.email = mi_correo()
    and i.creado > now() - interval '14 days'
    and not exists (select 1 from tablero_miembros m where m.tablero_id = i.tablero_id and m.user_id = auth.uid())
  order by i.creado desc;
$$;

-- ---------- Aceptar (solo la persona invitada) ----------
create or replace function public.aceptar_invitacion(invitacion uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare inv invitaciones; propietario uuid;
begin
  if auth.uid() is null then raise exception 'Sesión no válida'; end if;
  select * into inv from invitaciones
  where id = invitacion and email = mi_correo() and creado > now() - interval '14 days';
  if not found then raise exception 'Esta invitación ya no existe o ha caducado'; end if;

  perform pg_advisory_xact_lock(hashtext('invitar:' || inv.tablero_id::text));
  select user_id into propietario from tablero_miembros where tablero_id = inv.tablero_id and rol = 'propietario';
  if not es_pro_de(propietario) and (select count(*) from tablero_miembros where tablero_id = inv.tablero_id) >= 3 then
    raise exception 'Esta tabla ya tiene el máximo de miembros del plan gratis. Pide a su propietario que se haga Pro.';
  end if;

  insert into tablero_miembros (tablero_id, user_id) values (inv.tablero_id, auth.uid()) on conflict do nothing;
  delete from invitaciones where id = invitacion;
  return inv.tablero_id;
end;
$$;

-- ---------- Permisos ----------
revoke all on function public.mi_correo(), public.invitar_a_tablero(uuid, text), public.mis_invitaciones(),
  public.aceptar_invitacion(uuid) from public, anon;
grant execute on function public.mi_correo(), public.invitar_a_tablero(uuid, text), public.mis_invitaciones(),
  public.aceptar_invitacion(uuid) to authenticated;

-- ---------- Tiempo real: la invitación aparece al momento ----------
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'invitaciones') then
    alter publication supabase_realtime add table public.invitaciones;
  end if;
end $$;

notify pgrst, 'reload schema';

-- Comprobación: debe devolver false (nadie puede crear invitaciones a mano)
-- select has_table_privilege('authenticated', 'public.invitaciones', 'insert');
