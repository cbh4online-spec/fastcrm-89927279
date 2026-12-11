/**
 * Etiquetas da conversa (coluna `user_tags`), escolhidas pela equipa.
 * São diferentes das etiquetas do lead ou contacto: classificam a conversa em si
 * («orçamento», «reclamação», «aguarda pagamento») e servem para filtrar a lista.
 */
export function normalizeTag(tag: unknown): string {
  return typeof tag === "string" ? tag.trim().toLowerCase() : "";
}

/** Chave de comparação: ignora maiúsculas e acentos (igual a `tag_key` na base de dados). */
export function tagKey(tag: unknown): string {
  return normalizeTag(tag).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** Etiquetas limpas, sem repetidas, pela ordem em que foram postas. */
export function conversationTags(conversation: { user_tags?: unknown } | null | undefined): string[] {
  const raw = conversation?.user_tags;
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const tag = normalizeTag(item);
    const key = tagKey(item);
    if (tag && !seen.has(key)) {
      seen.add(key);
      out.push(tag);
    }
  }
  return out;
}

/** Junta etiquetas novas às existentes, sem repetir. */
export function mergeTags(existing: string[], added: string[]): string[] {
  return conversationTags({ user_tags: [...existing, ...added] });
}

/** Etiquetas em uso numa lista de conversas, das mais usadas para as menos usadas. */
export function collectTagOptions(
  conversations: Array<{ user_tags?: unknown }> | null | undefined,
): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const conversation of conversations ?? []) {
    for (const tag of conversationTags(conversation)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return Array.from(counts, ([tag, count]) => ({ tag, count })).sort(
    (a, b) => b.count - a.count || a.tag.localeCompare(b.tag, "pt"),
  );
}

/** Sem filtro mostra tudo; com filtro, basta a conversa ter uma das etiquetas escolhidas. */
export function matchesTagFilter(tags: string[], filter: string[]): boolean {
  if (filter.length === 0) return true;
  return filter.some((f) => tags.some((t) => tagKey(t) === tagKey(f)));
}
