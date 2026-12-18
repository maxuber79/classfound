# Changelog de la documentación

## 2026-12-18 — S4 resuelto

- Migración `20261218180000_secure_receipts_storage.sql` aplicada; documentado el contrato de rutas de Storage en `03-DATOS-SUPABASE.md`, `AGENTS.md` y `receipts.service.ts`.

## 2026-12-18 — S3 resuelto

- Migración `20261218170000_secure_reporting_views.sql` aplicada; actualizados `03-DATOS-SUPABASE.md`, `05-CALIDAD-Y-DEUDA.md`, `AGENTS.md` y seguimiento.

## 2026-12-18 — Kit inicial (commit analizado `2f2fd70`)

- Creado el kit de contexto para Claude Code y Codex, adaptado del kit de documentación Fiori del equipo (sin horas, sin flujo SAP `dev/qas/prod`, sin plantillas Word).
- `AGENTS.md` reescrito como fuente única; `CLAUDE.md` reducido a `@AGENTS.md` y quitado de `.gitignore`.
- Nuevos: `docs/01`–`06`, `docs/stack/ANGULAR-SUPABASE.md`, `docs/PROTOCOLO-SESION.md`, `docs/seguimiento/*`, `.claude/commands/{iniciar,cerrar}.md`.
- Modelo de datos documentado desde la BD de producción; tipos generados en `src/app/core/models/database.types.ts`.
- Nuevos hallazgos registrados: S3 (vistas sin RLS) y S4 (Storage abierto).
- Eliminado `arbol_proyecto.txt` (29 mil líneas de árbol de archivos, sin valor como contexto).
