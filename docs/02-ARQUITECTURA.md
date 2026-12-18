# 02 — Arquitectura

## Vista general

```mermaid
flowchart LR
  UI[Angular 20 SPA<br/>GitHub Pages] -->|supabase-js<br/>publishable key + JWT| PG[(Postgres + RLS)]
  UI -->|upload / signed URL| ST[Storage: receipts]
  UI -->|functions.invoke| EF[Edge Functions<br/>create/delete-user-admin]
  EF -->|service_role| PG
  EF -->|admin API| AUTH[Supabase Auth]
  UI -->|signIn / signUp / reset| AUTH
```

La SPA habla directamente con Supabase; la autorización real la imponen las políticas RLS y las Edge
Functions. Los guards de Angular solo controlan la navegación.

## Estructura de carpetas

Fuente: `src/app/`.

```
auth/       guards/ (auth, login, role) · pages/ (login, register, forgot/reset-password, confirm-email) · services/auth.service.ts
core/       services/ (supabase, toast, location)
features/   admin/users · categories · courses · dashboard · profile · receipts · reports · schools · transactions
            └─ cada una con pages/, services/ y models/
shared/     components/toast · models/ (course, course-member, profile, school)
core/models/database.types.ts   tipos generados de la BD
```

Bootstrap: `src/main.ts` → `app.config.ts` (router, `HttpClient`, zone con `eventCoalescing`, `LOCALE_ID = 'es-CL'`).

## Cliente Supabase

`SupabaseService` crea un único cliente con `flowType: 'pkce'`, sesión persistente y
`lock: (n, t, fn) => fn()` (desactiva `navigator.locks` para evitar conflictos con Zone.js).
Fuente: `src/app/core/services/supabase.service.ts`.

> **Inferido:** desactivar el lock puede causar refresh de token concurrente con varias pestañas abiertas.

## Autenticación y estado (`AuthService`)

Fuente: `src/app/auth/services/auth.service.ts`.

| Signal | Significado |
|---|---|
| `session`, `user` | Sesión de Supabase y usuario de Auth |
| `loading` | `true` hasta recibir `INITIAL_SESSION` (o `PASSWORD_RECOVERY`) |
| `profile` | Fila de `profiles` del usuario |
| `profileLoaded` | `true` cuando terminó de cargar el perfil (o no hay sesión) |
| `courseProfile` | Membresía activa en `course_members` (con curso y colegio), solo si `global_role = 'user'` |
| `isAuthenticated`, `isAdmin`, `isSuperAdmin`, `isCourseUser` | Derivadas (`computed`) |

Flujo: `onAuthStateChange` → actualiza sesión → `loadProfile()` → si es `user`, `loadCourseProfile()`.
`PASSWORD_RECOVERY` navega a `/reset-password` dentro de `NgZone.run()`.

## Guards

Fuente: `src/app/auth/guards/`.

| Guard | Espera | Decide |
|---|---|---|
| `authGuard` | `loading = false` | Con sesión → pasa; sin sesión → `/login` |
| `roleGuard` | `loading = false` y `profileLoaded = true` | `admin`/`super_admin` → pasa; otro → `/dashboard/home` |
| `loginGuard` | `loading = false` | Con sesión → `/dashboard`. Si el hash trae `type=recovery` → `/reset-password` |

## Rutas

Fuente: `src/app/app.routes.ts`. Las hijas de `/dashboard` usan `loadComponent` (lazy).

| Ruta | Componente | Guard |
|---|---|---|
| `/login`, `/register`, `/forgot-password` | Login, Register, ForgotPassword | `loginGuard` |
| `/reset-password`, `/confirm-email` | ResetPassword, ConfirmEmail | — |
| `/dashboard` | `Dashboard` (layout) | `authGuard` |
| `/dashboard/home` | DashboardHome | — |
| `/dashboard/admin/users` | UsersPage | `roleGuard` |
| `/dashboard/courses` | CoursePage | `roleGuard` |
| `/dashboard/schools` | SchoolsPage | `roleGuard` |
| `/dashboard/transactions` | TransactionsPage (global) | `roleGuard` |
| `/dashboard/courses/:courseId/transactions` | TransactionsPage (contexto curso) | — |
| `/dashboard/categories`, `/receipts`, `/reports`, `/profile` | páginas homónimas | — |
| `**` | → `/login` | — |

## Servicios por feature

| Servicio | Responsabilidad |
|---|---|
| `admin-users.service.ts` | Listado paginado de perfiles, cambios de rol/estado, invocar `create-user-admin` / `delete-user-admin` |
| `transactions.service.ts` | CRUD de transacciones con joins a categorías, cursos, colegios y comprobantes |
| `receipts.service.ts` | Subida a Storage `receipts`, metadatos en tabla `receipts`, URLs firmadas (1 h) |
| `categories.service.ts`, `school.service.ts`, `course.service.ts` | CRUD de catálogos |
| `dashboard.service.ts` | Totales de dashboard (sumas en el cliente) |
| `profile.service.ts` (profile) | Edición del perfil propio (nombre, teléfono, avatar) |
| `location.service.ts` | Comunas de Chile desde `src/assets/data/comunas-chile.json` (vía `HttpClient`) |
| `toast.service.ts` | Notificaciones en pantalla |

> **Inferido:** existe un `profile.service.ts` duplicado en `features/dashboard/services/`.

## Componentes grandes

`transactions.ts` (≈1.300 líneas), `categories-page.ts` (≈770), `course.ts` (≈650), `register.ts` (≈560):
mezclan tabla, filtros, modales y lógica. Ver [05-CALIDAD-Y-DEUDA.md](05-CALIDAD-Y-DEUDA.md).
