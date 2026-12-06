// Edge function: admin-assign-credits
// Atribuir ou retirar créditos a um workspace (super admin). Substitui a chamada direta a
// admin_assign_credits pelo navegador: o super admin é validado a partir do JWT da sessão,
// nunca de um id enviado pelo cliente; a RPC só pode ser executada com service role.
// Auditoria em admin_audit_logs (best-effort, como admin-workspace-action).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MAX_ABS_CREDITS = 1_000_000;

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

const isUuid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });

  try {
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
    const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return json(401, { error: "missing_authorization" });

    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) return json(401, { error: "invalid_session" });
    const actor = userData.user;

    const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
    const { data: isSuper, error: superErr } = await admin.rpc("is_super_admin", { _user_id: actor.id });
    if (superErr) {
      console.error("[admin-assign-credits] is_super_admin error:", superErr);
      return json(500, { error: "authorization_check_failed" });
    }
    if (!isSuper) return json(403, { error: "forbidden" });

    let body: { workspace_id?: unknown; amount?: unknown; description?: unknown };
    try {
      body = await req.json();
    } catch {
      return json(400, { error: "invalid_json" });
    }
    const { workspace_id, amount } = body;
    if (!isUuid(workspace_id)) return json(400, { error: "invalid_workspace_id" });
    if (typeof amount !== "number" || !Number.isInteger(amount) || amount === 0 || Math.abs(amount) > MAX_ABS_CREDITS) {
      return json(400, { error: "invalid_amount" });
    }
    const description = typeof body.description === "string" && body.description.trim()
      ? body.description.trim().slice(0, 300)
      : "Créditos atribuídos manualmente pelo admin";

    const { data, error } = await admin.rpc("admin_assign_credits", {
      p_workspace_id: workspace_id,
      p_admin_user_id: actor.id, // validado acima a partir do JWT
      p_credits_amount: amount,
      p_description: description,
    });
    if (error) {
      console.error("[admin-assign-credits] rpc error:", error.message);
      return json(400, { error: "assign_failed", message: error.message });
    }
    const result = (data as Array<{ success: boolean; new_balance: number; message: string }> | null)?.[0];
    if (!result?.success) return json(400, { error: "assign_rejected", message: result?.message ?? null });

    const { error: auditErr } = await admin.from("admin_audit_logs").insert([{
      admin_user_id: actor.id,
      action_type: amount > 0 ? "assign_credits" : "remove_credits",
      target_type: "workspace",
      target_id: workspace_id,
      workspace_id,
      details: { actor_email: actor.email ?? null, amount, description, new_balance: result.new_balance },
      ip_address: (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || null,
      user_agent: req.headers.get("user-agent"),
    }]);
    if (auditErr) console.warn("[admin-assign-credits] audit insert failed:", auditErr.message);

    return json(200, { success: true, new_balance: result.new_balance, message: result.message, audit_logged: !auditErr });
  } catch (err) {
    console.error("[admin-assign-credits] unexpected:", err);
    return json(500, { error: "internal_error" });
  }
});
