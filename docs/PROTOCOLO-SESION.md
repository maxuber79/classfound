# Protocolo de sesión

Funciona igual en **Claude Code** y **Codex** porque ambos leen `AGENTS.md`. Un comando se activa cuando
el mensaje es exactamente la palabra (`iniciar`, `cerrar`). En Claude Code también están los atajos
`/iniciar` y `/cerrar` (`.claude/commands/`); en Codex escribe la palabra sin barra.

Ningún comando hace commit, push ni deploy. Este proyecto **no** registra horas.

## Modelo sugerido

Antes de una tarea, el asistente recomienda un modelo con una razón breve. **No cambia de modelo por su
cuenta** y no bloquea: si el activo es menor, avisa y continúa salvo que el usuario diga lo contrario.

| Trabajo | Claude Code | Codex |
|---|---|---|
| `iniciar`, lectura, cierre breve | Haiku o Sonnet | modelo rápido (p. ej. GPT-6.2 Sol) |
| Tarea, corrección o mejora acotada | Sonnet | modelo rápido |
| Seguridad, RLS, migraciones, Edge Functions, refactor transversal | Opus | modelo de razonamiento alto (p. ej. GPT-6.2 Astra) |

Los nombres exactos dependen de los modelos disponibles en cada herramienta.

## iniciar

Solo lectura.

1. Leer `docs/seguimiento/HANDOFF.md`, `docs/seguimiento/BACKLOG.md`, las últimas 3 entradas de `docs/seguimiento/PROGRESS.md` y `docs/seguimiento/DECISIONS.md`.
2. `git status` y `git log --oneline -5`: rama actual, cambios sin commit y si coinciden con lo que dice el HANDOFF.
3. Si la tarea siguiente toca la BD y hay MCP de Supabase, comprobar que el proyecto esté activo (`get_project`); si está pausado, avisar.
4. Resumir en pocas líneas: dónde quedó el trabajo, pendientes prioritarios (incluidos hallazgos **Alta** abiertos de `docs/05-CALIDAD-Y-DEUDA.md`) y próximo paso sugerido.
5. No modificar archivos ni empezar tareas del backlog sin que el usuario lo pida.

## cerrar

1. Revisar `git status` / `git diff` para saber qué cambió en la sesión (no atribuirse cambios ajenos).
2. `docs/seguimiento/PROGRESS.md`: nueva entrada arriba con fecha, avances, verificaciones realmente ejecutadas y bloqueos.
3. `docs/seguimiento/DECISIONS.md`: agregar decisiones nuevas.
4. `docs/seguimiento/BACKLOG.md`: marcar lo terminado, agregar pendientes nuevos.
5. `docs/seguimiento/HANDOFF.md`: reescribir con estado actual, trabajo incompleto y próxima acción.
6. Si cambió comportamiento, esquema o configuración: actualizar solo los apartados afectados de `docs/0x-*.md` (y el estado de hallazgos en `docs/05`) y agregar entrada en `docs/CHANGELOG.md`.
7. Proponer (sin crear) commit(s) y PR con la plantilla de abajo. Separar en commits distintos el código y los cambios de `docs/`.

## Plantilla de propuesta de PR

```markdown
Título: <tipo>(<alcance>): <resultado concreto>

## Objetivo
- [Problema o necesidad resuelta]

## Cambios incluidos
- [Cambio verificable]

## Verificaciones
- [Ejecutada: resultado / No ejecutada: motivo]

## Impacto y reversión
- [Riesgo y cómo revertir; indicar si hubo cambios en Supabase producción]

## Destino sugerido
- <rama de trabajo> → dev
```

Tipos: `feat`, `fix`, `docs`, `refactor`, `chore`, `security`.
