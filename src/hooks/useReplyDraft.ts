import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { replyDraftKey, toReplyDraft, type DraftTarget, type ReplyDraft } from "@/lib/autopilot/replyDrafts";

// ai_reply_drafts ainda não está nos tipos gerados (migração 0245).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = supabase as any;

/** Rascunho pendente do Auto-Pilot para uma conversa ou um grupo (ou null). */
export function usePendingReplyDraft(target: DraftTarget | null) {
  return useQuery({
    queryKey: target ? replyDraftKey(target) : ["ai-reply-draft", "none"],
    enabled: !!target,
    staleTime: 15_000,
    refetchInterval: 30_000,
    queryFn: async (): Promise<ReplyDraft | null> => {
      if (!target) return null;
      let q = sb.from("ai_reply_drafts")
        .select("id, workspace_id, channel, source, conversation_id, group_id, body, alternatives, status, created_at")
        .eq("status", "pending");
      q = "conversationId" in target ? q.eq("conversation_id", target.conversationId) : q.eq("group_id", target.groupId);
      const { data, error } = await q.order("created_at", { ascending: false }).limit(1).maybeSingle();
      // Sem a migração 0245 a tabela não existe: sem rascunhos, sem erro visível.
      if (error) return null;
      return toReplyDraft(data);
    },
  });
}

/** Marca o rascunho como usado (posto no compositor) ou descartado. Nunca envia. */
export function useReviewReplyDraft(target: DraftTarget | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "used" | "discarded" }) => {
      const { error } = await sb.from("ai_reply_drafts").update({ status }).eq("id", id).eq("status", "pending");
      if (error) throw error;
    },
    onSettled: () => {
      if (target) qc.invalidateQueries({ queryKey: replyDraftKey(target) });
    },
  });
}
