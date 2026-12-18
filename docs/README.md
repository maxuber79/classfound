# Documentación — ClassFund

Documentación técnica para personas y asistentes IA (Claude Code, Codex). Las reglas operativas para
agentes están en [`AGENTS.md`](../AGENTS.md); aquí está el detalle.

| Dato | Valor |
|---|---|
| Commit analizado | `2f2fd70` (rama `dev`) |
| Fecha del análisis | 2026-12-18 |
| Base de datos | Leída directamente del proyecto Supabase `jofowipydkgirgaeybia` (producción) |
| Stack | Angular 20 · Supabase (Auth, Postgres + RLS, Storage, Edge Functions) · Bootstrap 5 |

## Índice

| Documento | Contenido |
|---|---|
| [01-CONTEXTO.md](01-CONTEXTO.md) | Producto, usuarios, roles y flujos de negocio |
| [02-ARQUITECTURA.md](02-ARQUITECTURA.md) | Estructura Angular, autenticación, guards, rutas y servicios |
| [03-DATOS-SUPABASE.md](03-DATOS-SUPABASE.md) | Tablas, relaciones, enums, RLS, triggers, vistas, Storage y Edge Functions |
| [04-CONFIG-Y-DESPLIEGUE.md](04-CONFIG-Y-DESPLIEGUE.md) | Entornos, CI/CD, secretos y despliegue |
| [05-CALIDAD-Y-DEUDA.md](05-CALIDAD-Y-DEUDA.md) | Hallazgos priorizados y estado de pruebas |
| [06-PREGUNTAS-PENDIENTES.md](06-PREGUNTAS-PENDIENTES.md) | Información que requiere confirmación humana |
| [stack/ANGULAR-SUPABASE.md](stack/ANGULAR-SUPABASE.md) | Reglas de stack, antipatrones y checklist |
| [PROTOCOLO-SESION.md](PROTOCOLO-SESION.md) | `iniciar` / `cerrar`, modelo sugerido y plantilla de PR |
| [seguimiento/](seguimiento/) | `HANDOFF`, `PROGRESS`, `BACKLOG`, `DECISIONS` |
| [CHANGELOG.md](CHANGELOG.md) | Historial de cambios de esta documentación |

## Convenciones

- **Confirmado:** hay evidencia en el código o en la base de datos; se cita la fuente (`Fuente: ruta`).
- **Inferido:** deducción razonable, marcada como `> **Inferido:** …`.
- **No determinable:** `> ⚠️ No determinable desde el repositorio: …` y se registra en `06-PREGUNTAS-PENDIENTES.md`.
- Rutas relativas a la raíz del repo. Los números de línea corresponden al commit analizado.
- No se documentan valores de secretos, solo su existencia y propósito.
- Evitar duplicar: un tema vive en un archivo y los demás enlazan.

## Mantenimiento

- Al cambiar comportamiento, esquema o configuración: actualizar el documento afectado y `CHANGELOG.md` (lo hace el comando `cerrar`).
- Tras cambiar el esquema de la BD: regenerar `src/app/core/models/database.types.ts` y actualizar `03-DATOS-SUPABASE.md`.
- Este kit se adaptó del kit de documentación Fiori del equipo, sin registro de horas ni flujo `dev/qas/prod` de SAP.
