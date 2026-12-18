import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import { QUEUE_DISPATCH, QUEUE_SOURCE } from "../whatsapp/browserQueue";

export default defineTool({
  name: "cancel_queued_whatsapp_message",
  title: "Cancelar mensagem WhatsApp em fila",
  description:
    "Cancela uma mensagem WhatsApp que o utilizador pôs em fila pelo conector (para uma lead, um contacto ou um grupo) e que ainda não saiu. Uma mensagem já enviada ou a ser enviada não pode ser cancelada.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    queued_message_id: z.string().uuid().describe("ID da mensagem em fila (ver list_queued_whatsapp_messages)."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async ({ workspace_id, queued_message_id }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWorkspace: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, workspace_id, ctx.getUserId()!))) return errorResult("Sem acesso a este workspace.");
      auditWorkspace = workspace_id;
      // A tabela ainda não está nos tipos gerados.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const table = () => (supabase as any).from("whatsapp_scheduled_messages");
      // Só cancela o que ainda está pendente e não foi reservado pelo envio (browser_state vazio).
      const { data, error } = await table()
        .update({ status: "cancelled", last_error: "Cancelada pelo utilizador através do conector." })
        .eq("id", queued_message_id)
        .eq("workspace_id", workspace_id)
        .eq("created_by", ctx.getUserId())
        .eq("status", "pending")
        .eq("metadata->>dispatch", QUEUE_DISPATCH)
        .eq("metadata->>source", QUEUE_SOURCE)
        .filter("metadata->>browser_state", "is", null)
        .select("id");
      if (error) return errorResult("Não foi possível cancelar a mensagem.");
      if (!data?.length) {
        const current = await table().select("status").eq("id", queued_message_id).eq("workspace_id", workspace_id).maybeSingle();
        if (current.data?.status === "cancelled") { ok = true; return jsonResult({ cancelled: true, already_cancelled: true }); }
        return errorResult("Esta mensagem já não pode ser cancelada: já foi enviada, está a ser enviada ou não é da sua fila.");
      }
      ok = true;
      return jsonResult({ cancelled: true, already_cancelled: false });
    } catch { return errorResult("Não foi possível cancelar a mensagem."); }
    finally { await auditCall(supabase, ctx, "cancel_queued_whatsapp_message", auditWorkspace, startedAt, ok); }
  },
});
