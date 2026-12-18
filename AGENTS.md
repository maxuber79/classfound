# AGENTS.md — ClassFund (Tesorería de Cursos)

Guía operativa para asistentes IA (**Claude Code** y **Codex**) y para personas nuevas en el proyecto.
Es la **única fuente de verdad** de reglas para agentes: `CLAUDE.md` solo la importa (`@AGENTS.md`).
Este archivo se carga completo en cada sesión: mantenerlo breve y enlazar el detalle en `docs/`.

## Proyecto

App web para gestionar el fondo de cursos escolares en Chile: colegios, cursos, miembros, categorías,
ingresos/egresos, comprobantes y reportes. Angular 20 (standalone + signals) sobre Supabase
(Auth, Postgres con RLS, Storage, Edge Functions). Deploy de prueba en GitHub Pages.

| Documento | Para qué |
|---|---|
| [docs/README.md](docs/README.md) | Índice y convenciones de la documentación |
| [docs/01-CONTEXTO.md](docs/01-CONTEXTO.md) | Producto, roles y flujos de negocio |
| [docs/02-ARQUITECTURA.md](docs/02-ARQUITECTURA.md) | Estructura Angular, auth, guards, rutas, servicios |
| [docs/03-DATOS-SUPABASE.md](docs/03-DATOS-SUPABASE.md) | **Modelo de datos real**: tablas, enums, RLS, triggers, Storage, Edge Functions |
| [docs/04-CONFIG-Y-DESPLIEGUE.md](docs/04-CONFIG-Y-DESPLIEGUE.md) | Entornos, CI/CD, secretos, despliegue de funciones y migraciones |
| [docs/05-CALIDAD-Y-DEUDA.md](docs/05-CALIDAD-Y-DEUDA.md) | Hallazgos priorizados (seguridad, código, pruebas) |
| [docs/06-PREGUNTAS-PENDIENTES.md](docs/06-PREGUNTAS-PENDIENTES.md) | Lo que no se puede confirmar desde el código |
| [docs/stack/ANGULAR-SUPABASE.md](docs/stack/ANGULAR-SUPABASE.md) | Reglas de stack completas |
| [docs/PROTOCOLO-SESION.md](docs/PROTOCOLO-SESION.md) | Comandos `iniciar` / `cerrar`, modelo sugerido, propuesta de PR |
| `docs/seguimiento/` | Memoria entre sesiones: HANDOFF, PROGRESS, BACKLOG, DECISIONS |

Tipos de la base de datos: [src/app/core/models/database.types.ts](src/app/core/models/database.types.ts)
(generados desde Supabase; no editar a mano).

## Estructura clave

| Ruta | Rol |
|---|---|
| `src/app/app.routes.ts` | Rutas; `/dashboard/**` con `authGuard`, rutas admin con `roleGuard` |
| `src/app/auth/services/auth.service.ts` | Sesión, perfil y membresía de curso en signals |
| `src/app/auth/guards/` | `authGuard`, `roleGuard`, `loginGuard` |
| `src/app/core/services/supabase.service.ts` | Cliente Supabase único (PKCE) |
| `src/app/features/<feature>/{pages,services,models}` | Un módulo por dominio |
| `src/environments/environment.ts` | URL y **publishable key** de Supabase (nunca service_role) |
| `supabase/functions/` | Edge Functions Deno: `create-user-admin`, `delete-user-admin` |
| `supabase/migrations/` | Migraciones SQL versionadas (el esquema base aún no está volcado) |
| `.github/workflows/github-pages.yml` | Deploy a GitHub Pages al hacer push a `dev` |

## Comandos

| Sin preguntar | Requiere autorización explícita |
|---|---|
| `npm start` (dev server :4200) | `npm install` / cambios de dependencias |
| `npx ng build --configuration development` | `git commit`, `git push`, merge, cambio de rama |
| `npx ng build` (producción) | Desplegar Edge Functions (`supabase functions deploy …` o MCP) |
| `git status`, `git diff`, `git log` | Aplicar migraciones o cualquier escritura en la BD de producción |
| Lectura SQL en Supabase (MCP `execute_sql` con `select`) | Reactivar/pausar el proyecto Supabase, cambiar secretos o Auth |

- Windows: usar `npx ng build --configuration development`, no `npm run build -- --configuration …`.
- `npm test` existe pero **no hay pruebas** (solo `app.spec.ts` por defecto). No hay linter configurado.
- CLI de Supabase local: `D:\PROGRAMAS\supabase_windows_amd64\supabase.exe` (no está en PATH).

## Convenciones de código observadas

- Componentes standalone, sin NgModules. Estado con `signal`/`computed`; usar `computed()` en vez de getters con `filter/reduce`.
- Un servicio por feature; los componentes no llaman a Supabase directamente (excepción actual: `register.ts`).
- Tipar consultas con `Tables<'nombre'>` de `database.types.ts` en código nuevo; evitar `any`.
- Textos de UI y comentarios en español; JSDoc en métodos públicos de servicios.
- SCSS por componente o global en `src/assets/scss/`. Bootstrap 5 + Bootstrap Icons.
- Formato de moneda CLP y locale `es-CL` (`LOCALE_ID` en `app.config.ts`).

## Trampas conocidas (detalle en docs/05)

1. **La seguridad real está en RLS y Edge Functions, no en los guards.** Todo cambio de permisos se hace en la BD.
2. Rol `admin`: el frontend lo usa, pero `global_role_enum` solo tiene `super_admin | user`.
3. `create-user-admin` tiene **modo público** (registro, fuerza `global_role='user'`) y **modo admin** (JWT de admin activo). Se despliega con `verify_jwt: false` a propósito; no cambiarlo sin rediseñar el registro.
4. Trigger `protect_profile_privileged_columns`: un usuario común no puede cambiar su `global_role`/`is_active`.
5. Storage `receipts`: el acceso depende de la ruta `<school>/<course>/<transaction>/<archivo>`; no cambiar ese formato sin actualizar `receipt_object_course_id()`.
6. Supabase plan gratuito: el proyecto se **pausa** tras inactividad; si las consultas fallan, revisar su estado.
7. `resetPassword` usa `window.location.origin`, que ignora el base href `/classfound/` de GitHub Pages.
8. Cientos de `console.log` con `DEBUG = true` fijo; no agregar más logs sin bandera.

## Restricciones

- **Secretos:** nunca escribir `service_role`, claves de Resend ni tokens en código, docs o chat. Solo la publishable key va en el frontend.
- **Producción:** no hay ambiente de staging de BD; toda escritura en Supabase es producción → mostrar el SQL o el código y pedir confirmación antes.
- Cambios de esquema: crear archivo en `supabase/migrations/AAAAMMDDHHMMSS_nombre.sql` y luego aplicarlo; tras cambiar tablas, regenerar `database.types.ts`.
- Al cambiar comportamiento, esquema o configuración documentados: actualizar el doc afectado y `docs/CHANGELOG.md`.
- Antes de un commit, verificar que la identidad Git corresponde a quien trabaja; no cambiarla automáticamente.
- Ninguna acción de agente hace commit, push ni deploy por sí sola.

## Reglas de stack (resumen — completas en docs/stack/ANGULAR-SUPABASE.md)

- Supabase solo vía `SupabaseService.client`; operaciones privilegiadas solo en Edge Functions con `SERVICE_ROLE_KEY` de entorno.
- Toda tabla nueva: RLS habilitado + políticas explícitas + helpers `is_super_admin()` / `is_course_member()` / `has_course_role()`.
- Vistas nuevas: `WITH (security_invoker = true)` y sin grants a `anon` salvo que sean públicas a propósito.
- Edge Functions: validar el JWT del llamador en el código, validar enums de entrada, no loguear contraseñas ni devolver errores internos.
- Guards esperan `loading === false` y `profileLoaded === true` antes de decidir.
- Callbacks de Supabase que navegan: envolver en `NgZone.run()`.

## Ciclo de sesión (Claude Code y Codex)

Comandos que se activan cuando el mensaje es **exactamente** esa palabra (sin `/` en Codex):

| Comando | Qué hace |
|---|---|
| `iniciar` | Solo lectura: lee `docs/seguimiento/HANDOFF.md`, `BACKLOG.md`, últimas entradas de `PROGRESS.md`, `git status`; resume estado y próximo paso. |
| `cerrar` | Actualiza `PROGRESS`, `BACKLOG`, `DECISIONS`, `HANDOFF`, docs técnicos afectados y `docs/CHANGELOG.md`; propone (sin crear) título y descripción de PR. |

En Claude Code también existen `/iniciar` y `/cerrar` (`.claude/commands/`). Detalle, modelo sugerido y
plantilla de PR en [docs/PROTOCOLO-SESION.md](docs/PROTOCOLO-SESION.md). Este proyecto **no** lleva registro de horas.
