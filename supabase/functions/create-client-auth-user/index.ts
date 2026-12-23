import { createClient } from "@supabase/supabase-js";
import { requireCapability } from "../_shared/capabilities.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface CreateClientAuthUserRequest {
  email?: string;
  name?: string;
  workspaceId?: string;
  clientUserId?: string;
}

// deno-lint-ignore no-explicit-any
type AdminClient = any;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

function generateTemporaryPassword(): string {
  // Characters without ambiguous ones (0, O, l, 1, I)
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  let password = "";
  for (const b of bytes) {
    password += chars.charAt(b % chars.length);
  }
  return password;
}

const normalizeEmail = (value: string | null | undefined) => (value ?? "").trim().toLowerCase();

/**
 * Quem pode provisionar credenciais para um client_user:
 *  - membro do workspace com a capability `crm.write` (ou super admin), ou
 *  - utilizador do portal de cliente, activo, `client_admin` da mesma empresa.
 */
async function authorizeCaller(
  supabaseAdmin: AdminClient,
  req: Request,
  workspaceId: string,
  targetCompanyId: string | null,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const staff = await requireCapability(supabaseAdmin, req, workspaceId, "crm.write");
  if (staff.ok) return { ok: true };
  if (staff.status === 400 || staff.status === 401) {
    return { ok: false, status: staff.status, error: staff.error ?? "unauthorized" };
  }

  // Não é staff do workspace: tentar o caminho do portal de cliente.
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  const { data: userRes } = await supabaseAdmin.auth.getUser(token);
  const callerId = userRes?.user?.id;
  if (!callerId || !targetCompanyId) {
    return { ok: false, status: 403, error: "forbidden" };
  }

  const { data: callerClient } = await supabaseAdmin
    .from("client_users")
    .select("id")
    .eq("auth_user_id", callerId)
    .eq("workspace_id", workspaceId)
    .eq("company_id", targetCompanyId)
    .eq("status", "active")
    .maybeSingle();
  if (!callerClient) {
    return { ok: false, status: 403, error: "forbidden" };
  }

  const { data: adminRole } = await supabaseAdmin
    .from("client_user_roles")
    .select("id")
    .eq("client_user_id", callerClient.id)
    .eq("workspace_id", workspaceId)
    .eq("role", "client_admin")
    .limit(1)
    .maybeSingle();
  if (!adminRole) {
    return { ok: false, status: 403, error: "forbidden" };
  }

  return { ok: true };
}

/** Contas internas (membros de workspaces ou super admins) nunca têm a password alterada aqui. */
async function isStaffAccount(supabaseAdmin: AdminClient, userId: string): Promise<boolean> {
  const { data: membership, error: memberErr } = await supabaseAdmin
    .from("workspace_members")
    .select("id")
    .eq("user_id", userId)
    .limit(1);
  if (memberErr || (membership ?? []).length > 0) return true; // em caso de dúvida, não tocar

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();
  if (profile?.id) {
    const { data: roles } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", profile.id);
    const elevated = (roles ?? []).some(
      (r: { role: string }) => r.role === "super_admin" || r.role === "admin",
    );
    if (elevated) return true;
  }
  return false;
}

async function findAuthUserByEmail(supabaseAdmin: AdminClient, email: string) {
  const perPage = 1000;
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(`Erro ao procurar utilizador: ${error.message}`);
    const users = data?.users ?? [];
    // deno-lint-ignore no-explicit-any
    const match = users.find((u: any) => normalizeEmail(u.email) === email);
    if (match) return match;
    if (users.length < perPage) break;
  }
  return null;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ success: false, error: "method_not_allowed" }, 405);
  }

  try {
    let body: CreateClientAuthUserRequest;
    try {
      body = await req.json();
    } catch {
      return json({ success: false, error: "invalid_json" }, 400);
    }
    const { workspaceId, clientUserId } = body;

    if (!workspaceId || !clientUserId) {
      return json(
        { success: false, error: "Campos obrigatórios em falta: workspaceId, clientUserId" },
        400,
      );
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    // O registo do cliente é a fonte de verdade: o email e o nome vêm da base
    // de dados, nunca do corpo do pedido.
    const { data: clientUser, error: clientErr } = await supabaseAdmin
      .from("client_users")
      .select("id, workspace_id, company_id, email, name, auth_user_id")
      .eq("id", clientUserId)
      .eq("workspace_id", workspaceId)
      .maybeSingle();

    // Autorizar antes de revelar se o registo existe.
    const auth = await authorizeCaller(supabaseAdmin, req, workspaceId, clientUser?.company_id ?? null);
    if (!auth.ok) {
      return json({ success: false, error: auth.error }, auth.status);
    }

    if (clientErr || !clientUser) {
      return json({ success: false, error: "Cliente não encontrado neste workspace" }, 404);
    }

    const email = normalizeEmail(clientUser.email);
    if (!email) {
      return json({ success: false, error: "O cliente não tem email definido" }, 400);
    }
    if (body.email && normalizeEmail(body.email) !== email) {
      return json({ success: false, error: "O email não corresponde ao registo do cliente" }, 400);
    }
    const name = clientUser.name || body.name || email;

    const temporaryPassword = generateTemporaryPassword();
    const metadata = {
      full_name: name,
      requires_password_change: true,
      client_workspace_id: workspaceId,
    };

    let authUserId: string;
    let issuedPassword: string | null = null;

    if (clientUser.auth_user_id) {
      // Reenvio de convite: só se repõe a password de uma conta criada por este
      // fluxo para este cliente, e nunca de uma conta interna.
      const { data: linked, error: linkedErr } =
        await supabaseAdmin.auth.admin.getUserById(clientUser.auth_user_id);
      if (linkedErr || !linked?.user) {
        return json({ success: false, error: "Conta associada ao cliente não encontrada" }, 409);
      }
      authUserId = linked.user.id;

      const provisionedHere =
        normalizeEmail(linked.user.email) === email &&
        linked.user.user_metadata?.client_workspace_id === workspaceId;

      if (provisionedHere && !(await isStaffAccount(supabaseAdmin, authUserId))) {
        const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(authUserId, {
          password: temporaryPassword,
          user_metadata: { ...linked.user.user_metadata, ...metadata },
        });
        if (updateError) {
          console.error("Error updating existing client user:", updateError);
          throw new Error(`Erro ao actualizar utilizador: ${updateError.message}`);
        }
        issuedPassword = temporaryPassword;
      }
    } else {
      const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: temporaryPassword,
        email_confirm: true, // Auto-confirm email since it's an invitation
        user_metadata: metadata,
      });

      if (newUser?.user && !createError) {
        authUserId = newUser.user.id;
        issuedPassword = temporaryPassword;
      } else {
        // Já existe uma conta com este email: associa-se ao cliente, mas a
        // password e os metadados dessa conta NÃO são alterados.
        const existing = await findAuthUserByEmail(supabaseAdmin, email);
        if (!existing) {
          console.error("Error creating auth user:", createError);
          throw new Error(`Erro ao criar utilizador: ${createError?.message ?? "desconhecido"}`);
        }
        authUserId = existing.id;
      }

      const { error: updateClientError } = await supabaseAdmin
        .from("client_users")
        .update({ auth_user_id: authUserId, status: "pending" })
        .eq("id", clientUser.id)
        .eq("workspace_id", workspaceId);

      if (updateClientError) {
        console.error("Error updating client_users:", updateClientError);
        // Don't throw - auth user was created, this is non-fatal
      }
    }

    console.log("Client auth user provisioned:", {
      authUserId,
      clientUserId: clientUser.id,
      passwordIssued: issuedPassword !== null,
    });

    return json({
      success: true,
      data: {
        authUserId,
        // null quando a conta já existia: o utilizador entra com a password que já tem.
        temporaryPassword: issuedPassword,
        existingAccount: issuedPassword === null,
      },
    });
  } catch (error) {
    console.error("Error in create-client-auth-user function:", error);
    const message = error instanceof Error ? error.message : "Erro interno";
    return json({ success: false, error: message }, 500);
  }
};

Deno.serve(handler);
