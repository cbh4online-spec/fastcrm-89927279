import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import { OUTCOME_LABEL, outcomeEffects } from "../../leads/nextStep";

export default defineTool({
  name: "record_lead_outcome",
  title: "Registar resultado do contacto com a lead",
  description:
    "Regista o resultado de um contacto com uma lead, como na faixa «Próximo passo» do FastCRM: guarda uma nota na ficha e ajusta o estado. " +
    "«not_interested» e «answered» param primeiro as sequências de tarefas da lead (para não sair o resto da sequência); «not_interested» passa-a a concluída; os outros resultados passam uma lead nova a «em progresso». Não envia mensagens nem arquiva.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    lead_id: z.string().uuid().describe("ID da lead."),
    outcome: z.enum(["answered", "no_answer", "call_back", "not_interested"]).describe("Resultado do contacto."),
    reason: z.string().trim().max(200).optional().describe("Motivo ou detalhe, por exemplo «Não é o momento»."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  handler: async ({ workspace_id, lead_id, outcome, reason }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWorkspace: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, workspace_id, ctx.getUserId()!))) return errorResult("Sem acesso a este workspace.");
      auditWorkspace = workspace_id;
      const lead = await supabase.from("leads").select("id, name, status").eq("workspace_id", workspace_id).eq("id", lead_id).maybeSingle();
      if (lead.error) return errorResult("Não foi possível ler a lead.");
      if (!lead.data) return errorResult("Lead não encontrada neste workspace.");

      // «Sem interesse» e «Atendeu e quer avançar»: parar primeiro as sequências, para não nascer um novo
      // passo (por exemplo a última mensagem automática). Se a paragem falhar, nada mais é registado.
      let stoppedTasks: number | null = null;
      if (outcome === "not_interested" || outcome === "answered") {
        const stop = await supabase.rpc("task_sequence_stop", { p_workspace_id: workspace_id, p_related_type: "lead", p_related_id: lead_id, p_sequence_id: null });
        if (stop.error || typeof stop.data !== "number") {
          return errorResult("Não foi possível parar as sequências desta lead (exige gestor ou responsável pela lead). Nada foi registado.");
        }
        stoppedTasks = stop.data;
      }
      if (outcome === "not_interested") {
        const pause = await supabase.rpc("lead_apply_contact_pause", { p_lead_id: lead_id, p_reason: "not_interested" });
        if (pause.error) return errorResult("As sequências pararam, mas não foi possível ativar a pausa de contacto. Nada mais foi registado.");
      }

      const note = await supabase.from("entity_notes").insert([{
        workspace_id,
        entity_type: "lead",
        entity_id: lead_id,
        content: `Contacto: ${OUTCOME_LABEL[outcome]}${reason ? ` — ${reason}` : ""}`,
        note_type: "text",
        attachments: JSON.stringify([]),
        created_by: ctx.getUserId(),
      }]);
      if (note.error) return errorResult("Não foi possível guardar a nota na ficha da lead.");

      const { newStatus } = outcomeEffects(outcome, lead.data.status);
      let status = lead.data.status as string | null;
      if (newStatus && newStatus !== status) {
        const updated = await supabase.from("leads").update({ status: newStatus }).eq("workspace_id", workspace_id).eq("id", lead_id).select("status").maybeSingle();
        if (updated.error || !updated.data) return errorResult("A nota ficou guardada, mas não foi possível mudar o estado da lead.");
        status = updated.data.status;
      }

      ok = true;
      return jsonResult({ recorded: true, lead_id, outcome, status, stopped_sequence_tasks: stoppedTasks });
    } catch { return errorResult("Não foi possível registar o resultado."); }
    finally { await auditCall(supabase, ctx, "record_lead_outcome", auditWorkspace, startedAt, ok); }
  },
});
