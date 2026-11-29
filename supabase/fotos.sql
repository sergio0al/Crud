-- =====================================================================
-- Fotos de perfil y fotos de las tablas compartidas.
-- Las imágenes se guardan en Supabase Storage (bucket público "fotos"):
--   perfiles/<id del usuario>/foto.jpg  → solo la sube y cambia ese usuario
--   tablas/<id de la tabla>/foto.jpg    → solo la sube y cambia el propietario de la tabla
-- Pegar en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
-- (Necesita schema.sql y compartidos.sql)
-- =====================================================================

-- ---------- Columnas ----------
alter table public.perfiles add column if not exists foto text;
alter table public.tableros add column if not exists foto text;

-- Solo enlaces a nuestro propio almacenamiento (no se puede poner cualquier URL)
alter table public.perfiles drop constraint if exists perfiles_foto_valida;
alter table public.perfiles add constraint perfiles_foto_valida
  check (foto is null or foto like 'https://%.supabase.co/storage/v1/object/public/fotos/perfiles/%');
alter table public.tableros drop constraint if exists tableros_foto_valida;
alter table public.tableros add constraint tableros_foto_valida
  check (foto is null or foto like 'https://%.supabase.co/storage/v1/object/public/fotos/tablas/%');

-- Cada usuario puede cambiar su nombre, su tema y su foto (ni el rol ni el correo)
revoke update on public.perfiles from authenticated, anon;
grant update (nombre, tema, foto) on public.perfiles to authenticated;

-- ---------- Funciones que devuelven personas: ahora también con su foto ----------
drop function if exists public.companeros();
create function public.companeros()
returns table (id uuid, nombre text, foto text)
language sql stable security definer set search_path = public as $$
  select distinct p.id, p.nombre, p.foto
  from tablero_miembros yo
  join tablero_miembros otro on otro.tablero_id = yo.tablero_id
  join perfiles p on p.id = otro.user_id
  where yo.user_id = auth.uid();
$$;

drop function if exists public.miembros_tablero(uuid);
create function public.miembros_tablero(t uuid)
returns table (user_id uuid, nombre text, email text, rol text, foto text)
language sql stable security definer set search_path = public as $$
  select m.user_id, p.nombre, p.email, m.rol, p.foto
  from tablero_miembros m join perfiles p on p.id = m.user_id
  where m.tablero_id = t and es_miembro(t)
  order by m.rol desc, p.nombre;
$$;

revoke all on function public.companeros(), public.miembros_tablero(uuid) from public, anon;
grant execute on function public.companeros(), public.miembros_tablero(uuid) to authenticated;

-- La foto de una tabla la cambia su propietario con la política "renombrar tablero" que ya existe.

-- ---------- Almacenamiento ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 1048576,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Quién puede subir, cambiar o borrar cada foto (verlas puede cualquiera: el bucket es público)
drop policy if exists "fotos: subir la mía" on storage.objects;
create policy "fotos: subir la mía" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (
    ((storage.foldername(name))[1] = 'perfiles' and (storage.foldername(name))[2] = auth.uid()::text)
    or ((storage.foldername(name))[1] = 'tablas' and public.es_propietario(((storage.foldername(name))[2])::uuid))
  ));

drop policy if exists "fotos: cambiar la mía" on storage.objects;
create policy "fotos: cambiar la mía" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (
    ((storage.foldername(name))[1] = 'perfiles' and (storage.foldername(name))[2] = auth.uid()::text)
    or ((storage.foldername(name))[1] = 'tablas' and public.es_propietario(((storage.foldername(name))[2])::uuid))
  ));

drop policy if exists "fotos: borrar la mía" on storage.objects;
create policy "fotos: borrar la mía" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (
    ((storage.foldername(name))[1] = 'perfiles' and (storage.foldername(name))[2] = auth.uid()::text)
    or ((storage.foldername(name))[1] = 'tablas' and public.es_propietario(((storage.foldername(name))[2])::uuid))
  ));

-- Para que funcione el "upsert" (sustituir la foto) hace falta poder leer el archivo propio
drop policy if exists "fotos: ver" on storage.objects;
create policy "fotos: ver" on storage.objects for select to authenticated
  using (bucket_id = 'fotos');
