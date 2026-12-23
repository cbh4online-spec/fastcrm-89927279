
import { createClient } from "@supabase/supabase-js";
import { requireAuth } from "../_shared/security.ts";

// Registos sem dados pessoais: só categoria, estados HTTP e códigos de erro (nunca IDs de destinatário,
// channel_metadata, conteúdo ou a resposta completa da Meta).
const log = (category: string, extra: Record<string, unknown> = {}) =>
  console.log(JSON.stringify({ event: "instagram_send_message", category, ...extra }));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Só utilizadores autenticados membros do workspace da conversa podem enviar.
    let auth: { userId: string };
    try {
      auth = await requireAuth(req);
    } catch {
      return new Response(
        JSON.stringify({ error: "unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const { conversationId, message } = await req.json();

    if (!conversationId || !message) {
      return new Response(
        JSON.stringify({ error: "Missing conversationId or message" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Get conversation details
    const { data: conversation, error: convError } = await supabase
      .from("conversations")
      .select("*")
      .eq("id", conversationId)
      .eq("channel", "instagram")
      .single();

    if (convError || !conversation) {
      log("conversation_not_found", convError?.code ? { db_error_code: convError.code } : {});
      return new Response(
        JSON.stringify({ error: "Conversation not found or not an Instagram conversation" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const [{ data: isSuper }, { data: isMember }] = await Promise.all([
      supabase.rpc("is_super_admin", { _user_id: auth.userId }),
      supabase.rpc("is_workspace_member", { _user_id: auth.userId, _workspace_id: conversation.workspace_id }),
    ]);
    if (!isMember && !isSuper) {
      log("forbidden");
      return new Response(
        JSON.stringify({ error: "forbidden", message: "Sem acesso a esta conversa." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get Instagram connection for this workspace
    const { data: connection, error: connError } = await supabase
      .from("instagram_connections")
      .select("*")
      .eq("workspace_id", conversation.workspace_id)
      .eq("is_active", true)
      .single();

    if (connError || !connection) {
      log("connection_not_found", connError?.code ? { db_error_code: connError.code } : {});
      return new Response(
        JSON.stringify({ error: "No active Instagram connection for this workspace" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get recipient ID from channel_metadata
    const channelMetadata = conversation.channel_metadata as any;
    const recipientId = channelMetadata?.instagram_sender_id;

    if (!recipientId) {
      log("missing_recipient");
      return new Response(
        JSON.stringify({ error: "Cannot determine recipient - no instagram_sender_id in metadata" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Send message via Instagram Graph API
    const response = await fetch(
      `https://graph.facebook.com/v18.0/${connection.page_id}/messages`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipient: { id: recipientId },
          message: { text: message },
          access_token: connection.access_token,
        }),
      }
    );

    const responseData = await response.json().catch(() => null);

    if (!response.ok) {
      const metaCode = responseData?.error?.code;
      const metaSubcode = responseData?.error?.error_subcode;
      log("send_failed", {
        http_status: response.status,
        ...(Number.isSafeInteger(metaCode) ? { meta_error_code: metaCode } : {}),
        ...(Number.isSafeInteger(metaSubcode) ? { meta_error_subcode: metaSubcode } : {}),
      });
      return new Response(
        JSON.stringify({ error: "Failed to send message", ...(Number.isSafeInteger(metaCode) ? { meta_error_code: metaCode } : {}) }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Save outbound message to database
    const authHeader = req.headers.get("Authorization");
    let senderId = null;
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data: { user } } = await supabase.auth.getUser(token);
      senderId = user?.id;
    }

    await supabase.from("messages").insert({
      conversation_id: conversationId,
      workspace_id: conversation.workspace_id,
      direction: "outbound",
      content: message,
      sender_id: senderId,
      sent_at: new Date().toISOString(),
      delivered_at: new Date().toISOString(),
    });

    // Update conversation last_message_at
    await supabase
      .from("conversations")
      .update({ 
        last_message_at: new Date().toISOString(),
        last_message_preview: message.substring(0, 100),
      })
      .eq("id", conversationId);

    log("sent", { http_status: response.status });

    return new Response(
      JSON.stringify({ success: true, messageId: responseData?.message_id }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    log("unexpected", { error_name: error instanceof Error ? error.name : "unknown" });
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
