# 01 — Contexto del proyecto

## Propósito

ClassFund ordena la tesorería de cursos escolares en Chile: registrar ingresos y egresos del fondo del
curso, adjuntar comprobantes y ver balances y reportes, para que directivas y apoderados tengan
transparencia sobre el dinero común. Fuente: `README.md`.

## Usuarios y roles

Hay dos niveles de rol. Fuente: enums en la BD (ver [03-DATOS-SUPABASE.md](03-DATOS-SUPABASE.md#enums)).

| Nivel | Rol | Qué puede hacer (según RLS) |
|---|---|---|
| Global (`profiles.global_role`) | `super_admin` | Todo: colegios, cursos, miembros, categorías, transacciones, comprobantes, usuarios |
| Global | `user` | Lo que le permita su rol en el curso |
| Curso (`course_members.role`) | `tesorero` | Crear y editar transacciones y comprobantes de su curso |
| Curso | `presidente`, `secretario`, `apoderado` | Ver transacciones y comprobantes de su curso; gestionar categorías del colegio |

- Un usuario `user` tiene, en la práctica, **una** membresía activa (`AuthService.loadCourseProfile` usa `.single()`). Fuente: `src/app/auth/services/auth.service.ts`.
- Borrar transacciones o comprobantes solo lo puede hacer `super_admin`.
- El frontend también reconoce un rol global `admin`, que **no existe** en la BD. Ver [05-CALIDAD-Y-DEUDA.md](05-CALIDAD-Y-DEUDA.md).

## Flujos principales

1. **Registro público** (`/register`, wizard de 3 pasos): datos personales → colegio y curso (existentes o nuevos) y rol en el curso → confirmación. Crea colegio/curso si son nuevos y llama a la Edge Function `create-user-admin` en modo público. Solo el primer miembro de un curso puede elegir un rol distinto de `apoderado`. Luego inicia sesión automáticamente. Fuente: `src/app/auth/pages/register/register.ts` (`submitWizard`).
2. **Login / recuperación de contraseña:** email + contraseña; recuperación por correo con plantilla propia. Fuente: `auth.service.ts`, `login.guard.ts`.
3. **Administración (super_admin):** CRUD de usuarios (Edge Functions para crear/eliminar), colegios, cursos, categorías y transacciones globales.
4. **Uso en curso:** dashboard con totales del curso, listado de transacciones (`/dashboard/courses/:courseId/transactions`), comprobantes y reportes.

## Alcance actual y pendientes

Implementado: auth, wizard de registro, CRUD de entidades, transacciones con comprobantes (Storage privado
con URLs firmadas), reportes básicos y dashboard.

Pendiente (ver [seguimiento/BACKLOG.md](seguimiento/BACKLOG.md)): email de bienvenida (Resend), login
OAuth, gráficos y exportación a Excel, notificaciones, modal de detalle de curso.

> **Inferido:** una ficha de producto anterior (fuera del repo) describe pagos en línea de apoderados
> y deploy en Vercel; nada de eso existe hoy en el código. Ver [06-PREGUNTAS-PENDIENTES.md](06-PREGUNTAS-PENDIENTES.md).
