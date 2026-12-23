import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, jsonResult } from "../supabaseClient";
import { auditCall } from "../safeRead";
import { createSupabaseWhatsAppGateway } from "../whatsapp/gateway";
import { createSupabaseQueueStore, queueWhatsAppMessage } from "../whatsapp/queueService";
import { toolError } from "../whatsapp/toolShared";

export default defineTool({
  name: "queue_whatsapp_message",
  title: "Pôr mensagem WhatsApp em fila de envio",
  description:
    "Põe uma mensagem de texto WhatsApp em fila para uma lead, um contacto ou um grupo (group_id, ver list_whatsapp_groups). " +
    "Com reply_to_message_id, sai como resposta a essa mensagem. Use só depois de o utilizador aprovar o texto final e o destinatário. " +
    "Indique exatamente um destino: lead_id, contact_id, phone ou group_id. O conector não envia: a mensagem sai pelo FastCRM aberto na sessão do utilizador, " +
    "entre as 8h00 e as 22h00 de Lisboa, com intervalo entre mensagens e máximo diário (os mesmos limites dos envios automáticos). " +
    "Não é enviada a quem pediu para não ser contactado (não se aplica a grupos). " +
    "Com task_id, essa tarefa é concluída quando a mensagem sair.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    lead_id: z.string().uuid().optional().describe("ID da lead (ver list_leads)."),
    contact_id: z.string().uuid().optional().describe("ID do contacto (alternativa a lead_id)."),
    phone: z.string().trim().max(32).optional().describe("Telefone de uma lead ou contacto existente (alternativa a lead_id)."),
    group_id: z.string().trim().max(120).optional().describe("ID do grupo WhatsApp, no formato \"…-group\" (ver list_whatsapp_groups). Alternativa a lead_id, contact_id e phone."),
    reply_to_message_id: z.string().trim().max(200).optional().describe("message_id da mensagem a citar (ver get_whatsapp_group_messages ou get_whatsapp_conversation). Tem de ser dessa mesma conversa."),
    message: z.string().trim().min(1).max(1000).describe("Texto final da mensagem, sem campos por preencher."),
    send_at: z.string().trim().max(40).optional().describe("Hora pretendida em ISO 8601 com fuso. Sem valor, o mais cedo possível."),
    task_id: z.string().uuid().optional().describe("Tarefa pendente desta lead ou contacto a concluir quando a mensagem sair (não se aplica a grupos)."),
  },
  annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    try {
      const gateway = createSupabaseWhatsAppGateway(supabase, ctx.getUserId()!);
      const store = createSupabaseQueueStore(supabase, ctx.getUserId()!);
      const result = await queueWhatsAppMessage(gateway, store, input);
      ok = true;
      return jsonResult(result);
    } catch (e) {
      return toolError(e);
    } finally { await auditCall(supabase, ctx, "queue_whatsapp_message", input.workspace_id, startedAt, ok); }
  },
});
