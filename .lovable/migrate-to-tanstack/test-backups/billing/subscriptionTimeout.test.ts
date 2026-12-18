import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { z } from "zod";
import { subscriptionFetch, SUBSCRIPTION_IO_TIMEOUT_MS } from "../../../supabase/functions/check-subscription/deadline";

afterEach(() => vi.useRealTimers());
describe("subscription request deadline", () => {
  it("aborts a stalled service instead of waiting for the 150-second edge timeout", async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn((_url, init) => new Promise<Response>((_resolve, reject) => {
      init.signal.addEventListener("abort", () => reject(init.signal.reason));
    }));
    const request = subscriptionFetch(fetcher as typeof fetch)("https://example.test");
    const assertion = expect(request).rejects.toThrow("Subscription service timeout");
    await vi.advanceTimersByTimeAsync(SUBSCRIPTION_IO_TIMEOUT_MS);
    await assertion;
    expect(fetcher.mock.calls[0][1].signal.aborted).toBe(true);
  });
  it("shares the total budget across consecutive requests", async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn().mockResolvedValue(new Response("{}"));
    const bounded = subscriptionFetch(fetcher);
    await bounded("https://example.test");
    await vi.advanceTimersByTimeAsync(15_000);
    await expect(bounded("https://example.test")).rejects.toThrow("deadline exceeded");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("propagates caller cancellation", async () => {
    const controller = new AbortController();
    controller.abort();
    const fetcher = vi.fn(async (_url, init) => {
      expect(init.signal.aborted).toBe(true);
      throw new Error("aborted");
    });
    await expect(subscriptionFetch(fetcher as typeof fetch)("https://example.test", {signal: controller.signal})).rejects.toThrow("aborted");
  });
});

const workspaceId = "1d208cbe-3285-45d0-8d9e-7d2bd6e9b2d6";
function handlerFixture({subscription = null as any, member = true, authError = null as any} = {}) {
  const reads: string[] = [];
  const updates: string[] = [];
  const client = {
    auth: { getUser: vi.fn(async () => ({data: {user: {id: "user", email: "test@example.test"}}, error: authError})), admin: {} },
    rpc: vi.fn(async () => ({data: false})),
    from: (table: string) => {
      reads.push(table);
      const query: any = {
        select: () => query,
        eq: () => query,
        update: () => {updates.push(table); return query;},
        maybeSingle: async () => ({data: table === "workspace_subscriptions" ? subscription : table === "workspace_members" && member ? {id: "member"} : null, error: null}),
      };
      return query;
    },
  };
  let handler: (req: Request) => Promise<Response>;
  const retrieve = vi.fn().mockRejectedValue(new Error("Stripe timeout"));
  class MockStripe {
    static createFetchHttpClient = vi.fn();
    subscriptions = { retrieve };
    constructor(_key: string, options: any) {
      expect(options.maxNetworkRetries).toBe(0);
      expect(options.timeout).toBe(4_000);
    }
  }
  const source = readFileSync("supabase/functions/check-subscription/index.ts", "utf8").replace(/^import .*;\n/gm, "");
  const compiled = ts.transpileModule(source, {compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None}}).outputText;
  new Function("Stripe", "createClient", "corsHeaders", "z", "subscriptionFetch", "SUBSCRIPTION_IO_TIMEOUT_MS", "Deno", compiled)(
    MockStripe, () => client, {}, z, subscriptionFetch, SUBSCRIPTION_IO_TIMEOUT_MS,
    {env: {get: () => "test"}, serve: (fn: typeof handler) => {handler = fn;}},
  );
  const call = async (body: unknown = {workspaceId}) => {
    const response = await handler!(new Request("https://example.test", {method: "POST", headers: {Authorization: "Bearer test"}, body: JSON.stringify(body)}));
    return {status: response.status, body: await response.json()};
  };
  return {call, retrieve, reads, updates};
}
describe("subscription fallback and access", () => {
  it("keeps a current paid plan when Stripe is unavailable", async () => {
    const f = handlerFixture({subscription: {id: "s", plan: "pro", status: "active", stripe_subscription_id: "sub_test", current_period_end: null}});
    const {body} = await f.call();
    expect(body).toMatchObject({subscribed: true, plan: "scale", fallback: true});
    expect(f.retrieve).toHaveBeenCalledTimes(1);
    expect(f.updates).toEqual([]);
  });
  it("does not revive expired billing periods during an outage", async () => {
    const f = handlerFixture({subscription: {id: "s", plan: "pro", status: "active", stripe_subscription_id: "sub_test", current_period_end: "2020-01-01T00:00:00Z"}});
    expect((await f.call()).body).toMatchObject({subscribed: false, plan: "starter", fallback: true});
  });
  it("denies a non-member before reading billing data or calling Stripe", async () => {
    const f = handlerFixture({member: false});
    expect((await f.call()).body).toMatchObject({forbidden: true, subscribed: false});
    expect(f.reads).toEqual(["workspace_members"]);
    expect(f.retrieve).not.toHaveBeenCalled();
  });
  it("marks failed authentication as unverified, not a plan downgrade", async () => {
    const f = handlerFixture({authError: new Error("Gateway Timeout")});
    expect((await f.call()).body).toMatchObject({internal_error: true});
    expect(f.reads).toEqual([]);
  });
  it("rejects invalid workspace IDs before accessing billing", async () => {
    const f = handlerFixture();
    expect((await f.call({workspaceId: "invalid"})).status).toBe(400);
    expect(f.reads).toEqual([]);
  });
});
