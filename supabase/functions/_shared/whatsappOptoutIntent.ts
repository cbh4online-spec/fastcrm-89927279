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

/** Pedidos por extenso (texto já normalizado: sem acentos, minúsculas). */
const OPTOUT_PHRASES: RegExp[] = [
  // «retirem o meu número», «retirar o meu contacto da vossa base de dados»
  new RegExp(`\\bretir(?:em|ar|e|a|am)\\s+(?:o\\s+|os\\s+)?(?:meu|meus)\\s+${CONTACT_NOUN}`),
  // «apaguem / eliminem / removam o meu número / os meus dados»
  new RegExp(`\\b(?:apag|elimin|remov)\\w*\\s+(?:o\\s+|os\\s+)?(?:meu|meus)\\s+${CONTACT_NOUN}`),
  // «não quero receber mais mensagens», «não desejo receber comunicações»
  /\bnao\s+(?:quero|desejo|pretendo)\s+(?:voltar\s+a\s+)?(?:receber|ser\s+contactad[oa]|ser\s+contatad[oa])\s+(?:mais\s+)?(?:mensagens|contactos|contatos|publicidade|comunicacoes|promocoes|nada)\b/,
  /\bnao\s+(?:quero|desejo|pretendo)\s+(?:voltar\s+a\s+)?ser\s+(?:contactad[oa]|contatad[oa])\b/,
  // «não me contactem», «não me voltem a contactar», «não me enviem mais mensagens»
  /\bnao\s+me\s+(?:voltem\s+a\s+)?(?:contactem|contatem|contactar|contatar|enviem|mandem|liguem)\b/,
  // «deixem de me contactar», «parem de me enviar mensagens»
  /\b(?:deixem|parem)\s+de\s+me\s+(?:contactar|contatar|enviar|mandar|ligar)\b/,
  // «não utilizem o meu número», «que não o utilizem para contactos comerciais»
  new RegExp(`\\bnao\\s+(?:o\\s+(?:utilizem|usem)\\b|(?:utilizem|usem)\\s+(?:o\\s+)?(?:meu\\s+)?${CONTACT_NOUN})`),
];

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

  if (OPTOUT_PHRASES.some((re) => re.test(t))) return "optout";
  return null;
}
