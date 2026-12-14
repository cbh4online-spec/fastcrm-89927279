// whatsapp-attachment-upload
// Dá ao browser um endereço de carregamento assinado (uso único) para um anexo de WhatsApp,
// no bucket privado `inbox-media`, em <workspace>/whatsapp-out/<ano>/<mês>/<uuid>.<ext>.
// O ficheiro só é enviado depois por `whatsapp-pro-send`, que volta a validar o tamanho e o tipo
// real pelos bytes. Nada aqui torna o ficheiro público. Não regista nomes, endereços nem conteúdo.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import {
  WA_ATTACHMENT_BUCKET,
  buildAttachmentPath,
  checkDeclaredAttachment,
} from "../_shared/whatsappAttachments.ts";

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Unauthorized" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authHeader } } });
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

    const token = authHeader.slice("Bearer ".length).trim();
    const { data: claims, error: claimsErr } = await userClient.auth.getClaims(token);
    const userId = claims?.claims?.sub as string | undefined;
    if (claimsErr || !userId) return json({ error: "Unauthorized" }, 401);

    let body: { workspaceId?: string; conversationId?: string; fileName?: string; mimeType?: string; size?: number };
    try {
      body = await req.json();
    } catch {
      return json({ error: "Pedido inválido", code: "BAD_REQUEST" }, 400);
    }
    const { workspaceId, conversationId } = body;
    if (!workspaceId || !conversationId) {
      return json({ error: "workspaceId e conversationId são obrigatórios", code: "BAD_REQUEST" }, 400);
    }

    // Membro do workspace (ou super admin, como no envio).
    const { data: member } = await admin.from("workspace_members").select("id")
      .eq("workspace_id", workspaceId).eq("user_id", userId).maybeSingle();
    if (!member) {
      const { data: isSuper } = await admin.rpc("is_super_admin", { _user_id: userId });
      if (isSuper !== true) return json({ error: "Sem permissão neste workspace", code: "FORBIDDEN" }, 403);
    }

    // A conversa tem de ser de WhatsApp e deste workspace.
    const { data: conv } = await admin.from("conversations").select("id, channel")
      .eq("id", conversationId).eq("workspace_id", workspaceId).maybeSingle();
    if (!conv) return json({ error: "Conversa não encontrada neste workspace", code: "CONVERSATION_NOT_IN_WORKSPACE" }, 403);
    if (conv.channel !== "whatsapp") {
      return json({ error: "Os anexos só estão disponíveis em conversas de WhatsApp.", code: "CHANNEL_UNSUPPORTED" }, 400);
    }

    const check = checkDeclaredAttachment({
      fileName: String(body.fileName ?? ""),
      mimeType: body.mimeType ?? null,
      size: Number(body.size),
    });
    if (!check.ok) return json({ error: check.message, code: check.code }, 400);

    const path = buildAttachmentPath(workspaceId, check.rule, new Date(), crypto.randomUUID());
    const { data: signed, error: signErr } = await admin.storage.from(WA_ATTACHMENT_BUCKET).createSignedUploadUrl(path);
    if (signErr || !signed) {
      console.error("[wa-attachment-upload] signed upload failed", signErr?.message ?? "no data");
      return json({ error: "Não foi possível preparar o carregamento. Tente novamente.", code: "UPLOAD_PREPARE_FAILED" }, 500);
    }

    return json({
      path,
      token: signed.token,
      signedUrl: signed.signedUrl,
      mimeType: check.rule.mime,
      maxBytes: check.rule.maxBytes,
    });
  } catch (err) {
    console.error("[wa-attachment-upload] internal error", err instanceof Error ? err.name : "unknown");
    return json({ error: "Erro interno", code: "INTERNAL" }, 500);
  }
});
