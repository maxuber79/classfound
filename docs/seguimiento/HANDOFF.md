# Handoff

Información exacta para retomar el trabajo en otra sesión. Se reescribe en cada `cerrar`.

## Estado al cerrar (2026-12-18)

- Corregidos en producción los fallos S1, S2, S3 y S4 (ver `docs/05-CALIDAD-Y-DEUDA.md`): `create-user-admin` v17 y trigger `protect_profile_privileged_columns`.
- Instalado el kit de contexto (`AGENTS.md`, `CLAUDE.md`, `docs/`, `.claude/commands/`) y generados los tipos `src/app/core/models/database.types.ts`.
- **Nada de esto está commiteado** en `dev`.

## Contexto para retomar

- El proyecto Supabase se reactivó el 2026-12-18; en plan gratuito se pausa tras inactividad.
- Falta prueba manual: registro desde la app y creación de usuario desde el panel admin con la nueva Edge Function.
- No quedan hallazgos **Alta** abiertos. Siguen abiertos S5 (altas anónimas de colegios/cursos), S6 y S7.

## Próxima acción

1. Revisar y commitear los cambios (separar: Edge Function + migración / kit de documentación).
2. Responder las preguntas de `docs/06-PREGUNTAS-PENDIENTES.md` (sobre todo la rotación de `service_role`).
3. Decidir el modelo de roles (S7) y corregir S5.
