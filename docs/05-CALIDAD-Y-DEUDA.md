# 05 — Calidad y deuda técnica

Severidad: **Alta** (riesgo de seguridad o pérdida de datos), **Media** (mantenibilidad/rendimiento relevante), **Baja**.
Estado: **Abierto** / **Resuelto** (con fecha).

## Resumen

| ID | Severidad | Hallazgo | Estado |
|---|---|---|---|
| [S1](#s1) | Alta | `create-user-admin` creaba usuarios con cualquier rol sin autenticación | Resuelto 2026-12-18 |
| [S2](#s2) | Alta | Un usuario podía cambiar su propio `global_role` vía RLS de `profiles` | Resuelto 2026-12-18 |
| [S3](#s3) | Alta | Vistas `course_balance` / `expense_by_category` legibles por `anon` sin RLS | Resuelto 2026-12-18 |
| [S4](#s4) | Alta | Storage `receipts`: cualquier autenticado puede leer/actualizar cualquier comprobante | Resuelto 2026-12-18 |
| [S5](#s5) | Media | `schools` y `courses` aceptan INSERT anónimo | Abierto |
| [S6](#s6) | Media | Registro público crea cuentas con email ya confirmado | Abierto |
| [S7](#s7) | Media | Rol `admin` existe en el frontend pero no en la BD | Abierto |
| [C1](#c1) | Media | Componentes de 600–1.300 líneas | Abierto |
| [C2](#c2) | Media | Getters con `filter/reduce` evaluados en cada detección de cambios | Abierto |
| [C3](#c3) | Media | ~390 `console.log` con `DEBUG = true` fijo; sin `environment.prod.ts` | Abierto |
| [C4](#c4) | Media | Sin paginación ni agregados en SQL; totales calculados en el cliente | Abierto |
| [C5](#c5) | Media | Esquema de BD fuera de migraciones | Abierto |
| [C6](#c6) | Baja | 31 usos de `any`; modelos duplicados | Abierto |
| [C7](#c7) | Baja | `resetPassword` ignora el base href de GitHub Pages | Abierto |
| [T1](#t1) | Media | Sin pruebas automatizadas ni linter | Abierto |

## Seguridad

<a id="s1"></a>**S1 — Resuelto.** La verificación de admin solo corría si llegaba un token válido; sin token se creaba cualquier rol. Se reescribió con modo público y modo admin (v17). Fuente: `supabase/functions/create-user-admin/index.ts`.

<a id="s2"></a>**S2 — Resuelto.** La política `profiles_update_own_or_super_admin` no restringe columnas. Se agregó el trigger `protect_profile_privileged_columns`. Fuente: `supabase/migrations/20261218120000_protect_profile_privileged_columns.sql`.

<a id="s3"></a>**S3 — Resuelto.** Las vistas se ejecutaban con permisos del dueño y tenían `SELECT` para `anon`: con la publishable key se leían los saldos de todos los cursos. Ahora usan `security_invoker = true`, `anon` no tiene acceso y `authenticated` solo `SELECT`. Verificado: anónimo → 401; miembro ve solo su curso; `super_admin` ve todos. Fuente: `supabase/migrations/20261218170000_secure_reporting_views.sql`.

<a id="s4"></a>**S4 — Resuelto.** Las políticas de `storage.objects` solo comprobaban `bucket_id`: cualquier autenticado leía o sobrescribía comprobantes de otros cursos. Ahora la función `receipt_object_course_id(name)` obtiene el curso de la ruta (`<school>/<course>/<transaction>/<archivo>`) solo si la transacción pertenece a ese curso. SELECT: miembro del curso o SA; INSERT: tesorero del curso o SA; UPDATE y DELETE: solo SA. Verificado: tesorero de otro curso ve 0 de 3 archivos (antes 3); miembro ve los de su curso; tesorero no puede subir a un curso ajeno ni mezclar curso propio con transacción ajena. Fuente: `supabase/migrations/20261218180000_secure_receipts_storage.sql`.

<a id="s5"></a>**S5 — Altas anónimas.** `schools_insert_public` y `courses_insert_public` (rol `public`) permiten crear colegios y cursos sin sesión. Lo necesita el wizard de registro, que los crea antes del usuario.
Recomendación: mover esa creación dentro de la Edge Function de registro y restringir el INSERT a SA.

<a id="s6"></a>**S6 — Email sin verificar.** `create-user-admin` usa `email_confirm: true` también en modo público, para permitir el login automático tras registrarse.

<a id="s7"></a>**S7 — Modelo de roles inconsistente.** `AuthService.isAdmin`, `roleGuard` y las Edge Functions aceptan `admin`, pero `global_role_enum` solo tiene `super_admin | user` y RLS solo reconoce `super_admin`. Decidir: agregar `admin` al enum (y a RLS) o eliminarlo del frontend.

## Código

<a id="c1"></a>**C1.** `transactions.ts` (1.292 líneas), `categories-page.ts` (769), `course.ts` (649), `register.ts` (562). Separar en tabla, filtros y modal de formulario.

<a id="c2"></a>**C2.** p. ej. `transactions.ts:279`, `:284`, `:362`, `:366`. Reemplazar por `computed()`.

<a id="c3"></a>**C3.** `const DEBUG = true` en servicios; logs de sesión y perfil completos en consola. Crear un `LoggerService` con niveles y `environment.prod.ts`.

<a id="c4"></a>**C4.** `getTransactions()` trae todo; `dashboard.service.ts` y `reports-page.ts` suman en el cliente. Usar vistas seguras o RPC y paginación por servidor.

<a id="c5"></a>**C5.** Sin `supabase db pull` del esquema base no se puede recrear la BD ni revisar cambios en PR.

<a id="c6"></a>**C6.** Dos `profile.service.ts`; `course.interface.ts` y `school.interface.ts` duplicados en `shared/` y `features/`. Migrar a `Tables<'…'>` de `database.types.ts`.

<a id="c7"></a>**C7.** `auth.service.ts` → `redirectTo: ${window.location.origin}/reset-password` pierde `/classfound/` en GitHub Pages.

Otros: `navigator.locks` desactivado en `SupabaseService`; `categories.name` único global (dos colegios no pueden tener la misma categoría); CORS `*` en Edge Functions; TODOs en `course.ts:582`, `course.ts:591`, `dashboard.ts:184`.

## Pruebas

<a id="t1"></a>**T1.** Solo existe `src/app/app.spec.ts` (por defecto). Karma/Jasmine configurados; sin ESLint ni Prettier aplicados; el pipeline no corre lint ni tests.
Prioridad sugerida: unit tests de guards y `AuthService`; E2E (Playwright) de registro → transacción → comprobante.
