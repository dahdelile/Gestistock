
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const response = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });

const allowedRoles = ["admin", "manager", "cashier", "stock"];
const allowedStatuses = ["active", "inactive"];

const safeFields = "id,name,email,role,status,created_at";

const errorDetails = (error: any) => ({
  message: error?.message ?? "Erreur inconnue",
  code: error?.code ?? null,
  details: error?.details ?? null,
  hint: error?.hint ?? null,
});

const isMissingAuthUser = (error: any) => {
  const message = String(error?.message ?? "").toLowerCase();

  return (
    error?.status === 404 ||
    error?.code === "user_not_found" ||
    message.includes("user not found") ||
    message.includes("user does not exist")
  );
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  if (req.method !== "POST") {
    return response({ error: "Method not allowed" }, 405);
  }

  try {
    // ==========================================
    // 1. CONFIGURATION SUPABASE
    // ==========================================

    const url = Deno.env.get("SUPABASE_URL");

    const anonKey =
      Deno.env.get("SUPABASE_ANON_KEY") ??
      Deno.env.get("SUPABASE_PUBLISHABLE_KEY");

    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!url || !anonKey || !serviceKey) {
      console.error("Configuration Supabase manquante.");

      return response({
        error: "Server configuration missing",
      }, 500);
    }

    // ==========================================
    // 2. VÉRIFIER LA SESSION
    // ==========================================

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return response({
        error: "Session non autorisée.",
      }, 401);
    }

    const callerClient = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        headers: {
          Authorization: authorization,
        },
      },
    });

    const {
      data: authData,
      error: authError,
    } = await callerClient.auth.getUser();

    if (authError || !authData.user) {
      console.error("AUTH ERROR:", authError?.message);

      return response({
        error: "Session invalide. Reconnectez-vous.",
      }, 401);
    }

    const authUserId = authData.user.id;

    // ==========================================
    // 3. CLIENT ADMINISTRATEUR
    // ==========================================

    const admin = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // ==========================================
    // 4. VÉRIFIER LE PROFIL DU CONNECTÉ
    // ==========================================

    const {
      data: callerProfile,
      error: callerProfileError,
    } = await admin
      .from("profiles")
      .select("id,role,status")
      .eq("id", authUserId)
      .maybeSingle();

    if (callerProfileError) {
      console.error(
        "PROFILE CHECK ERROR:",
        errorDetails(callerProfileError),
      );

      return response({
        error: "Impossible de vérifier votre profil.",
        details: callerProfileError.message,
      }, 500);
    }

    if (!callerProfile) {
      return response({
        error: "Profil administrateur introuvable.",
      }, 403);
    }

    if (callerProfile.status !== "active") {
      return response({
        error: "Votre compte est inactif.",
      }, 403);
    }

    // ==========================================
    // 5. LIRE LA REQUÊTE
    // ==========================================

    let body: any;

    try {
      body = await req.json();
    } catch {
      return response({
        error: "Corps de requête JSON invalide.",
      }, 400);
    }

    const { action, id, data } = body ?? {};

    if (typeof action !== "string") {
      return response({
        error: "Action obligatoire.",
      }, 400);
    }

    // ==========================================
    // 6. VÉRIFIER LES AUTORISATIONS
    // ==========================================

    if (action !== "list" && callerProfile.role !== "admin") {
      return response({
        error: "Cette opération est réservée à l'administrateur.",
      }, 403);
    }

    // ==========================================
    // ACTION LIST
    // ==========================================

    if (action === "list") {
      const {
        data: users,
        error,
      } = await admin
        .from("users")
        .select(safeFields)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("LIST ERROR:", errorDetails(error));

        return response({
          error: "Impossible de récupérer les utilisateurs.",
          details: error.message,
          code: error.code,
        }, 500);
      }

      return response({
        data: users ?? [],
        count: users?.length ?? 0,
      });
    }

    // ==========================================
    // ACTION CREATE
    // ==========================================

    if (action === "create") {
      if (
        typeof data?.name !== "string" ||
        !data.name.trim() ||
        typeof data?.email !== "string" ||
        !data.email.trim() ||
        typeof data?.password !== "string" ||
        !data.password
      ) {
        return response({
          error: "الاسم والبريد وكلمة المرور مطلوبة.",
        }, 400);
      }

      if (data.password.length < 8) {
        return response({
          error: "كلمة المرور يجب أن تكون 8 أحرف على الأقل.",
        }, 400);
      }

      const name = data.name.trim();
      const email = data.email.trim().toLowerCase();
      const role = data.role || "cashier";
      const status = data.status || "active";

      if (!allowedRoles.includes(role)) {
        return response({
          error: "الدور غير صالح.",
        }, 400);
      }

      if (!allowedStatuses.includes(status)) {
        return response({
          error: "الحالة غير صالحة.",
        }, 400);
      }

      // Créer le compte Auth
      const {
        data: authResult,
        error: createAuthError,
      } = await admin.auth.admin.createUser({
        email,
        password: data.password,
        email_confirm: true,
        user_metadata: {
          name,
          role,
        },
      });

      if (createAuthError || !authResult.user) {
        console.error(
          "CREATE AUTH ERROR:",
          errorDetails(createAuthError),
        );

        return response({
          error: createAuthError?.message ?? "Impossible de créer le compte Auth.",
        }, 400);
      }

      const authId = authResult.user.id;

      // Créer le profil
      const {
        error: profileError,
      } = await admin
        .from("profiles")
        .upsert({
          id: authId,
          email,
          name,
          role,
          status,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: "id",
        });

      if (profileError) {
        console.error(
          "PROFILE CREATE ERROR:",
          errorDetails(profileError),
        );

        await admin.auth.admin.deleteUser(authId);

        return response({
          error: "Impossible de créer le profil.",
          details: profileError.message,
          code: profileError.code,
        }, 500);
      }

      // Créer l'utilisateur
      const {
        data: newUser,
        error: userError,
      } = await admin
        .from("users")
        .insert({
          auth_user_id: authId,
          name,
          email,
          role,
          status,
        })
        .select(safeFields)
        .single();

      if (userError) {
        console.error(
          "USER CREATE ERROR:",
          errorDetails(userError),
        );

        await admin.from("profiles").delete().eq("id", authId);
        await admin.auth.admin.deleteUser(authId);

        return response({
          error: "Impossible de créer l'utilisateur.",
          details: userError.message,
          code: userError.code,
        }, 500);
      }

      return response({
        success: true,
        data: newUser,
        message: "Utilisateur créé avec succès.",
      });
    }

    // ==========================================
    // ACTION UPDATE
    // ==========================================

    if (action === "update") {
      if (
        id === undefined ||
        id === null ||
        !data ||
        typeof data !== "object" ||
        Array.isArray(data)
      ) {
        return response({
          error: "Données de modification incomplètes.",
        }, 400);
      }

      const {
        data: target,
        error: targetError,
      } = await admin
        .from("users")
        .select("id,auth_user_id,name,email,role,status")
        .eq("id", id)
        .maybeSingle();

      if (targetError) {
        console.error("UPDATE TARGET ERROR:", errorDetails(targetError));
        throw targetError;
      }

      if (!target) {
        return response({
          error: "Utilisateur introuvable.",
        }, 404);
      }

      if (!target.auth_user_id) {
        return response({
          error: "Compte utilisateur non lié à Auth.",
        }, 400);
      }

      if (data.role !== undefined && !allowedRoles.includes(data.role)) {
        return response({
          error: "Rôle invalide.",
        }, 400);
      }

      if (
        data.status !== undefined &&
        !allowedStatuses.includes(data.status)
      ) {
        return response({
          error: "Statut invalide.",
        }, 400);
      }

      if (
        data.name !== undefined &&
        (typeof data.name !== "string" || !data.name.trim())
      ) {
        return response({
          error: "Nom obligatoire.",
        }, 400);
      }

      if (
        data.email !== undefined &&
        (typeof data.email !== "string" || !data.email.trim())
      ) {
        return response({
          error: "Email obligatoire.",
        }, 400);
      }

      if (
        data.password !== undefined &&
        data.password !== "" &&
        (typeof data.password !== "string" || data.password.length < 8)
      ) {
        return response({
          error: "Mot de passe : 8 caractères minimum.",
        }, 400);
      }

      const removesAdmin =
        target.role === "admin" &&
        target.status === "active" &&
        (
          (data.role !== undefined && data.role !== "admin") ||
          (data.status !== undefined && data.status !== "active")
        );

      if (removesAdmin) {
        const { count, error } = await admin
          .from("users")
          .select("id", { count: "exact", head: true })
          .eq("role", "admin")
          .eq("status", "active");

        if (error) throw error;

        if ((count ?? 0) <= 1) {
          return response({
            error: "Impossible de désactiver le dernier administrateur.",
          }, 400);
        }
      }

      const updates: Record<string, unknown> = {};

      if (data.name !== undefined) {
        updates.name = data.name.trim();
      }

      if (data.email !== undefined) {
        updates.email = data.email.trim().toLowerCase();
      }

      if (data.role !== undefined) {
        updates.role = data.role;
      }

      if (data.status !== undefined) {
        updates.status = data.status;
      }

      if (Object.keys(updates).length === 0 && !data.password) {
        return response({
          error: "Aucune modification à effectuer.",
        }, 400);
      }

      const nextName = String(updates.name ?? target.name);
      const nextEmail = String(updates.email ?? target.email).toLowerCase();
      const nextRole = String(updates.role ?? target.role);
      const nextStatus = String(updates.status ?? target.status);

      // Vérifier que le compte Auth existe
      const {
        data: existingAuth,
        error: authLookupError,
      } = await admin.auth.admin.getUserById(target.auth_user_id);

      if (authLookupError || !existingAuth.user) {
        console.error("UPDATE AUTH LOOKUP ERROR:", authLookupError?.message);

        return response({
          error: "Le compte Auth de cet utilisateur est introuvable.",
          details: authLookupError?.message ?? null,
        }, 404);
      }

      const authUpdates: Record<string, unknown> = {};

      if (data.email !== undefined) {
        authUpdates.email = nextEmail;
      }

      if (data.password) {
        authUpdates.password = data.password;
      }

      if (data.name !== undefined || data.role !== undefined) {
        authUpdates.user_metadata = {
          ...(existingAuth.user.user_metadata ?? {}),
          name: nextName,
          role: nextRole,
        };
      }

      if (Object.keys(authUpdates).length > 0) {
        const { error } = await admin.auth.admin.updateUserById(
          target.auth_user_id,
          authUpdates,
        );

        if (error) {
          console.error("AUTH UPDATE ERROR:", errorDetails(error));
          throw error;
        }
      }

      const {
        data: updatedUser,
        error: updateError,
      } = await admin
        .from("users")
        .update(updates)
        .eq("id", id)
        .select(safeFields)
        .single();

      if (updateError) {
        console.error("USER UPDATE ERROR:", errorDetails(updateError));
        throw updateError;
      }

      const {
        error: profileError,
      } = await admin
        .from("profiles")
        .upsert({
          id: target.auth_user_id,
          email: nextEmail,
          name: nextName,
          role: nextRole,
          status: nextStatus,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: "id",
        });

      if (profileError) {
        console.error("PROFILE SYNC ERROR:", errorDetails(profileError));

        return response({
          error: "Utilisateur modifié, mais synchronisation du profil impossible.",
          details: profileError.message,
        }, 500);
      }

      return response({
        success: true,
        data: updatedUser,
        message: "Utilisateur modifié avec succès.",
      });
    }

    // ==========================================
    // ACTION DELETE
    // ==========================================

    if (action === "delete") {
      if (id === undefined || id === null) {
        return response({
          error: "Identifiant utilisateur obligatoire.",
        }, 400);
      }

      // 1. Récupérer l'utilisateur
      const {
        data: target,
        error: targetError,
      } = await admin
        .from("users")
        .select("id,auth_user_id,role,status")
        .eq("id", id)
        .maybeSingle();

      if (targetError) {
        console.error("DELETE TARGET ERROR:", errorDetails(targetError));
        throw targetError;
      }

      if (!target) {
        return response({
          error: "Utilisateur introuvable.",
        }, 404);
      }

      const targetAuthId = target.auth_user_id
        ? String(target.auth_user_id)
        : null;

      // 2. Empêcher l'auto-suppression
      if (targetAuthId === authUserId) {
        return response({
          error: "Vous ne pouvez pas supprimer votre propre compte.",
        }, 400);
      }

      // 3. Protéger le dernier administrateur actif
      if (target.role === "admin" && target.status === "active") {
        const { count, error } = await admin
          .from("users")
          .select("id", { count: "exact", head: true })
          .eq("role", "admin")
          .eq("status", "active");

        if (error) throw error;

        if ((count ?? 0) <= 1) {
          return response({
            error: "Impossible de supprimer le dernier administrateur.",
          }, 400);
        }
      }

      // 4. Vérifier puis supprimer le compte Auth s'il existe
      if (targetAuthId) {
        const {
          data: authTarget,
          error: authLookupError,
        } = await admin.auth.admin.getUserById(targetAuthId);

        if (authLookupError && !isMissingAuthUser(authLookupError)) {
          console.error("AUTH LOOKUP ERROR:", errorDetails(authLookupError));

          return response({
            error: "Impossible de vérifier le compte Auth.",
            details: authLookupError.message,
          }, 500);
        }

        if (authTarget?.user) {
          const { error: authDeleteError } =
            await admin.auth.admin.deleteUser(targetAuthId);

          if (authDeleteError && !isMissingAuthUser(authDeleteError)) {
            console.error("AUTH DELETE ERROR:", errorDetails(authDeleteError));

            return response({
              error: "Impossible de supprimer le compte Auth.",
              details: authDeleteError.message,
            }, 500);
          }
        }
      }

      // 5. Supprimer le profil s'il existe
      if (targetAuthId) {
        const { error: profileDeleteError } = await admin
          .from("profiles")
          .delete()
          .eq("id", targetAuthId);

        if (profileDeleteError) {
          console.error(
            "PROFILE DELETE ERROR:",
            errorDetails(profileDeleteError),
          );

          return response({
            error: "Impossible de supprimer le profil.",
            details: profileDeleteError.message,
          }, 500);
        }
      }

      // 6. Supprimer la ligne dans users
      const {
        error: userDeleteError,
      } = await admin
        .from("users")
        .delete()
        .eq("id", id);

      if (userDeleteError) {
        console.error("USER DELETE ERROR:", errorDetails(userDeleteError));

        return response({
          error: "Impossible de supprimer l'enregistrement utilisateur.",
          details: userDeleteError.message,
        }, 500);
      }

      console.log("USER DELETED:", {
        userId: id,
        authUserId: targetAuthId,
      });

      return response({
        success: true,
        message: "Utilisateur supprimé avec succès.",
      });
    }

    return response({
      error: "Action inconnue.",
    }, 400);

  } catch (error) {
    console.error("MANAGE USERS ERROR:", errorDetails(error));

    return response({
      error: error instanceof Error
        ? error.message
        : "Erreur interne du serveur.",
    }, 500);
  }
});
