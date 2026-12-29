# Trazenda

Tablero de tareas y proyectos: tablero personal, tablas compartidas con chat en tiempo real, comentarios, avisos e integración con Google Classroom, Moodle y GitHub. Gratis, con un plan **Pro** opcional.

Hecho con React + Vite + Tailwind/daisyUI, y Supabase (base de datos, usuarios, almacenamiento y Edge Functions). Los pagos van con Stripe.

## Desarrollo

```powershell
npm install
```

```powershell
Copy-Item .env.example .env.local
```

Rellena `.env.local` con los datos de tu proyecto de Supabase y arranca:

```powershell
npm run dev
```

## Publicar

Todo el proceso (Supabase, Stripe, Vercel y lo legal) está en **[PUBLICAR.md](PUBLICAR.md)**.

Otras guías: [CLASSROOM.md](CLASSROOM.md) (conectar Google Classroom).
