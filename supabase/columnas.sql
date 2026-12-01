-- =====================================================================
-- Nombre y color de las columnas de cada tabla compartida.
-- { "por_hacer": { "nombre": "Ideas", "color": "violeta" }, ... }
-- Solo lo cambia el propietario (política "renombrar tablero") y lo ven todos los miembros.
-- El tablero personal lo guarda cada usuario en su perfil (perfiles.tema.columnas): no necesita nada aquí.
-- Pegar en Supabase → SQL Editor → Run. Se puede ejecutar más de una vez.
-- (Necesita compartidos.sql)
-- =====================================================================

alter table public.tableros add column if not exists columnas jsonb not null default '{}'::jsonb;

-- Siempre un objeto y de tamaño razonable (5 columnas con nombre corto y color)
alter table public.tableros drop constraint if exists tableros_columnas_validas;
alter table public.tableros add constraint tableros_columnas_validas
  check (jsonb_typeof(columnas) = 'object' and pg_column_size(columnas) < 2048);

-- Recargar el esquema de la API para que vea la columna nueva
notify pgrst, 'reload schema';
