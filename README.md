# Edutech · Piloto Química 2º Bachillerato

Web online (no app instalable) para que un alumno practique con un banco de ejercicios revisado por el profesor.
Piloto: Química de 2º de Bachillerato (LOMLOE), orientada a la PAU de Madrid. El diseño completo está en la especificación del proyecto.

**Sin API de IA en el piloto.** Los ejercicios los genera el profesor con su skill de Claude (dentro de su suscripción), los sube como `.json` (o `.zip` con SVG) en `/profesor/importar` y entran «en revisión» hasta que los publica.

## Stack
Next.js 15 (App Router) + TypeScript + Tailwind · KaTeX con mhchem · Supabase (Postgres, Auth, RLS; región UE) · Vercel.

## Puesta en marcha
1. `cp .env.example .env.local` y rellena la URL del proyecto, la clave publishable (`sb_publishable_...`) y la secret (`sb_secret_...`). Los nombres antiguos (`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) siguen funcionando.
2. En Supabase (SQL editor): ejecuta `supabase/migrations/0001_init.sql` y después `supabase/seed.sql` (temario de 12 temas).
3. Crea tu usuario (Auth > Users) y márcalo como profesor:
   `update public.profiles set rol = 'profesor' where email = 'tu@correo';`
   y dale acceso: `insert into public.acceso_asignaturas select p.id, n.id from public.profiles p, public.nodos_temario n where p.rol='profesor' and n.slug='quimica-2bach-es';`
4. En Auth > URL Configuration añade `NEXT_PUBLIC_SITE_URL/auth/callback` como redirect.
5. `npm install && npm run dev`.

Tests: `npm test` · Tipos: `npm run lint`.

## Estructura
- `src/app/alumno` — panel, lista por tema (filtros), resolutor de ejercicios.
- `src/app/profesor` — panel, importar JSON, revisión y publicación, progreso y reportes, invitar alumnos.
- `src/lib/exercise-schema.ts` — validación del formato del archivo (ver `docs/formato-ejercicios.md`).
- `src/lib/check-answer.ts` — corrección numérica (con margen %) y de opción múltiple.
- `supabase/` — esquema con seguridad por fila y temario inicial.
- `examples/ejercicios-ejemplo.json` — ejemplo válido (tema 3, Lewis).

El prototipo anterior (Streamlit + Groq, Matemáticas IAL Edexcel) se sustituye; sigue en el historial de git.
