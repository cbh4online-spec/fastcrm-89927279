import { z } from "zod";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

/**
 * Controlo de envios por número (política e registo no servidor, ver AGENTS.md desta pasta).
 * Aqui ficam só a leitura validada das respostas do servidor e os textos; nenhum limite é
 * calculado no navegador.
 */

/** `true`: todos os envios pela Z-API reservam no servidor (`_shared/whatsappSendControl.ts`) antes de sair. */
export const SEND_CONTROL_ENFORCED = true;

const TZ = "Europe/Lisbon";
export const NEW_LIMIT_RISK_ABOVE = 20;
export const LIMIT_RANGES = {
  new_daily_limit: { min: 0, max: 200 },
  new_min_gap_minutes: { min: 1, max: 60 },
  cold_gap_days: { min: 0, max: 90 },
  followup_daily_limit: { min: 0, max: 500 },
} as const;

const statusFields = {
  shared_number: z.boolean(),
  new_daily_limit: z.number().int(),
  new_min_gap_seconds: z.number().int(),
  cold_gap_days: z.number().int(),
  followup_daily_limit: z.number().int(),
  new_used_today: z.number().int(),
  new_used_today_workspace: z.number().int(),
  followup_used_today: z.number().int(),
  followup_used_today_workspace: z.number().int(),
  next_new_at: z.string().nullable(),
  paused: z.boolean(),
  paused_until: z.string().nullable(),
  paused_indefinitely: z.boolean(),
  pause_blocks_replies: z.boolean(),
  pause_reason: z.string().nullable(),
  can_manage: z.boolean(),
  // Subida gradual depois de uma restrição (migração 0297). `new_effective_limit` é o limite em vigor.
  new_effective_limit: z.number().int().optional(),
  ramp_limit: z.number().int().nullable().optional(),
  ramp_next_raise_at: z.string().nullable().optional(),
  pause_source: z.enum(["manual", "restriction", "auto_provider", "auto_no_delivery", "auto_optouts"]).nullable().optional(),
};
const notApplicable = z.object({ state: z.literal("not_applicable") });
const statusSchema = z.union([notApplicable, z.object({ state: z.literal("ok"), ...statusFields })]);
const healthSchema = z.union([
  notApplicable,
  z.object({
    state: z.literal("ok"),
    ...statusFields,
    started_7d: z.number().int(),
    replied_7d: z.number().int(),
    optouts_7d: z.number().int(),
    waiting_due: z.number().int(),
    waiting_total: z.number().int(),
  }),
]);
const previewSchema = z.object({
  state: z.enum(["allowed", "paused", "daily_limit", "wait", "recent_contact", "opted_out", "invalid_target", "not_applicable"]),
  kind: z.enum(["new", "continuation", "followup", "reply", "group"]).optional(),
  used: z.number().int().optional(),
  limit: z.number().int().optional(),
  retry_at: z.string().nullable().optional(),
  reason: z.string().nullable().optional(),
});

export type SendStatus = z.infer<typeof statusSchema>;
export type SendStatusOk = Extract<SendStatus, { state: "ok" }>;
export type SendHealth = z.infer<typeof healthSchema>;
export type SendHealthOk = Extract<SendHealth, { state: "ok" }>;
export type SendPreview = z.infer<typeof previewSchema>;

/** Uma resposta que não tem a forma esperada é um erro de leitura, nunca um zero. */
export const parseSendStatus = (raw: unknown): SendStatus => statusSchema.parse(raw);
export const parseSendHealth = (raw: unknown): SendHealth => healthSchema.parse(raw);
export const parseSendPreview = (raw: unknown): SendPreview => previewSchema.parse(raw);

export type PauseDuration = "24h" | "3d" | "7d" | "manual";
export const PAUSE_DURATIONS: { value: PauseDuration; label: string }[] = [
  { value: "24h", label: "24 horas" },
  { value: "3d", label: "3 dias" },
  { value: "7d", label: "7 dias" },
  { value: "manual", label: "Até eu retomar" },
];

/** Fim da pausa para enviar ao servidor: instante ISO, ou «infinity» para «até eu retomar». */
export function pauseUntil(duration: PauseDuration, now: Date = new Date()): string {
  const hours = duration === "24h" ? 24 : duration === "3d" ? 72 : duration === "7d" ? 168 : null;
  return hours === null ? "infinity" : new Date(now.getTime() + hours * 3_600_000).toISOString();
}

export const formatLisbon = (iso: string): string => formatInTimeZone(new Date(iso), TZ, "dd/MM/yyyy, HH'h'mm");

/** Texto da faixa de pausa. `null` quando não há pausa. */
export function pauseSummary(status: Pick<SendStatusOk, "paused" | "paused_until" | "paused_indefinitely" | "pause_blocks_replies" | "pause_reason">): { title: string; detail: string } | null {
  if (!status.paused) return null;
  const end = status.paused_indefinitely || !status.paused_until ? "até serem retomados" : `até ${formatLisbon(status.paused_until)}`;
  const scope = status.pause_blocks_replies
    ? "Nenhuma mensagem sai, nem respostas."
    : "Conversas novas e seguimentos não saem. Respostas a quem escreveu nas últimas 24 horas continuam a sair.";
  return {
    title: `Envios de WhatsApp em pausa ${end}`,
    detail: `${status.pause_reason ? `Motivo: ${status.pause_reason}. ` : "Motivo não indicado. "}${scope}`,
  };
}

/** Taxa de resposta em percentagem inteira, ou `null` sem conversas iniciadas (não é 0%). */
export function responseRate(started: number, replied: number): number | null {
  return started > 0 ? Math.round((replied / started) * 100) : null;
}

/** Limite de conversas novas em vigor hoje (o menor entre o limite definido e a subida gradual). */
export const effectiveNewLimit = (s: Pick<SendStatusOk, "new_daily_limit" | "new_effective_limit">): number => s.new_effective_limit ?? s.new_daily_limit;

export const RAMP_STEP = 5;
export const RAMP_MIN_RESPONSE_RATE = 20;
export interface RampInfo { limit: number; nextLimit: number; canRaise: boolean; text: string }
/**
 * Subida gradual depois de uma restrição: o que mostrar e se o botão de subir fica disponível.
 * O servidor volta a validar tudo (`whatsapp_send_ramp_raise`). `null` sem subida em curso.
 */
export function rampInfo(h: Pick<SendHealthOk, "ramp_limit" | "ramp_next_raise_at" | "new_daily_limit" | "started_7d" | "replied_7d" | "paused">, now: Date = new Date()): RampInfo | null {
  if (typeof h.ramp_limit !== "number" || h.ramp_limit >= h.new_daily_limit) return null;
  const nextLimit = Math.min(h.ramp_limit + RAMP_STEP, h.new_daily_limit);
  const rate = responseRate(h.started_7d, h.replied_7d);
  const due = !h.ramp_next_raise_at || new Date(h.ramp_next_raise_at).getTime() <= now.getTime();
  const rateOk = rate !== null && h.started_7d > 0 && h.replied_7d / h.started_7d >= RAMP_MIN_RESPONSE_RATE / 100;
  const base = `Subida gradual depois de uma restrição: ${h.ramp_limit} conversas novas por dia (o limite definido é ${h.new_daily_limit}).`;
  let next: string;
  if (!due && h.ramp_next_raise_at) next = `Pode subir para ${nextLimit} a partir de ${formatLisbon(h.ramp_next_raise_at)}, se a taxa de resposta for de pelo menos ${RAMP_MIN_RESPONSE_RATE}%.`;
  else if (rate === null) next = `Para subir para ${nextLimit} é preciso uma taxa de resposta de pelo menos ${RAMP_MIN_RESPONSE_RATE}% nos últimos 7 dias, e ainda não há conversas iniciadas por nós nesse período.`;
  else if (!rateOk) next = `A taxa de resposta dos últimos 7 dias é de ${rate}%: o limite só sobe para ${nextLimit} com pelo menos ${RAMP_MIN_RESPONSE_RATE}%.`;
  else if (h.paused) next = `Retome os envios para poder subir para ${nextLimit}.`;
  else next = `Já pode subir para ${nextLimit}: a taxa de resposta dos últimos 7 dias é de ${rate}%.`;
  return { limit: h.ramp_limit, nextLimit, canRaise: due && rateOk && !h.paused, text: `${base} ${next}` };
}

export const isRiskyNewLimit = (limit: number): boolean => limit > NEW_LIMIT_RISK_ABOVE;

/** Only an indefinite restriction/automatic pause has already recorded the recovery requirement. */
export function restrictionAlreadyRecorded(h: Pick<SendStatusOk, "paused" | "paused_indefinitely" | "pause_source">): boolean {
  return h.paused && h.paused_indefinitely && typeof h.pause_source === "string"
    && (h.pause_source === "restriction" || h.pause_source.startsWith("auto_"));
}

export interface LimitsInput { newDailyLimit: number; newMinGapMinutes: number; coldGapDays: number; followupDailyLimit: number }
/** Valida os limites antes de os enviar (o servidor volta a validar). Devolve o erro ou `null`. */
export function validateLimits(input: LimitsInput): string | null {
  const checks: [number, { min: number; max: number }, string][] = [
    [input.newDailyLimit, LIMIT_RANGES.new_daily_limit, "Conversas novas por dia"],
    [input.newMinGapMinutes, LIMIT_RANGES.new_min_gap_minutes, "Intervalo entre conversas novas"],
    [input.coldGapDays, LIMIT_RANGES.cold_gap_days, "Dias entre mensagens à mesma pessoa"],
    [input.followupDailyLimit, LIMIT_RANGES.followup_daily_limit, "Seguimentos por dia"],
  ];
  for (const [value, range, label] of checks) {
    if (!Number.isInteger(value) || value < range.min || value > range.max) return `${label}: indique um número inteiro entre ${range.min} e ${range.max}.`;
  }
  return null;
}

const KIND_LABEL: Record<NonNullable<SendPreview["kind"]>, string> = {
  new: "Conversa nova", continuation: "Mesmo contacto", followup: "Seguimento", reply: "Resposta", group: "Grupo",
};

export type PreviewTone = "info" | "warning" | "blocked";
/** Linha do diálogo «Enviar WhatsApp». `null` quando não há nada a dizer. */
export function previewLine(p: SendPreview): { text: string; tone: PreviewTone } | null {
  const kind = p.kind ? KIND_LABEL[p.kind] : null;
  const count = kind && typeof p.used === "number" && typeof p.limit === "number" ? `${kind}: ${p.used} de ${p.limit} hoje` : kind;
  switch (p.state) {
    case "not_applicable":
    case "invalid_target":
      return null;
    case "opted_out":
      return { text: "Esta pessoa pediu para não ser contactada por WhatsApp.", tone: "blocked" };
    case "allowed":
      if (p.kind === "reply") return { text: "Resposta: a pessoa escreveu nas últimas 24 horas.", tone: "info" };
      if (p.kind === "continuation") return { text: "Mesmo contacto: não conta como conversa nova.", tone: "info" };
      return count ? { text: `${count}.`, tone: "info" } : null;
    case "daily_limit":
      return { text: `${count ?? "Limite"}. O limite de hoje foi atingido.`, tone: "warning" };
    case "wait":
      return { text: `${count ?? "Conversa nova"}. Ainda não passou o intervalo mínimo desde a última conversa nova${p.retry_at ? ` (livre às ${formatInTimeZone(new Date(p.retry_at), TZ, "HH'h'mm")})` : ""}.`, tone: "warning" };
    case "recent_contact":
      return { text: `Esta pessoa já recebeu uma mensagem há pouco tempo e ainda não respondeu${p.retry_at ? `. Próximo contacto a partir de ${formatLisbon(p.retry_at)}` : ""}.`, tone: "warning" };
    case "paused":
      return { text: `Envios em pausa${p.retry_at ? ` até ${formatLisbon(p.retry_at)}` : " até serem retomados"}.`, tone: "warning" };
  }
}

/**
 * Próxima hora livre para agendar, a partir da hora devolvida pelo servidor: arredondada aos
 * 5 minutos seguintes, nunca a menos de 5 minutos de agora, e dentro das 8h00–22h00 de Lisboa.
 */
export function nextFreeSlot(retryAtIso: string | null | undefined, now: Date = new Date()): { date: string; time: string } | null {
  if (!retryAtIso) return null;
  const retry = new Date(retryAtIso).getTime();
  if (Number.isNaN(retry)) return null;
  const step = 5 * 60_000;
  let at = new Date(Math.ceil(Math.max(retry, now.getTime() + step) / step) * step);
  const [h, m] = formatInTimeZone(at, TZ, "HH:mm").split(":").map(Number);
  const minutes = h! * 60 + m!;
  let ymd = formatInTimeZone(at, TZ, "yyyy-MM-dd");
  if (minutes < 8 * 60) at = fromZonedTime(`${ymd}T08:00:00`, TZ);
  else if (minutes > 22 * 60) {
    const [y, mo, d] = ymd.split("-").map(Number);
    ymd = new Date(Date.UTC(y!, mo! - 1, d! + 1)).toISOString().slice(0, 10);
    at = fromZonedTime(`${ymd}T08:00:00`, TZ);
  }
  return { date: formatInTimeZone(at, TZ, "yyyy-MM-dd"), time: formatInTimeZone(at, TZ, "HH:mm") };
}

/** Passos de recuperação depois de uma restrição (boas práticas da Z-API). */
export const RECOVERY_STEPS: string[] = [
  "Não abra conversas novas até a restrição terminar. Responda a quem já escreveu, à mão, no telemóvel.",
  "No telemóvel, toque em «Nova conversa» e escolha alguém com quem nunca falou: aparece aí o tempo que falta.",
  "Não troque de número para continuar os mesmos envios: o problema segue para o número novo.",
  "Quando a restrição terminar, use o número normalmente durante 3 a 5 dias antes de voltar a automatizar.",
  "Recomece com cerca de 10 conversas novas por dia e pelo menos 5 minutos entre elas, e suba devagar.",
  "Para prospeção em volume, use um número separado do atendimento ou a API oficial com modelos aprovados e consentimento.",
];
