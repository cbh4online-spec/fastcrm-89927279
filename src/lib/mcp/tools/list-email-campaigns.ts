import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import {
  supabaseForUser,
  unauthenticated,
  errorResult,
  jsonResult,
} from "../supabaseClient";
import { auditCall, isWorkspaceMember } from "../safeRead";
import {
  buildTracking,
  chunk,
  lisbonDayEndExclusiveIso,
  lisbonDayStartIso,
  summarize,
  type RecipientRow,
} from "../emailTracking";

const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data no formato AAAA-MM-DD.");

export default defineTool({
  name: "list_email_campaigns",
  title: "Listar campanhas de email",
  description:
    "Lista as campanhas de email do módulo Marketing (enviadas pelo Resend), das mais recentes para as mais antigas, com totais por destinatário único: entregues, abriram, clicaram, bounces, queixas e cancelamentos. Inclui também os contadores do painel (que somam eventos repetidos). Só de leitura. Para o detalhe por destinatário use get_email_campaign_tracking.",
  inputSchema: {
    workspace_id: z
      .string()
      .uuid()
      .describe("ID do workspace (ver list_workspaces)."),
    sent_from: day
      .optional()
      .describe(
        "Só campanhas enviadas a partir deste dia (AAAA-MM-DD, hora de Lisboa).",
      ),
    sent_to: day
      .optional()
      .describe(
        "Só campanhas enviadas até este dia, inclusive (AAAA-MM-DD, hora de Lisboa).",
      ),
    status: z
      .enum(["draft", "scheduled", "sending", "sent", "paused", "cancelled"])
      .optional()
      .describe("Estado da campanha."),
    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .default(25)
      .describe("Resultados por página (máximo 100)."),
    offset: z
      .number()
      .int()
      .min(0)
      .max(100000)
      .default(0)
      .describe("Quantas campanhas saltar (paginação)."),
  },
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  handler: async (
    { workspace_id, sent_from, sent_to, status, limit = 25, offset = 0 },
    ctx,
  ) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    if (sent_from && sent_to && sent_from > sent_to)
      return errorResult("sent_from não pode ser posterior a sent_to.");
    const t0 = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWs: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, workspace_id, ctx.getUserId()!)))
        return errorResult("Sem acesso a este workspace.");
      auditWs = workspace_id;
      let q = supabase
        .from("marketing_campaigns")
        .select(
          "id, name, subject, status, reply_to, segment_id, scheduled_at, started_at, completed_at, total_recipients, sent_count, delivered_count, opened_count, clicked_count, bounced_count, complained_count, unsubscribed_count, created_at",
          { count: "exact" },
        )
        .eq("workspace_id", workspace_id)
        .order("started_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false })
        .order("id", { ascending: true })
        .range(offset, offset + limit - 1);
      if (status) q = q.eq("status", status);
      if (sent_from) q = q.gte("started_at", lisbonDayStartIso(sent_from));
      if (sent_to) q = q.lt("started_at", lisbonDayEndExclusiveIso(sent_to));
      const { data, error, count } = await q;
      if (error) return errorResult("Não foi possível ler as campanhas.");
      const campaigns = data ?? [];

      // Nomes dos segmentos.
      const segIds = [
        ...new Set(
          campaigns.map((c) => c.segment_id).filter((id): id is string => !!id),
        ),
      ];
      const segNames = new Map<string, string>();
      if (segIds.length) {
        const { data: segs } = await supabase
          .from("marketing_segments")
          .select("id, name")
          .eq("workspace_id", workspace_id)
          .in("id", segIds);
        for (const s of segs ?? []) segNames.set(s.id, s.name);
      }

      // Totais por destinatário único, a partir de marketing_recipients.
      const recipientsByCampaign = new Map<string, RecipientRow[]>();
      for (const ids of chunk(
        campaigns.map((c) => c.id),
        20,
      )) {
        for (let from = 0; from < 50000; from += 1000) {
          const { data: recs, error: rErr } = await supabase
            .from("marketing_recipients")
            .select(
              "id, campaign_id, lead_id, contact_id, email, name, status, sent_at, delivered_at, opened_at, clicked_at, bounced_at, bounce_type",
            )
            .eq("workspace_id", workspace_id)
            .in("campaign_id", ids)
            .order("id", { ascending: true })
            .range(from, from + 999);
          if (rErr)
            return errorResult(
              "Não foi possível ler os destinatários das campanhas.",
            );
          for (const r of recs ?? []) {
            const list = recipientsByCampaign.get(r.campaign_id) ?? [];
            list.push(r as RecipientRow);
            recipientsByCampaign.set(r.campaign_id, list);
          }
          if ((recs ?? []).length < 1000) break;
        }
      }

      const items = campaigns.map((c) => {
        const totals = summarize(
          buildTracking(recipientsByCampaign.get(c.id) ?? [], []),
        );
        return {
          id: c.id,
          nome: c.name,
          assunto: c.subject,
          estado: c.status,
          segmento: c.segment_id
            ? { id: c.segment_id, nome: segNames.get(c.segment_id) ?? null }
            : null,
          responder_para: c.reply_to ?? null,
          scheduled_at: c.scheduled_at ?? null,
          sent_at: c.started_at ?? null,
          completed_at: c.completed_at ?? null,
          totais: {
            destinatarios: totals.destinatarios,
            entregues: totals.entregues,
            abriram: totals.abriram,
            clicaram: totals.clicaram,
            bounces: totals.bounces,
            queixas: totals.queixas,
            cancelamentos: totals.cancelamentos,
          },
          contadores_painel: {
            total_recipients: c.total_recipients ?? 0,
            sent: c.sent_count ?? 0,
            delivered: c.delivered_count ?? 0,
            opened: c.opened_count ?? 0,
            clicked: c.clicked_count ?? 0,
            bounced: c.bounced_count ?? 0,
            complained: c.complained_count ?? 0,
            unsubscribed: c.unsubscribed_count ?? 0,
          },
        };
      });
      ok = true;
      const total = count ?? items.length;
      const next = offset + items.length < total ? offset + items.length : null;
      return jsonResult({
        total,
        offset,
        count: items.length,
        next_offset: next,
        campaigns: items,
      });
    } catch {
      return errorResult("Não foi possível ler as campanhas.");
    } finally {
      await auditCall(supabase, ctx, "list_email_campaigns", auditWs, t0, ok);
    }
  },
});
