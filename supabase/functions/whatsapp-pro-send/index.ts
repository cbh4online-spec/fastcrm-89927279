// FastCRM WhatsApp Pro — Sender abstracto
// Recebe payload normalizado, escolhe provider activo do workspace e envia.
// Por agora, encaminha para Z-API (whatsapp-zapi-send) quando o provider é zapi.
// Estrutura preparada para futuros adapters server-side (Meta Cloud, Twilio).

import { SEND_CONTROL_CODE } from "../_shared/whatsappSendControl.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { signWorkerRequest, verifyWorkerRequest } from "../_shared/sdr-engine/workerAuth.ts";
import { consumeWorkerDispatch, parseSdrBinding } from "../_shared/sdr-engine/transportGuard.ts";
import { isMetaInstanceAllowed, toMetaRecipient, sendMetaText } from "../_shared/whatsappMetaOfficial.ts";
import { phoneOptOutVariants } from "../_shared/phoneVariants.ts";
import { toWascriptPhone, sendWascript, wascriptKind, fetchAsDataUri, bytesToDataUri } from "../_shared/wascript.ts";
import {
  WA_ATTACHMENT_BUCKET,
  WA_CAPTION_MAX,
  WA_PROVIDER_URL_TTL_SECONDS,
  attachmentHistoryRecord,
  attachmentPreview,
  prepareOutgoingAttachment,
  type PreparedAttachment,
} from "../_shared/whatsappAttachments.ts";
import { findOrCreateWascriptConversation } from "../_shared/wascriptInbox.ts";

/** Recusas de destino/grupo vindas de whatsapp-zapi-send (ver _shared/whatsappGroupSend.ts). */
const GROUP_REFUSAL_CODES = new Set([
  "INVALID_GROUP_ID", "INVALID_RECIPIENT", "CONVERSATION_TARGET_MISMATCH",
  "GROUP_NOT_AVAILABLE", "GROUP_ADMIN_ONLY", "GROUP_CHECK_FAILED",
]);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface SendPayload {
  workspaceId: string;
  conversationId?: string | null;
  contactId?: string | null;
  phone: string;
  groupId?: string | null;
  messageType: string;
  text?: string;
  mediaUrl?: string;
  mediaMimeType?: string;
  /**
   * Anexo carregado pelo utilizador no bucket privado `inbox-media` (via whatsapp-attachment-upload).
   * Só um por pedido; o servidor valida caminho, tamanho e tipo real antes de o entregar ao fornecedor.
   */
  attachment?: { storagePath?: string; fileName?: string | null } | null;
  fileName?: string;
  ptt?: boolean;
  ctaUrl?: string | null;
  ctaLabel?: string | null;
  ctaPrompt?: string | null;
  productId?: string;
  templateId?: string;
  templateVariables?: Record<string, string | number>;
  buttons?: { id?: string; type?: string; label: string; url?: string }[];
  buttonHeader?: string;
  buttonFooter?: string;
  delayMessage?: number;
  /** messageId da Z-API da mensagem a citar (resposta). Só texto, só linha Z-API. */
  replyToMessageId?: string | null;
  metadata?: Record<string, unknown>;
  /** Modo worker: instância explícita da campanha; recusa se diferente da activa. */
  expectedInstanceId?: string | null;
  /** Modo worker: vínculo ao despacho SDR (obrigatório). */
  sdr?: { attemptId?: string; dispatchNo?: number };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Unauthorized" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminClient = createClient(supabaseUrl, serviceKey);

    const rawBody = await req.text();
    const workerEnv = { enabled: Deno.env.get("SDR_AUTONOMOUS_SEND_ENABLED"), secret: Deno.env.get("SDR_WORKER_SECRET") };
    const worker = await verifyWorkerRequest((h) => req.headers.get(h), rawBody, workerEnv);
    if (!worker.ok && worker.present) return json({ error: "worker_unauthorized", reason: worker.reason }, 401);

    const body = JSON.parse(rawBody) as SendPayload;
    let senderUserId: string | null = null;

    if (!body.workspaceId || !body.messageType || (!body.phone && !body.groupId && !body.conversationId)) {
      return json({ error: "workspace_id, messageType e (phone | groupId | conversationId) são obrigatórios" }, 400);
    }

    if (worker.ok) {
      // Worker SDR: sem utilizador; workspace assinado tem de coincidir e só texto 1:1.
      if (worker.workspaceId !== body.workspaceId) return json({ error: "worker_workspace_mismatch" }, 403);
      if (body.groupId || body.messageType !== "text" || !body.expectedInstanceId || !body.phone ||
          body.mediaUrl || body.attachment || body.ctaUrl || body.replyToMessageId || body.buttons?.length || body.productId || body.templateId) {
        return json({ error: "worker_payload_not_allowed" }, 400);
      }
      if (body.conversationId) {
        const { data: conv } = await adminClient.from("conversations").select("id")
          .eq("id", body.conversationId).eq("workspace_id", body.workspaceId).maybeSingle();
        if (!conv) return json({ error: "conversation_not_in_workspace" }, 403);
      }
      const consumed = await consumeWorkerDispatch(adminClient, {
        workspaceId: body.workspaceId, binding: parseSdrBinding(body.sdr), stage: "whatsapp-pro-send", channel: "whatsapp", recipient: body.phone,
      });
      if (!consumed.ok) return json({ error: "worker_dispatch_rejected", reason: (consumed as { reason: string }).reason }, 409);
    } else {
      const token = authHeader.slice("Bearer ".length).trim();
      const { data: claimsData, error: claimsErr } = await userClient.auth.getClaims(token);
      const userId = claimsData?.claims?.sub as string | undefined;
      if (claimsErr || !userId) {
        console.warn("whatsapp-pro-send auth rejected:", claimsErr?.message ?? "no sub claim");
        return json({ error: "Unauthorized", reason: "session_invalid" }, 401);
      }
      senderUserId = userId;

      // Verificar membership (com bypass de super_admin)
      const { data: member } = await adminClient
        .from("workspace_members")
        .select("role")
        .eq("workspace_id", body.workspaceId)
        .eq("user_id", userId)
        .maybeSingle();

      let isSuperAdmin = false;
      if (!member) {
        const { data: profile } = await adminClient
          .from("profiles")
          .select("id")
          .eq("user_id", userId)
          .maybeSingle();
        if (profile?.id) {
          const { data: roles } = await adminClient
            .from("user_roles")
            .select("role")
            .eq("user_id", profile.id);
          isSuperAdmin = (roles ?? []).some((r: { role: string }) => r.role === "super_admin");
        }
        if (!isSuperAdmin) {
          return json({ error: "Sem permissão neste workspace" }, 403);
        }
      }
    }

    // Garantir provider_instance
    const { data: instanceId, error: rpcErr } = await adminClient.rpc(
      "ensure_whatsapp_provider_instance",
      { p_workspace_id: body.workspaceId },
    );
    if (rpcErr) {
      return json({ error: rpcErr.message, fallback: true }, 200);
    }

    const { data: instance } = await adminClient
      .from("whatsapp_provider_instances")
      .select("id, workspace_id, provider_name, default_country_code, active, metadata")
      .eq("id", instanceId as string)
      .maybeSingle();

    if (!instance || !instance.active) {
      return json({ error: "WhatsApp Pro não está configurado neste workspace.", fallback: true }, 200);
    }
    if (worker.ok && instance.id !== body.expectedInstanceId) {
      return json({ error: "worker_instance_mismatch" }, 403);
    }

    // Anexo do utilizador: valida no servidor (caminho do workspace, tamanho, tipo real pelos bytes).
    let prepared: PreparedAttachment | null = null;
    const attachmentData: { bytes: Uint8Array | null } = { bytes: null };
    let attachmentCaption: string | null = null;
    if (body.attachment) {
      if (body.mediaUrl || body.buttons?.length || body.ctaUrl || body.templateId || body.productId) {
        return json({ error: "Um anexo segue sozinho, sem outros conteúdos.", code: "ATTACHMENT_BAD_REQUEST" }, 400);
      }
      if (body.conversationId) {
        const { data: ownConv } = await adminClient.from("conversations").select("id")
          .eq("id", body.conversationId).eq("workspace_id", body.workspaceId).maybeSingle();
        if (!ownConv) return json({ error: "conversation_not_in_workspace", code: "CONVERSATION_NOT_IN_WORKSPACE" }, 403);
      }
      const check = await prepareOutgoingAttachment(
        { workspaceId: body.workspaceId, storagePath: body.attachment.storagePath, fileName: body.attachment.fileName },
        {
          download: async (path) => {
            const { data: blob, error } = await adminClient.storage.from(WA_ATTACHMENT_BUCKET).download(path);
            if (error || !blob) return null;
            const bytes = new Uint8Array(await blob.arrayBuffer());
            attachmentData.bytes = bytes;
            return { size: bytes.byteLength, head: bytes.subarray(0, 16) };
          },
        },
      );
      if (!check.ok) {
        const status = check.code === "ATTACHMENT_FORBIDDEN" ? 403 : 400;
        return json({ error: check.message, code: check.code }, status);
      }
      prepared = check.attachment;
      const caption = (body.text ?? "").trim();
      if (caption.length > WA_CAPTION_MAX) {
        return json({ error: `A legenda de um anexo pode ter até ${WA_CAPTION_MAX} caracteres.`, code: "ATTACHMENT_CAPTION_TOO_LONG" }, 400);
      }
      attachmentCaption = caption || null;
      body.messageType = prepared.kind;
      body.mediaMimeType = prepared.mime;
      body.fileName = prepared.fileName;
    }

    // Encaminhamento para whatsapp-zapi-send: utilizador reencaminha o JWT; worker reassina.
    const forwardHeaders = async (payload: Record<string, unknown>): Promise<Record<string, string>> => {
      if (!worker.ok) return { Authorization: authHeader };
      return { Authorization: `Bearer ${serviceKey}`, ...(await signWorkerRequest(workerEnv.secret!, body.workspaceId, JSON.stringify(payload))) };
    };

    // Encaminha conforme adapter
    const provider = (instance.provider_name as string) ?? "zapi";

    let result: { success: boolean; providerMessageId?: string | null; error?: string; code?: string; details?: string; control?: unknown };

    if (body.replyToMessageId && provider !== "zapi" && provider !== "zapy") {
      return json({ error: "Responder a uma mensagem concreta só está disponível na linha Z-API.", code: "REPLY_UNSUPPORTED" }, 200);
    }

    if (provider === "zapi" || provider === "zapy") {
      // Reutiliza a função existente, mas em formato adaptado.
      const invokePayload: Record<string, unknown> = {
        phone: body.phone || undefined,
        groupId: body.groupId || undefined,
        conversationId: body.conversationId ?? undefined,
        message: body.text,
        delayMessage: body.delayMessage,
        replyToMessageId: body.replyToMessageId || undefined,
        // Etiqueta de origem para o registo de envios por número (sem dados pessoais).
        origin: typeof body.metadata?.["source"] === "string" ? body.metadata["source"] : "pro_send",
      };
      const validCtaUrl = body.ctaUrl && /^https?:\/\//i.test(body.ctaUrl) ? body.ctaUrl : null;
      if (body.buttons?.length) {
        invokePayload.buttons = body.buttons;
        if (body.buttonHeader) invokePayload.buttonHeader = body.buttonHeader;
        if (body.buttonFooter) invokePayload.buttonFooter = body.buttonFooter;
      } else if (!body.mediaUrl && validCtaUrl) {
        invokePayload.buttons = [{ id: "buy_now", type: "URL", label: body.ctaLabel || "Comprar Agora", url: validCtaUrl }];
        invokePayload.buttonHeader = body.messageType === "product" ? "Produto" : undefined;
      }
      if (body.mediaUrl) {
        // "product" é tratado como imagem (a mediaUrl é sempre a imagem do produto),
        // garantindo que o caption (texto promocional) é entregue junto da imagem.
        const mediaType =
          body.messageType === "image" || body.messageType === "product"
            ? "image"
            : body.messageType === "audio"
            ? "audio"
            : body.messageType === "video"
            ? "video"
            : "document";
        invokePayload.media = {
          type: mediaType,
          url: body.mediaUrl,
          caption: body.text,
          fileName: body.fileName,
          ...(mediaType === "audio" && body.ptt ? { ptt: true } : {}),
        };
        if (validCtaUrl && !body.buttons?.length) {
          invokePayload.buttons = [{ id: "buy_now", type: "URL", label: body.ctaLabel || "Comprar Agora", url: validCtaUrl }];
          invokePayload.buttonHeader = body.text;
        }
        // Quando vai como media com caption, não duplicar como mensagem de texto separada.
        delete invokePayload.message;
      } else if (prepared) {
        // Endereço assinado de curta duração, só para a Z-API descarregar o ficheiro; nunca é gravado nem registado.
        const { data: signed, error: signErr } = await adminClient.storage
          .from(WA_ATTACHMENT_BUCKET)
          .createSignedUrl(prepared.storagePath, WA_PROVIDER_URL_TTL_SECONDS);
        if (signErr || !signed?.signedUrl) {
          return json({ error: "Não foi possível preparar o anexo para envio. Tente novamente.", code: "ATTACHMENT_SIGN_FAILED" }, 200);
        }
        invokePayload.media = {
          type: prepared.kind,
          url: signed.signedUrl,
          caption: attachmentCaption ?? undefined,
          fileName: prepared.fileName,
          storagePath: prepared.storagePath,
          mimeType: prepared.mime,
          size: prepared.size,
        };
        delete invokePayload.message;
      }

      const zapiBody = { workspaceId: body.workspaceId, ...invokePayload, ...(worker.ok ? { sdr: body.sdr } : {}) };
      const { data: sendData, error: sendErr } = await adminClient.functions.invoke(
        "whatsapp-zapi-send",
        {
          body: zapiBody,
          headers: await forwardHeaders(zapiBody),
        },
      );

      if (sendErr) {
        // Respostas 4xx da whatsapp-zapi-send (ex.: grupo indisponível) trazem a razão no corpo.
        let detail: { error?: string; code?: string } | null = null;
        try {
          detail = await (sendErr as { context?: Response }).context?.clone().json() ?? null;
        } catch { /* corpo não JSON */ }
        result = { success: false, error: detail?.error || sendErr.message, code: detail?.code, control: (detail as { control?: unknown } | null)?.control };
      } else if (sendData?.error) {
        // `details` traz o motivo devolvido pela Z-API (sem dados do destinatário).
        result = {
          success: false, error: sendData.error, code: sendData.code, control: sendData.control,
          details: typeof sendData.details === "string" ? sendData.details.slice(0, 200) : undefined,
        };
      } else {
        if (body.mediaUrl && validCtaUrl) {
          const ctaPrompt =
            (body.ctaPrompt && body.ctaPrompt.trim().slice(0, 120)) ||
            "👇 Toque no botão para abrir a página segura do produto.";
          const ctaBody = {
            workspaceId: body.workspaceId,
            phone: body.phone,
            conversationId: body.conversationId ?? undefined,
            message: ctaPrompt,
            buttons: [{ id: "buy_now", type: "URL", label: body.ctaLabel || "Comprar Agora", url: validCtaUrl }],
          };
          await adminClient.functions.invoke("whatsapp-zapi-send", {
            body: ctaBody,
            headers: await forwardHeaders(ctaBody),
          });
        }
        result = {
          success: !!sendData?.success,
          providerMessageId: sendData?.externalMessageId ?? null,
        };
      }
    } else if (provider === "meta_cloud_api") {
      // Linha oficial Meta: presa a um único workspace, só texto 1:1 por agora.
      if (!isMetaInstanceAllowed(instance as never, body.workspaceId)) {
        return json({ error: "Linha oficial não autorizada para este workspace.", code: "META_NOT_ALLOWED" }, 403);
      }
      let phone = body.phone;
      if (!phone && body.conversationId) {
        const { data: conv } = await adminClient.from("conversations").select("external_thread_id")
          .eq("id", body.conversationId).eq("workspace_id", body.workspaceId).maybeSingle();
        phone = conv?.external_thread_id ?? "";
      }
      const to = toMetaRecipient(phone);
      if (prepared) {
        return json({ error: "A linha oficial do WhatsApp ainda não envia anexos pelo FastCRM. Envie só texto ou use a linha Z-API.", code: "META_ATTACHMENTS_UNSUPPORTED" }, 200);
      }
      if (body.groupId || body.mediaUrl || body.buttons?.length || !body.text?.trim()) {
        return json({ error: "A linha oficial envia, por agora, só mensagens de texto para um contacto.", code: "META_UNSUPPORTED", fallback: true }, 200);
      }
      if (!to) return json({ error: "Número inválido para WhatsApp.", code: "INVALID_RECIPIENT", fallback: true }, 200);
      // Opt-out fail-closed
      const variants = phoneOptOutVariants(to);
      const { data: optouts, error: optErr } = await adminClient.from("whatsapp_optouts").select("id")
        .eq("workspace_id", body.workspaceId).in("phone", variants.length ? variants : [to]).limit(1);
      if (optErr || (optouts ?? []).length) {
        return json({ error: "Este contacto pediu para não receber mensagens WhatsApp.", code: "OPTED_OUT" }, 200);
      }
      const sent = await sendMetaText(to, body.text!.slice(0, 4096));
      if (!sent.ok) {
        return json({ error: sent.info.message, code: sent.info.code, fallback: true }, 200);
      }
      result = { success: true, providerMessageId: sent.messageId };
      // Persistir na Caixa de Entrada
      const now = new Date().toISOString();
      const threadKey = `+${to}`;
      let convId = body.conversationId ?? null;
      if (!convId) {
        const { data: existing } = await adminClient.from("conversations").select("id")
          .eq("workspace_id", body.workspaceId).eq("channel", "whatsapp").in("external_thread_id", [threadKey, to])
          .order("last_message_at", { ascending: false }).limit(1);
        convId = existing?.[0]?.id ?? null;
        if (!convId) {
          const { data: created } = await adminClient.from("conversations").insert({
            workspace_id: body.workspaceId, channel: "whatsapp", external_thread_id: threadKey, status: "open",
            unread_count: 0, last_message_at: now, last_message_preview: body.text!.slice(0, 100),
            last_message_direction: "outbound", channel_metadata: { source: "meta_official", phone: threadKey },
            contact_id: body.contactId ?? null,
          }).select("id").single();
          convId = created?.id ?? null;
        }
      }
      if (convId) {
        await adminClient.from("messages").insert({
          workspace_id: body.workspaceId, conversation_id: convId, direction: "outbound", content: body.text,
          sender_id: senderUserId, sent_at: now, external_message_id: sent.messageId,
          metadata: { source: "meta_official" },
        });
        await adminClient.from("conversations").update({
          last_message_at: now, last_message_preview: body.text!.slice(0, 100), last_message_direction: "outbound",
        }).eq("id", convId).eq("workspace_id", body.workspaceId);
      }
    } else if (provider === "wascript") {
      // WAScript (WhatsApp Web): token por organização, guardado só no servidor.
      const { data: wconn } = await adminClient.from("whatsapp_wascript_connections").select("api_token, status")
        .eq("workspace_id", body.workspaceId).maybeSingle();
      if (!wconn || wconn.status === "disconnected") {
        return json({ error: "A WAScript não está ligada nesta organização.", code: "WASCRIPT_NOT_CONNECTED", fallback: true }, 200);
      }
      let phone = body.phone;
      if (!phone && body.conversationId) {
        const { data: conv } = await adminClient.from("conversations").select("external_thread_id")
          .eq("id", body.conversationId).eq("workspace_id", body.workspaceId).maybeSingle();
        phone = conv?.external_thread_id ?? "";
      }
      const to = toWascriptPhone(phone, String(instance.default_country_code ?? "+351").replace(/\D/g, "") || "351");
      if (body.groupId) return json({ error: "A WAScript envia, por agora, só para contactos individuais.", code: "WASCRIPT_UNSUPPORTED", fallback: true }, 200);
      if (!to) return json({ error: "Número inválido para WhatsApp.", code: "INVALID_RECIPIENT", fallback: true }, 200);
      const variants = phoneOptOutVariants(to);
      const { data: optouts, error: optErr } = await adminClient.from("whatsapp_optouts").select("id")
        .eq("workspace_id", body.workspaceId).in("phone", variants.length ? variants : [to]).limit(1);
      if (optErr || (optouts ?? []).length) {
        return json({ error: "Este contacto pediu para não receber mensagens WhatsApp.", code: "OPTED_OUT" }, 200);
      }
      const textParts = [body.text?.trim(), body.ctaUrl ? `${body.ctaLabel ? body.ctaLabel + ": " : ""}${body.ctaUrl}` : null].filter(Boolean);
      const text = textParts.join("\n\n").slice(0, 4096);
      const kind = prepared
        ? wascriptKind(prepared.kind, prepared.mime)
        : body.mediaUrl ? wascriptKind(body.messageType, body.mediaMimeType) : "texto";
      let sent;
      if (kind === "texto") {
        if (!text) return json({ error: "Escreva uma mensagem.", code: "EMPTY_MESSAGE", fallback: true }, 200);
        sent = await sendWascript(wconn.api_token, "texto", { phone: to, message: text });
      } else {
        const media = prepared && attachmentData.bytes
          ? { dataUri: bytesToDataUri(attachmentData.bytes, prepared.mime), mime: prepared.mime }
          : await fetchAsDataUri(body.mediaUrl!);
        if ("error" in media) return json({ error: media.error, code: "WASCRIPT_MEDIA", fallback: true }, 200);
        const payload: Record<string, unknown> = { phone: to, base64: media.dataUri };
        if (kind === "documento") payload.name = (body.fileName || "documento").slice(0, 120);
        if ((kind === "imagem" || kind === "video") && text) payload.message = text;
        sent = await sendWascript(wconn.api_token, kind, payload);
        if (sent.ok && kind !== "imagem" && kind !== "video" && text) {
          await sendWascript(wconn.api_token, "texto", { phone: to, message: text });
        }
      }
      if (!sent.ok) {
        await adminClient.from("whatsapp_wascript_connections").update({ status: "error", last_error: sent.message, last_checked_at: new Date().toISOString() })
          .eq("workspace_id", body.workspaceId);
        return json({ error: sent.message, code: sent.code, fallback: true }, 200);
      }
      await adminClient.from("whatsapp_wascript_connections").update({ status: "connected", last_error: null })
        .eq("workspace_id", body.workspaceId).eq("status", "error");
      const now = new Date().toISOString();
      const externalId = `wascript:out:${crypto.randomUUID()}`;
      result = { success: true, providerMessageId: externalId };
      const preview = prepared ? attachmentPreview(prepared, attachmentCaption) : text || (body.fileName ?? "Anexo");
      const convId = await findOrCreateWascriptConversation(adminClient, {
        workspaceId: body.workspaceId, phone: to, preview, direction: "outbound", at: now,
        contactId: body.contactId ?? null, conversationId: body.conversationId ?? null,
      });
      if (convId) {
        await adminClient.from("messages").insert({
          workspace_id: body.workspaceId, conversation_id: convId, direction: "outbound", content: preview,
          sender_id: senderUserId, sent_at: now, external_message_id: externalId,
          attachments: prepared
            ? [attachmentHistoryRecord(prepared, "sent", attachmentCaption)]
            : body.mediaUrl ? [{ type: body.messageType, url: body.mediaUrl, name: body.fileName ?? null, mimeType: body.mediaMimeType ?? null }] : [],
          metadata: { source: "wascript" },
        });
      }
    } else {
      result = { success: false, error: `Provider ${provider} ainda não implementado server-side` };
    }

    // Log outbound (técnico) — não bloqueia
    const tEnd = Date.now();
    try {
      await adminClient.from("provider_request_logs").insert({
        workspace_id: body.workspaceId,
        provider_instance_id: instance.id,
        provider_name: provider,
        direction: "outbound",
        endpoint: `whatsapp:${body.messageType}`,
        request_payload: {
          phone: body.phone,
          message_type: body.messageType,
          has_media: !!body.mediaUrl || !!prepared,
          attachment_kind: prepared?.kind ?? null,
          product_id: body.productId ?? null,
          template_id: body.templateId ?? null,
        },
        response_payload: {
          provider_message_id: result.providerMessageId ?? null,
          error: result.error ?? null,
        },
        status_code: result.success ? 200 : 500,
        success: result.success,
        error: result.success ? null : result.error,
        duration_ms: tEnd - (req.headers.get("x-request-start") ? Number(req.headers.get("x-request-start")) : tEnd),
      });
    } catch (_) { /* noop */ }

    if (!result.success) {
      // Recusa do controlo de envios (pausa, limite, intervalo): nada saiu e o WhatsApp Web não é alternativa.
      if (result.code === SEND_CONTROL_CODE) {
        return json({ error: result.error ?? "A mensagem não foi enviada.", code: SEND_CONTROL_CODE, control: result.control ?? null, fallback: false }, 200);
      }
      // Anexo que o fornecedor recusou: fica no histórico da conversa como «falhou» (sem endereços).
      if (prepared && body.conversationId) {
        const now = new Date().toISOString();
        await adminClient.from("messages").insert({
          workspace_id: body.workspaceId, conversation_id: body.conversationId, direction: "outbound",
          content: attachmentPreview(prepared, attachmentCaption), sender_id: senderUserId, sent_at: now,
          attachments: [attachmentHistoryRecord(prepared, "failed", attachmentCaption)],
          message_type: prepared.kind, media_mime_type: prepared.mime, provider_status: "failed",
          metadata: { source: "whatsapp_attachment", provider, send_error: String(result.error ?? "").slice(0, 200) },
        });
      }
      // Anexos não têm alternativa pelo WhatsApp Web: o erro é mostrado e o ficheiro fica para nova tentativa.
      // Grupos não têm alternativa pelo WhatsApp Web (wa.me abre só contactos individuais).
      const isGroupSend = !!body.groupId || GROUP_REFUSAL_CODES.has(result.code ?? "");
      return json({
        error: result.error ?? "Falha ao enviar",
        code: result.code ?? (prepared ? "PROVIDER_ERROR" : undefined),
        details: result.details,
        fallback: !prepared && !isGroupSend,
      }, 200);
    }

    // Enriquecer mensagem persistida com metadata WhatsApp Pro (se já criada)
    if (result.providerMessageId) {
      await adminClient
        .from("messages")
        .update({
          message_type: body.messageType,
          media_url: body.mediaUrl ?? null,
          media_mime_type: body.mediaMimeType ?? null,
          product_id: body.productId ?? null,
          template_id: body.templateId ?? null,
          provider_status: "sent",
          metadata: { ...(body.metadata ?? {}), ...(body.replyToMessageId ? { reply_to_message_id: body.replyToMessageId } : {}) },
        })
        .eq("workspace_id", body.workspaceId)
        .eq("external_message_id", result.providerMessageId);
    }

    // Registar evento
    await adminClient.rpc("emit_whatsapp_event", {
      p_workspace_id: body.workspaceId,
      p_event_type: `whatsapp.message.${body.messageType === "product" ? "product_shared" : "sent"}`,
      p_entity_type: "message",
      p_entity_id: null,
      p_conversation_id: body.conversationId ?? null,
      p_contact_id: body.contactId ?? null,
      p_payload: {
        provider,
        provider_message_id: result.providerMessageId,
        message_type: body.messageType,
      },
    });

    return json({ success: true, providerMessageId: result.providerMessageId }, 200);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "internal_error", fallback: true }, 200);
  }
});

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
