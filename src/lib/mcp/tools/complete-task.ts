import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import { completionDecision } from "../taskSequenceHelpers";
export { completionDecision } from "../taskSequenceHelpers";

export default defineTool({
  name: "complete_task", title: "Concluir tarefa",
  description: "Conclui uma tarefa e devolve a tarefa seguinte criada pela sequência, quando existe. Não envia mensagens nem cria sucessoras no conector.",
  inputSchema: { workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."), task_id: z.string().uuid().describe("ID da tarefa a concluir.") },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async ({ workspace_id, task_id }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWorkspace: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, workspace_id, ctx.getUserId()!))) return errorResult("Sem acesso a este workspace.");
      auditWorkspace = workspace_id;
      const read = () => supabase.from("tasks").select("id,title,status").eq("workspace_id", workspace_id).eq("id", task_id).maybeSingle();
      const first = await read();
      if (first.error) return errorResult("Não foi possível ler a tarefa.");
      if (!first.data) return errorResult("Tarefa não encontrada neste workspace.");
      let task = first.data;
      let decision = completionDecision(task.status);
      if (decision.writeStatus) {
        const result = await supabase.from("tasks").update({ status: decision.writeStatus }).eq("id", task_id).eq("workspace_id", workspace_id).eq("status", "pending").select("id,title,status").maybeSingle();
        if (result.error) return errorResult("Não foi possível concluir a tarefa.");
        if (result.data) task = result.data;
        else {
          const reread = await read();
          if (reread.error || !reread.data) return errorResult("Não foi possível confirmar a conclusão da tarefa.");
          task = reread.data;
          decision = completionDecision(task.status);
          if (!decision.already_done) return errorResult("Não foi possível concluir a tarefa.");
        }
      } else if (!decision.already_done) return errorResult("A tarefa não está pendente nem concluída.");
      const next = await supabase.from("tasks").select("id,title,due_at,priority,status,related_type,related_id,sequence_id").eq("workspace_id", workspace_id).eq("chained_from_task_id", task_id).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (next.error) return errorResult("A tarefa foi concluída, mas não foi possível ler a tarefa seguinte. Volte a consultar a tarefa.");
      ok = true;
      return jsonResult({ task, already_done: decision.already_done, next_task: next.data ?? null });
    } catch { return errorResult("Não foi possível concluir a tarefa."); }
    finally { await auditCall(supabase, ctx, "complete_task", auditWorkspace, startedAt, ok); }
  },
});