/**
 * Regras puras da fila de WhatsApp pedida pelo conector (MCP).
 *
 * O conector nunca envia: guarda a mensagem em `whatsapp_scheduled_messages` com
 * `metadata.dispatch = "browser"` e `metadata.source = "mcp"`, e é o `ScheduledWhatsAppDispatcher`
 * que a envia na sessão do próprio utilizador, pelo mesmo caminho de um envio feito à mão.
 * Aqui decide-se apenas a hora de cada mensagem: dentro do horário, com intervalo entre envios e
 * com um máximo por dia, para o número não ser tratado como spam.
 *
 * Sem dependências externas (usa Intl), porque este módulo também corre na função `mcp`.
 */
export const QUEUE_TZ = "Europe/Lisbon";
export const QUEUE_FIRST_HOUR = 8;
export const QUEUE_LAST_HOUR = 22;
export const QUEUE_DEFAULT_GAP_SECONDS = 120;
export const QUEUE_DEFAULT_DAILY_LIMIT = 30;
export const QUEUE_MAX_AHEAD_DAYS = 60;
export const QUEUE_MESSAGE_MAX_LENGTH = 1000;
export const QUEUE_SOURCE = "mcp";
export const QUEUE_DISPATCH = "browser";

const DAY_MS = 24 * 60 * 60_000;

const lisbonFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: QUEUE_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

interface LisbonParts {
  ymd: string;
  minutes: number;
  /** Relógio de Lisboa lido como se fosse UTC (para calcular o desvio). */
  wallMs: number;
}

function lisbonParts(at: Date): LisbonParts {
  const p: Record<string, number> = {};
  for (const part of lisbonFormat.formatToParts(at)) {
    if (part.type !== "literal") p[part.type] = Number(part.value);
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    ymd: `${p["year"]}-${pad(p["month"]!)}-${pad(p["day"]!)}`,
    minutes: p["hour"]! * 60 + p["minute"]!,
    wallMs: Date.UTC(p["year"]!, p["month"]! - 1, p["day"], p["hour"], p["minute"], p["second"]),
  };
}

/** Dia de calendário de Lisboa (aaaa-mm-dd). */
export function queueLisbonDay(at: Date): string {
  return lisbonParts(at).ymd;
}

/** Instante UTC de uma hora certa de Lisboa num dia de calendário de Lisboa. */
function lisbonHourToUtc(ymd: string, hour: number): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  const guess = Date.UTC(y!, m! - 1, d, hour, 0, 0);
  const offset = lisbonParts(new Date(guess)).wallMs - guess;
  return new Date(guess - offset);
}

function nextDay(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! + 1)).toISOString().slice(0, 10);
}

/** Puxa o instante para dentro do horário de envio (8h00–22h00 de Lisboa). */
export function clampToSendingHours(at: Date): Date {
  const { ymd, minutes } = lisbonParts(at);
  if (minutes < QUEUE_FIRST_HOUR * 60) return lisbonHourToUtc(ymd, QUEUE_FIRST_HOUR);
  if (minutes >= QUEUE_LAST_HOUR * 60) return lisbonHourToUtc(nextDay(ymd), QUEUE_FIRST_HOUR);
  return at;
}

export interface SlotInput {
  now: Date;
  /** Hora pedida (ISO). Sem valor, o mais cedo possível. */
  requestedAt?: string | null | undefined;
  /** Horas (ISO) das mensagens do conector já em fila ou enviadas pelo mesmo utilizador. */
  taken: string[];
  gapSeconds?: number | null | undefined;
  dailyLimit?: number | null | undefined;
}

export type SlotResult =
  | { ok: true; scheduledAt: string; delayed: boolean }
  | { ok: false; error: string };

/**
 * Primeira hora livre: nunca antes de agora nem da hora pedida, dentro do horário, a pelo menos
 * `gapSeconds` de qualquer outra mensagem da fila e sem passar o máximo diário.
 */
export function nextQueueSlot(input: SlotInput): SlotResult {
  const gapMs = Math.max(60, input.gapSeconds ?? QUEUE_DEFAULT_GAP_SECONDS) * 1000;
  const dailyLimit = Math.max(1, input.dailyLimit ?? QUEUE_DEFAULT_DAILY_LIMIT);
  const nowMs = input.now.getTime();

  let startMs = nowMs;
  if (input.requestedAt) {
    const requested = new Date(input.requestedAt).getTime();
    if (Number.isNaN(requested)) return { ok: false, error: "send_at inválido (use ISO 8601 com fuso horário)." };
    startMs = Math.max(nowMs, requested);
  }

  const taken = input.taken
    .map((iso) => new Date(iso).getTime())
    .filter((ms) => !Number.isNaN(ms))
    .sort((a, b) => a - b);
  const perDay = new Map<string, number>();
  for (const ms of taken) {
    const day = queueLisbonDay(new Date(ms));
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }

  let candidate = clampToSendingHours(new Date(startMs)).getTime();
  // Limite de voltas folgado: cada volta avança pelo menos um intervalo ou um dia.
  for (let i = 0; i < taken.length + QUEUE_MAX_AHEAD_DAYS + 5; i++) {
    const day = queueLisbonDay(new Date(candidate));
    if ((perDay.get(day) ?? 0) >= dailyLimit) {
      candidate = lisbonHourToUtc(nextDay(day), QUEUE_FIRST_HOUR).getTime();
      continue;
    }
    const clash = taken.find((ms) => Math.abs(ms - candidate) < gapMs);
    if (clash !== undefined) {
      candidate = clampToSendingHours(new Date(clash + gapMs)).getTime();
      continue;
    }
    if (candidate - nowMs > QUEUE_MAX_AHEAD_DAYS * DAY_MS) {
      return { ok: false, error: `Só é possível pôr em fila até ${QUEUE_MAX_AHEAD_DAYS} dias à frente.` };
    }
    return { ok: true, scheduledAt: new Date(candidate).toISOString(), delayed: candidate - startMs > 60_000 };
  }
  return { ok: false, error: "A fila de envio está cheia. Tente mais tarde." };
}

/** Texto pronto a enviar: sem variáveis por preencher nem marcadores de rascunho. */
export function validateQueueMessage(raw: string): { ok: true; text: string } | { ok: false; error: string } {
  const text = (raw ?? "").trim();
  if (!text) return { ok: false, error: "A mensagem está vazia." };
  if (text.length > QUEUE_MESSAGE_MAX_LENGTH) {
    return { ok: false, error: `A mensagem excede ${QUEUE_MESSAGE_MAX_LENGTH} caracteres.` };
  }
  if (/\{\{[^}]*\}\}/.test(text) || /\[(nome|primeiro[ _]nome|name)\]/i.test(text)) {
    return { ok: false, error: "A mensagem ainda tem campos por preencher (por exemplo {{nome}} ou [nome]). Escreva o texto final." };
  }
  return { ok: true, text };
}

/** Mesmo número, comparando os últimos nove algarismos. */
export function samePhoneTail(a: string, b: string): boolean {
  const tail = (v: string) => v.replace(/\D/g, "").slice(-9);
  return tail(a).length >= 6 && tail(a) === tail(b);
}

/** Minutos de espera de uma conversa cuja última mensagem é da pessoa. */
export function waitingMinutes(lastMessageAt: string | null, now: Date): number | null {
  if (!lastMessageAt) return null;
  const at = new Date(lastMessageAt).getTime();
  if (Number.isNaN(at)) return null;
  return Math.max(0, Math.floor((now.getTime() - at) / 60_000));
}
