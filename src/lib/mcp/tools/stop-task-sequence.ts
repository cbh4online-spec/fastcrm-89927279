import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import { relatedTypeSchema } from "../taskSequenceHelpers";

export default defineTool({
  name: "stop_task_sequence", title: "Parar sequência de tarefas",
  description: "Para uma sequência de tarefas de um registo sem apagar ou concluir tarefas. Sem sequence_id, para todas as sequências desse registo. Não envia mensagens.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    related_type: relatedTypeSchema.describe("Tipo do registo associado."),
    related_id: z.string().uuid().describe("ID do registo associado."),
    sequence_id: z.string().uuid().optional().describe("ID da sequência; omitir para parar todas as sequências do registo."),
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
      const { data, error } = await supabase.rpc("task_sequence_stop", { p_workspace_id: input.workspace_id, p_related_type: input.related_type, p_related_id: input.related_id, p_sequence_id: input.sequence_id ?? null });
      if (error || typeof data !== "number") return errorResult("Não foi possível parar as sequências do registo.");
      ok = true;
      return jsonResult({ stopped: true, related_type: input.related_type, related_id: input.related_id, sequence_id: input.sequence_id ?? null, stopped_tasks: data });
    } catch { return errorResult("Não foi possível parar as sequências do registo."); }
    finally { await auditCall(supabase, ctx, "stop_task_sequence", auditWorkspace, startedAt, ok); }
  },
});