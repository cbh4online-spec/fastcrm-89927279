import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import { distinctRelatedIds, mapEnrollmentResult, relatedTypeSchema, firstDueAtSchema } from "../taskSequenceHelpers";
export { distinctRelatedIds, mapEnrollmentResult } from "../taskSequenceHelpers";

export default defineTool({
  name: "enroll_in_task_sequence",
  title: "Inscrever registos numa sequência de tarefas",
  description: "Inscreve leads, contactos, empresas ou oportunidades numa sequência; cria apenas tarefas, não envia mensagens. Quem já tem uma tarefa pendente da sequência é ignorado.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    sequence_id: z.string().uuid().describe("ID da sequência ativa (ver list_task_sequences)."),
    related_type: relatedTypeSchema.describe("Tipo de registo a inscrever."),
    related_ids: z.array(z.string().uuid()).min(1).max(200).describe("IDs dos registos (entre 1 e 200)."),
    first_due_at: firstDueAtSchema.optional().describe("Prazo da primeira tarefa em ISO 8601 com fuso; sem valor, usa a hora do primeiro passo."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWorkspace: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, input.workspace_id, ctx.getUserId()!))) return errorResult("Sem acesso a este workspace.");
      auditWorkspace = input.workspace_id;
      const ids = distinctRelatedIds(input.related_ids);
      const { data, error } = await supabase.rpc("task_sequence_enroll", { p_workspace_id: input.workspace_id, p_sequence_id: input.sequence_id, p_related_type: input.related_type, p_related_ids: ids, p_first_due_at: input.first_due_at ?? null });
      if (error) return errorResult("Não foi possível inscrever os registos na sequência.");
      ok = true;
      return jsonResult({ sequence_id: input.sequence_id, requested: ids.length, ...mapEnrollmentResult(data) });
    } catch { return errorResult("Não foi possível inscrever os registos na sequência."); }
    finally { await auditCall(supabase, ctx, "enroll_in_task_sequence", auditWorkspace, startedAt, ok); }
  },
});