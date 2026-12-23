import {
  NUMBER_WIDE_STATES, readSendRefusal, type SendRefusalBody,
} from "../../../supabase/functions/_shared/whatsappSendControl";

export { SEND_CONTROL_CODE, NUMBER_WIDE_STATES, readSendRefusal, sendRefusalMessage } from "../../../supabase/functions/_shared/whatsappSendControl";
export type { SendRefusalBody, SendControlState } from "../../../supabase/functions/_shared/whatsappSendControl";

/**
 * O servidor recusou o envio antes de falar com a Z-API (pausa, limite, intervalo, contacto recente
 * ou oposição): a mensagem não saiu, por isso um envio automático pode voltar à fila sem risco de duplicar.
 */
export class SendControlRefusedError extends Error {
  readonly refusal: SendRefusalBody;
  constructor(refusal: SendRefusalBody) {
    super(refusal.error);
    this.name = "SendControlRefusedError";
    this.refusal = refusal;
  }
  get state() { return this.refusal.control.state; }
  get retryAt() { return this.refusal.control.retryAt; }
  /** A recusa é do número inteiro (pausa, limite, intervalo): os envios seguintes teriam a mesma resposta. */
  get numberWide() { return NUMBER_WIDE_STATES.includes(this.refusal.control.state); }
}

/** Lança `SendControlRefusedError` quando a resposta de uma função de envio é uma recusa do controlo. */
export function throwIfSendRefused(data: unknown): void {
  const refusal = readSendRefusal(data);
  if (refusal) throw new SendControlRefusedError(refusal);
}

const DEFAULT_RETRY_MS = 15 * 60_000;
/** Quando voltar a tentar um envio automático recusado: a hora do servidor ou, sem ela, 15 minutos. */
export function refusalRetryAt(retryAt: string | null | undefined, now: Date = new Date()): string {
  const at = retryAt ? new Date(retryAt).getTime() : NaN;
  return new Date(Number.isNaN(at) || at <= now.getTime() ? now.getTime() + DEFAULT_RETRY_MS : at).toISOString();
}
