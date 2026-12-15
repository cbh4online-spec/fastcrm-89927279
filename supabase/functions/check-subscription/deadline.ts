// One request budget, shared by Auth, billing reads/writes and Stripe.
export const SUBSCRIPTION_REQUEST_BUDGET_MS = 15_000;
export const SUBSCRIPTION_IO_TIMEOUT_MS = 4_000;

export function subscriptionFetch(
  fetcher: typeof fetch = fetch,
  budgetMs = SUBSCRIPTION_REQUEST_BUDGET_MS,
  ioTimeoutMs = SUBSCRIPTION_IO_TIMEOUT_MS,
) {
  const deadline = Date.now() + budgetMs;
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error("Subscription verification deadline exceeded");
    const controller = new AbortController();
    const upstream = init?.signal ?? (input instanceof Request ? input.signal : undefined);
    const abort = () => controller.abort(upstream?.reason);
    if (upstream?.aborted) abort();
    else upstream?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(() => controller.abort(new Error("Subscription service timeout")), Math.min(remaining, ioTimeoutMs));
    try {
      return await fetcher(input, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
      upstream?.removeEventListener("abort", abort);
    }
  }) as typeof fetch;
}
