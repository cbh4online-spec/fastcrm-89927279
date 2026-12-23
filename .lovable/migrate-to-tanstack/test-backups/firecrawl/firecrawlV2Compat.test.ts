import { afterEach, describe, expect, it, vi } from "vitest";
import { firecrawlFetch, toLegacyShape, toV2Body } from "../../../supabase/functions/_shared/firecrawlV2Compat";

afterEach(() => vi.unstubAllGlobals());

describe("Firecrawl v2 compatibility", () => {
  it("returns v2 search results as the list old callers read", () => {
    const v2 = { success: true, data: { web: [{ url: "https://a.pt", title: "A", description: "d" }] } };
    expect(toLegacyShape("/search", v2)).toEqual({ success: true, data: [{ url: "https://a.pt", title: "A", description: "d" }] });
  });

  it("returns map links as plain URLs", () => {
    const v2 = { success: true, links: [{ url: "https://a.pt", title: "A" }, "https://b.pt", { title: "sem url" }] };
    expect(toLegacyShape("/map", v2)).toEqual({ success: true, links: ["https://a.pt", "https://b.pt"] });
  });

  it("leaves scrape responses untouched", () => {
    const v2 = { success: true, data: { markdown: "# x", metadata: { title: "t" } } };
    expect(toLegacyShape("/scrape", v2)).toEqual(v2);
  });

  it("renames the crawl depth key that v2 rejects", () => {
    expect(toV2Body("/crawl", { url: "https://a.pt", maxDepth: 2 })).toEqual({ url: "https://a.pt", maxDiscoveryDepth: 2 });
  });

  it("calls the v2 address and never the retired v1", async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(JSON.stringify({ success: true, data: { web: [{ url: "https://a.pt" }] } }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await firecrawlFetch("/search", { method: "POST", body: JSON.stringify({ query: "x", limit: 1 }) });
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.firecrawl.dev/v2/search");
    expect(await res.json()).toEqual({ success: true, data: [{ url: "https://a.pt" }] });
  });

  it("passes provider errors through with their status", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{\"error\":\"no credits\"}", { status: 402 })));
    const res = await firecrawlFetch("/scrape", { method: "POST", body: "{}" });
    expect(res.status).toBe(402);
  });
});
