# Backlog

Los hallazgos técnicos se detallan en [`../05-CALIDAD-Y-DEUDA.md`](../05-CALIDAD-Y-DEUDA.md); aquí solo se enlazan.

## Pendientes

- [ ] Commitear corrección de seguridad y kit de documentación.
- [ ] Prueba manual de registro y creación de usuarios con `create-user-admin` v17.
- [ ] Mostrar el `notice` de la Edge Function en la pantalla de registro.
- [ ] Volcar el esquema base a migraciones (`supabase db pull`) — [C5](../05-CALIDAD-Y-DEUDA.md#c5).

## Bugs y seguridad

- [x] [S3](../05-CALIDAD-Y-DEUDA.md#s3) Vistas legibles por `anon` (Alta) — resuelto 2026-12-18.
- [x] [S4](../05-CALIDAD-Y-DEUDA.md#s4) Storage `receipts` abierto entre cursos (Alta) — resuelto 2026-12-18.
- [ ] [S5](../05-CALIDAD-Y-DEUDA.md#s5) Altas anónimas de colegios y cursos.
- [ ] [S7](../05-CALIDAD-Y-DEUDA.md#s7) Unificar modelo de roles (`admin`).
- [ ] [C7](../05-CALIDAD-Y-DEUDA.md#c7) `resetPassword` ignora base href.

## Mejoras

- [ ] [C1](../05-CALIDAD-Y-DEUDA.md#c1) / [C2](../05-CALIDAD-Y-DEUDA.md#c2) Dividir componentes grandes y pasar a `computed()`.
- [ ] [C3](../05-CALIDAD-Y-DEUDA.md#c3) `LoggerService` + `environment.prod.ts`.
- [ ] [C4](../05-CALIDAD-Y-DEUDA.md#c4) Paginación y agregados en SQL.
- [ ] [T1](../05-CALIDAD-Y-DEUDA.md#t1) ESLint + pruebas + lint/test en CI.
- [ ] Auditoría de cambios en transacciones (tabla `audit_log`).

## Features de producto

- [ ] Email de bienvenida (Resend; requiere verificar dominio).
- [ ] Login OAuth (Google, Facebook).
- [ ] Reportes con gráficos y exportación a Excel.
- [ ] Notificaciones en la app (`dashboard.ts:184`).
- [ ] Modal de detalle de curso (`course.ts:582`).
- [ ] Cuotas por apoderado (al día / atrasado).
