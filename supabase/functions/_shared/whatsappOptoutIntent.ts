/**
 * Deteção de pedidos de oposição (opt-out) e de regresso (opt-in) em mensagens WhatsApp recebidas.
 *
 * Função pura, sem dependências, partilhada entre a edge function `whatsapp-pro-optout-detect`
 * e os testes (Vitest). Duas formas de pedido:
 *   1. Palavra-chave isolada ou no início da mensagem (STOP, PARAR, SAIR, REMOVER, ...).
 *   2. Pedido escrito por extenso, com frases explícitas
 *      («retirem o meu número», «não quero receber mais mensagens», «não me contactem»).
 *
 * As frases são deliberadamente específicas: uma mensagem como «Não quero receber já, prefiro
 * sábado» não pode bloquear um contacto. Na dúvida, não se deteta nada e a conversa segue para
 * leitura humana (a sequência automática já fica em pausa quando a pessoa responde).
 */

export type OptoutIntent = "optout" | "optin";

export const OPTOUT_KEYWORDS = [
  "stop", "sair", "cancelar", "parar", "unsubscribe",
  "remover", "baixa", "descadastrar", "cancel",
];

export const OPTIN_KEYWORDS = [
  "subscrever", "voltar", "reactivar", "reativar", "start", "subscribe",
];

/** Minúsculas, sem acentos, espaços colapsados. */
export function normalizeOptoutText(text: string): string {
  return (text || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const CONTACT_NOUN = "(?:numero|n\\.?º|contacto|contato|telefone|telemovel|dados)";

/** Pedidos explícitos sobre o próprio número ou dados: valem sempre (texto normalizado). */
const EXPLICIT_DATA_PHRASES: RegExp[] = [
  // «retirem o meu número», «retirar o meu contacto da vossa base de dados»
  new RegExp(`\\bretir(?:em|ar|e|a|am)\\s+(?:o\\s+|os\\s+)?(?:meu|meus)\\s+${CONTACT_NOUN}`),
  // «apaguem / eliminem / removam o meu número / os meus dados»
  new RegExp(`\\b(?:apag|elimin|remov)\\w*\\s+(?:o\\s+|os\\s+)?(?:meu|meus)\\s+${CONTACT_NOUN}`),
  // «não utilizem o meu número»
  new RegExp(`\\bnao\\s+(?:utilizem|usem)\\s+(?:o\\s+)?meu\\s+${CONTACT_NOUN}`),
];

/**
 * Pedidos para deixar de ser contactado. Exigem um sinal de permanência («mais», «voltem a»,
 * «nunca») ou um objeto de comunicação comercial, para não confundir com adiamentos
 * («Não me liguem agora», «Não me enviem a proposta ainda»).
 */
const STOP_CONTACT_PHRASES: RegExp[] = [
  // «não quero receber mais mensagens», «não desejo receber publicidade»
  /\bnao\s+(?:quero|desejo|pretendo)\s+(?:voltar\s+a\s+)?receber\s+(?:mais\s+)?(?:mensagens|contactos|contatos|publicidade|comunicacoes|promocoes)\b/,
  /\bnao\s+(?:quero|desejo|pretendo)\s+receber\s+mais\s+nada\b/,
  // «não quero voltar a ser contactada», «não quero ser contactada mais»
  /\bnao\s+(?:quero|desejo|pretendo)\s+(?:voltar\s+a\s+ser|ser\s+mais)\s+(?:contactad[oa]|contatad[oa])\b/,
  /\bnao\s+(?:quero|desejo|pretendo)\s+ser\s+(?:contactad[oa]|contatad[oa])\s+(?:mais|novamente|outra\s+vez)\b/,
  // «não me contactem mais», «não me enviem mais mensagens»
  /\bnao\s+me\s+(?:contactem|contatem|enviem|mandem|liguem)\s+mais\b/,
  // «não me voltem a contactar», «nunca mais me contactem»
  /\bnao\s+me\s+voltem\s+a\s+(?:contactar|contatar|enviar|mandar|ligar)\b/,
  /\bnunca\s+mais\s+me\s+(?:contactem|contatem|enviem|mandem|liguem)\b/,
  // «deixem de me contactar», «parem de me enviar mensagens»
  /\b(?:deixem|parem)\s+de\s+me\s+(?:contactar|contatar|ligar)\b/,
  /\b(?:deixem|parem)\s+de\s+me\s+(?:enviar|mandar)\s+(?:mensagens|publicidade|promocoes|comunicacoes)\b/,
];

/** Marcas de adiamento: com elas, só os pedidos explícitos sobre o número contam. */
const DEFERRAL = /\b(?:agora|ainda|hoje|amanha|esta\s+semana|neste\s+momento|nesta\s+altura|mais\s+tarde|depois\s+de|ate\s+(?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)|por\s+agora|de\s+momento)\b/;

/**
 * Classifica a mensagem: «optout», «optin» ou null (sem pedido claro).
 * A oposição prevalece sobre o regresso quando aparecem as duas.
 */
export function detectOptoutIntent(text: string): OptoutIntent | null {
  const t = normalizeOptoutText(text);
  if (!t) return null;

  const firstWord = t.split(" ")[0]?.replace(/[^\p{L}]/gu, "") ?? "";
  if (firstWord) {
    if (OPTOUT_KEYWORDS.includes(firstWord)) return "optout";
    if (OPTIN_KEYWORDS.includes(firstWord)) return "optin";
  }
  if (t.length <= 24) {
    const bare = t.replace(/[^\p{L} ]/gu, "").trim();
    if (OPTOUT_KEYWORDS.includes(bare)) return "optout";
    if (OPTIN_KEYWORDS.includes(bare)) return "optin";
  }

  if (EXPLICIT_DATA_PHRASES.some((re) => re.test(t))) return "optout";
  if (!DEFERRAL.test(t) && STOP_CONTACT_PHRASES.some((re) => re.test(t))) return "optout";
  return null;
}
