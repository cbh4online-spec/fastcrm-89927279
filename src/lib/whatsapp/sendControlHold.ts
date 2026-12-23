/**
 * Espera de uma mensagem da fila (agendadas e lembretes) que o controlo do número recusou antes de
 * sair: fica guardada em `metadata.send_control` e a linha volta a estar por reservar (sem
 * `browser_state`). Só se usa depois de uma recusa do servidor, nunca depois de uma tentativa na Z-API.
 */
export const CONTROL_HOLD_KEY = "send_control";

type Meta = Record<string, unknown>;

/** Metadados da linha libertada: sem reserva do navegador e com a hora a partir da qual volta a ser tentada. */
export function withControlHold(metadata: Meta | null | undefined, state: string, retryAtIso: string): Meta {
  const { browser_state: _state, browser_claimed_at: _claimed, ...rest } = metadata ?? {};
  return { ...rest, [CONTROL_HOLD_KEY]: { state, retry_at: retryAtIso } };
}

/** `true` enquanto a hora indicada pelo servidor não chegou. Um valor ilegível não segura a linha. */
export function controlHoldActive(hold: unknown, now: Date = new Date()): boolean {
  if (!hold || typeof hold !== "object") return false;
  const retry = (hold as Meta)["retry_at"];
  if (typeof retry !== "string") return false;
  const at = new Date(retry).getTime();
  return !Number.isNaN(at) && at > now.getTime();
}
