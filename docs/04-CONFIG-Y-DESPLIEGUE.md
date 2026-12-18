# 04 — Configuración y despliegue

## Entornos

| Entorno | Frontend | Backend |
|---|---|---|
| Local | `npm start` → http://localhost:4200 | Supabase de producción (no hay proyecto de staging) |
| Prueba pública | GitHub Pages: https://maxuber79.github.io/classfound/ | Supabase de producción |

> ⚠️ No hay base de datos de desarrollo separada: cualquier prueba local escribe en producción.

Configuración del frontend: `src/environments/environment.ts` (URL de Supabase y **publishable key**).
`production: false` fijo y no existe `environment.prod.ts` ni `fileReplacements`. Fuente: `angular.json`.

## Ramas

Ramas locales: `dev` (trabajo), `qas`, `main`; remoto `origin` → `github.com/maxuber79/classfound`
(`origin/HEAD` → `main`). El deploy se dispara solo con push a `dev`.

> ⚠️ No determinable desde el repositorio: el uso real de `qas` y `main` (no tienen workflow asociado).

## CI/CD — GitHub Pages

Fuente: `.github/workflows/github-pages.yml`.

1. Disparador: `push` a `dev` o manual (`workflow_dispatch`).
2. Node 22, `npm ci`, `npm run build -- --base-href /classfound/`.
3. Copia `index.html` → `404.html` (fallback SPA) y crea `.nojekyll`.
4. Publica `dist/tesoreria-cursos-app/browser`.

No hay pasos de lint ni tests en el pipeline.

Avisos conocidos del build de producción (no bloquean): bundle inicial ≈1,09 MB (aviso en 1 MB);
`login.scss` y `transactions.scss` superan el presupuesto de 4 kB por componente.

## Supabase

| Tema | Detalle |
|---|---|
| Proyecto | `jofowipydkgirgaeybia` · plan gratuito · se **pausa** tras ~7 días sin actividad (reactivar desde el panel o con MCP `restore_project`) |
| Auth — URLs | Site URL y redirect URLs deben incluir el origen de GitHub Pages y `http://localhost:4200` |
| Auth — plantillas | Reset password, confirm signup e invite user con branding propio (panel → Authentication → Email Templates) |
| Edge Functions — secretos | `PROJECT_URL`, `SERVICE_ROLE_KEY`, `RESEND_API_KEY` (opcional) |
| Edge Functions — JWT | Desplegar con `verify_jwt: false` (ver [03-DATOS-SUPABASE.md](03-DATOS-SUPABASE.md#edge-functions)) |

### Desplegar una Edge Function

Requiere autorización. Opciones:

```powershell
D:\PROGRAMAS\supabase_windows_amd64\supabase.exe functions deploy create-user-admin --project-ref jofowipydkgirgaeybia --no-verify-jwt
```

o con el MCP de Supabase (`deploy_edge_function`, `verify_jwt: false`), incluyendo `index.ts` y `deno.json`.

### Cambios de esquema

1. Crear `supabase/migrations/AAAAMMDDHHMMSS_nombre.sql`.
2. Revisar el SQL con el usuario y aplicarlo (MCP `apply_migration` o SQL Editor). La carpeta `supabase/` del repo no está vinculada al proyecto, así que `supabase db push` no funciona sin `supabase link`.
3. Regenerar tipos: MCP `generate_typescript_types` → `src/app/core/models/database.types.ts`.
4. Actualizar [03-DATOS-SUPABASE.md](03-DATOS-SUPABASE.md) y `docs/CHANGELOG.md`.

## Secretos

- En el frontend solo va la publishable key (`sb_publishable_…`); está bien que esté en el repo.
- `SERVICE_ROLE_KEY` solo existe en los secretos de Edge Functions.
- Un `AGENTS.md` anterior registraba una `service_role` expuesta pendiente de rotar. Ver [06-PREGUNTAS-PENDIENTES.md](06-PREGUNTAS-PENDIENTES.md).
