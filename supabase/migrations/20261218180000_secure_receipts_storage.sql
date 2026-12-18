-- ============================================================
-- Seguridad: Storage "receipts" restringido por curso (S4)
-- ============================================================
-- Problema: las políticas de storage.objects para el bucket receipts solo
-- comprobaban bucket_id. Cualquier usuario autenticado podía leer (URL
-- firmada), subir o sobrescribir comprobantes de cualquier curso.
--
-- Contrato de rutas (ReceiptsService.uploadReceipt):
--   <school_id>/<course_id>/<transaction_id>/<timestamp>.<ext>
--
-- Solución: helper que obtiene el course_id de la ruta solo si la
-- transacción de la ruta pertenece a ese curso; políticas basadas en él.
--   SELECT : miembro activo del curso o super_admin
--   INSERT : tesorero del curso o super_admin
--   UPDATE : solo super_admin (la app no sobrescribe archivos)
--   DELETE : solo super_admin (sin cambios)
-- ============================================================

CREATE OR REPLACE FUNCTION public.receipt_object_course_id(p_name text)
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_parts  text[] := string_to_array(p_name, '/');
  v_course uuid;
  v_tx     uuid;
BEGIN
  IF coalesce(array_length(v_parts, 1), 0) < 4 THEN
    RETURN NULL;
  END IF;

  BEGIN
    v_course := v_parts[2]::uuid;
    v_tx     := v_parts[3]::uuid;
  EXCEPTION WHEN invalid_text_representation THEN
    RETURN NULL;
  END;

  IF EXISTS (
    SELECT 1 FROM public.transactions t
    WHERE t.id = v_tx AND t.course_id = v_course
  ) THEN
    RETURN v_course;
  END IF;

  RETURN NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.receipt_object_course_id(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.receipt_object_course_id(text) TO authenticated;

DROP POLICY IF EXISTS storage_receipts_select_authenticated ON storage.objects;
DROP POLICY IF EXISTS storage_receipts_insert_authenticated ON storage.objects;
DROP POLICY IF EXISTS storage_receipts_update_authenticated ON storage.objects;

CREATE POLICY storage_receipts_select_member_or_super_admin
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'receipts'
    AND (
      public.is_super_admin()
      OR public.is_course_member(public.receipt_object_course_id(name))
    )
  );

CREATE POLICY storage_receipts_insert_tesorero_or_super_admin
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'receipts'
    AND (
      public.is_super_admin()
      OR public.has_course_role(public.receipt_object_course_id(name), 'tesorero'::public.course_role_enum)
    )
  );

CREATE POLICY storage_receipts_update_super_admin
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'receipts' AND public.is_super_admin())
  WITH CHECK (bucket_id = 'receipts' AND public.is_super_admin());
