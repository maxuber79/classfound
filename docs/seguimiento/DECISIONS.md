# Decisiones

Una entrada por decisión, de la más reciente a la más antigua.

## Formato

### AAAA-MM-DD. Título breve
- **Decisión:** qué se decidió.
- **Motivo:** por qué.

## Decisiones

### 2026-12-18. Kit de contexto único para Claude Code y Codex
- **Decisión:** `AGENTS.md` es la fuente de verdad; `CLAUDE.md` solo contiene `@AGENTS.md`. Detalle en `docs/`. Sin registro de horas.
- **Motivo:** una sola fuente evita que las instrucciones de cada herramienta diverjan; Codex lee `AGENTS.md` y Claude Code lo importa desde `CLAUDE.md`.

### 2026-12-18. `create-user-admin` con modo público y modo admin
- **Decisión:** la función distingue al llamador por JWT; en modo público solo crea `user` y, si el curso ya tiene miembros, fuerza el rol `apoderado`. Se mantiene `verify_jwt: false`.
- **Motivo:** cerrar la creación anónima de administradores sin romper el wizard de registro, que llama sin sesión.

### 2026-12-18. Proteger columnas de `profiles` con trigger
- **Decisión:** trigger `protect_profile_privileged_columns` en lugar de cambiar la política RLS.
- **Motivo:** RLS no restringe columnas; el trigger permite que el usuario siga editando su perfil sin poder cambiar su rol ni su estado.
