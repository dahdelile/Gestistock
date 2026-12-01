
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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        ...corsHeaders,
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  if (req.method !== "POST") {
    return response({ error: "Méthode non autorisée." }, 405);
  }

  try {
    // 1. Configuration
    const url = Deno.env.get("SUPABASE_URL");

    const anonKey =
      Deno.env.get("SUPABASE_ANON_KEY") ??
      Deno.env.get("SUPABASE_PUBLISHABLE_KEY");

    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!url || !anonKey || !serviceKey) {
      console.error("Configuration manquante", {
        url: !!url,
        anonKey: !!anonKey,
        serviceKey: !!serviceKey,
      });

      return response({
        error: "Configuration Supabase manquante.",
      }, 500);
    }

    // 2. Vérification de la session
    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return response({ error: "Session non autorisée." }, 401);
    }

    const callerClient = createClient(url, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      global: {
        headers: { Authorization: authorization },
      },
    });

    const {
      data: authData,
      error: authError,
    } = await callerClient.auth.getUser();

    if (authError || !authData.user) {
      console.error("AUTH ERROR:", errorDetails(authError));

      return response({
        error: "Session invalide. Reconnectez-vous.",
      }, 401);
    }

    const authUserId = authData.user.id;

    // 3. Client administrateur
    // IMPORTANT : serviceKey doit être la clé secrète du projet.
    const admin = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // 4. Vérification du profil avec la clé administrateur
    const {
      data: callerProfile,
      error: profileError,
    } = await admin
      .from("profiles")
      .select("id,role,status")
      .eq("id", authUserId)
      .maybeSingle();

    if (profileError) {
      console.error("PROFILE CHECK ERROR:", errorDetails(profileError));

      return response({
        error: "Impossible de vérifier votre profil.",
        details: errorDetails(profileError),
      }, 500);
    }

    if (!callerProfile) {
      return response({
        error: "Profil introuvable pour cet utilisateur.",
        auth_user_id: authUserId,
      }, 403);
    }

    if (callerProfile.status !== "active") {
      return response({ error: "Votre compte est inactif." }, 403);
    }

    // 5. Lecture du corps de la requête
    let body: any;

    try {
      body = await req.json();
    } catch {
      return response({ error: "JSON invalide." }, 400);
    }

    const { action, id, data } = body ?? {};

    if (typeof action !== "string") {
      return response({ error: "Action obligatoire." }, 400);
    }

    // 6. Autorisations
    if (
      !["list", "create", "update", "delete"].includes(action)
    ) {
      return response({ error: "Action inconnue." }, 400);
    }

    if (action !== "list" && callerProfile.role !== "admin") {
      return response({
        error: "Cette opération est réservée à l'administrateur.",
      }, 403);
    }

    // ==========================================
    // LIST
    // ==========================================
    if (action === "list") {
      const { data: users, error } = await admin
        .from("users")
        .select(safeFields)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("LIST ERROR:", errorDetails(error));

        return response({
          error: "Impossible de récupérer les utilisateurs.",
          details: errorDetails(error),
        }, 500);
      }

      return response({
        success: true,
        data: users ?? [],
        count: users?.length ?? 0,
      });
    }

    // ==========================================
    // CREATE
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
          error: "Nom, email et mot de passe obligatoires.",
        }, 400);
      }

      if (data.password.length < 8) {
        return response({
          error: "Le mot de passe doit contenir au moins 8 caractères.",
        }, 400);
      }

      const name = data.name.trim();
      const email = data.email.trim().toLowerCase();
      const role = data.role || "cashier";
      const status = data.status || "active";

      if (!allowedRoles.includes(role)) {
        return response({ error: "Rôle invalide." }, 400);
      }

      if (!allowedStatuses.includes(status)) {
        return response({ error: "Statut invalide." }, 400);
      }

      const { data: authResult, error: authCreateError } =
        await admin.auth.admin.createUser({
          email,
          password: data.password,
          email_confirm: true,
          user_metadata: { name, role },
        });

      if (authCreateError || !authResult.user) {
        console.error("CREATE AUTH ERROR:", errorDetails(authCreateError));

        return response({
          error: authCreateError?.message ?? "Création Auth impossible.",
        }, 400);
      }

      const authId = authResult.user.id;

      const { error: profileCreateError } = await admin
        .from("profiles")
        .upsert({
          id: authId,
          email,
          name,
          role,
          status,
          updated_at: new Date().toISOString(),
        }, { onConflict: "id" });

      if (profileCreateError) {
        console.error("PROFILE CREATE ERROR:", errorDetails(profileCreateError));

        await admin.auth.admin.deleteUser(authId);

        return response({
          error: "Création du profil impossible.",
          details: errorDetails(profileCreateError),
        }, 500);
      }

      const { data: newUser, error: userCreateError } = await admin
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

      if (userCreateError) {
        console.error("USER CREATE ERROR:", errorDetails(userCreateError));

        await admin.from("profiles").delete().eq("id", authId);
        await admin.auth.admin.deleteUser(authId);

        return response({
          error: "Création utilisateur impossible.",
          details: errorDetails(userCreateError),
        }, 500);
      }

      return response({
        success: true,
        data: newUser,
        message: "Utilisateur créé avec succès.",
      });
    }

    // ==========================================
    // UPDATE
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

      const { data: target, error: targetError } = await admin
        .from("users")
        .select("id,auth_user_id,name,email,role,status")
        .eq("id", id)
        .maybeSingle();

      if (targetError) {
        console.error("UPDATE TARGET ERROR:", errorDetails(targetError));

        return response({
          error: "Lecture utilisateur impossible.",
          details: errorDetails(targetError),
        }, 500);
      }

      if (!target) {
        return response({ error: "Utilisateur introuvable." }, 404);
      }

      if (!target.auth_user_id) {
        return response({
          error: "Compte utilisateur non lié à Auth.",
        }, 400);
      }

      if (data.role !== undefined && !allowedRoles.includes(data.role)) {
        return response({ error: "Rôle invalide." }, 400);
      }

      if (
        data.status !== undefined &&
        !allowedStatuses.includes(data.status)
      ) {
        return response({ error: "Statut invalide." }, 400);
      }

      if (
        data.name !== undefined &&
        (typeof data.name !== "string" || !data.name.trim())
      ) {
        return response({ error: "Nom obligatoire." }, 400);
      }

      if (
        data.email !== undefined &&
        (typeof data.email !== "string" || !data.email.trim())
      ) {
        return response({ error: "Email obligatoire." }, 400);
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

      if (data.name !== undefined) updates.name = data.name.trim();
      if (data.email !== undefined) {
        updates.email = data.email.trim().toLowerCase();
      }
      if (data.role !== undefined) updates.role = data.role;
      if (data.status !== undefined) updates.status = data.status;

      if (Object.keys(updates).length === 0 && !data.password) {
        return response({
          error: "Aucune modification à effectuer.",
        }, 400);
      }

      const nextName = String(updates.name ?? target.name);
      const nextEmail = String(updates.email ?? target.email).toLowerCase();
      const nextRole = String(updates.role ?? target.role);
      const nextStatus = String(updates.status ?? target.status);

      const { data: existingAuth, error: authLookupError } =
        await admin.auth.admin.getUserById(target.auth_user_id);

      if (authLookupError || !existingAuth.user) {
        return response({
          error: "Compte Auth introuvable.",
          details: authLookupError?.message ?? null,
        }, 404);
      }

      const authUpdates: Record<string, unknown> = {};

      if (data.email !== undefined) authUpdates.email = nextEmail;
      if (data.password) authUpdates.password = data.password;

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

        if (error) throw error;
      }

      const { data: updatedUser, error: updateError } = await admin
        .from("users")
        .update(updates)
        .eq("id", id)
        .select(safeFields)
        .single();

      if (updateError) throw updateError;

      const { error: profileSyncError } = await admin
        .from("profiles")
        .upsert({
          id: target.auth_user_id,
          email: nextEmail,
          name: nextName,
          role: nextRole,
          status: nextStatus,
          updated_at: new Date().toISOString(),
        }, { onConflict: "id" });

      if (profileSyncError) {
        console.error("PROFILE SYNC ERROR:", errorDetails(profileSyncError));

        return response({
          error: "Utilisateur modifié, mais profil non synchronisé.",
          details: errorDetails(profileSyncError),
        }, 500);
      }

      return response({
        success: true,
        data: updatedUser,
        message: "Utilisateur modifié avec succès.",
      });
    }

    // ==========================================
    // DELETE
    // ==========================================
    if (action === "delete") {
      if (id === undefined || id === null) {
        return response({
          error: "Identifiant obligatoire.",
        }, 400);
      }

      const { data: target, error: targetError } = await admin
        .from("users")
        .select("id,auth_user_id,role,status")
        .eq("id", id)
        .maybeSingle();

      if (targetError) throw targetError;

      if (!target) {
        return response({ error: "Utilisateur introuvable." }, 404);
      }

      const targetAuthId = target.auth_user_id
        ? String(target.auth_user_id)
        : null;

      if (targetAuthId === authUserId) {
        return response({
          error: "Vous ne pouvez pas supprimer votre propre compte.",
        }, 400);
      }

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

      if (targetAuthId) {
        const { error: authDeleteError } =
          await admin.auth.admin.deleteUser(targetAuthId);

        if (authDeleteError && !isMissingAuthUser(authDeleteError)) {
          return response({
            error: "Suppression du compte Auth impossible.",
            details: errorDetails(authDeleteError),
          }, 500);
        }

        const { error: profileDeleteError } = await admin
          .from("profiles")
          .delete()
          .eq("id", targetAuthId);

        if (profileDeleteError) {
          return response({
            error: "Suppression du profil impossible.",
            details: errorDetails(profileDeleteError),
          }, 500);
        }
      }

      const { error: userDeleteError } = await admin
        .from("users")
        .delete()
        .eq("id", id);

      if (userDeleteError) {
        return response({
          error: "Suppression utilisateur impossible.",
          details: errorDetails(userDeleteError),
        }, 500);
      }

      return response({
        success: true,
        message: "Utilisateur supprimé avec succès.",
      });
    }

  } catch (error) {
    console.error("MANAGE USERS ERROR:", errorDetails(error));

    return response({
      error: error instanceof Error
        ? error.message
        : "Erreur interne du serveur.",
    }, 500);
  }
});
