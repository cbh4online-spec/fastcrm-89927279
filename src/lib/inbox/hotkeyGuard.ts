/**
 * Regras dos atalhos de uma só letra da Caixa de Entrada (J, K, E, #, P, [).
 * Só atuam quando o foco não está em nenhum controlo e não há diálogos abertos,
 * para que letras escritas depois de enviar uma mensagem ou de fechar um diálogo
 * nunca mudem, fechem ou arquivem a conversa.
 */
export interface HotkeyFocusState {
  /** Etiqueta do elemento com foco, em minúsculas (null se não houver). */
  activeTag: string | null;
  activeIsEditable: boolean;
  /** Há um diálogo, menu ou lista suspensa aberto. */
  overlayOpen: boolean;
}

const TYPING_TAGS = new Set(["input", "textarea", "select"]);
const NEUTRAL_TAGS = new Set(["body", "html"]);

export function isTypingTarget(state: HotkeyFocusState): boolean {
  return state.activeIsEditable || (state.activeTag !== null && TYPING_TAGS.has(state.activeTag));
}

/** true se um atalho de uma só letra pode atuar neste momento. */
export function canRunLetterHotkey(state: HotkeyFocusState): boolean {
  if (state.overlayOpen) return false;
  if (isTypingTarget(state)) return false;
  return state.activeTag === null || NEUTRAL_TAGS.has(state.activeTag);
}

/**
 * Conversa a abrir ao navegar com J/K. Sem conversa selecionada (ou fora da lista)
 * não faz nada, em vez de saltar para a primeira.
 */
export function nextConversationId(ids: string[], selectedId: string | null, dir: 1 | -1): string | null {
  if (!selectedId) return null;
  const idx = ids.indexOf(selectedId);
  if (idx === -1) return null;
  const next = idx + dir;
  return next >= 0 && next < ids.length ? ids[next]! : null;
}
