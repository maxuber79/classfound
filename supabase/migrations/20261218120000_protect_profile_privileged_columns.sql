-- ============================================================
-- Seguridad: impedir que un usuario se autoasigne privilegios
-- ============================================================
-- Problema: la política RLS `profiles_update_own_or_super_admin`
-- permite a cualquier usuario autenticado actualizar SU fila completa,
-- incluida la columna global_role. Con el cliente de Supabase desde la
-- consola del navegador bastaba con:
--   supabase.from('profiles').update({ global_role: 'super_admin' }).eq('id', miId)
--
-- RLS no restringe columnas, así que se agrega un trigger BEFORE
-- INSERT/UPDATE que protege las columnas privilegiadas.
--
-- Quién puede modificar global_role / is_active:
--   * super_admin (is_super_admin())
--   * service_role / postgres / supabase_auth_admin (auth.uid() es NULL):
--     Edge Functions con SERVICE_ROLE_KEY, trigger handle_new_user, SQL directo.
-- ============================================================

CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Contextos de servidor (service_role, triggers de auth, SQL directo).
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  -- Un super_admin puede gestionar roles y estado de cualquier perfil.
  IF public.is_super_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- Un usuario común que inserta su propio perfil siempre queda como 'user' activo.
    NEW.global_role := 'user';
    NEW.is_active := true;
    RETURN NEW;
  END IF;

  -- UPDATE por un usuario común
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'No está permitido modificar el id del perfil.'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.global_role IS DISTINCT FROM OLD.global_role THEN
    RAISE EXCEPTION 'No tienes permisos para modificar global_role.'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    RAISE EXCEPTION 'No tienes permisos para modificar is_active.'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_privileged_columns ON public.profiles;

CREATE TRIGGER protect_profile_privileged_columns
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_privileged_columns();

-- La función solo debe ejecutarse como trigger.
REVOKE EXECUTE ON FUNCTION public.protect_profile_privileged_columns() FROM PUBLIC, anon, authenticated;
