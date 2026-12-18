import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import { createSupabaseQueueStore, publicQueuedRow } from "../whatsapp/queueService";

export default defineTool({
  name: "list_queued_whatsapp_messages",
  title: "Ver fila de envio WhatsApp",
  description:
    "Lista as mensagens WhatsApp que o utilizador pôs em fila pelo conector nos últimos dias: pendentes, enviadas, falhadas e canceladas, com a hora marcada e o motivo de falha. Inclui as mensagens para grupos (target_type, group_id e nome do grupo) e reply_to_message_id quando a mensagem é uma resposta. Apenas leitura.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    status: z.enum(["pending", "sent", "failed", "cancelled"]).optional().describe("Filtrar por estado."),
    days: z.number().int().min(1).max(30).default(3).describe("Quantos dias para trás."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ workspace_id, status, days }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWorkspace: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, workspace_id, ctx.getUserId()!))) return errorResult("Sem acesso a este workspace.");
      auditWorkspace = workspace_id;
      const since = new Date(Date.now() - days * 24 * 60 * 60_000).toISOString();
      const rows = await createSupabaseQueueStore(supabase, ctx.getUserId()!).listMine(workspace_id, since);
      const messages = rows.map(publicQueuedRow).filter((m) => !status || m.status === status);
      const count = (s: string) => messages.filter((m) => m.status === s).length;
      ok = true;
      return jsonResult({
        total: messages.length,
        pending: count("pending"),
        sent: count("sent"),
        failed: count("failed"),
        cancelled: count("cancelled"),
        messages,
      });
    } catch { return errorResult("Não foi possível ler a fila de envio."); }
    finally { await auditCall(supabase, ctx, "list_queued_whatsapp_messages", auditWorkspace, startedAt, ok); }
  },
});
