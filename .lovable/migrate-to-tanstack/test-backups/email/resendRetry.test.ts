import { describe, expect, it, vi } from "vitest";
import { fetchWithRateLimitRetry, retryDelayMs } from "../../../supabase/functions/_shared/resendRetry";

const limited = (retryAfter?: string) => new Response("{}", { status: 429, headers: retryAfter ? { "retry-after": retryAfter } : {} });
const ok = () => new Response("{\"id\":\"1\"}", { status: 200 });
const noWait = { sleep: async () => {}, random: () => 0 };

describe("Resend rate-limit retry", () => {
  it("retries a rate-limited send until the provider accepts it", async () => {
    const doFetch = vi.fn().mockResolvedValueOnce(limited("1")).mockResolvedValueOnce(limited()).mockResolvedValueOnce(ok());
    const res = await fetchWithRateLimitRetry(doFetch, { waitedMs: 0 }, noWait);
    expect(res.status).toBe(200);
    expect(doFetch).toHaveBeenCalledTimes(3);
  });

  it("waits the time the provider asks for", () => {
    expect(retryDelayMs("2", 0, () => 0)).toBe(2000);
    expect(retryDelayMs(null, 1, () => 0)).toBe(1200);
  });

  it("never repeats an accepted or otherwise failed send", async () => {
    for (const status of [200, 400, 401, 500]) {
      const doFetch = vi.fn().mockResolvedValue(new Response("{}", { status }));
      await fetchWithRateLimitRetry(doFetch, { waitedMs: 0 }, noWait);
      expect(doFetch).toHaveBeenCalledTimes(1);
    }
  });

  it("stops retrying after 4 retries or when the wait budget is used up", async () => {
    const always = vi.fn().mockImplementation(async () => limited("1"));
    const res = await fetchWithRateLimitRetry(always, { waitedMs: 0 }, noWait);
    expect(res.status).toBe(429);
    expect(always).toHaveBeenCalledTimes(5);

    const spent = vi.fn().mockImplementation(async () => limited("1"));
    await fetchWithRateLimitRetry(spent, { waitedMs: 89_500 }, noWait);
    expect(spent).toHaveBeenCalledTimes(1);
  });
});
