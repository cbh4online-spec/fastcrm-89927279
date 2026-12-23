import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, svix-id, svix-timestamp, svix-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

/**
 * Resend Webhook Handler for Marketing Email Events
 * 
 * Processes events: email.delivered, email.opened, email.clicked, 
 * email.bounced, email.complained, email.unsubscribed
 * 
 * Webhook must be configured in Resend dashboard:
 * https://resend.com/webhooks
 */

interface ResendWebhookPayload {
  type: string;
  created_at: string;
  data: {
    email_id: string;
    from: string;
    to: string[];
    subject?: string;
    created_at?: string;
    click?: {
      link: string;
      timestamp: string;
    };
    bounce?: {
      message: string;
      type?: string;
    };
  };
}

// Verifies the Svix signature Resend attaches to every webhook call.
// Signed content is "<svix-id>.<svix-timestamp>.<raw body>", HMAC-SHA256 with the
// base64 part of the "whsec_..." signing secret.
async function verifyResendSignature(req: Request, rawBody: string, secret: string): Promise<boolean> {
  const id = req.headers.get("svix-id");
  const timestamp = req.headers.get("svix-timestamp");
  const signatureHeader = req.headers.get("svix-signature");
  if (!id || !timestamp || !signatureHeader) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() / 1000 - ts) > 300) return false;
  const keyBytes = Uint8Array.from(atob(secret.replace(/^whsec_/, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${timestamp}.${rawBody}`));
  const expected = btoa(String.fromCharCode(...new Uint8Array(sig)));
  return signatureHeader.split(" ").some((part) => {
    const [version, value] = part.split(",");
    if (version !== "v1" || !value || value.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < value.length; i++) diff |= value.charCodeAt(i) ^ expected.charCodeAt(i);
    return diff === 0;
  });
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    // Use service role for webhook processing
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const rawBody = await req.text();
    const webhookSecret = Deno.env.get("RESEND_WEBHOOK_SECRET");
    if (!webhookSecret) {
      console.error("[EMAIL] RESEND_WEBHOOK_SECRET not configured; rejecting webhook");
      return new Response(JSON.stringify({ error: "webhook secret not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!(await verifyResendSignature(req, rawBody, webhookSecret))) {
      console.warn("[EMAIL] WEBHOOK_INVALID_SIGNATURE");
      return new Response(JSON.stringify({ error: "invalid signature" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const payload: ResendWebhookPayload = JSON.parse(rawBody);
    
    console.log(`[EMAIL] Webhook received: ${payload.type}, email_id=${payload.data?.email_id}`);

    const resendId = payload.data?.email_id;
    if (!resendId) {
      console.warn("[EMAIL] WEBHOOK_NO_EMAIL_ID in payload");
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Find the recipient by resend_id
    const { data: recipient, error: recipientError } = await supabase
      .from("marketing_recipients")
      .select("id, campaign_id, email, workspace_id, contact_id, lead_id")
      .eq("resend_id", resendId)
      .single();

    if (recipientError || !recipient) {
      console.warn(`[EMAIL] WEBHOOK_RECIPIENT_NOT_FOUND: resend_id=${resendId}`);
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const now = new Date().toISOString();
    const eventType = payload.type;

    // Map Resend event types to our event types
    const eventTypeMap: Record<string, string> = {
      "email.delivered": "delivered",
      "email.opened": "opened",
      "email.clicked": "clicked",
      "email.bounced": "bounced",
      "email.complained": "complained",
      "email.unsubscribed": "unsubscribed",
    };

    const mappedEventType = eventTypeMap[eventType];
    if (!mappedEventType) {
      console.warn(`[EMAIL] WEBHOOK_UNKNOWN_EVENT: ${eventType}`);
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Insert event record with contact_id/lead_id resolution
    supabase.from("marketing_events").insert({
      workspace_id: recipient.workspace_id,
      campaign_id: recipient.campaign_id,
      recipient_id: recipient.id,
      contact_id: recipient.contact_id || null,
      lead_id: recipient.lead_id || null,
      event_type: mappedEventType,
      email: recipient.email,
      link_url: payload.data.click?.link || null,
      metadata: {
        resend_event: payload.type,
        resend_created_at: payload.created_at,
        bounce_message: payload.data.bounce?.message,
        bounce_type: payload.data.bounce?.type,
      },
      occurred_at: payload.created_at || now,
    }).then(() => {});

    // Track clicks in campaign_link_clicks for heatmap
    if (mappedEventType === "clicked" && payload.data.click?.link) {
      supabase.from("campaign_link_clicks").insert({
        campaign_id: recipient.campaign_id,
        workspace_id: recipient.workspace_id,
        recipient_email: recipient.email,
        link_url: payload.data.click.link,
        link_label: null,
        clicked_at: payload.created_at || now,
        user_agent: null,
        ip_hash: null,
      }).then(() => {});
    }

    // Auto-suppress on hard bounce or spam complaint
    if (mappedEventType === "bounced" || mappedEventType === "complained") {
      const reason = mappedEventType === "bounced" ? "hard_bounce" : "spam_complaint";
      supabase.from("campaign_suppressions").upsert({
        workspace_id: recipient.workspace_id,
        email: recipient.email,
        reason,
        campaign_id: recipient.campaign_id,
      }, { onConflict: "workspace_id,email" }).then(() => {});
    }

    // Update recipient record based on event type
    const recipientUpdate: Record<string, unknown> = {
      updated_at: now,
    };

    switch (mappedEventType) {
      case "delivered":
        recipientUpdate.status = "delivered";
        recipientUpdate.delivered_at = now;
        break;
      case "opened":
        recipientUpdate.status = "opened";
        recipientUpdate.opened_at = now;
        break;
      case "clicked":
        recipientUpdate.status = "clicked";
        recipientUpdate.clicked_at = now;
        break;
      case "bounced":
        recipientUpdate.status = "bounced";
        recipientUpdate.bounced_at = now;
        recipientUpdate.bounce_type = payload.data.bounce?.type || "unknown";
        recipientUpdate.bounce_reason = payload.data.bounce?.message || "Unknown bounce reason";
        break;
      case "complained":
        recipientUpdate.status = "complained";
        break;
      case "unsubscribed":
        recipientUpdate.status = "unsubscribed";
        break;
    }

    await supabase
      .from("marketing_recipients")
      .update(recipientUpdate)
      .eq("id", recipient.id);

    // Update campaign counts
    const campaignUpdate: Record<string, unknown> = {};
    
    switch (mappedEventType) {
      case "delivered":
        // Increment delivered_count
        await supabase.rpc("increment_campaign_stat", {
          p_campaign_id: recipient.campaign_id,
          p_field: "delivered_count",
        });
        break;
      case "opened":
        // Increment opened_count
        await supabase.rpc("increment_campaign_stat", {
          p_campaign_id: recipient.campaign_id,
          p_field: "opened_count",
        });
        break;
      case "clicked":
        // Increment clicked_count
        await supabase.rpc("increment_campaign_stat", {
          p_campaign_id: recipient.campaign_id,
          p_field: "clicked_count",
        });
        break;
      case "bounced":
        // Increment bounced_count
        await supabase.rpc("increment_campaign_stat", {
          p_campaign_id: recipient.campaign_id,
          p_field: "bounced_count",
        });
        break;
      case "complained":
        // Increment complained_count
        await supabase.rpc("increment_campaign_stat", {
          p_campaign_id: recipient.campaign_id,
          p_field: "complained_count",
        });
        break;
      case "unsubscribed":
        // Increment unsubscribed_count
        await supabase.rpc("increment_campaign_stat", {
          p_campaign_id: recipient.campaign_id,
          p_field: "unsubscribed_count",
        });
        break;
    }

    console.log(`[EMAIL] Webhook processed: ${mappedEventType} for recipient ${recipient.id}`);

    return new Response(JSON.stringify({ received: true, processed: mappedEventType }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("[EMAIL] WEBHOOK_PROCESSING_ERROR:", error);
    // Return 200 to prevent Resend from retrying
    return new Response(JSON.stringify({ received: true, error: "Processing error" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
