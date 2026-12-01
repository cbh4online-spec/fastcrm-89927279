import { createClient } from "@supabase/supabase-js";
import { authorizeRequest, denyResponse } from "../_shared/authz.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const logStep = (step: string, details?: unknown) => {
  console.log(`[MARKETPLACE] ${step}${details ? ` - ${JSON.stringify(details)}` : ""}`);
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const PAYOUT_ACTIONS: Record<string, string> = {
  mark_paid: "paid",
  mark_failed: "failed",
  reverse: "reversed",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const { action, payout_id, workspace_id } = await req.json();

    // Só quem gere as finanças do workspace pode alterar ou exportar payouts.
    const authz = await authorizeRequest(supabase, req, workspace_id, "finance.manage");
    if (!authz.ok) return denyResponse(authz, corsHeaders);

    logStep("Request", { action, payout_id, workspace_id, internal: authz.internal });

    if (action in PAYOUT_ACTIONS) {
      if (!payout_id) return json({ error: "payout_id required" }, 400);

      const newStatus = PAYOUT_ACTIONS[action];
      const patch: Record<string, unknown> = { status: newStatus };
      if (newStatus === "paid") patch.paid_at = new Date().toISOString();

      // O payout tem de pertencer ao workspace autorizado.
      const { data: updated, error } = await supabase
        .from("c2c_payouts")
        .update(patch)
        .eq("id", payout_id)
        .eq("workspace_id", workspace_id)
        .select("id");

      if (error) throw new Error(error.message);
      if (!updated || updated.length === 0) {
        return json({ error: "Payout not found in this workspace" }, 404);
      }

      if (newStatus === "paid") {
        await supabase
          .from("c2c_affiliate_attributions")
          .update({ status: "paid", paid_at: new Date().toISOString() })
          .eq("workspace_id", workspace_id)
          .eq("status", "approved");
      }

      logStep(`Payout ${newStatus}`, { payout_id });
      return json({ success: true });
    }

    if (action === "export_csv") {
      const { data: payouts } = await supabase
        .from("c2c_payouts")
        .select("*")
        .eq("workspace_id", workspace_id)
        .eq("status", "queued")
        .order("created_at", { ascending: false });

      const csvRows = [
        "ID,User ID,Type,Amount,Currency,Method,Period Start,Period End,Created At",
      ];
      for (const p of payouts || []) {
        csvRows.push(
          `${p.id},${p.user_id},${p.payout_type},${p.amount},${p.currency},${p.method},${p.period_start || ""},${p.period_end || ""},${p.created_at}`
        );
      }

      logStep("CSV exported", { count: (payouts || []).length });
      return new Response(csvRows.join("\n"), {
        headers: {
          ...corsHeaders,
          "Content-Type": "text/csv",
          "Content-Disposition": "attachment; filename=payouts.csv",
        },
      });
    }

    return json({ error: "Invalid action" }, 400);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: msg });
    return json({ error: msg }, 500);
  }
});
