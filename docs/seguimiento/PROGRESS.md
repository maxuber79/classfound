# Progreso

Bitácora de sesiones, de la más reciente a la más antigua.

## 2026-12-18

**Avances**
- Revisión técnica completa de la app (frontend, Edge Functions, RLS).
- S1: `create-user-admin` reescrita (modo público / modo admin), desplegada como v17 con `verify_jwt: false`.
- S2: migración `protect_profile_privileged_columns` aplicada en producción.
- Kit de contexto para Claude Code y Codex adaptado del kit Fiori del equipo (sin registro de horas).
- Tipos de BD generados desde Supabase.
- S3: migración `secure_reporting_views` aplicada (vistas con `security_invoker`, sin acceso `anon`).
- S4: migración `secure_receipts_storage` aplicada (Storage `receipts` restringido por curso según la ruta).

**Verificaciones ejecutadas**
- SQL en transacción revertida: un usuario común no puede cambiar su `global_role`; la edición normal de perfil funciona.
- HTTP a la Edge Function sin sesión pidiendo `super_admin` → 403; `course_role` inválido → 400.
- Vistas: anónimo → HTTP 401 (antes 200 con datos de 3 cursos); miembro ve solo su curso; `super_admin` ve todos.
- Storage: tesorero de otro curso ve 0 de 3 archivos (antes 3); presidente ve los 2 de su curso; SA ve 3; tesorero sube a su curso, pero no a uno ajeno ni con transacción ajena; UPDATE no afecta filas. Pruebas en transacción revertida (sin residuos).
- Chequeo de tipos de TypeScript sobre la función (sin Deno local).

**No verificado**
- Registro completo desde la UI y creación de usuario desde el panel admin.

**Bloqueos**
- Ninguno.
