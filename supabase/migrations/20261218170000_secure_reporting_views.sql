-- ============================================================
-- Seguridad: vistas de reportes respetan RLS y no son públicas (S3)
-- ============================================================
-- Problema: course_balance y expense_by_category se ejecutaban con los
-- permisos del dueño (sin security_invoker), saltándose RLS de
-- transactions, y tenían todos los privilegios para anon/authenticated.
-- Con solo la publishable key se leían los saldos de todos los cursos.
--
-- Solución:
--   * security_invoker = true → se aplican las políticas RLS de quien consulta
--     (miembros ven su curso, super_admin ve todo).
--   * Sin acceso para anon; authenticated solo SELECT.
-- ============================================================

ALTER VIEW public.course_balance SET (security_invoker = true);
ALTER VIEW public.expense_by_category SET (security_invoker = true);

REVOKE ALL ON public.course_balance FROM anon, authenticated;
REVOKE ALL ON public.expense_by_category FROM anon, authenticated;

GRANT SELECT ON public.course_balance TO authenticated;
GRANT SELECT ON public.expense_by_category TO authenticated;
