/** Tipo de conversa WhatsApp (grupo vs privada), lido só de channel_metadata. */
export type ConversationKindFilter = "all" | "groups" | "private";

export const CONVERSATION_KIND_OPTIONS: { id: ConversationKindFilter; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "groups", label: "Só grupos" },
  { id: "private", label: "Só privadas" },
];

export const isConversationKindFilter = (v: unknown): v is ConversationKindFilter =>
  v === "all" || v === "groups" || v === "private";

type ConvLike = { channel_metadata?: unknown } | null | undefined;

export function isGroupConversation(conv: ConvLike): boolean {
  const meta = (conv?.channel_metadata ?? null) as Record<string, unknown> | null;
  return !!meta && meta["is_group"] === true;
}

export function groupDisplayName(conv: ConvLike): string | null {
  if (!isGroupConversation(conv)) return null;
  const meta = conv!.channel_metadata as Record<string, unknown>;
  const name = typeof meta["group_name"] === "string" ? meta["group_name"].trim() : "";
  if (name) return name;
  return "Grupo de WhatsApp";
}

export function matchesConversationKind(conv: ConvLike, filter: ConversationKindFilter): boolean {
  if (filter === "all") return true;
  return isGroupConversation(conv) === (filter === "groups");
}

/** Quem escreveu uma mensagem recebida num grupo: nome, senão telefone. */
export function groupMessageSender(metadata: unknown): string | null {
  const m = (metadata ?? null) as Record<string, unknown> | null;
  if (!m) return null;
  const name = typeof m["participant_name"] === "string" ? m["participant_name"].trim() : "";
  if (name) return name;
  const phone = typeof m["participant_phone"] === "string" ? m["participant_phone"].trim() : "";
  return phone ? `+${phone.replace(/^\+/, "")}` : null;
}
