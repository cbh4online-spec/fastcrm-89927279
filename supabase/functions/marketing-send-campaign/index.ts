import { resolveSenderDefaults } from "../_shared/senderAddress.ts";
import { resendFetch } from "../_shared/resendGateway.ts";
import { applyUnsubscribeLink, listUnsubscribeHeaders, splitSuppressed } from "../_shared/campaignCompliance.ts";

import { createClient } from "@supabase/supabase-js";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface Recipient {
  id: string;
  email: string;
  name: string;
  type: "contact" | "lead" | "company";
}

const SCHEDULER_SECRET_KEY = "marketing_schedule_cron_secret";
const PAGE = 1000;

// deno-lint-ignore no-explicit-any
type Db = any;

/** Lê todos os registos com a etiqueta, página a página (a API devolve no máximo 1000 por pedido). */
async function fetchTagged(
  db: Db,
  table: "contacts" | "leads" | "companies",
  workspaceId: string,
  tag: string,
): Promise<Array<{ id: string; name: string; email: string | null }>> {
  const rows: Array<{ id: string; name: string; email: string | null }> = [];
  for (let from = 0; from < 50 * PAGE; from += PAGE) {
    const { data, error } = await db
      .from(table)
      .select("id, name, email")
      .eq("workspace_id", workspaceId)
      .contains("tags", [tag])
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`Falha a ler ${table} do segmento: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return rows;
}

/** Endereços que não podem receber: supressões do workspace, supressões globais e tokens já usados. */
async function loadSuppressed(admin: Db, workspaceId: string, emails: string[]): Promise<Set<string>> {
  const suppressed = new Set<string>();
  const variants = Array.from(new Set(emails.flatMap((e) => [e, e.trim().toLowerCase()])));
  for (let i = 0; i < variants.length; i += 200) {
    const chunk = variants.slice(i, i + 200);
    const [ws, global, used] = await Promise.all([
      admin.from("campaign_suppressions").select("email").eq("workspace_id", workspaceId).in("email", chunk),
      admin.from("suppressed_emails").select("email").in("email", chunk),
      admin.from("email_unsubscribe_tokens").select("email").in("email", chunk).not("used_at", "is", null),
    ]);
    // Leads em pausa de contacto («sem interesse»/«não contactar») não recebem campanhas.
    const paused = await admin.from("leads").select("email").eq("workspace_id", workspaceId).eq("contact_paused", true).in("email", chunk);
    for (const res of [ws, global, used, paused]) {
      if (res.error) throw new Error(`Falha a ler a lista de supressão: ${res.error.message}`);
      for (const row of res.data ?? []) suppressed.add(String(row.email).trim().toLowerCase());
    }
  }
  return suppressed;
}

/** Token de cancelamento por endereço (reutiliza o mais recente ainda válido; cria o que faltar). */
async function loadUnsubscribeTokens(admin: Db, emails: string[]): Promise<Map<string, string>> {
  const tokens = new Map<string, string>();
  const lower = Array.from(new Set(emails.map((e) => e.trim().toLowerCase())));
  const read = async (chunk: string[]) => {
    const { data, error } = await admin
      .from("email_unsubscribe_tokens")
      .select("email, token, created_at")
      .in("email", chunk)
      .is("used_at", null)
      .order("created_at", { ascending: true });
    if (error) throw new Error(`Falha a ler os tokens de cancelamento: ${error.message}`);
    for (const row of data ?? []) tokens.set(String(row.email).trim().toLowerCase(), row.token);
  };
  for (let i = 0; i < lower.length; i += 200) {
    const chunk = lower.slice(i, i + 200);
    await read(chunk);
    const missing = chunk.filter((e) => !tokens.has(e));
    if (missing.length > 0) {
      const fresh = missing.map((email) => {
        const bytes = crypto.getRandomValues(new Uint8Array(32));
        return { email, token: Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("") };
      });
      // Inserção simples (não upsert): funciona com ou sem unicidade por email na tabela.
      // Se o lote falhar (por exemplo, outra execução criou um dos tokens entretanto), insere um a um
      // e ignora os que já existem; a leitura seguinte fica com o token válido mais recente.
      const { error: batchError } = await admin.from("email_unsubscribe_tokens").insert(fresh);
      if (batchError) {
        for (const row of fresh) {
          await admin.from("email_unsubscribe_tokens").insert(row);
        }
      }
      await read(missing);
    }
  }
  return tokens;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    // Cliente de serviço: só para o agendador, a lista de supressão e os tokens de cancelamento.
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

    // Agendador interno (pg_cron): identifica-se com o segredo guardado em _cron_config.
    const cronSecret = req.headers.get("x-cron-secret");
    let isScheduler = false;
    if (cronSecret) {
      const { data: cfg } = await admin
        .from("_cron_config")
        .select("value")
        .eq("key", SCHEDULER_SECRET_KEY)
        .maybeSingle();
      isScheduler = Boolean(cfg?.value) && cfg!.value === cronSecret;
      if (!isScheduler) {
        return new Response(
          JSON.stringify({ error: "forbidden" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    const authHeader = req.headers.get("Authorization");
    if (!isScheduler && !authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const resendApiKey = Deno.env.get("RESEND_API_KEY");

    if (!resendApiKey) {
      return new Response(
        JSON.stringify({ error: "RESEND_API_KEY not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = isScheduler
      ? admin
      : createClient(supabaseUrl, supabaseAnonKey, {
          global: { headers: { Authorization: authHeader! } },
        });

    if (!isScheduler) {
      // Verify user
      const token = authHeader!.replace("Bearer ", "");
      const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);

      if (claimsError || !claimsData?.claims) {
        return new Response(
          JSON.stringify({ error: "Invalid token" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    const { campaignId, test_only, test_recipients, action } = await req.json().catch(() => ({}));

    // AGENDADOR: reclama as campanhas agendadas cuja hora chegou e envia cada uma numa chamada própria.
    // marketing_campaigns_claim_due passa-as a "sending" na mesma transação (FOR UPDATE SKIP LOCKED),
    // por isso duas execuções em simultâneo nunca enviam a mesma campanha.
    if (isScheduler && action === "run_scheduled") {
      const { data: due, error: claimError } = await admin.rpc("marketing_campaigns_claim_due", { p_limit: 5 });
      if (claimError) {
        console.error("marketing_campaigns_claim_due failed:", claimError.message);
        return new Response(
          JSON.stringify({ error: "claim_failed" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const claimed = (due ?? []) as Array<{ id: string }>;
      const results = await Promise.allSettled(
        claimed.map((c) =>
          fetch(`${supabaseUrl}/functions/v1/marketing-send-campaign`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-cron-secret": cronSecret! },
            body: JSON.stringify({ campaignId: c.id }),
          }).then((r) => r.status)
        ),
      );
      return new Response(
        JSON.stringify({ success: true, claimed: claimed.length, results: results.map((r) => (r.status === "fulfilled" ? r.value : "error")) }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!campaignId) {
      return new Response(
        JSON.stringify({ error: "campaignId is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch campaign
    const { data: campaign, error: campaignError } = await supabase
      .from("marketing_campaigns")
      .select("*")
      .eq("id", campaignId)
      .single();

    if (campaignError || !campaign) {
      return new Response(
        JSON.stringify({ error: "Campaign not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // TEST SEND MODE
    if (test_only === true && Array.isArray(test_recipients) && test_recipients.length > 0) {
      const sender = await resolveSenderDefaults(supabase, campaign.workspace_id); const fromEmail = sender.email;
      let testSent = 0;
      const testErrors: string[] = [];

      for (const recipientEmail of test_recipients.slice(0, 5)) {
        try {
          let htmlContent = campaign.body_html || "";
          htmlContent = htmlContent
            .replace(/\{\{primeiro_nome\}\}/g, "Teste")
            .replace(/\{\{nome\}\}/g, "Utilizador Teste")
            .replace(/\{\{email\}\}/g, recipientEmail)
            .replace(/\{\{subject\}\}/g, campaign.subject || "");

          const response = await resendFetch("/emails", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${resendApiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: `${campaign.from_name || sender.fromName || "FastCRM"} <${fromEmail}>`,
              to: [recipientEmail],
              subject: `[TESTE] ${campaign.subject}`,
              html: htmlContent,
              reply_to: campaign.reply_to || sender.replyTo || undefined,
            }),
          });
          const result = await response.json();
          if (response.ok && result.id) {
            testSent++;
          } else {
            testErrors.push(`${recipientEmail}: ${result.message || "Unknown error"}`);
          }
        } catch (err) {
          testErrors.push(`${recipientEmail}: ${err instanceof Error ? err.message : "Unknown error"}`);
        }
      }

      return new Response(
        JSON.stringify({ success: true, test: true, sent: testSent, errors: testErrors.length > 0 ? testErrors : undefined }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Normal send — check status.
    // Pelo agendador, a campanha já foi reclamada (status "sending"); manualmente, tem de ser rascunho.
    const statusOk = isScheduler
      ? campaign.status === "sending"
      : campaign.status === "draft" || campaign.status === "ready_to_send";
    if (!statusOk) {
      return new Response(
        JSON.stringify({
          error: isScheduler
            ? "Scheduled campaign was not claimed"
            : "Campaign must be in draft or ready_to_send status",
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Um envio agendado que não pode seguir fica "Em pausa" (visível na lista), nunca preso em "A enviar".
    const pauseIfScheduled = async (reason: string) => {
      if (!isScheduler) return;
      console.error("[EMAIL-MKT] SCHEDULED_SEND_PAUSED", { campaign_id: campaignId, reason });
      await admin.from("marketing_campaigns").update({ status: "paused" }).eq("id", campaignId);
    };

    const workspaceId = campaign.workspace_id;
    const sendMode = campaign.send_mode || "immediate";
    const batchSize = campaign.batch_size || 100;
    const batchIntervalMinutes = campaign.batch_interval_minutes || 60;

    // Get segment contacts if segment is defined
    let recipients: Recipient[] = [];
    
    if (campaign.segment_id) {
      // Fetch segment rules
      const { data: segment } = await supabase
        .from("marketing_segments")
        .select("filter_rules")
        .eq("id", campaign.segment_id)
        .single();

      if (segment?.filter_rules) {
        const rules = segment.filter_rules as { logic: string; conditions: Array<{ field: string; operator: string; value: string }> };
        
        // Query contacts, leads, and companies based on segment rules
        for (const condition of rules.conditions || []) {
          if (condition.field === "tags" && condition.operator === "contains" && condition.value) {
            // Query contacts with matching tags
            const contacts = await fetchTagged(supabase, "contacts", workspaceId, condition.value);
            
            if (contacts) {
              recipients.push(...contacts.filter(c => c.email).map(c => ({
                id: c.id,
                email: c.email!,
                name: c.name,
                type: "contact" as const,
              })));
            }

            // Query leads with matching tags
            const leads = await fetchTagged(supabase, "leads", workspaceId, condition.value);
            
            if (leads) {
              recipients.push(...leads.filter(l => l.email).map(l => ({
                id: l.id,
                email: l.email!,
                name: l.name,
                type: "lead" as const,
              })));
            }

            // Query companies with matching tags
            const companies = await fetchTagged(supabase, "companies", workspaceId, condition.value);
            
            if (companies) {
              recipients.push(...companies.filter(c => c.email).map(c => ({
                id: c.id,
                email: c.email!,
                name: c.name,
                type: "company" as const,
              })));
            }
          }
        }
      }
    } else {
      // No segment - get all contacts with email
      const { data: contacts } = await supabase
        .from("contacts")
        .select("id, name, email")
        .eq("workspace_id", workspaceId)
        .not("email", "is", null)
        .limit(500);

      if (contacts) {
        recipients = contacts.filter(c => c.email).map(c => ({
          id: c.id,
          email: c.email!,
          name: c.name,
          type: "contact" as const,
        }));
      }
    }

    // Remove duplicates by email
    const seenEmails = new Set<string>();
    const dedupedRecipients = recipients.filter((r) => {
      const key = r.email.trim().toLowerCase();
      if (seenEmails.has(key)) return false;
      seenEmails.add(key);
      return true;
    });

    // Quem pediu para deixar de receber, deu bounce ou reclamou nunca recebe (fail-closed se a leitura falhar).
    const suppressed = await loadSuppressed(admin, workspaceId, dedupedRecipients.map((r) => r.email));
    const { sendable: uniqueRecipients, skipped: suppressedRecipients } = splitSuppressed(dedupedRecipients, suppressed);

    if (uniqueRecipients.length === 0) {
      await pauseIfScheduled("no_recipients");
      return new Response(
        JSON.stringify({ error: "No recipients found for this campaign" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // MÓDULO: o envio de emails exige o módulo "Emails (Resend)" ativo (fail-closed)
    const { data: emailModule } = await supabase
      .from("workspace_modules")
      .select("id, marketplace_modules!inner(slug)")
      .eq("workspace_id", workspaceId)
      .eq("marketplace_modules.slug", "email-resend")
      .in("status", ["active", "trial", "trialing"])
      .limit(1)
      .maybeSingle();
    if (!emailModule) {
      await pauseIfScheduled("email_module_inactive");
      return new Response(
        JSON.stringify({
          error: "email_module_inactive",
          message: "Ative o módulo \"Emails (Resend)\" no Marketplace para enviar campanhas por email.",
        }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // COST GUARD: verificar limite de emails pagos antes de enviar (fail-closed)
    const { data: guard, error: guardError } = await supabase.rpc("cost_guard_check_limit", {
      p_workspace_id: workspaceId,
      p_usage_type: "email_newsletter",
      p_quantity: uniqueRecipients.length,
    });
    if (guardError || !guard || (guard as { allowed?: boolean }).allowed === false) {
      await pauseIfScheduled("email_limit_exceeded");
      return new Response(
        JSON.stringify({
          error: "email_limit_exceeded",
          message: "Limite de envio de emails atingido. Aumente o limite ou carregue saldo para enviar esta campanha.",
          guard,
        }),
        { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // THROTTLED MODE: enqueue instead of sending immediately
    if (sendMode === "throttled") {
      await supabase
        .from("marketing_campaigns")
        .update({
          status: "sending",
          started_at: new Date().toISOString(),
          total_recipients: uniqueRecipients.length,
        })
        .eq("id", campaignId);

      const now = new Date();
      const queueItems = uniqueRecipients.map((r, i) => {
        const batchNum = Math.floor(i / batchSize) + 1;
        const scheduledFor = new Date(now.getTime() + (batchNum - 1) * batchIntervalMinutes * 60 * 1000);
        return {
          campaign_id: campaignId,
          workspace_id: workspaceId,
          recipient_email: r.email,
          recipient_name: r.name,
          contact_id: r.type === "contact" ? r.id : null,
          status: "pending",
          batch_number: batchNum,
          scheduled_for: scheduledFor.toISOString(),
        };
      });

      // Insert in chunks of 100
      for (let i = 0; i < queueItems.length; i += 100) {
        await supabase.from("campaign_send_queue").insert(queueItems.slice(i, i + 100));
      }

      const totalBatches = Math.ceil(uniqueRecipients.length / batchSize);
      const estimatedMinutes = (totalBatches - 1) * batchIntervalMinutes;

      return new Response(
        JSON.stringify({
          success: true,
          mode: "throttled",
          total: uniqueRecipients.length,
          batches: totalBatches,
          estimated_minutes: estimatedMinutes,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // IMMEDIATE MODE (existing behaviour)
    // Update campaign status to sending
    await supabase
      .from("marketing_campaigns")
      .update({
        status: "sending",
        started_at: new Date().toISOString(),
        total_recipients: uniqueRecipients.length,
      })
      .eq("id", campaignId);

    // Get marketing settings for from email
    const { data: settings } = await supabase
      .from("marketing_settings")
      .select("*")
      .eq("workspace_id", workspaceId)
      .single();

    // Get verified domain for sending - use the official marketing subdomain
    // CRITICAL: Must match the domain scope of the RESEND_API_KEY
    const sender = await resolveSenderDefaults(supabase, workspaceId); const fromEmail = sender.email;

    let sentCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    // Link para deixar de receber: obrigatório em todos os emails de campanha.
    const unsubscribeTokens = await loadUnsubscribeTokens(admin, uniqueRecipients.map((r) => r.email));
    const publicAppUrl = (Deno.env.get("SDR_PUBLIC_APP_URL") || "https://fastcrm.metodopare.ai").replace(/\/$/, "");

    // Send emails via Resend
    for (const recipient of uniqueRecipients) {
      try {
        // Personalize email content
        let htmlContent = campaign.body_html || "";
        const firstName = recipient.name?.split(" ")[0] || "";
        
        htmlContent = htmlContent
          .replace(/\{\{primeiro_nome\}\}/g, firstName)
          .replace(/\{\{nome\}\}/g, recipient.name || "")
          .replace(/\{\{email\}\}/g, recipient.email)
          .replace(/\{\{subject\}\}/g, campaign.subject || "");

        // Sem token de cancelamento não se envia a este destinatário.
        const unsubscribeToken = unsubscribeTokens.get(recipient.email.trim().toLowerCase());
        if (!unsubscribeToken) {
          failedCount++;
          errors.push(`${recipient.email}: sem link de cancelamento`);
          continue;
        }
        const tokenParam = encodeURIComponent(unsubscribeToken);
        htmlContent = applyUnsubscribeLink(htmlContent, `${publicAppUrl}/unsubscribe?token=${tokenParam}`);

        const response = await resendFetch("/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: `${campaign.from_name || sender.fromName || "FastCRM"} <${fromEmail}>`,
            to: [recipient.email],
            subject: campaign.subject,
            html: htmlContent,
            reply_to: campaign.reply_to || sender.replyTo || undefined,
            headers: listUnsubscribeHeaders(
              `${supabaseUrl}/functions/v1/handle-email-unsubscribe?token=${tokenParam}`,
            ),
          }),
        });

        const result = await response.json();

        if (response.ok && result.id) {
          sentCount++;
          
          // Create recipient record with workspace_id for webhook processing
          await supabase.from("marketing_recipients").insert({
            campaign_id: campaignId,
            workspace_id: workspaceId,
            email: recipient.email,
            contact_id: recipient.type === "contact" ? recipient.id : null,
            lead_id: recipient.type === "lead" ? recipient.id : null,
            company_id: recipient.type === "company" ? recipient.id : null,
            status: "sent",
            sent_at: new Date().toISOString(),
            resend_id: result.id,
          });
        } else {
          failedCount++;
          errors.push(`${recipient.email}: ${result.message || "Unknown error"}`);
        }
      } catch (err) {
        failedCount++;
        errors.push(`${recipient.email}: ${err instanceof Error ? err.message : "Unknown error"}`);
      }
    }

    // Update campaign with final stats
    await supabase
      .from("marketing_campaigns")
      .update({
        status: sentCount > 0 ? "sent" : "failed",
        completed_at: new Date().toISOString(),
        sent_count: sentCount,
        total_recipients: uniqueRecipients.length,
      })
      .eq("id", campaignId);

    // Update usage
    const now = new Date();
    const periodStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
    
    try {
      await supabase.rpc("increment_marketing_usage", {
        p_workspace_id: workspaceId,
        p_period_start: periodStart,
        p_emails_sent: sentCount,
        p_campaigns_sent: 1,
      });
    } catch {
      // Ignore if function doesn't exist
    }

    // COST GUARD: registar emails efetivamente enviados (faturação com margem de 50%)
    if (sentCount > 0) {
      const { error: recErr } = await supabase.rpc("cost_guard_record_event", {
        p_workspace_id: workspaceId,
        p_source_module: "marketing",
        p_usage_type: "email_newsletter",
        p_quantity: sentCount,
        p_unit: "email",
        p_provider_name: "resend",
        p_entity_type: "marketing_campaign",
        p_entity_id: campaignId,
        p_metadata: { failed: failedCount },
      });
      if (recErr) console.error("cost_guard_record_event failed:", recErr.message);
    }

    return new Response(
      JSON.stringify({
        success: true,
        sent: sentCount,
        failed: failedCount,
        total: uniqueRecipients.length,
        skipped_suppressed: suppressedRecipients.length,
        errors: errors.length > 0 ? errors : undefined,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error in marketing-send-campaign:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
