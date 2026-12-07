import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";

export default defineTool({
  name: "list_whatsapp_groups",
  title: "Listar grupos WhatsApp",
  description: "Lista os grupos WhatsApp com mensagens guardadas no workspace (nome, número de mensagens, primeira e última mensagem). Apenas leitura.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
    query: z.string().trim().max(120).optional().describe("Filtra pelo nome do grupo."),
    limit: z.number().int().min(1).max(100).default(25).describe("Número máximo de grupos."),
  },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async ({ workspace_id, query, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWs: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, workspace_id, ctx.getUserId()))) return errorResult("Sem acesso a este workspace.");
      auditWs = workspace_id;
      let q = supabase
        .from("conversations")
        .select("id, external_thread_id, channel_metadata, last_message_at")
        .eq("workspace_id", workspace_id)
        .eq("channel", "whatsapp")
        .eq("channel_metadata->>is_group", "true")
        .order("last_message_at", { ascending: false, nullsFirst: false })
        .limit(limit);
      if (query) q = q.ilike("channel_metadata->>group_name", `%${query.replace(/[%_,]/g, " ")}%`);
      const { data, error } = await q;
      if (error) return errorResult("Não foi possível ler os grupos.");
      const groups = [];
      for (const c of data ?? []) {
        const meta = (c.channel_metadata ?? {}) as Record<string, unknown>;
        const base = () => supabase.from("messages").select("sent_at", { count: "exact" }).eq("workspace_id", workspace_id).eq("conversation_id", c.id);
        const [first, last] = await Promise.all([
          base().order("sent_at", { ascending: true }).limit(1),
          base().order("sent_at", { ascending: false }).limit(1),
        ]);
        groups.push({
          group_id: String(meta.group_id ?? c.external_thread_id),
          name: typeof meta.group_name === "string" ? meta.group_name : null,
          message_count: first.count ?? 0,
          first_message_at: first.data?.[0]?.sent_at ?? null,
          last_message_at: last.data?.[0]?.sent_at ?? c.last_message_at ?? null,
        });
      }
      ok = true;
      return jsonResult({ groups });
    } finally {
      await auditCall(supabase, ctx, "list_whatsapp_groups", auditWs, startedAt, ok);
    }
  },
});
