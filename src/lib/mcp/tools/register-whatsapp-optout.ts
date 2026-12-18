import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import { createSupabaseWhatsAppGateway } from "../whatsapp/gateway";
import { resolveTarget } from "../whatsapp/service";
import { McpWhatsAppError } from "../whatsapp/policy";
import { isUniqueViolation, optoutPhoneDigits } from "../sequenceAutomation";

export default defineTool({
  name: "register_whatsapp_optout",
  title: "Registar oposição a WhatsApp",
  description:
    "Regista que um telefone, contacto ou lead não quer receber mais mensagens WhatsApp do workspace (por exemplo, quando o pede por extenso numa conversa). " +
    "A partir daí, nenhum envio automático, sequência ou campanha sai para esse número, e as sequências de tarefas da lead são paradas. Não envia mensagens.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    phone: z.string().trim().max(32).optional().describe("Telefone (formato internacional)."),
    contact_id: z.string().uuid().optional().describe("ID do contacto (alternativa a phone)."),
    lead_id: z.string().uuid().optional().describe("ID da lead (alternativa a phone)."),
    reason: z.string().trim().min(1).max(300).describe("Motivo, por exemplo a frase em que a pessoa o pediu."),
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

      const gateway = createSupabaseWhatsAppGateway(supabase, ctx.getUserId()!);
      const target = await resolveTarget(gateway, input.workspace_id, input);
      const phone = optoutPhoneDigits(target.phone);

      // Insere sempre (idempotente pela chave única workspace_id+phone): o sucesso só é devolvido
      // quando a linha ficou mesmo gravada ou já existia, nunca a partir de uma leitura que falhou.
      const inserted = await supabase
        .from("whatsapp_optouts")
        .insert({ workspace_id: input.workspace_id, phone, source: "mcp", reason: input.reason.slice(0, 300) });
      const already = isUniqueViolation(inserted.error);
      if (inserted.error && !already) return errorResult("Não foi possível registar a oposição.");

      // A oposição fica gravada mesmo que a paragem das sequências falhe (por exemplo, sem permissão
      // de gestor nem responsabilidade pela lead); nesse caso o resultado di-lo explicitamente.
      let sequenceStop: "stopped" | "no_record" | "failed" = "no_record";
      let stoppedTasks = 0;
      const entity = target.lead ?? target.contact;
      if (entity) {
        const stop = await supabase.rpc("task_sequence_stop", {
          p_workspace_id: input.workspace_id,
          p_related_type: entity.kind,
          p_related_id: entity.id,
          p_sequence_id: null,
        });
        if (!stop.error && typeof stop.data === "number") {
          sequenceStop = "stopped";
          stoppedTasks = stop.data;
        } else {
          sequenceStop = "failed";
        }
      }

      ok = sequenceStop !== "failed";
      return jsonResult({
        registered: true,
        already_registered: already,
        phone,
        lead_id: target.lead?.id ?? null,
        contact_id: target.contact?.id ?? null,
        sequence_stop: sequenceStop,
        stopped_sequence_tasks: stoppedTasks,
        ...(sequenceStop === "failed"
          ? { warning: "Oposição registada, mas não foi possível parar as sequências do registo (exige gestor ou responsável pela lead). Pare-as no FastCRM." }
          : {}),
      });
    } catch (e) {
      if (e instanceof McpWhatsAppError) return errorResult(`${e.code}: ${e.message}`);
      return errorResult("Não foi possível registar a oposição.");
    } finally { await auditCall(supabase, ctx, "register_whatsapp_optout", auditWorkspace, startedAt, ok); }
  },
});
