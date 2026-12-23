/** Comunidades do WhatsApp: chave do grupo igual à do servidor (`communityGroupKey`). */
export function communityGroupKey(id: unknown): string | null {
  if (typeof id !== "string" || !id.trim()) return null;
  return id.trim().replace(/@g\.us$/i, "").replace(/-group$/i, "") || null;
}

export interface GroupCommunity { communityId: string; communityName: string | null; isAnnouncement: boolean }

export function conversationGroupKey(conv: { channel_metadata?: unknown; external_thread_id?: string | null | undefined }): string | null {
  const meta = (conv.channel_metadata ?? null) as Record<string, unknown> | null;
  if (!meta || meta["is_group"] !== true) return null;
  return communityGroupKey(meta["group_id"] ?? conv.external_thread_id);
}

/** "all" = sem filtro; caso contrário, só grupos dessa comunidade. */
export function matchesCommunity(
  conv: { channel_metadata?: unknown; external_thread_id?: string | null | undefined },
  filter: string,
  byGroup: Map<string, GroupCommunity>,
): boolean {
  if (filter === "all") return true;
  const key = conversationGroupKey(conv);
  return !!key && byGroup.get(key)?.communityId === filter;
}
