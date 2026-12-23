// Repetição de pedidos ao Resend quando o fornecedor responde 429 (demasiados pedidos).
// Um 429 significa que o email NÃO foi aceite, por isso repetir não duplica envios.

export const RESEND_MAX_RETRIES = 4;
/** Tempo máximo de espera acumulado por execução, para nunca esgotar o tempo da função. */
export const RESEND_WAIT_BUDGET_MS = 90_000;

export interface RetryState { waitedMs: number }

/** Espera indicada pelo fornecedor (`retry-after`, em segundos) ou recuo exponencial com variação. */
export function retryDelayMs(retryAfter: string | null, attempt: number, random = Math.random): number {
  const seconds = retryAfter ? Number(retryAfter) : NaN;
  const base = Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : 600 * 2 ** attempt;
  return Math.min(Math.round(base + random() * 300), 10_000);
}

/**
 * Executa `doFetch` e repete enquanto a resposta for 429, até `RESEND_MAX_RETRIES` vezes e
 * dentro do orçamento de espera de `state`. Esgotado o orçamento, devolve o 429 tal como veio.
 */
export async function fetchWithRateLimitRetry(
  doFetch: () => Promise<Response>,
  state: RetryState,
  opts: { sleep?: (ms: number) => Promise<void>; random?: () => number; budgetMs?: number } = {},
): Promise<Response> {
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const budget = opts.budgetMs ?? RESEND_WAIT_BUDGET_MS;
  let res = await doFetch();
  for (let attempt = 0; res.status === 429 && attempt < RESEND_MAX_RETRIES; attempt++) {
    const delay = retryDelayMs(res.headers.get("retry-after"), attempt, opts.random);
    if (state.waitedMs + delay > budget) break;
    await res.body?.cancel().catch(() => {});
    state.waitedMs += delay;
    await sleep(delay);
    res = await doFetch();
  }
  return res;
}
