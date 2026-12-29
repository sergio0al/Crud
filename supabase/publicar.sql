-- =====================================================================
-- Publicar Trazenda: registro abierto (cualquiera puede crearse una cuenta).
-- Sustituye la restricción de seguridad.sql ("las cuentas las crea el owner").
-- Pegar en Supabase → SQL Editor → Run, DESPUÉS de los demás scripts. Se puede ejecutar más de una vez.
--
-- Además, en el panel de Supabase (ver PUBLICAR.md):
--   Authentication → Sign In / Providers → Email: activar "Allow new users to sign up" y "Confirm email"
--   Authentication → URL Configuration: Site URL = la URL publicada y añadirla a "Redirect URLs"
-- =====================================================================

create or replace function public.crear_perfil()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  nombre text := left(trim(coalesce(nullif(new.raw_user_meta_data ->> 'nombre', ''), split_part(new.email, '@', 1))), 60);
begin
  insert into perfiles (id, email, nombre, rol)
  values (
    new.id,
    new.email,
    nombre,
    -- Solo es owner la PRIMERA cuenta de todas (si tiene el correo del owner): si se borra, nadie la "hereda"
    -- registrándose con ese correo (para nombrar otro owner: update perfiles set rol = 'owner' where id = '...')
    case when lower(new.email) = 'hola@alonso.com' and not exists (select 1 from perfiles)
         then 'owner' else 'usuario' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.crear_perfil() from public, anon, authenticated;

-- Con el registro abierto, el nombre lo elige cualquiera: limitarlo (1 a 60 caracteres visibles,
-- sin caracteres invisibles ni de cambio de dirección del texto, que sirven para suplantar a otros)
alter table public.perfiles drop constraint if exists perfiles_nombre_valido;
alter table public.perfiles add constraint perfiles_nombre_valido check (
  length(nombre) <= 60
  and btrim(nombre, E' \t\r\n ​‌‍⁠﻿') <> ''
  and nombre !~ '[‪-‮⁦-⁩​-‏]'
) not valid; -- not valid: no comprueba las cuentas que ya existen, solo los cambios nuevos
