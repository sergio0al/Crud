-- =====================================================================
-- El chat de las tablas compartidas es solo del plan Pro.
--
-- Cada persona necesita su propia suscripción (el owner de la app siempre la tiene): sin ella no puede
-- leer, escribir ni borrar mensajes, ni le llegan por tiempo real. No se borra nada: al hacerse Pro
-- vuelve a ver los mensajes anteriores de sus tablas.
--
-- Es una política "restrictive": se exige ADEMÁS de las de chat.sql (ser miembro, autor...), así que
-- sigue valiendo aunque se vuelva a ejecutar chat.sql.
-- Necesita chat.sql y pro.sql. Pegar en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
-- =====================================================================

drop policy if exists "chat solo pro" on public.mensajes;
create policy "chat solo pro" on public.mensajes
  as restrictive for all to authenticated
  using ((select public.es_pro()))
  with check ((select public.es_pro()));

notify pgrst, 'reload schema';
