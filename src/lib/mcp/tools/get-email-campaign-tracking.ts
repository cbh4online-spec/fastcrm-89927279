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
  TRACKING_FILTERS,
  buildTracking,
  chunk,
  matchesFilter,
  phoneTail,
  sortByActivity,
  summarize,
  type EventRow,
  type RecipientRow,
} from "../emailTracking";

const MAX_ROWS = 20000;

export default defineTool({
  name: "get_email_campaign_tracking",
  title: "Tracking de uma campanha de email",
  description:
    "Mostra, por destinatário, o tracking de uma campanha de email do módulo Marketing (Resend): entrega, aberturas (primeira, última, número), cliques com URL, bounces, queixas, cancelamentos e se a pessoa respondeu. Uma resposta é uma mensagem recebida no CRM (email ou WhatsApp) depois do envio; respostas que não entram no CRM não aparecem. Filtros: todos, entregue, abriu, clicou, abriu_sem_resposta, clicou_sem_resposta, nao_abriu, respondeu, bounce, queixa, cancelou. Inclui o resumo da campanha inteira. Só de leitura.",
  inputSchema: {
    workspace_id: z
      .string()
      .uuid()
      .describe("ID do workspace (ver list_workspaces)."),
    campaign_id: z
      .string()
      .uuid()
      .describe("ID da campanha (ver list_email_campaigns)."),
    filtro: z
      .enum(TRACKING_FILTERS)
      .default("todos")
      .describe("Que destinatários devolver."),
    incluir_respostas: z
      .boolean()
      .default(true)
      .describe(
        "Verificar respostas recebidas no CRM (email e WhatsApp) depois do envio.",
      ),
    limit: z
      .number()
      .int()
      .min(1)
      .max(200)
      .default(50)
      .describe("Resultados por página (máximo 200)."),
    offset: z
      .number()
      .int()
      .min(0)
      .max(100000)
      .default(0)
      .describe("Quantos destinatários saltar (paginação)."),
  },
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  handler: async (
    {
      workspace_id,
      campaign_id,
      filtro = "todos",
      incluir_respostas = true,
      limit = 50,
      offset = 0,
    },
    ctx,
  ) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const t0 = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWs: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, workspace_id, ctx.getUserId()!)))
        return errorResult("Sem acesso a este workspace.");
      auditWs = workspace_id;

      const { data: campaign, error: cErr } = await supabase
        .from("marketing_campaigns")
        .select("id, name, subject, status, started_at, completed_at")
        .eq("workspace_id", workspace_id)
        .eq("id", campaign_id)
        .maybeSingle();
      if (cErr) return errorResult("Não foi possível ler a campanha.");
      if (!campaign)
        return errorResult("Campanha não encontrada neste workspace.");

      // 1. Destinatários.
      const recipients: RecipientRow[] = [];
      for (let from = 0; from < MAX_ROWS; from += 1000) {
        const { data, error } = await supabase
          .from("marketing_recipients")
          .select(
            "id, lead_id, contact_id, email, name, status, sent_at, delivered_at, opened_at, clicked_at, bounced_at, bounce_type",
          )
          .eq("workspace_id", workspace_id)
          .eq("campaign_id", campaign_id)
          .order("id", { ascending: true })
          .range(from, from + 999);
        if (error) return errorResult("Não foi possível ler os destinatários.");
        recipients.push(...((data ?? []) as RecipientRow[]));
        if ((data ?? []).length < 1000) break;
      }

      // 2. Histórico de eventos.
      const events: EventRow[] = [];
      for (let from = 0; from < MAX_ROWS * 5; from += 1000) {
        const { data, error } = await supabase
          .from("marketing_events")
          .select("id, recipient_id, event_type, link_url, occurred_at")
          .eq("workspace_id", workspace_id)
          .eq("campaign_id", campaign_id)
          .order("id", { ascending: true })
          .range(from, from + 999);
        if (error)
          return errorResult("Não foi possível ler os eventos da campanha.");
        events.push(...((data ?? []) as EventRow[]));
        if ((data ?? []).length < 1000) break;
      }

      const rows = buildTracking(recipients, events);

      // 3. Nome e telefone a partir da lead ou do contacto.
      const leadIds = [
        ...new Set(
          rows.map((r) => r.lead_id).filter((id): id is string => !!id),
        ),
      ];
      const contactIds = [
        ...new Set(
          rows.map((r) => r.contact_id).filter((id): id is string => !!id),
        ),
      ];
      const leads = new Map<
        string,
        { name: string | null; phone: string | null }
      >();
      const contacts = new Map<
        string,
        { name: string | null; phone: string | null }
      >();
      for (const ids of chunk(leadIds, 150)) {
        const { data } = await supabase
          .from("leads")
          .select("id, name, phone")
          .eq("workspace_id", workspace_id)
          .in("id", ids);
        for (const l of data ?? [])
          leads.set(l.id, { name: l.name ?? null, phone: l.phone ?? null });
      }
      for (const ids of chunk(contactIds, 150)) {
        const { data } = await supabase
          .from("contacts")
          .select("id, name, phone")
          .eq("workspace_id", workspace_id)
          .in("id", ids);
        for (const c of data ?? [])
          contacts.set(c.id, { name: c.name ?? null, phone: c.phone ?? null });
      }
      for (const r of rows) {
        const l = r.lead_id ? leads.get(r.lead_id) : undefined;
        const c = r.contact_id ? contacts.get(r.contact_id) : undefined;
        r.nome = r.nome ?? l?.name ?? c?.name ?? null;
        r.telefone = l?.phone ?? c?.phone ?? null;
      }

      // 4. Respostas: mensagens recebidas no CRM depois do envio (conversas da lead, ou WhatsApp pelo telefone).
      let respostasVerificadas = false;
      if (incluir_respostas && rows.length) {
        const since =
          rows.reduce<string | null>(
            (m, r) => (r.sent_at && (!m || r.sent_at < m) ? r.sent_at : m),
            null,
          ) ??
          campaign.started_at ??
          null;
        const convLead = new Map<string, string>();
        const convTail = new Map<string, string>();
        const convChannel = new Map<string, string>();
        for (const ids of chunk(leadIds, 150)) {
          const { data } = await supabase
            .from("conversations")
            .select("id, lead_id, channel")
            .eq("workspace_id", workspace_id)
            .in("lead_id", ids);
          for (const cv of data ?? []) {
            if (cv.lead_id) convLead.set(cv.id, cv.lead_id);
            convChannel.set(cv.id, cv.channel);
          }
        }
        const tails = [
          ...new Set(
            rows
              .map((r) => phoneTail(r.telefone))
              .filter((t): t is string => !!t),
          ),
        ];
        for (const group of chunk(tails, 40)) {
          const { data } = await supabase
            .from("conversations")
            .select("id, channel, external_thread_id")
            .eq("workspace_id", workspace_id)
            .eq("channel", "whatsapp")
            .or(group.map((t) => `external_thread_id.ilike.%${t}%`).join(","));
          for (const cv of data ?? []) {
            const tail = group.find((t) =>
              (cv.external_thread_id ?? "").includes(t),
            );
            if (tail) convTail.set(cv.id, tail);
            convChannel.set(cv.id, cv.channel);
          }
        }
        const convIds = [...convChannel.keys()];
        const inbound: { conversation_id: string; sent_at: string }[] = [];
        for (const ids of chunk(convIds, 150)) {
          let q = supabase
            .from("messages")
            .select("conversation_id, sent_at")
            .eq("workspace_id", workspace_id)
            .eq("direction", "inbound")
            .in("conversation_id", ids)
            .order("sent_at", { ascending: true })
            .limit(5000);
          if (since) q = q.gte("sent_at", since);
          const { data } = await q;
          inbound.push(
            ...((data ?? []) as { conversation_id: string; sent_at: string }[]),
          );
        }
        for (const r of rows) {
          const tail = phoneTail(r.telefone);
          const after = r.sent_at ?? since;
          let best: { at: string; channel: string } | null = null;
          for (const m of inbound) {
            const matchesLead =
              r.lead_id && convLead.get(m.conversation_id) === r.lead_id;
            const matchesPhone =
              tail && convTail.get(m.conversation_id) === tail;
            if (!matchesLead && !matchesPhone) continue;
            if (after && m.sent_at < after) continue;
            if (!best || m.sent_at < best.at)
              best = {
                at: m.sent_at,
                channel: convChannel.get(m.conversation_id) ?? "desconhecido",
              };
          }
          if (best) {
            r.replied_at = best.at;
            r.replied_channel = best.channel;
          }
        }
        respostasVerificadas = true;
      }

      const filtered = sortByActivity(
        rows.filter((r) => matchesFilter(r, filtro)),
      );
      const page = filtered.slice(offset, offset + limit);
      const next =
        offset + page.length < filtered.length ? offset + page.length : null;
      ok = true;
      return jsonResult({
        campaign: {
          id: campaign.id,
          nome: campaign.name,
          assunto: campaign.subject,
          estado: campaign.status,
          sent_at: campaign.started_at ?? null,
          completed_at: campaign.completed_at ?? null,
        },
        resumo: summarize(rows),
        filtro_aplicado: filtro,
        respostas_verificadas: respostasVerificadas,
        nota_respostas:
          "Resposta = mensagem recebida no CRM (email ou WhatsApp) depois do envio. Respostas que não entram no CRM não são contadas.",
        total: filtered.length,
        offset,
        count: page.length,
        next_offset: next,
        recipients: page,
      });
    } catch {
      return errorResult("Não foi possível ler o tracking da campanha.");
    } finally {
      await auditCall(
        supabase,
        ctx,
        "get_email_campaign_tracking",
        auditWs,
        t0,
        ok,
      );
    }
  },
});
