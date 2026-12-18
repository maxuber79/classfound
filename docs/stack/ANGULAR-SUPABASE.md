# Reglas de stack — Angular 20 + Supabase

Referencia para crear o modificar código. Si una regla contradice una convención real del proyecto,
prevalece el proyecto y se registra en `docs/06-PREGUNTAS-PENDIENTES.md`.

## Angular

- **Standalone siempre.** Sin NgModules. Rutas de features con `loadComponent` (lazy).
- **Estado con signals.** `signal()` para estado local, `computed()` para derivados, `asReadonly()` para exponer desde servicios. Nada de getters con `filter/reduce` en plantillas.
- **Inyección con `inject()`**, no por constructor, en código nuevo.
- **Control flow moderno** (`@if`, `@for` con `track`) en plantillas nuevas.
- **Formularios reactivos** con validadores; mostrar errores solo tras `touched`.
- **Componentes de < ~300 líneas.** Separar contenedor (datos, servicios) de presentación (`input()` / `output()`).
- **Servicios por feature** en `features/<feature>/services/`; los componentes no llaman a Supabase directamente.
- **Navegación desde callbacks de Supabase** dentro de `NgZone.run()`.
- **Formato:** moneda CLP y fechas con locale `es-CL`.

## Supabase (cliente)

- Un solo cliente: `inject(SupabaseService).client`. Nunca `createClient` en otro lugar.
- **Tipado:** `Tables<'transactions'>`, `TablesInsert<…>`, `Enums<'course_role_enum'>` desde `core/models/database.types.ts`. Si cambia el esquema, regenerar el archivo.
- Seleccionar columnas explícitas en consultas nuevas; evitar `select('*')` en listados.
- Paginar con `.range()` y contar con `{ count: 'exact', head: true }`.
- Agregados (saldos, totales) en SQL: vistas con `security_invoker` o funciones RPC.
- Siempre revisar `{ error }` y lanzar o mostrar un toast; no dejar promesas sin manejar.
- Storage: buckets privados + `createSignedUrl` con expiración corta.

## Supabase (base de datos)

- **RLS obligatorio** en toda tabla nueva (el event trigger `rls_auto_enable` lo activa, pero sin políticas nadie accede).
- Reutilizar helpers: `is_super_admin()`, `is_course_member(course_id)`, `has_course_role(course_id, rol)`.
- Funciones `SECURITY DEFINER` con `SET search_path = public`.
- RLS no restringe columnas: proteger columnas sensibles con triggers (ver `protect_profile_privileged_columns`).
- Vistas: `WITH (security_invoker = true)`; revisar grants a `anon`.
- Cambios solo por migración versionada en `supabase/migrations/`.

## Edge Functions (Deno)

- Runtime Deno, imports `npm:` / `jsr:`; no Node.
- Autenticar al llamador en el código (`auth.getUser(token)` + perfil activo); no confiar en `verify_jwt` (está desactivado).
- Validar entradas contra los enums de la BD antes de usar `service_role`.
- No loguear contraseñas, tokens ni bodies completos. No devolver `err.message` internos al cliente.
- Responder JSON con `success` y `message`; manejar `OPTIONS` (CORS).
- Revertir pasos previos si un paso posterior falla (p. ej. borrar el usuario de Auth si falla el perfil).

## Antipatrones a evitar

- Confiar en guards de Angular como control de acceso.
- `const DEBUG = true` y `console.log` de sesiones o datos personales.
- Lógica de negocio y llamadas a Supabase dentro de componentes de página.
- Sumar montos en el cliente sobre listas completas.
- Editar `database.types.ts` a mano.

## Checklist antes de dar una tarea por terminada

- [ ] `npx ng build --configuration development` compila sin errores nuevos.
- [ ] Si cambió el esquema: migración creada, aplicada con autorización, tipos regenerados, `docs/03` actualizado.
- [ ] Si cambió una Edge Function: desplegada con `verify_jwt: false` (con autorización) y probada.
- [ ] Sin secretos ni logs de depuración nuevos.
- [ ] Docs afectados y `docs/CHANGELOG.md` actualizados.
