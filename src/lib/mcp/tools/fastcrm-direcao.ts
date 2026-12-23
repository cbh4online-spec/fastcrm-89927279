import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import {
  supabaseForUser,
  unauthenticated,
  errorResult,
  jsonResult,
} from "../supabaseClient";
import { auditCall, isWorkspaceMember } from "../safeRead";
import { briefing, roles, summarize } from "../direction";

const name = "fastcrm_direcao";
const day = 86_400_000;
const lisbon = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Lisbon" });

export default defineTool({
  name,
  title: "Equipa de direção PARE",
  description:
    "Reunião de direção ou análise por diretor (geral, comercial, marketing, financeiro, operações). Devolve indicadores agregados e instruções para o assistente preparar o relatório. Só leitura, até 500 linhas por área. Leads e documentos por período, carteira e tarefas atuais.",
  inputSchema: {
    workspace_id: z.string().uuid(),
    perfil: z
      .enum(roles)
      .describe("Use reuniao para o parecer dos cinco diretores."),
    dias: z
      .number()
      .int()
      .min(1)
      .max(90)
      .default(30)
      .describe("Dias de calendário em Lisboa incluindo hoje."),
  },
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  handler: async ({ workspace_id, perfil, dias = 30 }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const user = ctx.getUserId();
    const db = supabaseForUser(ctx);
    const start = Date.now();
    let workspace: string | null = null;
    let ok = false;
    try {
      if (!user || !(await isWorkspaceMember(db, workspace_id, user)))
        return errorResult("Sem acesso a este workspace.");
      workspace = workspace_id;
      const today = lisbon.format(start);
      const date = new Date(Date.parse(today + "T00:00:00Z") - (dias - 1) * day)
        .toISOString()
        .slice(0, 10);
      // Lisbon midnight is either 00:00 UTC or 23:00 UTC on the preceding day.
      const prior = Date.parse(date + "T00:00:00Z") - 3600000;
      const from = new Date(
        lisbon.format(prior) === date ? prior : prior + 3600000,
      ).toISOString();
      const until = new Date(start).toISOString();
      const plan = briefing(perfil);
      const options = { count: "exact" } as const;
      const sources = {
        leads: () =>
          db
            .from("leads")
            .select("source,first_contacted_at", options)
            .eq("workspace_id", workspace_id)
            .is("archived_at", null)
            .gte("created_at", from)
            .lte("created_at", until)
            .order("created_at", { ascending: false }),
        negocios: () =>
          db
            .from("opportunities")
            .select("status,currency,value", options)
            .eq("workspace_id", workspace_id)
            .order("created_at", { ascending: false }),
        documentos: () =>
          db
            .from("invoices")
            .select("document_type,status,currency,total", options)
            .eq("workspace_id", workspace_id)
            .gte("issue_date", date)
            .lte("issue_date", today)
            .order("issue_date", { ascending: false }),
        tarefas: () =>
          db
            .from("tasks")
            .select("priority", options)
            .eq("workspace_id", workspace_id)
            .eq("assigned_to", user)
            .not("status", "in", "(done,completed,cancelled)")
            .order("due_at", { nullsFirst: false }),
      };
      const unavailable = { indisponivel: true };
      const entries = await Promise.all(
        plan.areas.map(async (area) => {
          try {
            const { data, error, count } = await sources[
              area as keyof typeof sources
            ]()
              .order("id")
              .limit(500);
            return [
              area,
              error || !data ? unavailable : summarize(area, data, count),
            ] as const;
          } catch {
            return [area, unavailable] as const;
          }
        }),
      );
      if (entries.every(([, result]) => result === unavailable))
        return errorResult("Não foi possível consultar os indicadores.");
      ok = entries.every(([, result]) => result !== unavailable);
      return jsonResult({
        workspace_id,
        perfil,
        ...plan,
        desde: from,
        ate: until,
        data_inicial_lisboa: date,
        data_final_lisboa: today,
        cobertura:
          "Leads não arquivadas criadas e documentos emitidos no período, mais recentes primeiro. Negócios de todos os estados à data da consulta, mais recentes primeiro. Tarefas abertas do utilizador por prazo. Se parcial, os grupos representam só a amostra. Não extrapole.",
        indicadores: Object.fromEntries(entries),
      });
    } catch {
      return errorResult("Falha ao preparar a análise de direção.");
    } finally {
      await auditCall(db, ctx, name, workspace, start, ok);
    }
  },
});
