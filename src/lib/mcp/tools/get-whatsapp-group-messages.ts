import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import { readableZapiMessage } from "../../../../supabase/functions/_shared/zapiMessageContent";

export default defineTool({
  name: "get_whatsapp_group_messages",
  title: "Ler mensagens de grupo WhatsApp",
  description: "Devolve as mensagens guardadas de um grupo WhatsApp por ordem cronológica, com remetente, tipo e texto, e paginação. Cada mensagem traz message_id, que pode ser usado em reply_to_message_id de queue_whatsapp_message. Apenas leitura.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    group_id: z.string().trim().min(3).max(120).describe("ID do grupo (ver list_whatsapp_groups)."),
    from: z.string().datetime({ offset: true }).optional().describe("Data/hora inicial (ISO 8601)."),
    to: z.string().datetime({ offset: true }).optional().describe("Data/hora final (ISO 8601)."),
    limit: z.number().int().min(1).max(500).default(100).describe("Mensagens por página (até 500)."),
    offset: z.number().int().min(0).default(0).describe("Posição inicial para paginação."),
  },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async ({ workspace_id, group_id, from, to, limit, offset }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWs: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, workspace_id, ctx.getUserId()!))) return errorResult("Sem acesso a este workspace.");
      auditWs = workspace_id;
      const { data: convs, error: convErr } = await supabase
        .from("conversations")
        .select("id, channel_metadata")
        .eq("workspace_id", workspace_id)
        .eq("channel", "whatsapp")
        .eq("channel_metadata->>is_group", "true")
        .eq("external_thread_id", group_id)
        .limit(1);
      if (convErr) return errorResult("Não foi possível ler o grupo.");
      const conv = convs?.[0];
      if (!conv) return errorResult("Grupo não encontrado neste workspace.");
      let q = supabase
        .from("messages")
        .select("id, external_message_id, sent_at, direction, content, message_type, media_url, attachments, metadata", { count: "exact" })
        .eq("workspace_id", workspace_id)
        .eq("conversation_id", conv.id);
      if (from) q = q.gte("sent_at", from);
      if (to) q = q.lte("sent_at", to);
      const { data, error, count } = await q
        .order("sent_at", { ascending: true })
        .order("id", { ascending: true })
        .range(offset, offset + limit - 1);
      if (error) return errorResult("Não foi possível ler as mensagens.");
      const messages = (data ?? []).map((m) => {
        const meta = (m.metadata ?? {}) as Record<string, unknown>;
        const readable = readableZapiMessage(m);
        return {
          id: m.id as string,
          message_id: typeof m.external_message_id === "string" && m.external_message_id ? m.external_message_id : null,
          sent_at: m.sent_at as string,
          direction: m.direction as string,
          sender_name: typeof meta["participant_name"] === "string" ? meta["participant_name"] : null,
          sender_phone: typeof meta["participant_phone"] === "string" ? meta["participant_phone"] : null,
          type: readable.messageType,
          text: readable.content,
          media_url: readable.mediaUrl,
          attachments: readable.attachments,
          details: readable.details,
        };
      });
      const total = count ?? messages.length;
      const next = offset + messages.length;
      const meta = (conv.channel_metadata ?? {}) as Record<string, unknown>;
      ok = true;
      return jsonResult({
        group_id,
        name: typeof meta["group_name"] === "string" ? meta["group_name"] : null,
        total,
        next_offset: next < total && messages.length > 0 ? next : null,
        messages,
      });
    } finally {
      await auditCall(supabase, ctx, "get_whatsapp_group_messages", auditWs, startedAt, ok);
    }
  },
});
