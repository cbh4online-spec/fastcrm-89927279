import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser, unauthenticated, errorResult, jsonResult } from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";

export default defineTool({
  name: "list_whatsapp_communities",
  title: "Listar comunidades WhatsApp",
  description: "Lista as Comunidades do WhatsApp do workspace com número de grupos, número de mensagens e período. Apenas leitura.",
  inputSchema: {
    workspace_id: z.string().uuid().describe("ID do workspace (ver list_workspaces)."),
  },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async ({ workspace_id }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWs: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, workspace_id, ctx.getUserId()!))) return errorResult("Sem acesso a este workspace.");
      auditWs = workspace_id;
      const [cRes, gRes] = await Promise.all([
        supabase.from("whatsapp_communities").select("community_id, name, description").eq("workspace_id", workspace_id).order("name").limit(200),
        supabase.from("whatsapp_community_groups").select("group_key, community_id").eq("workspace_id", workspace_id).not("community_id", "is", null).limit(2000),
      ]);
      if (cRes.error || gRes.error) return errorResult("Não foi possível ler as comunidades.");
      const communities = [];
      for (const c of cRes.data ?? []) {
        const keys = (gRes.data ?? []).filter((g) => g.community_id === c.community_id).map((g) => g.group_key);
        let messageCount = 0;
        let first: string | null = null;
        let last: string | null = null;
        if (keys.length) {
          const ids = keys.flatMap((k) => [k, `${k}-group`, `${k}@g.us`]);
          const { data: convs } = await supabase.from("conversations").select("id").eq("workspace_id", workspace_id).eq("channel", "whatsapp").in("external_thread_id", ids);
          const convIds = (convs ?? []).map((x) => x.id);
          if (convIds.length) {
            const base = () => supabase.from("messages").select("sent_at", { count: "exact" }).eq("workspace_id", workspace_id).in("conversation_id", convIds);
            const [a, b] = await Promise.all([base().order("sent_at", { ascending: true }).limit(1), base().order("sent_at", { ascending: false }).limit(1)]);
            messageCount = a.count ?? 0;
            first = a.data?.[0]?.sent_at ?? null;
            last = b.data?.[0]?.sent_at ?? null;
          }
        }
        communities.push({
          community_id: c.community_id,
          name: c.name ?? null,
          description: c.description ?? null,
          group_count: keys.length,
          message_count: messageCount,
          first_message_at: first,
          last_message_at: last,
        });
      }
      ok = true;
      return jsonResult({ communities });
    } finally {
      await auditCall(supabase, ctx, "list_whatsapp_communities", auditWs, startedAt, ok);
    }
  },
});
