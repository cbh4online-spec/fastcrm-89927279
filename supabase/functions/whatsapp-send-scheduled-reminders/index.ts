// whatsapp-send-scheduled-reminders
// Processa à mão os lembretes WhatsApp em atraso (botão «Processar lembretes»), com a sessão de
// quem carrega no botão. O envio normal é feito pelo browser (`AppointmentReminderDispatcher`);
// lembretes já reservados por ele (`metadata.browser_state`) nunca são tocados aqui, porque uma
// mensagem tentada duas vezes pode chegar duas vezes ao cliente.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { phoneOptOutVariants } from "../_shared/phoneVariants.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function ok(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const workspaceFilter: string | null = body?.workspace_id ?? null;
    const isManual = !!body?.manual;
    const limit = Math.min(Number(body?.limit ?? 50), 100);
    const authHeader = req.headers.get("Authorization");

    // `whatsapp-pro-send` exige a sessão de um membro: sem utilizador não há envio.
    if (!isManual) return ok({ ok: true, processed: 0, sent: 0, failed: 0, skipped: 0, note: "manual_only" });

    // Para invocações manuais, validar JWT + membership
    if (isManual) {
      if (!authHeader?.startsWith("Bearer ")) return ok({ error: "Unauthorized" }, 401);

      const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        global: { headers: { Authorization: authHeader } },
      });
      const token = authHeader.replace("Bearer ", "");
      const { data: claims, error } = await userClient.auth.getClaims(token);
      if (error || !claims?.claims) return ok({ error: "Unauthorized" }, 401);

      const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      if (!workspaceFilter) return ok({ error: "workspace_id obrigatório" }, 400);
      const { data: member } = await admin
        .from("workspace_members")
        .select("user_id")
        .eq("workspace_id", workspaceFilter)
        .eq("user_id", claims.claims.sub)
        .maybeSingle();
      if (!member) return ok({ error: "Sem permissão neste workspace" }, 403);
    }

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    let q = admin
      .from("whatsapp_scheduled_reminders")
      .select("*")
      .in("status", ["scheduled", "pending"])
      .filter("metadata->>browser_state", "is", null)
      .lte("due_at", new Date().toISOString())
      .order("due_at", { ascending: true })
      .limit(limit);

    if (workspaceFilter) q = q.eq("workspace_id", workspaceFilter);

    const { data: due, error } = await q;
    if (error) {
      console.error("[reminders] fetch failed", error);
      return ok({ error: error.message }, 500);
    }

    const reminders = due ?? [];
    let sent = 0;
    let failed = 0;
    let skipped = 0;

    for (const r of reminders) {
      const reminderId = r.id as string;
      const wsId = r.workspace_id as string;
      const phone = r.to_phone as string | null;

      if (!phone) {
        await admin
          .from("whatsapp_scheduled_reminders")
          .update({
            status: "skipped",
            last_error: "Sem telefone do contacto",
          })
          .eq("id", reminderId);
        skipped += 1;
        continue;
      }

      // Oposição ou consentimento retirado: não envia. Em caso de erro na leitura também não
      // envia (o lembrete fica como está), porque o ramo Z-API do envio não faz esta verificação.
      const variants = phoneOptOutVariants(phone);
      const [opt, cons] = await Promise.all([
        admin.from("whatsapp_optouts").select("id").eq("workspace_id", wsId).in("phone", variants).limit(1),
        admin.from("whatsapp_consents").select("status, updated_at").eq("workspace_id", wsId).in("phone", variants)
          .order("updated_at", { ascending: false }).limit(1),
      ]);
      if (variants.length === 0 || opt.error || cons.error) {
        console.error("[reminders] opt-out check failed", reminderId, opt.error?.message ?? cons.error?.message ?? "sem variantes");
        skipped += 1;
        continue;
      }
      const lastConsent = (cons.data ?? [])[0] as { status?: string } | undefined;
      if ((opt.data ?? []).length > 0 || lastConsent?.status === "revoked") {
        await admin
          .from("whatsapp_scheduled_reminders")
          .update({ status: "cancelled", last_error: "Não enviado: o contacto pediu para não ser contactado por WhatsApp." })
          .eq("id", reminderId)
          .filter("metadata->>browser_state", "is", null);
        skipped += 1;
        continue;
      }

      // O agendamento já começou, foi cancelado ou apagado: o lembrete já não faz sentido.
      if (r.appointment_id) {
        const { data: appt } = await admin
          .from("calendar_events")
          .select("start_time, status")
          .eq("id", r.appointment_id as string)
          .maybeSingle();
        const closed = ["cancelled", "completed", "no_show", "rescheduled"].includes((appt?.status as string) ?? "");
        if (!appt || closed || new Date(appt.start_time as string).getTime() <= Date.now()) {
          await admin
            .from("whatsapp_scheduled_reminders")
            .update({ status: "skipped", last_error: "Não enviado: o agendamento já começou ou foi cancelado." })
            .eq("id", reminderId)
            .filter("metadata->>browser_state", "is", null);
          skipped += 1;
          continue;
        }
      }

      // Reserva: só avança se o browser não tiver ficado com o lembrete entretanto.
      const { data: claimed } = await admin
        .from("whatsapp_scheduled_reminders")
        .update({ status: "pending", attempts: ((r.attempts as number) ?? 0) + 1 })
        .eq("id", reminderId)
        .in("status", ["scheduled", "pending"])
        .filter("metadata->>browser_state", "is", null)
        .select("id");
      if (!claimed?.length) {
        skipped += 1;
        continue;
      }

      try {
        // Com a sessão de quem pediu e no formato que `whatsapp-pro-send` aceita.
        const sendResp = await fetch(`${SUPABASE_URL}/functions/v1/whatsapp-pro-send`, {
          method: "POST",
          headers: {
            Authorization: authHeader!,
            apikey: SUPABASE_ANON_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            workspaceId: wsId,
            phone,
            messageType: "text",
            text: r.message_content as string,
            conversationId: r.conversation_id ?? null,
            contactId: r.contact_id ?? null,
            metadata: {
              source: "appointment_reminder",
              appointment_id: r.appointment_id ?? null,
              reminder_id: reminderId,
            },
          }),
        });
        const sendRes = await sendResp.json().catch(() => ({}));
        if (!sendResp.ok || sendRes?.error) {
          throw new Error(sendRes?.error || `Falha no envio (${sendResp.status})`);
        }

        await admin
          .from("whatsapp_scheduled_reminders")
          .update({
            status: "sent",
            sent_at: new Date().toISOString(),
            provider_message_id:
              (sendRes?.providerMessageId as string) ?? null,
            last_error: null,
          })
          .eq("id", reminderId);

        sent += 1;

        try {
          await admin.rpc("emit_communication_event", {
            _workspace_id: wsId,
            _event_type: "communication.appointment.reminder_sent",
            _payload: {
              reminder_id: reminderId,
              appointment_id: r.appointment_id ?? null,
              reminder_type: r.reminder_type,
            },
          });
        } catch (_e) {
          // best-effort
        }
      } catch (e) {
        failed += 1;
        const msg = e instanceof Error ? e.message : String(e);
        console.error("[reminders] send failed", reminderId, msg);
        await admin
          .from("whatsapp_scheduled_reminders")
          .update({
            status: "failed",
            last_error: msg.slice(0, 500),
          })
          .eq("id", reminderId);
      }
    }

    return ok({
      ok: true,
      processed: reminders.length,
      sent,
      failed,
      skipped,
    });
  } catch (e) {
    console.error("[reminders] fatal", e);
    return ok(
      { error: "internal_error", message: e instanceof Error ? e.message : String(e) },
      200,
    );
  }
});
