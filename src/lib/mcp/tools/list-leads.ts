import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";

export default defineTool({
  name: "list_leads",
  title: "Listar leads",
  description:
    "Lista as leads de um workspace, das mais recentes para as mais antigas, com paginação (offset) e o total de leads que cumprem os filtros. Para ler todas, repetir com offset = next_offset até next_offset ser null. Exclui leads arquivadas, salvo pedido em contrário.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    status: z.string().trim().max(40).optional().describe("Estado da lead (ex.: new, in_progress, qualified)."),
    source: z.string().trim().max(80).optional().describe("Origem exata (ex.: Pharliss, whatsapp, meta_lead_ads, registo)."),
    created_from: z.string().trim().max(40).optional().describe("Só leads criadas a partir desta data/hora (ISO 8601)."),
    created_to: z.string().trim().max(40).optional().describe("Só leads criadas até esta data/hora (ISO 8601)."),
    sem_contacto: z.boolean().optional().describe("true = só leads ainda sem primeiro contacto (first_contacted_at vazio)."),
    query: z.string().trim().min(2).max(80).optional().describe("Procura no nome, email ou telefone."),
    incluir_arquivadas: z.boolean().default(false).describe("Incluir leads arquivadas."),
    limit: z.number().int().min(1).max(200).default(50).describe("Resultados por página (máx. 200)."),
    offset: z.number().int().min(0).max(100000).default(0).describe("Quantas leads saltar (paginação)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const supabase = supabaseForUser(ctx);
    const limit = input.limit ?? 50;
    const offset = input.offset ?? 0;
    let q = supabase
      .from("leads")
      .select(
        "id, name, email, phone, company_name, city, source, status, lead_score, icp_fit_score, ai_temperature, estimated_value, origin_campaign, origin_course, tags, first_contacted_at, last_contact_at, awaiting_open, assigned_to, created_at",
        { count: "exact" },
      )
      .eq("workspace_id", input.workspace_id)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (!input.incluir_arquivadas) q = q.is("archived_at", null);
    if (input.status) q = q.eq("status", input.status);
    if (input.source) q = q.eq("source", input.source);
    if (input.created_from) q = q.gte("created_at", input.created_from);
    if (input.created_to) q = q.lte("created_at", input.created_to);
    if (input.sem_contacto) q = q.is("first_contacted_at", null);
    if (input.query) {
      const safe = input.query.replace(/[,%()]/g, " ");
      q = q.or(`name.ilike.%${safe}%,email.ilike.%${safe}%,phone.ilike.%${safe}%`);
    }
    const { data, error, count } = await q;
    if (error) return errorResult(error.message);
    const rows = data ?? [];
    const total = count ?? rows.length;
    const next = offset + rows.length < total ? offset + rows.length : null;
    return jsonResult({ total, offset, count: rows.length, next_offset: next, leads: rows });
  },
});
