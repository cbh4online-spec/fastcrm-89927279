/**
 * Modelo escolhido em «Usar agora» (página de modelos) à espera de uma conversa.
 *
 * Fica só em memória, enquanto a Caixa de Entrada está aberta: não vive no endereço (para o botão
 * «voltar» não o ressuscitar) e é esquecido quando o utilizador sai da Caixa de Entrada. Nunca é
 * aplicado sozinho: cada conversa aberta mostra uma oferta e só o clique em «Usar nesta conversa»
 * preenche o modelo, para essa conversa.
 */
type Listener = () => void;

let pendingTemplateId: string | null = null;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((l) => l());
}

export function setPendingTemplate(templateId: string): void {
  pendingTemplateId = templateId || null;
  emit();
}

export function clearPendingTemplate(): void {
  if (pendingTemplateId === null) return;
  pendingTemplateId = null;
  emit();
}

export function getPendingTemplate(): string | null {
  return pendingTemplateId;
}

export function subscribePendingTemplate(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
