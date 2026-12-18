import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import { waitingMinutes } from "../whatsapp/browserQueue";

export default defineTool({
  name: "list_whatsapp_awaiting_reply",
  title: "Conversas WhatsApp à espera de resposta",
  description:
    "Lista as conversas WhatsApp individuais (sem grupos) em que a última mensagem é da pessoa e ainda não teve resposta, da espera mais longa para a mais curta, " +
    "com o nome, a lead ou contacto, os minutos de espera e o início da última mensagem. Serve para responder primeiro a quem escreveu. Apenas leitura.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    since_days: z.number().int().min(1).max(30).default(7).describe("Só conversas com mensagens nos últimos N dias."),
    limit: z.number().int().min(1).max(100).default(30).describe("Número máximo de conversas."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ workspace_id, since_days, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWorkspace: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, workspace_id, ctx.getUserId()!))) return errorResult("Sem acesso a este workspace.");
      auditWorkspace = workspace_id;
      const now = new Date();
      const since = new Date(now.getTime() - since_days * 24 * 60 * 60_000).toISOString();
      const { data, error } = await supabase
        .from("conversations")
        .select("id, external_thread_id, lead_id, contact_id, last_message_at, last_message_preview, unread_count, status")
        .eq("workspace_id", workspace_id)
        .eq("channel", "whatsapp")
        .eq("last_message_direction", "inbound")
        .in("status", ["open", "pending"])
        .or("channel_metadata->>is_group.is.null,channel_metadata->>is_group.neq.true")
        .gte("last_message_at", since)
        .order("last_message_at", { ascending: true })
        .limit(limit);
      if (error) return errorResult("Não foi possível ler as conversas.");
      const rows = data ?? [];

      const ids = (key: "lead_id" | "contact_id") => [...new Set(rows.map((r) => r[key]).filter((v): v is string => !!v))];
      const names = new Map<string, string | null>();
      const leadIds = ids("lead_id");
      const contactIds = ids("contact_id");
      const [leads, contacts] = await Promise.all([
        leadIds.length ? supabase.from("leads").select("id, name").eq("workspace_id", workspace_id).in("id", leadIds) : Promise.resolve({ data: [] }),
        contactIds.length ? supabase.from("contacts").select("id, name").eq("workspace_id", workspace_id).in("id", contactIds) : Promise.resolve({ data: [] }),
      ]);
      for (const r of [...(leads.data ?? []), ...(contacts.data ?? [])]) names.set(r.id, r.name ?? null);

      ok = true;
      return jsonResult({
        count: rows.length,
        conversations: rows.map((r) => ({
          conversation_id: r.id,
          name: names.get(r.lead_id ?? "") ?? names.get(r.contact_id ?? "") ?? null,
          lead_id: r.lead_id,
          contact_id: r.contact_id,
          thread: r.external_thread_id,
          waiting_minutes: waitingMinutes(r.last_message_at, now),
          last_message_at: r.last_message_at,
          last_message_preview: (r.last_message_preview ?? "").slice(0, 200),
          unread_count: r.unread_count,
        })),
      });
    } catch { return errorResult("Não foi possível ler as conversas."); }
    finally { await auditCall(supabase, ctx, "list_whatsapp_awaiting_reply", auditWorkspace, startedAt, ok); }
  },
});
