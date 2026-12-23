import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";

export default defineTool({
  name: "list_task_sequences",
  title: "Listar sequências de tarefas",
  description: "Lista as sequências de tarefas ativas do workspace com os passos pela ordem definida (incluindo o modo de envio e o texto de cada passo), sem enviar mensagens.",
  inputSchema: { workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces).") },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async ({ workspace_id }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWorkspace: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, workspace_id, ctx.getUserId()!))) return errorResult("Sem acesso a este workspace.");
      auditWorkspace = workspace_id;
      const result = await supabase.from("task_sequences").select("id,name,description").eq("workspace_id", workspace_id).eq("is_active", true).is("archived_at", null).order("name").limit(100);
      if (result.error) return errorResult("Não foi possível ler as sequências.");
      const rows = result.data ?? [];
      const steps = rows.length ? await supabase.from("task_sequence_steps").select("id,sequence_id,position,title_template,channel,delay_days,due_time,priority,send_mode,message_body").eq("workspace_id", workspace_id).in("sequence_id", rows.map((row) => row.id)).order("position") : { data: [], error: null };
      if (steps.error) return errorResult("Não foi possível ler os passos das sequências.");
      const sequences = rows.map((row) => ({ id: row.id, name: row.name, description: row.description, steps: (steps.data ?? []).filter((step) => step.sequence_id === row.id).map(({ id, position, title_template, channel, delay_days, due_time, priority, send_mode, message_body }) => ({ id, position, title_template, channel, delay_days, due_time, priority, send_mode, message_body })) }));
      ok = true;
      return jsonResult({ count: sequences.length, sequences });
    } catch { return errorResult("Não foi possível ler as sequências."); }
    finally { await auditCall(supabase, ctx, "list_task_sequences", auditWorkspace, startedAt, ok); }
  },
});