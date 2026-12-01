import { createClient } from "@supabase/supabase-js";
import { authorizeRequest, denyResponse } from "../_shared/authz.ts";
import { signOAuthState } from "../_shared/oauth-state.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { workspaceId } = await req.json();

    if (!workspaceId) {
      return new Response(
        JSON.stringify({ error: "Missing workspaceId" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Só quem gere integrações do workspace pode iniciar a ligação. O utilizador
    // vem do JWT, não do corpo do pedido.
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const authz = await authorizeRequest(supabaseAdmin, req, workspaceId, "integrations.manage");
    if (!authz.ok) return denyResponse(authz, corsHeaders);
    if (authz.internal || !authz.userId) {
      return denyResponse({ status: 401, error: "user_jwt_required" }, corsHeaders);
    }
    const userId = authz.userId;

    const META_APP_ID = Deno.env.get("META_APP_ID");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");

    if (!META_APP_ID) {
      return new Response(
        JSON.stringify({ error: "Meta App ID not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const callbackUri = `${SUPABASE_URL}/functions/v1/whatsapp-oauth-callback`;
    const state = await signOAuthState({ workspaceId, userId });
    const scope = "whatsapp_business_management,whatsapp_business_messaging,business_management";

    const authUrl = `https://www.facebook.com/v18.0/dialog/oauth?client_id=${META_APP_ID}&redirect_uri=${encodeURIComponent(callbackUri)}&state=${state}&scope=${scope}&response_type=code`;

    return new Response(
      JSON.stringify({ authUrl }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error generating auth URL:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
