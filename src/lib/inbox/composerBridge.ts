/**
 * Ponte entre o painel lateral e a caixa de texto da conversa aberta, que vivem
 * em ramos diferentes do ecrã: o painel pede para inserir um texto e a caixa de
 * texto dessa conversa recebe-o. Também guarda os rascunhos por conversa (em
 * memória, nesta sessão), para o texto de uma conversa nunca aparecer noutra.
 */
type InsertHandler = (text: string) => void;

const handlers = new Map<string, Set<InsertHandler>>();
const drafts = new Map<string, string>();

export function onComposerInsert(conversationId: string, handler: InsertHandler): () => void {
  let set = handlers.get(conversationId);
  if (!set) {
    set = new Set();
    handlers.set(conversationId, set);
  }
  set.add(handler);
  return () => {
    set?.delete(handler);
    if (set && set.size === 0) handlers.delete(conversationId);
  };
}

/** Devolve false se a conversa não tiver a caixa de texto aberta. */
export function requestComposerInsert(conversationId: string | null | undefined, text: string): boolean {
  if (!conversationId || !text) return false;
  const set = handlers.get(conversationId);
  if (!set || set.size === 0) return false;
  set.forEach((h) => h(text));
  return true;
}

export function getDraft(conversationId: string): string {
  return drafts.get(conversationId) ?? "";
}

export function setDraft(conversationId: string, text: string): void {
  if (text) drafts.set(conversationId, text);
  else drafts.delete(conversationId);
}

/** Junta um texto ao rascunho atual, numa linha nova se já houver texto. */
export function appendToDraft(current: string, addition: string): string {
  const base = current.replace(/\s+$/, "");
  return base ? `${base}\n${addition}` : addition;
}
