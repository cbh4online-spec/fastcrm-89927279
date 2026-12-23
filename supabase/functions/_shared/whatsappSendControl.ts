// Controlo de envios por número (reserva em `whatsapp_send_reserve`, migrações 0292–0296).
// Todo o envio que chega à Z-API reserva aqui primeiro; sem reserva aceite, nada sai.
// Sem dependências de Deno: o mesmo ficheiro é usado pelo navegador (src/lib/whatsapp/sendControlRefusal.ts).

export const SEND_CONTROL_CODE = "SEND_CONTROL";

export type SendControlState =
  | "allowed" | "not_applicable" | "paused" | "daily_limit" | "wait"
  | "recent_contact" | "opted_out" | "invalid_target" | "unavailable";

export type SendControlKind = "new" | "continuation" | "followup" | "reply" | "group";

export interface SendDecision {
  state: SendControlState;
  kind?: SendControlKind | undefined;
  reservationId?: string | undefined;
  retryAt?: string | null | undefined;
  used?: number | undefined;
  limit?: number | undefined;
}

const STATES: readonly SendControlState[] = [
  "allowed", "not_applicable", "paused", "daily_limit", "wait", "recent_contact", "opted_out", "invalid_target",
];
const KINDS: readonly SendControlKind[] = ["new", "continuation", "followup", "reply", "group"];

/** Recusas do número inteiro: o envio seguinte teria a mesma resposta, por isso quem envia em série para. */
export const NUMBER_WIDE_STATES: readonly SendControlState[] = ["paused", "daily_limit", "wait", "unavailable"];

/**
 * Lê a resposta da reserva. Uma resposta que não tem a forma esperada é «unavailable»
 * (o envio é recusado), nunca «allowed».
 */
export function parseSendDecision(raw: unknown): SendDecision {
  if (!raw || typeof raw !== "object") return { state: "unavailable" };
  const r = raw as Record<string, unknown>;
  const state = STATES.find((s) => s === r["state"]);
  if (!state) return { state: "unavailable" };
  const reservationId = typeof r["reservation_id"] === "string" && r["reservation_id"] ? r["reservation_id"] : undefined;
  // «Permitido» sem reserva não conta: sem registo o limite deixava de ser respeitado.
  if (state === "allowed" && !reservationId) return { state: "unavailable" };
  return {
    state,
    kind: KINDS.find((k) => k === r["kind"]),
    reservationId,
    retryAt: typeof r["retry_at"] === "string" ? r["retry_at"] : null,
    used: typeof r["used"] === "number" ? r["used"] : undefined,
    limit: typeof r["limit"] === "number" ? r["limit"] : undefined,
  };
}

/** Só segue para a Z-API com reserva aceite, ou quando o workspace não tem número Z-API (outro fornecedor). */
export const sendMayProceed = (d: SendDecision): boolean => d.state === "allowed" || d.state === "not_applicable";

function lisbon(iso: string | null | undefined, withDate: boolean): string | null {
  if (!iso) return null;
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return null;
  const parts = new Intl.DateTimeFormat("pt-PT", {
    timeZone: "Europe/Lisbon", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const time = `${get("hour")}h${get("minute")}`;
  return withDate ? `${get("day")}/${get("month")}, ${time}` : time;
}

/** Mensagem para a pessoa que tentou enviar. Nunca inclui o número nem o texto da mensagem. */
export function sendRefusalMessage(d: SendDecision): string {
  const count = typeof d.used === "number" && typeof d.limit === "number" ? ` (${d.used} de ${d.limit})` : "";
  switch (d.state) {
    case "paused": {
      const until = lisbon(d.retryAt, true);
      return `Os envios de WhatsApp deste número estão em pausa${until ? ` até ${until}` : " até serem retomados"}. A mensagem não foi enviada.`;
    }
    case "daily_limit": {
      const what = d.kind === "new" ? "conversas novas" : "seguimentos";
      return `O limite de ${what} de hoje foi atingido${count}. A mensagem não foi enviada; pode agendá-la para amanhã.`;
    }
    case "wait": {
      const at = lisbon(d.retryAt, false);
      return `Ainda não passou o intervalo mínimo entre conversas novas${at ? `: pode enviar a partir das ${at}` : ""}. A mensagem não foi enviada.`;
    }
    case "recent_contact": {
      const at = lisbon(d.retryAt, true);
      return `Esta pessoa já recebeu uma mensagem há pouco tempo e ainda não respondeu${at ? `. Próximo contacto a partir de ${at}` : ""}. A mensagem não foi enviada.`;
    }
    case "opted_out":
      return "Este contacto pediu para não receber mensagens WhatsApp.";
    case "invalid_target":
      return "Número inválido para WhatsApp.";
    case "unavailable":
      return "Não foi possível confirmar os limites de envio deste número. A mensagem não foi enviada; tente de novo dentro de momentos.";
    default:
      return "A mensagem não foi enviada.";
  }
}

export interface SendRefusalBody {
  error: string;
  code: typeof SEND_CONTROL_CODE;
  control: { state: SendControlState; kind: SendControlKind | null; retryAt: string | null };
  fallback: false;
}

/** Corpo devolvido a quem pediu o envio. `fallback: false`: o WhatsApp Web não é alternativa a uma pausa. */
export function sendRefusalBody(d: SendDecision): SendRefusalBody {
  return {
    error: sendRefusalMessage(d),
    code: SEND_CONTROL_CODE,
    control: { state: d.state, kind: d.kind ?? null, retryAt: d.retryAt ?? null },
    fallback: false,
  };
}

/** Lê uma recusa a partir da resposta de uma função de envio (ou `null` se não for uma recusa do controlo). */
export function readSendRefusal(data: unknown): SendRefusalBody | null {
  if (!data || typeof data !== "object") return null;
  const r = data as Record<string, unknown>;
  if (r["code"] !== SEND_CONTROL_CODE) return null;
  const c = (r["control"] && typeof r["control"] === "object" ? r["control"] : {}) as Record<string, unknown>;
  const state = ([...STATES, "unavailable"] as SendControlState[]).find((s) => s === c["state"]) ?? "unavailable";
  return {
    error: typeof r["error"] === "string" && r["error"] ? r["error"] : sendRefusalMessage({ state }),
    code: SEND_CONTROL_CODE,
    control: { state, kind: KINDS.find((k) => k === c["kind"]) ?? null, retryAt: typeof c["retryAt"] === "string" ? c["retryAt"] : null },
    fallback: false,
  };
}

interface RpcClient {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message?: string } | null }>;
}

export interface ReserveInput { workspaceId: string; target: string; origin: string | null | undefined; isGroup?: boolean | undefined }

/** Origem do envio para o registo: etiqueta curta, sem dados pessoais. */
export function sendOrigin(raw: unknown, fallback: string): string {
  const s = typeof raw === "string" ? raw.trim().toLowerCase().replace(/[^a-z0-9_:-]/g, "_").slice(0, 60) : "";
  return s || fallback;
}

/** Reserva o envio. Falha de leitura ou de base de dados recusa o envio (nunca «permitido»). */
export async function reserveSend(admin: RpcClient, input: ReserveInput): Promise<SendDecision> {
  try {
    const { data, error } = await admin.rpc("whatsapp_send_reserve", {
      p_workspace_id: input.workspaceId, p_phone: input.target,
      p_origin: sendOrigin(input.origin, "unknown"), p_is_group: input.isGroup === true,
    });
    if (error) {
      console.error("[send-control] reserve failed", String(error.message ?? "").slice(0, 120));
      return { state: "unavailable" };
    }
    return parseSendDecision(data);
  } catch (err) {
    console.error("[send-control] reserve threw", err instanceof Error ? err.message.slice(0, 120) : "");
    return { state: "unavailable" };
  }
}

/**
 * Regista o resultado de uma reserva. «failed» só quando a Z-API recusou o pedido (a mensagem não saiu);
 * sem resposta da Z-API a reserva fica como está e continua a contar para os limites.
 */
export async function settleSend(admin: RpcClient, d: SendDecision, result: "sent" | "failed", errorCode?: string): Promise<void> {
  if (!d.reservationId) return;
  try {
    const { error } = await admin.rpc("whatsapp_send_settle", {
      p_reservation_id: d.reservationId, p_result: result, p_error_code: errorCode ? errorCode.slice(0, 120) : null,
    });
    if (error) console.error("[send-control] settle failed", String(error.message ?? "").slice(0, 120));
  } catch (err) {
    console.error("[send-control] settle threw", err instanceof Error ? err.message.slice(0, 120) : "");
  }
}

/**
 * Sinal de restrição ou bloqueio do número numa resposta de erro da Z-API. Devolve uma etiqueta curta
 * (sem texto da mensagem nem número) ou `null`. «Não ligado» e «número inválido» não são restrição.
 * Os padrões são deliberadamente estreitos: uma pausa automática por engano pára todos os envios.
 */
export function providerRestrictionSignal(status: number, body: unknown): string | null {
  const parts: string[] = [];
  if (typeof body === "string") parts.push(body);
  else if (body && typeof body === "object") {
    for (const key of ["error", "message", "details", "reason"]) {
      const v = (body as Record<string, unknown>)[key];
      if (typeof v === "string") parts.push(v);
    }
  }
  const text = parts.join(" ").toLowerCase();
  if (!text) return null;
  if (/\b(banned|ban)\b|banid[oa]/.test(text)) return `banned_http_${status}`;
  if (/restrict(ed|ion)?\b|restring|restri[cç][aã]o/.test(text)) return `restricted_http_${status}`;
  if (/(account|number|n[uú]mero|conta|whatsapp)\b.{0,40}\b(blocked|bloquead[oa]|suspended|suspens[oa])/.test(text)) return `blocked_http_${status}`;
  if (/\bspam\b/.test(text)) return `spam_http_${status}`;
  return null;
}

/**
 * Depois de uma recusa da Z-API: se a resposta indicar restrição, pausa conversas novas e seguimentos
 * do número e avisa os administradores (`whatsapp_send_report_restriction`). Nunca lança.
 */
export async function reportProviderRefusal(admin: RpcClient, workspaceId: string, status: number, body: unknown): Promise<boolean> {
  const signal = providerRestrictionSignal(status, body);
  if (!signal) return false;
  try {
    const { error } = await admin.rpc("whatsapp_send_report_restriction", { p_workspace_id: workspaceId, p_signal: signal });
    if (error) console.error("[send-control] auto pause failed", String(error.message ?? "").slice(0, 120));
    else console.warn(`[send-control] ws=${workspaceId} auto_pause signal=${signal}`);
    return !error;
  } catch (err) {
    console.error("[send-control] auto pause threw", err instanceof Error ? err.message.slice(0, 120) : "");
    return false;
  }
}
