# 06 — Preguntas pendientes

Información que no se puede confirmar desde el código o la BD. Al resolver una, marcarla con fecha y respuesta.

## Seguridad y operación

- [ ] ¿Se rotó la `service_role` que un `AGENTS.md` anterior registraba como expuesta? Si no: rotarla en el panel (Settings → API keys) y actualizar el secreto `SERVICE_ROLE_KEY` de las Edge Functions.
- [ ] ¿La cuenta `super_admin` existente es la única que debe tener ese rol?
- [ ] ¿Se mantiene el registro público abierto o debe pasar a invitación?

## Producto

- [ ] Rol `admin`: ¿se necesita un administrador distinto de `super_admin` (p. ej. por colegio)? Define cómo resolver S7.
- [ ] ¿Un usuario puede pertenecer a más de un curso? Hoy el frontend asume una sola membresía activa.
- [ ] ¿Las categorías deben ser únicas por colegio en vez de globales?
- [ ] La ficha de producto antigua (fuera del repo) menciona pagos en línea y deploy en Vercel/classfund.cl: ¿sigue siendo el objetivo?

## Ramas y entornos

- [ ] ¿Qué rol cumplen `qas` y `main`? El deploy solo usa `dev`.
- [ ] ¿Se creará un proyecto Supabase de desarrollo/staging?

## Propuestas fuera del alcance de la documentación

- `supabase/config.toml`: alinear `verify_jwt` con producción (`false`) para evitar despliegues inconsistentes.
- Eliminar o regenerar `arbol_proyecto.txt` (se eliminó en este kit; regenerar sin `node_modules` si se necesita).
