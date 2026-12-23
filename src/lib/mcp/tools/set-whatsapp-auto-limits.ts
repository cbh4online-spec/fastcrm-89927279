import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import { autoLimitsSchema, buildLimitsPatch } from "../sequenceAutomation";

export default defineTool({
  name: "set_whatsapp_auto_limits",
  title: "Limites do envio automático de WhatsApp",
  description:
    "Mostra e altera o limite diário e o intervalo mínimo entre mensagens WhatsApp automáticas das sequências de tarefas. " +
    "Sem valores, só devolve a configuração atual (janela de envio, dias e limites). Alterar exige ser administrador do workspace. Não envia mensagens.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    ...autoLimitsSchema,
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    const columns = "window_start,window_end,timezone,active_weekdays,auto_daily_limit,auto_min_gap_seconds";
    let ok = false;
    let auditWorkspace: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, input.workspace_id, ctx.getUserId()!))) return errorResult("Sem acesso a este workspace.");
      auditWorkspace = input.workspace_id;

      const current = await supabase.from("workspace_send_windows").select(columns).eq("workspace_id", input.workspace_id).limit(1).maybeSingle();
      if (current.error) return errorResult("Não foi possível ler a janela de envio.");
      if (!current.data) return errorResult("Este workspace ainda não tem janela de envio configurada. Configure-a primeiro no FastCRM.");

      const patch = buildLimitsPatch(input);
      if (!patch.ok) {
        ok = true;
        return jsonResult({ updated: false, settings: current.data });
      }

      const updated = await supabase.from("workspace_send_windows").update(patch.values).eq("workspace_id", input.workspace_id).select(columns).maybeSingle();
      if (updated.error) return errorResult("Não foi possível guardar os limites.");
      if (!updated.data) return errorResult("Só administradores do workspace podem alterar os limites de envio.");
      ok = true;
      return jsonResult({ updated: true, settings: updated.data });
    } catch { return errorResult("Não foi possível guardar os limites."); }
    finally { await auditCall(supabase, ctx, "set_whatsapp_auto_limits", auditWorkspace, startedAt, ok); }
  },
});
