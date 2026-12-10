/**
 * WhatsApp Autopilot - prepara RASCUNHOS de resposta por IA para mensagens WhatsApp.
 * Nunca envia texto gerado por IA: o rascunho fica em ai_reply_drafts e uma pessoa revê e envia.
 * Só as mensagens fixas escritas pelo próprio workspace (fora de horas, aviso de passagem a
 * humano) continuam a ser enviadas automaticamente, como antes.
 */

import { SupabaseClient } from "@supabase/supabase-js";
import { classifyIntent, notifyDraftReady, requestAutopilotDraft, type DetectedIntent } from "./autopilot-drafts.ts";

interface WhatsAppAutopilotParams {
  workspaceId: string;
  conversationId: string;
  messageId: string;
  channel: string;
  leadId: string | null;
  contactId: string | null;
  senderId: string;
  phoneNumberId: string;
}

export async function triggerWhatsAppAutopilot(
  supabase: SupabaseClient,
  params: WhatsAppAutopilotParams
): Promise<void> {
  const { workspaceId, conversationId, channel, leadId, senderId, phoneNumberId } = params;
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  console.log("[WA-AUTOPILOT] Checking config", { workspaceId, conversationId });

  // 1. Check ai_agents FIRST, then fallback to legacy autopilot_config
  let autopilotConfig: any = null;
  let agentSource: any = null;

  const { data: agent } = await supabase
    .from("ai_agents")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("is_active", true)
    .eq("channel", channel)
    .eq("autopilot_enabled", true)
    .order("priority", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (agent) {
    agentSource = agent;
    const agentSettings = (agent.settings ?? {}) as Record<string, any>;
    autopilotConfig = {
      id: agent.id,
      is_active: true,
      persona_id: agent.persona_id,
      response_delay_min: agent.response_delay_min || 8,
      response_delay_max: agent.response_delay_max || 12,
      max_messages_per_conversation: agent.max_messages_per_conversation || 25,
      max_consecutive_bot_messages: agent.max_consecutive_bot_messages || 3,
      sleep_on_human_reply: agent.sleep_on_human_reply ?? true,
      respect_working_hours: agent.respect_working_hours ?? false,
      working_hours_start: agent.working_hours_start || "09:00",
      working_hours_end: agent.working_hours_end || "18:00",
      working_days: agent.working_days || [1,2,3,4,5],
      timezone: agent.timezone || "Europe/Lisbon",
      out_of_hours_message: agent.out_of_hours_message || null,
      typing_indicator: agent.typing_indicator ?? true,
      after_hours_only: agentSettings.afterHoursOnly === true,
      // Handoff (Fase 2) — configurado em settings do agente
      handoff_on_buying_intent: agentSettings.autoHandoffEnabled === true,
      handoff_intent_threshold: typeof agentSettings.handoffIntentThreshold === "number"
        ? agentSettings.handoffIntentThreshold
        : 0.75,
      handoff_intents: Array.isArray(agentSettings.handoffIntents) ? agentSettings.handoffIntents : ["sales"],
      handoff_keywords: Array.isArray(agentSettings.handoffKeywords) ? agentSettings.handoffKeywords : [],
      handoff_on_negative_sentiment: agentSettings.handoffOnNegativeSentiment === true,
      handoff_after_bot_messages: typeof agentSettings.handoffAfterBotMessages === "number"
        ? agentSettings.handoffAfterBotMessages
        : null,
      handoff_notification_message: agentSettings.handoffNotificationMessage || null,
      handoff_assign_to_user_id: agentSettings.handoffAssignToUserId || null,
      config_scope: "channel",
      source: "ai_agent"
    };

    console.log("[WA-AUTOPILOT] Using ai_agents config", { agentId: agent.id, agentName: agent.name });
  }

  if (!autopilotConfig) {
    const { data: legacyConfig } = await supabase
      .from("autopilot_config")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("is_active", true)
      .or(`config_scope.eq.workspace,channel.eq.${channel}`)
      .order("config_scope", { ascending: false })
      .limit(1)
      .maybeSingle();
    
    if (legacyConfig) {
      autopilotConfig = legacyConfig;
      console.log("[WA-AUTOPILOT] Using legacy autopilot_config", { configId: legacyConfig.id });
    }
  }

  if (!autopilotConfig) {
    console.log("[WA-AUTOPILOT] Not enabled for workspace", { workspaceId });
    return;
  }

  // 2. Dedup: check if there's already a trigger for the latest inbound
  const { data: lastTrigger } = await supabase
    .from("autopilot_events")
    .select("id, created_at")
    .eq("conversation_id", conversationId)
    .eq("event_type", "triggered")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lastTrigger) {
    const { data: newerInbound } = await supabase
      .from("messages")
      .select("id")
      .eq("conversation_id", conversationId)
      .eq("direction", "inbound")
      .gt("sent_at", lastTrigger.created_at)
      .limit(1)
      .maybeSingle();

    if (!newerInbound) {
      console.log("[WA-AUTOPILOT] Skipping — last trigger covers latest inbound");
      return;
    }
  }

  // 3. Working hours check
  if (autopilotConfig.respect_working_hours || autopilotConfig.after_hours_only) {
    const isWithinHours = checkWorkingHours(
      autopilotConfig.working_hours_start,
      autopilotConfig.working_hours_end,
      autopilotConfig.working_days,
      autopilotConfig.timezone
    );

    // Modo "after_hours_only": só age FORA do horário humano.
    // Se estamos dentro do horário, o autopilot não responde — deixa para a equipa.
    if (autopilotConfig.after_hours_only && isWithinHours) {
      console.log("[WA-AUTOPILOT] after_hours_only=true and within working hours — skipping (humans handle)");
      await supabase.from("autopilot_events").insert({
        workspace_id: workspaceId,
        conversation_id: conversationId,
        event_type: "skipped",
        event_data: { reason: "within_working_hours_after_hours_only_mode" }
      });
      return;
    }

    // Modo clássico "respect_working_hours": só responde DENTRO do horário.
    if (autopilotConfig.respect_working_hours && !isWithinHours) {
      console.log("[WA-AUTOPILOT] Outside working hours");
      if (autopilotConfig.out_of_hours_message) {
        await sendWhatsAppAutopilotMessage(
          supabaseUrl, supabaseServiceKey, workspaceId,
          conversationId, autopilotConfig.out_of_hours_message
        );
      }
      return;
    }
  }

  // 4. Message limits
  const { count: messageCount } = await supabase
    .from("messages")
    .select("*", { count: "exact", head: true })
    .eq("conversation_id", conversationId)
    .eq("direction", "outbound")
    .gte("sent_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

  if (messageCount && messageCount >= autopilotConfig.max_messages_per_conversation) {
    console.log("[WA-AUTOPILOT] Message limit reached", { count: messageCount });
    await supabase.from("autopilot_events").insert({
      workspace_id: workspaceId,
      conversation_id: conversationId,
      event_type: "limit_reached",
      event_data: { limit: autopilotConfig.max_messages_per_conversation, count: messageCount }
    });
    return;
  }

  // 5. Sleep on human reply check
  if (autopilotConfig.sleep_on_human_reply) {
    const { data: lastOutbound } = await supabase
      .from("messages")
      .select("sender_id, sent_at")
      .eq("conversation_id", conversationId)
      .eq("direction", "outbound")
      .order("sent_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (lastOutbound?.sender_id) {
      const { data: inboundAfterHuman } = await supabase
        .from("messages")
        .select("id")
        .eq("conversation_id", conversationId)
        .eq("direction", "inbound")
        .gt("sent_at", lastOutbound.sent_at)
        .limit(1)
        .maybeSingle();

      if (!inboundAfterHuman) {
        console.log("[WA-AUTOPILOT] Human agent replied, sleeping");
        await supabase.from("autopilot_events").insert({
          workspace_id: workspaceId,
          conversation_id: conversationId,
          event_type: "sleeping",
          event_data: { reason: "human_reply", human_id: lastOutbound.sender_id }
        });
        return;
      }
    }
  }

  // 6. Log trigger (o Auto-Pilot só prepara rascunhos: sem atraso nem «a escrever», porque
  //    nada é enviado ao cliente sem uma pessoa rever)
  await supabase.from("autopilot_events").insert({
    workspace_id: workspaceId,
    conversation_id: conversationId,
    event_type: "triggered",
    event_data: { config_id: autopilotConfig.id, channel: "whatsapp", mode: "draft" }
  });

  // 7. Fetch conversation context
  const { data: messages } = await supabase
    .from("messages")
    .select("content, direction, sent_at")
    .eq("conversation_id", conversationId)
    .order("sent_at", { ascending: false })
    .limit(20);

  if (!messages || messages.length === 0) return;

  const orderedMessages = messages.reverse();

  // Get lead data (só o necessário: o rascunho usa apenas o primeiro nome e dados comerciais)
  let leadData = null;
  if (leadId) {
    const { data: lead } = await supabase
      .from("leads")
      .select("id, name, status, tags")
      .eq("id", leadId)
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    leadData = lead;
  }

  // 8. Classify intent pela porta LLM, só quando o handoff por intenção está ligado (é o único
  //    uso da intenção; antes corria sempre, por fetch direto, sem quota nem registo de uso).
  const lastInboundMessage = orderedMessages.filter((m: any) => m.direction === "inbound").pop()?.content || "";
  const detectedIntent: DetectedIntent | null = autopilotConfig.handoff_on_buying_intent && lastInboundMessage
    ? await classifyIntent(lastInboundMessage, { workspaceId, conversationId }, {
        db: supabase as any,
        fetch: (u, init) => fetch(u, init),
        env: (k) => Deno.env.get(k),
      })
    : null;

  // 11.4. Auto-routing por regras configuradas (best-effort, não bloqueia o fluxo)
  try {
    await fetch(`${supabaseUrl}/functions/v1/auto-route-conversation`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${supabaseServiceKey}`,
      },
      body: JSON.stringify({ conversation_id: conversationId, workspace_id: workspaceId }),
    });
  } catch (err) {
    console.warn("[WA-AUTOPILOT] auto-route failed", err);
  }

  // 11.5. Handoff automático (intenção, palavras-chave, sentimento, nº de respostas)
  let handoffReason: string | null = null;

  if (autopilotConfig.handoff_on_buying_intent) {
    const lowerInbound = (lastInboundMessage || "").toLowerCase();
    const keywords: string[] = Array.isArray(autopilotConfig.handoff_keywords)
      ? autopilotConfig.handoff_keywords
      : [];
    const matchedKeyword = keywords.find((k: string) => k && lowerInbound.includes(k.toLowerCase()));

    if (matchedKeyword) {
      handoffReason = `keyword:${matchedKeyword}`;
    } else if (
      detectedIntent &&
      Array.isArray(autopilotConfig.handoff_intents) &&
      autopilotConfig.handoff_intents.includes(detectedIntent.intent) &&
      typeof detectedIntent.confidence === "number" &&
      detectedIntent.confidence >= (autopilotConfig.handoff_intent_threshold ?? 0.75)
    ) {
      handoffReason = `intent:${detectedIntent.intent} (${detectedIntent.confidence.toFixed(2)})`;
    } else if (
      autopilotConfig.handoff_on_negative_sentiment &&
      detectedIntent?.intent === "complaint" &&
      (detectedIntent.confidence ?? 0) >= 0.6
    ) {
      handoffReason = `negative_sentiment (${(detectedIntent.confidence ?? 0).toFixed(2)})`;
    } else if (
      typeof autopilotConfig.handoff_after_bot_messages === "number" &&
      autopilotConfig.handoff_after_bot_messages > 0 &&
      (messageCount ?? 0) >= autopilotConfig.handoff_after_bot_messages
    ) {
      handoffReason = `bot_messages:${messageCount}`;
    }
  }

  if (handoffReason) {
    console.log("[WA-AUTOPILOT] Handoff triggered", { reason: handoffReason });

    // Atualizar conversa: marcar como precisar humano + atribuir (se configurado)
    const conversationUpdate: Record<string, unknown> = {
      requires_human: true,
      handoff_reason: handoffReason,
      handoff_at: new Date().toISOString(),
    };
    if (autopilotConfig.handoff_assign_to_user_id) {
      conversationUpdate.assigned_to = autopilotConfig.handoff_assign_to_user_id;
    }

    await supabase.from("conversations").update(conversationUpdate).eq("id", conversationId);

    // Enviar mensagem de transição ao cliente, se configurada
    if (autopilotConfig.handoff_notification_message) {
      try {
        await sendWhatsAppAutopilotMessage(
          supabaseUrl, supabaseServiceKey, workspaceId,
          conversationId, autopilotConfig.handoff_notification_message
        );
      } catch (err) {
        console.warn("[WA-AUTOPILOT] Handoff message failed", err);
      }
    }

    // Notificar agentes do workspace (best-effort)
    try {
      const { data: members } = await supabase
        .from("workspace_members")
        .select("user_id")
        .eq("workspace_id", workspaceId);

      const recipients = autopilotConfig.handoff_assign_to_user_id
        ? [{ user_id: autopilotConfig.handoff_assign_to_user_id }]
        : (members || []);

      if (recipients.length > 0) {
        await supabase.from("notifications").insert(
          recipients.map((m: any) => ({
            workspace_id: workspaceId,
            user_id: m.user_id,
            type: "autopilot_handoff",
            title: "Conversa precisa de atenção humana",
            message: `Auto-Pilot escalou a conversa (${handoffReason}).`,
            metadata: {
              conversation_id: conversationId,
              lead_id: leadId,
              reason: handoffReason,
              intent: detectedIntent?.intent ?? null,
              confidence: detectedIntent?.confidence ?? null,
            },
          }))
        );
      }
    } catch (err) {
      console.warn("[WA-AUTOPILOT] Notification insert failed (non-critical)", err);
    }

    // Log + audit
    await supabase.from("autopilot_events").insert({
      workspace_id: workspaceId,
      conversation_id: conversationId,
      event_type: "handoff",
      event_data: {
        reason: handoffReason,
        intent: detectedIntent?.intent ?? null,
        confidence: detectedIntent?.confidence ?? null,
        threshold: autopilotConfig.handoff_intent_threshold,
        assigned_to: autopilotConfig.handoff_assign_to_user_id || null,
        channel,
      },
    });


    return; // não gera resposta automática
  }

  // 9. Rascunho pela porta LLM (ai-inbox-reply, action=autopilot_draft). NUNCA envia: o texto
  //    fica em ai_reply_drafts e uma pessoa revê e envia na conversa.
  const draft = await requestAutopilotDraft({
    workspaceId,
    channel: "whatsapp",
    source: "autopilot",
    kind: "reply",
    conversationId,
    leadId,
    messages: orderedMessages
      .filter((m: any) => typeof m.content === "string" && m.content.trim())
      .map((m: any) => ({ direction: m.direction === "inbound" ? "inbound" : "outbound", content: m.content })),
    leadData,
    personaId: autopilotConfig.persona_id ?? null,
  }, { supabaseUrl, serviceRoleKey: supabaseServiceKey }, (u, init) => fetch(u, init));

  if (draft.status !== "drafted" || !draft.draftId) {
    console.log("[WA-AUTOPILOT] No draft", { status: draft.status, error: draft.error });
    await supabase.from("autopilot_events").insert({
      workspace_id: workspaceId,
      conversation_id: conversationId,
      event_type: draft.status === "failed" ? "error" : "skipped",
      event_data: { reason: `draft_${draft.status}`, error: draft.error ?? null, channel: "whatsapp" }
    });
    return;
  }

  const { data: conv } = await supabase
    .from("conversations")
    .select("assigned_to")
    .eq("id", conversationId)
    .maybeSingle();
  await notifyDraftReady(supabase as any, {
    workspaceId, draftId: draft.draftId, channel: "whatsapp", source: "autopilot",
    assignedTo: conv?.assigned_to ?? null, conversationId,
  });

  await supabase.from("autopilot_events").insert({
    workspace_id: workspaceId,
    conversation_id: conversationId,
    event_type: "draft_created",
    event_data: { draft_id: draft.draftId, persona_id: autopilotConfig.persona_id, channel: "whatsapp" }
  });

  try {
    await supabase.from("ai_agent_executions").insert({
      workspace_id: workspaceId,
      agent_type: "autopilot",
      trigger_type: "auto",
      entity_id: conversationId,
      entity_type: "conversation",
      executive_summary: `Autopilot WhatsApp (rascunho): ${detectedIntent?.intent || "unknown"}`,
      input_summary: { channel: "whatsapp", lead_id: leadId, message_count: messages?.length || 0 },
      output: { draft_id: draft.draftId, persona_id: autopilotConfig.persona_id },
      reasoning_trace: { intent: detectedIntent }
    });
  } catch { /* silent */ }

  console.log("[WA-AUTOPILOT] Draft created for human review");
}

async function sendWhatsAppAutopilotMessage(
  supabaseUrl: string,
  supabaseServiceKey: string,
  workspaceId: string,
  conversationId: string,
  message: string
): Promise<void> {
  const sendResponse = await fetch(`${supabaseUrl}/functions/v1/whatsapp-send-message`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${supabaseServiceKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      workspace_id: workspaceId,
      conversation_id: conversationId,
      message,
      is_autopilot: true
    })
  });

  if (!sendResponse.ok) {
    const errorText = await sendResponse.text();
    console.error("[WA-AUTOPILOT] Send failed", { error: errorText });
    throw new Error(`WhatsApp send failed: ${errorText}`);
  }
}

function checkWorkingHours(
  startTime: string | null,
  endTime: string | null,
  workingDays: number[] | null,
  timezone: string | null
): boolean {
  if (!startTime || !endTime) return true;
  try {
    const now = new Date();
    const tz = timezone || "Europe/Lisbon";
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false, weekday: "short"
    });
    const parts = formatter.formatToParts(now);
    const hour = parseInt(parts.find(p => p.type === "hour")?.value || "0");
    const minute = parseInt(parts.find(p => p.type === "minute")?.value || "0");
    const dayOfWeek = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(
      parts.find(p => p.type === "weekday")?.value || "Mon"
    );
    if (workingDays?.length && !workingDays.includes(dayOfWeek)) return false;
    const [startHour, startMin] = startTime.split(":").map(Number);
    const [endHour, endMin] = endTime.split(":").map(Number);
    const current = hour * 60 + minute;
    return current >= startHour * 60 + startMin && current <= endHour * 60 + endMin;
  } catch {
    return true;
  }
}
