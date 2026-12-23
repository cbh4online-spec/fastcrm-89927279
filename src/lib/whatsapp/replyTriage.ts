import { detectOptoutIntent } from "../../../supabase/functions/_shared/whatsappOptoutIntent";

/**
 * Triagem da última mensagem de uma pessoa numa conversa WhatsApp, para a página «Para validar».
 * Regras simples e determinísticas (sem IA): servem para ordenar e orientar quem valida, nunca para
 * decidir sozinhas. Uma oposição só fica registada quando a pessoa a regista.
 */
export type ReplyKind =
  | "optout"
  | "wants_time"
  | "positive"
  | "question"
  | "not_interested"
  | "auto_reply"
  | "other";

export const REPLY_KIND_LABEL: Record<ReplyKind, string> = {
  optout: "Pediu para não ser contactado",
  wants_time: "Pede outra hora",
  positive: "Quer avançar",
  question: "Fez uma pergunta",
  not_interested: "Sem interesse",
  auto_reply: "Resposta automática",
  other: "Por classificar",
};

/** Ordem na lista: primeiro quem quer avançar ou marcar; respostas automáticas no fim. */
export const REPLY_KIND_ORDER: ReplyKind[] = [
  "wants_time",
  "positive",
  "question",
  "optout",
  "not_interested",
  "other",
  "auto_reply",
];

const norm = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

const AUTO_REPLY =
  /(bem[- ‑]?vind|obrigad[oa] pelo (seu |teu )?contac?to|responderemos|assim que (possivel|estiver)|neste momento nao (consigo|posso|podemos) (responder|atender)|mensagem automatica|horario de (atendimento|funcionamento)|em breve responderei)/;
const NOT_INTERESTED =
  /(nao (estou|tenho|temos|estamos) interess|sem interesse|nao (quero|preciso|pretendo|necessito)|ja tenho|nao,? obrigad|talvez (no futuro|mais tarde|daqui a)|nao e o momento|para ja nao)/;
const WANTS_TIME =
  /(nao (da|posso|consigo|tenho disponibilidade)|outro dia|outra hora|outra data|depois das|antes das|a partir das|so (posso|consigo)|prefiro|de manha|a tarde|a noite|\b\d{1,2} ?h(\d{2})?\b|\b(segunda|terca|quarta|quinta|sexta|sabado)\b)/;
const POSITIVE =
  /(\bsim\b|^(ok|okay|combinado|confirmo|confirmado|pode ser|perfeito|fica bem|esta bem|otimo|claro|pode|podes)\b|pode(s)? enviar|quero (ver|saber|experimentar|marcar)|tenho interesse|estou interessad|gostava de|gostaria de)/;

export function classifyReply(text: string | null | undefined): ReplyKind {
  const raw = (text ?? "").trim();
  if (!raw) return "other";
  if (detectOptoutIntent(raw) === "optout") return "optout";
  // As saudações («boa tarde», «boa noite») não são pedidos de hora.
  const t = norm(raw)
    .replace(/\b(bom dia|boa tarde|boa noite)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (AUTO_REPLY.test(t)) return "auto_reply";
  if (NOT_INTERESTED.test(t)) return "not_interested";
  if (WANTS_TIME.test(t)) return "wants_time";
  if (POSITIVE.test(t)) return "positive";
  if (raw.includes("?")) return "question";
  return "other";
}

/** «há 12 min», «há 3 h» ou «há 2 dias». */
export function waitingLabel(
  lastMessageAt: string | null,
  now: Date = new Date(),
): string {
  if (!lastMessageAt) return "";
  const minutes = Math.max(
    0,
    Math.floor((now.getTime() - new Date(lastMessageAt).getTime()) / 60_000),
  );
  if (Number.isNaN(minutes)) return "";
  if (minutes < 60) return `há ${minutes} min`;
  if (minutes < 48 * 60) return `há ${Math.floor(minutes / 60)} h`;
  return `há ${Math.floor(minutes / (24 * 60))} dias`;
}

/** «segunda-feira, 14 de dezembro, às 10h45», sempre em hora de Lisboa. */
export function demoSlotLabel(startIso: string): string {
  const at = new Date(startIso);
  if (Number.isNaN(at.getTime())) return "";
  const day = new Intl.DateTimeFormat("pt-PT", {
    timeZone: "Europe/Lisbon",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(at);
  const time = new Intl.DateTimeFormat("pt-PT", {
    timeZone: "Europe/Lisbon",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(at);
  return `${day}, às ${time.replace(":", "h")}`;
}

/** Texto de confirmação de uma demonstração marcada, para a pessoa rever antes de enviar. */
export function demoConfirmationText(
  name: string | null | undefined,
  startIso: string,
): string {
  const first = (name ?? "").trim().split(/\s+/)[0] ?? "";
  const greeting =
    first && /^\p{L}+$/u.test(first) ? `Olá ${first}, fica` : "Fica";
  return `${greeting} confirmada a nossa demonstração: ${demoSlotLabel(startIso)}, 30 minutos por videochamada. Se precisar de mudar a hora, responda a esta mensagem.`;
}
