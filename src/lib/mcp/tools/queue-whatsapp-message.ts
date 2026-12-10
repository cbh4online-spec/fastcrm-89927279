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
    "Põe uma mensagem de texto WhatsApp em fila para uma lead ou contacto. O conector não envia: a mensagem sai pelo FastCRM aberto na sessão do utilizador, " +
    "entre as 8h00 e as 22h00 de Lisboa, com intervalo entre mensagens e máximo diário (os mesmos limites dos envios automáticos). " +
    "Use só depois de o utilizador aprovar o texto final e o destinatário. Não é enviada a quem pediu para não ser contactado. " +
    "Com task_id, essa tarefa é concluída quando a mensagem sair.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    lead_id: z.string().uuid().optional().describe("ID da lead (ver list_leads)."),
    contact_id: z.string().uuid().optional().describe("ID do contacto (alternativa a lead_id)."),
    phone: z.string().trim().max(32).optional().describe("Telefone de uma lead ou contacto existente (alternativa a lead_id)."),
    message: z.string().trim().min(1).max(1000).describe("Texto final da mensagem, sem campos por preencher."),
    send_at: z.string().trim().max(40).optional().describe("Hora pretendida em ISO 8601 com fuso. Sem valor, o mais cedo possível."),
    task_id: z.string().uuid().optional().describe("Tarefa pendente deste registo a concluir quando a mensagem sair."),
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
