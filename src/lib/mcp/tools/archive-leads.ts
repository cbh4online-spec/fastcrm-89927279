import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";

export default defineTool({
  name: "archive_leads",
  title: "Arquivar leads",
  description:
    "Arquiva leads do workspace (nunca apaga): deixam de aparecer nas listas e nas sequências, e podem ser repostas no FastCRM. " +
    "Use só depois de o utilizador aprovar a lista. Leads já arquivadas são ignoradas.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    lead_ids: z.array(z.string().uuid()).min(1).max(100).describe("IDs das leads a arquivar (até 100)."),
    reason: z.string().trim().min(1).max(200).describe("Motivo, por exemplo «Duplicado» ou «Grupo de WhatsApp guardado como lead»."),
  },
  annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ workspace_id, lead_ids, reason }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWorkspace: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, workspace_id, ctx.getUserId()!))) return errorResult("Sem acesso a este workspace.");
      auditWorkspace = workspace_id;
      const ids = [...new Set(lead_ids)];
      const { data, error } = await supabase
        .from("leads")
        .update({ archived_at: new Date().toISOString(), archived_by: ctx.getUserId(), archive_reason: reason })
        .eq("workspace_id", workspace_id)
        .in("id", ids)
        .is("archived_at", null)
        .select("id");
      if (error) return errorResult("Não foi possível arquivar as leads.");
      const archived = (data ?? []).map((r) => r.id as string);
      if (archived.length > 0) {
        // Registo de auditoria como no arquivo feito no FastCRM; não bloqueia a operação.
        await supabase.from("activity_logs").insert(archived.map((id) => ({
          workspace_id, user_id: ctx.getUserId(), entity_type: "lead", entity_id: id, action: "archived", metadata: { reason, source: "mcp" },
        })));
      }
      ok = true;
      return jsonResult({
        archived: archived.length,
        archived_ids: archived,
        skipped_ids: ids.filter((id) => !archived.includes(id)),
        note: "As leads ignoradas já estavam arquivadas, não existem neste workspace ou não tem permissão para as alterar.",
      });
    } catch { return errorResult("Não foi possível arquivar as leads."); }
    finally { await auditCall(supabase, ctx, "archive_leads", auditWorkspace, startedAt, ok); }
  },
});
