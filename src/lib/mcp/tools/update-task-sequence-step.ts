import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import { AUTO_MESSAGE_MAX_LENGTH, validateStepPatch, type StepForUpdate } from "../sequenceAutomation";

export default defineTool({
  name: "update_task_sequence_step",
  title: "Configurar passo de sequência",
  description:
    "Altera o texto da mensagem e o modo de envio (manual ou automático) de um passo de uma sequência de tarefas. " +
    "Um passo WhatsApp automático é enviado sozinho pelo FastCRM aberto na sessão de um membro, dentro da janela de envio e do limite diário, " +
    "e nunca sai para quem pediu oposição ou já respondeu (a inscrição fica em pausa). Variáveis: {{nome}}, {{primeiro_nome}}, {{email}}, {{empresa}}. " +
    "Só gestores ou administradores do workspace. Não envia mensagens por si.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    sequence_id: z.string().uuid().describe("ID da sequência (ver list_task_sequences)."),
    step_id: z.string().uuid().describe("ID do passo (ver list_task_sequences)."),
    send_mode: z.enum(["manual", "automatic"]).optional().describe("Modo de envio do passo."),
    message_body: z.string().max(AUTO_MESSAGE_MAX_LENGTH).optional().describe("Texto da mensagem do passo."),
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

      const current = await supabase
        .from("task_sequence_steps")
        .select("id,channel,send_mode,message_body,whatsapp_template_name")
        .eq("workspace_id", input.workspace_id)
        .eq("sequence_id", input.sequence_id)
        .eq("id", input.step_id)
        .maybeSingle();
      if (current.error) return errorResult("Não foi possível ler o passo.");
      if (!current.data) return errorResult("Passo não encontrado nesta sequência.");

      const decision = validateStepPatch(current.data as StepForUpdate, { send_mode: input.send_mode, message_body: input.message_body });
      if (decision.ok === false) return errorResult(decision.reason);

      const updated = await supabase
        .from("task_sequence_steps")
        .update(decision.values)
        .eq("workspace_id", input.workspace_id)
        .eq("sequence_id", input.sequence_id)
        .eq("id", input.step_id)
        .select("id,position,title_template,channel,send_mode,message_body")
        .maybeSingle();
      if (updated.error) return errorResult("Não foi possível guardar o passo.");
      if (!updated.data) return errorResult("Só gestores ou administradores do workspace podem alterar sequências.");
      ok = true;
      return jsonResult({ updated: true, sequence_id: input.sequence_id, step: updated.data });
    } catch { return errorResult("Não foi possível guardar o passo."); }
    finally { await auditCall(supabase, ctx, "update_task_sequence_step", auditWorkspace, startedAt, ok); }
  },
});
