import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { auditCall, isWorkspaceMember } from "../safeRead";

/** Normaliza a etiqueta: espaços nas pontas fora, espaços internos colapsados. */
function normalizeTag(raw: string) {
  return raw.trim().replace(/\s+/g, " ");
}

export default defineTool({
  name: "add_lead_tag",
  title: "Adicionar etiqueta a uma lead",
  description:
    "Acrescenta uma etiqueta a uma lead existente, sem remover as etiquetas já lá estão. " +
    "Se a lead já tiver essa etiqueta (ignorando maiúsculas), nada é alterado.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    lead_id: z.string().uuid().describe("ID da lead (ver list_leads)."),
    tag: z.string().trim().min(1).max(60).describe("Etiqueta a acrescentar (ex.: quente, follow-up)."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    const tag = normalizeTag(input.tag);
    if (!tag) return errorResult("A etiqueta não pode ser vazia.");

    let ok = false;
    try {
      if (!(await isWorkspaceMember(supabase, input.workspace_id, ctx.getUserId()!))) {
        return errorResult("Sem acesso a este workspace.");
      }

      const { data: lead, error: leadError } = await supabase
        .from("leads")
        .select("id, name, tags")
        .eq("id", input.lead_id)
        .eq("workspace_id", input.workspace_id)
        .maybeSingle();
      if (leadError) return errorResult(leadError.message);
      if (!lead) return errorResult("Lead não encontrada neste workspace.");

      const existing = Array.isArray((lead as { tags?: unknown }).tags)
        ? ((lead as { tags: unknown[] }).tags.filter((t): t is string => typeof t === "string"))
        : [];
      const already = existing.some((t) => t.toLowerCase() === tag.toLowerCase());
      if (already) {
        ok = true;
        return jsonResult({ lead_id: lead.id, tags: existing, added: false });
      }

      const merged = [...existing, tag];
      const { data: updated, error: updateError } = await supabase
        .from("leads")
        .update({ tags: merged })
        .eq("id", input.lead_id)
        .eq("workspace_id", input.workspace_id)
        .select("id, name, tags")
        .maybeSingle();
      if (updateError) return errorResult(updateError.message);
      if (!updated) return errorResult("A lead não pôde ser atualizada.");

      ok = true;
      return jsonResult({
        lead_id: (updated as { id: string }).id,
        tags: (updated as { tags?: unknown }).tags ?? merged,
        added: true,
      });
    } finally {
      await auditCall(supabase, ctx, "add_lead_tag", input.workspace_id, startedAt, ok);
    }
  },
});
