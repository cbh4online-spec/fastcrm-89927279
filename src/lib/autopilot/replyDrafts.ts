// Rascunhos do Auto-Pilot (tabela ai_reply_drafts, migração 0245).
//
// O Auto-Pilot já não envia respostas geradas por IA: grava um rascunho por conversa/grupo.
// A pessoa põe-no no compositor (status «used») e envia pelo caminho normal, ou descarta-o.
// O envio é sempre o da pessoa: este módulo nunca envia nada.

export type ReplyDraftStatus = "pending" | "used" | "discarded" | "superseded";

export interface ReplyDraft {
  id: string;
  workspace_id: string;
  channel: "whatsapp" | "telegram";
  source: "autopilot" | "followup" | "flow" | "fixed";
  conversation_id: string | null;
  group_id: string | null;
  body: string;
  alternatives: string[];
  status: ReplyDraftStatus;
  created_at: string;
}

export type DraftTarget = { conversationId: string } | { groupId: string };

export const replyDraftKey = (t: DraftTarget) =>
  ["ai-reply-draft", "conversationId" in t ? `c:${t.conversationId}` : `g:${t.groupId}`] as const;

export const DRAFT_SOURCE_LABEL: Record<ReplyDraft["source"], string> = {
  autopilot: "Resposta proposta pelo Auto-Pilot",
  followup: "Seguimento proposto pelo Auto-Pilot",
  flow: "Resposta do fluxo conversacional",
  fixed: "Mensagem automática do Auto-Pilot (texto configurado)",
};

/** Normaliza a linha lida da base (alternatives é jsonb). */
export function toReplyDraft(row: Record<string, unknown> | null | undefined): ReplyDraft | null {
  if (!row || row["status"] !== "pending" || typeof row["body"] !== "string" || !row["body"].trim()) return null;
  const alts = Array.isArray(row["alternatives"]) ? row["alternatives"].filter((a): a is string => typeof a === "string" && !!a.trim()) : [];
  return { ...(row as unknown as ReplyDraft), alternatives: alts.slice(0, 2) };
}
