# 03 — Datos y backend Supabase

Proyecto `jofowipydkgirgaeybia` (región `sa-east-1`, Postgres 17). Todo lo de este documento se leyó
directamente de la base de producción el 2026-12-18. Tipos TypeScript equivalentes:
[`src/app/core/models/database.types.ts`](../src/app/core/models/database.types.ts).

> El esquema base **no** está en migraciones: solo están las correcciones del 2026-12-18 en `supabase/migrations/`.
> Para reconstruir el entorno hace falta volcarlo (`supabase db pull`). Ver [05-CALIDAD-Y-DEUDA.md](05-CALIDAD-Y-DEUDA.md).

## Diagrama

```mermaid
erDiagram
  schools ||--o{ courses : "school_id (CASCADE)"
  schools ||--o{ categories : "school_id (SET NULL)"
  courses ||--o{ course_members : "course_id (CASCADE)"
  profiles ||--o{ course_members : "user_id (CASCADE)"
  courses ||--o{ transactions : "course_id (CASCADE)"
  categories ||--o{ transactions : "category_id (SET NULL)"
  profiles ||--o{ transactions : "created_by / updated_by (RESTRICT)"
  transactions ||--o{ receipts : "transaction_id (CASCADE)"
  profiles ||--o{ receipts : "uploaded_by (RESTRICT)"
  auth_users ||--|| profiles : "id (trigger handle_new_user)"
```

## Tablas

`!` = NOT NULL. Todas tienen `id uuid` (`gen_random_uuid()`), salvo `profiles.id`, que es el id de `auth.users`.

| Tabla | Columnas | Restricciones |
|---|---|---|
| `profiles` | `id!`, `full_name!`, `email`, `global_role!` (def. `user`), `is_active!` (def. true), `first_name`, `last_name`, `phone`, `avatar_url`, `created_at!`, `updated_at!` | `email` único |
| `schools` | `name!`, `commune`, `region`, `is_active!`, timestamps | — |
| `courses` | `school_id!`, `name!`, `level`, `section`, `school_year!` (int), `is_active!`, timestamps | único por colegio (`courses_unique_per_school`) |
| `course_members` | `course_id!`, `user_id!`, `role!` (`course_role_enum`), `is_active!`, timestamps | único (usuario, curso) |
| `categories` | `name!`, `type!` (def. `both`), `is_active!`, `school_id` (null = categoría global), timestamps | `name` **único global** |
| `transactions` | `course_id!`, `category_id`, `type!`, `amount!` (numeric), `description!`, `notes`, `transaction_date!` (date), `created_by!`, `updated_by`, timestamps | `CHECK` sobre `amount` |
| `receipts` | `transaction_id!`, `file_path!`, `file_name!`, `mime_type`, `file_size`, `uploaded_by!`, `created_at!` | — |

Volumen al 2026-12-18: 14 perfiles (1 `super_admin`), 8 colegios, 11 cursos, 9 transacciones (datos de prueba).

## Enums

| Enum | Valores |
|---|---|
| `global_role_enum` | `super_admin`, `user` |
| `course_role_enum` | `presidente`, `tesorero`, `secretario`, `apoderado` |
| `category_type_enum` | `income`, `expense`, `both` |
| `transaction_type_enum` | `income`, `expense` |

## Funciones helper (usadas por RLS)

| Función | Tipo | Devuelve true si… |
|---|---|---|
| `is_super_admin()` | SECURITY DEFINER, `search_path=public` | el usuario actual tiene `global_role = 'super_admin'` |
| `is_course_member(p_course_id)` | SECURITY DEFINER | tiene membresía activa en el curso |
| `has_course_role(p_course_id, p_role)` | invoker | tiene ese rol activo en el curso |
| `handle_new_user()` | SECURITY DEFINER, trigger en `auth.users` | crea la fila de `profiles` con rol `user` al registrarse |
| `protect_profile_privileged_columns()` | SECURITY DEFINER, trigger | ver abajo |
| `receipt_object_course_id(p_name)` | SECURITY DEFINER | (devuelve uuid) curso de una ruta de Storage si la transacción de la ruta pertenece a él |
| `rls_auto_enable()` | event trigger | habilita RLS automáticamente en tablas nuevas |
| `set_updated_at()` / `handle_updated_at()` | trigger | actualizan `updated_at` |

## Triggers

| Tabla | Trigger | Momento |
|---|---|---|
| `auth.users` | `on_auth_user_created` → `handle_new_user` | AFTER INSERT |
| `profiles` | `protect_profile_privileged_columns` | BEFORE INSERT/UPDATE: si quien escribe es un usuario común (no `super_admin` y con `auth.uid()`), fuerza `user`/activo al insertar y rechaza cambios de `global_role`, `is_active` o `id` (error `42501`) |
| todas las tablas con `updated_at` | `trg_<tabla>_updated_at` | BEFORE UPDATE |

## Políticas RLS

RLS está habilitado en todas las tablas de `public`. Resumen por tabla (`SA` = `is_super_admin()`):

| Tabla | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| `profiles` | propio o SA | propio (`auth.uid() = id`) | propio o SA (columnas privilegiadas protegidas por trigger) | — |
| `schools` | activos: **público**; miembros del colegio o SA | **público** si `is_active` | SA | SA |
| `courses` | activos: **público**; miembro o SA | **público** si `is_active` | SA | SA |
| `course_members` | miembros del mismo curso o SA | SA | SA | SA |
| `categories` | cualquier autenticado | miembro activo de un curso del colegio, o SA | ídem | ídem |
| `transactions` | miembro del curso o SA | `tesorero` del curso o SA | `tesorero` del curso o SA | solo SA |
| `receipts` | miembro del curso de la transacción o SA | `tesorero` del curso o SA | — | solo SA |

Fuente: `pg_policies`. Riesgos asociados en [05-CALIDAD-Y-DEUDA.md](05-CALIDAD-Y-DEUDA.md#seguridad).

## Vistas

| Vista | Contenido | Observación |
|---|---|---|
| `course_balance` | ingresos, gastos y saldo por `course_id` | `security_invoker = true`: respeta RLS de `transactions`. Solo `authenticated` (SELECT). No la usa el frontend todavía. |
| `expense_by_category` | gasto por curso y categoría | Igual que la anterior. |

## Storage

| Bucket | Público | Límite | Tipos permitidos |
|---|---|---|---|
| `receipts` | No | 2 MB | jpeg, png, webp, pdf |

Ruta de cada archivo (contrato): `<school_id>/<course_id>/<transaction_id>/<timestamp>.<ext>` (`ReceiptsService.uploadReceipt`).

| Operación | Quién |
|---|---|
| SELECT (incluye URL firmada) | miembro activo del curso de la ruta o SA |
| INSERT | `tesorero` del curso de la ruta o SA |
| UPDATE / DELETE | solo SA |

El curso se obtiene con `receipt_object_course_id(name)` (SECURITY DEFINER), que devuelve `NULL` si la
transacción de la ruta no pertenece al curso de la ruta. El frontend usa `createSignedUrl(path, 3600)`.

## Edge Functions

Código en `supabase/functions/`. Ambas se despliegan con `verify_jwt: false` y validan el JWT en su código.
Secretos de entorno: `PROJECT_URL`, `SERVICE_ROLE_KEY` (y `RESEND_API_KEY`, opcional).

| Función | Versión prod | Comportamiento |
|---|---|---|
| `create-user-admin` | v17 | **Modo admin** (JWT de `admin`/`super_admin` activo): crea usuario con el rol pedido; solo un `super_admin` crea `super_admin`. **Modo público** (cualquier otro caso): solo `global_role='user'`; el curso debe existir y estar activo; si el curso ya tiene miembros, el rol se fuerza a `apoderado` y la respuesta trae `notice`. Valida enums, no loguea contraseñas. Crea el usuario con `email_confirm: true`. |
| `delete-user-admin` | v3 | Exige JWT de admin activo; impide borrarse a sí mismo; borra `course_members` → `profiles` → usuario de Auth. |

> `supabase/config.toml` declara `verify_jwt = true` para ambas, pero en producción están en `false`.
> Al desplegar, mantener `false` (el registro público llama sin sesión).
