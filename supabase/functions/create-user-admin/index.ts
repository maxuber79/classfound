import "@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const ENABLE_LOGS = true;

/** Roles globales que se pueden solicitar (la BD valida contra su enum). */
const GLOBAL_ROLES = ["user", "admin", "super_admin"];
/** Roles globales con permiso para crear usuarios. */
const ADMIN_ROLES = ["admin", "super_admin"];
/** Valores válidos de course_role_enum. */
const COURSE_ROLES = ["presidente", "tesorero", "secretario", "apoderado"];

/**
 * Headers CORS para permitir llamadas desde frontend.
 */
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

/**
 * Helper de logs controlados por flag.
 * @param {...unknown[]} args Datos a imprimir en consola.
 */
function log(...args: unknown[]): void {
  if (ENABLE_LOGS) {
    console.log(...args);
  }
}

/**
 * Tipo esperado del body de entrada.
 */
interface CreateUserRequest {
  email: string;
  password: string;
  full_name: string;
  global_role: string;
  is_active?: boolean;
  course_id?: string | null;
  course_role?: string | null;
}

/**
 * Helper para responder JSON con headers CORS.
 *
 * @param {number} status Código HTTP
 * @param {Record<string, unknown>} body Cuerpo de respuesta
 * @returns {Response} Response JSON
 */
function jsonResponse(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders
    }
  });
}

function getBearerToken(req: Request): string | null {
  const authorization = req.headers.get("Authorization") ?? "";
  const [scheme, token] = authorization.split(" ");

  if (scheme !== "Bearer" || !token) {
    return null;
  }

  return token;
}

Deno.serve(async (req: Request) => {
  /**
   * Respuesta al preflight CORS.
   */
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders
    });
  }

  try {
    log("🚀 [create-user-admin] Inicio");

    if (req.method !== "POST") {
      return jsonResponse(405, {
        success: false,
        message: "Método no permitido. Usa POST."
      });
    }

    const supabaseUrl = Deno.env.get("PROJECT_URL");
    const serviceRoleKey = Deno.env.get("SERVICE_ROLE_KEY");

    log("🔍 PROJECT_URL existe:", !!supabaseUrl);
    log("🔍 SERVICE_ROLE_KEY existe:", !!serviceRoleKey);

    if (!supabaseUrl || !serviceRoleKey) {
      return jsonResponse(500, {
        success: false,
        message: "Faltan variables de entorno."
      });
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const body: CreateUserRequest = await req.json();
    // ⚠️ Nunca loguear el body completo: contiene la contraseña en texto plano.
    log("📦 Body recibido para:", body?.email, "rol solicitado:", body?.global_role);

    const email = body?.email?.trim();
    const password = body?.password?.trim();
    const fullName = body?.full_name?.trim();
    const requestedGlobalRole = body?.global_role?.trim();
    const requestedIsActive = body?.is_active ?? true;
    const courseId = body?.course_id ?? null;
    const requestedCourseRole = body?.course_role?.trim() ?? null;

    if (!email || !password || !fullName || !requestedGlobalRole) {
      return jsonResponse(400, {
        success: false,
        message: "Debes enviar email, password, full_name y global_role."
      });
    }

    if (password.length < 6) {
      return jsonResponse(400, {
        success: false,
        message: "La contraseña debe tener al menos 6 caracteres."
      });
    }

    if (courseId && !requestedCourseRole) {
      return jsonResponse(400, {
        success: false,
        message: "Si envías course_id, también debes enviar course_role."
      });
    }

    if (!GLOBAL_ROLES.includes(requestedGlobalRole)) {
      return jsonResponse(400, {
        success: false,
        message: "global_role no válido."
      });
    }

    if (requestedCourseRole && !COURSE_ROLES.includes(requestedCourseRole)) {
      return jsonResponse(400, {
        success: false,
        message: "course_role no válido."
      });
    }

    /**
     * Determina si quien llama es un administrador activo.
     * Solo un JWT de usuario válido cuyo perfil sea admin/super_admin activo
     * habilita el "modo administrador". Cualquier otro caso (sin token,
     * anon/publishable key, token inválido o usuario común) es "modo público".
     */
    let callerIsAdmin = false;
    let callerRole: string | null = null;
    const callerToken = getBearerToken(req);

    if (callerToken) {
      const { data: callerData, error: callerError } =
        await supabase.auth.getUser(callerToken);

      if (!callerError && callerData?.user) {
        const { data: callerProfile } = await supabase
          .from("profiles")
          .select("global_role,is_active")
          .eq("id", callerData.user.id)
          .single();

        callerRole = callerProfile?.global_role ?? null;
        callerIsAdmin =
          callerProfile?.is_active === true &&
          ADMIN_ROLES.includes(callerProfile.global_role);
      }
    }

    // Solo un super_admin puede crear otro super_admin.
    if (callerIsAdmin && requestedGlobalRole === "super_admin" && callerRole !== "super_admin") {
      return jsonResponse(403, {
        success: false,
        message: "Solo un super_admin puede crear otro super_admin."
      });
    }

    let globalRole = requestedGlobalRole;
    let isActive = requestedIsActive;
    let courseRole = requestedCourseRole;
    let notice: string | null = null;

    if (!callerIsAdmin) {
      log("🌐 Modo registro público");

      // En registro público nunca se pueden crear cuentas privilegiadas.
      if (requestedGlobalRole !== "user") {
        return jsonResponse(403, {
          success: false,
          message: "No tienes permisos para crear usuarios con ese rol."
        });
      }

      globalRole = "user";
      isActive = true;

      if (courseId) {
        // El curso debe existir y estar activo.
        const { data: course, error: courseError } = await supabase
          .from("courses")
          .select("id")
          .eq("id", courseId)
          .eq("is_active", true)
          .maybeSingle();

        if (courseError || !course) {
          return jsonResponse(400, {
            success: false,
            message: "El curso seleccionado no existe o no está activo."
          });
        }

        // Solo el primer miembro de un curso (quien lo crea) puede elegir su rol.
        // Si el curso ya tiene miembros, el nuevo usuario entra como apoderado
        // y la directiva/admin le asigna otro rol después.
        const { count, error: countError } = await supabase
          .from("course_members")
          .select("id", { count: "exact", head: true })
          .eq("course_id", courseId)
          .eq("is_active", true);

        if (countError) {
          log("❌ Error al contar miembros del curso:", countError);
          return jsonResponse(500, {
            success: false,
            message: "No se pudo validar el curso."
          });
        }

        if ((count ?? 0) > 0 && courseRole !== "apoderado") {
          log("⚠️ Curso con miembros: rol solicitado degradado a apoderado", {
            courseId,
            requested: courseRole
          });
          courseRole = "apoderado";
          notice =
            "El curso ya tiene directiva: te uniste como apoderado. Un administrador puede asignarte otro rol.";
        }
      }
    }

    log("👤 Creando usuario en Auth...");
    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true
      });

    if (authError || !authData.user) {
      log("❌ Error al crear usuario en Auth:", authError);

      return jsonResponse(400, {
        success: false,
        message: authError?.message || "No se pudo crear el usuario en Auth."
      });
    }

    const userId = authData.user.id;
    log("✅ Usuario Auth creado:", userId);

    log("🧾 Guardando perfil en profiles con upsert...");
    const { error: profileError } = await supabase
      .from("profiles")
      .upsert(
        {
          id: userId,
          full_name: fullName,
          email,
          global_role: globalRole,
          is_active: isActive
        },
        {
          onConflict: "id"
        }
      );

    if (profileError) {
      log("❌ Error al guardar profile:", profileError);

      await supabase.auth.admin.deleteUser(userId);

      return jsonResponse(400, {
        success: false,
        message: "No se pudo guardar el perfil del usuario.",
        error: profileError.message
      });
    }

    log("✅ Perfil guardado correctamente");

    if (courseId && courseRole) {
      log("📘 Insertando relación en course_members...");

      const { error: courseMemberError } = await supabase
        .from("course_members")
        .insert({
          course_id: courseId,
          user_id: userId,
          role: courseRole,
          is_active: isActive
        });

      if (courseMemberError) {
        log("❌ Error al insertar course_members:", courseMemberError);

        await supabase.from("profiles").delete().eq("id", userId);
        await supabase.auth.admin.deleteUser(userId);

        return jsonResponse(400, {
          success: false,
          message: "No se pudo asociar el usuario al curso.",
          error: courseMemberError.message
        });
      }

      log("✅ Relación course_members creada correctamente");
    }

    return jsonResponse(200, {
      success: true,
      message: "Usuario creado correctamente.",
      notice,
      user: {
        id: userId,
        email,
        full_name: fullName,
        global_role: globalRole,
        is_active: isActive,
        course_id: courseId,
        course_role: courseRole
      }
    });
  } catch (err) {
    log("💥 Error inesperado:", err);

    return jsonResponse(500, {
      success: false,
      message: "Ocurrió un error inesperado."
    });
  }
});
