import { describe, expect, it } from "vitest";
import { fetchRecentLeads, reconcileEnsi, recordPageHealth } from "../../../supabase/functions/_shared/metaLeadAds/reconcile";

const PHARLISS = "0662fc16-6286-4156-a908-08c7dfec0fb7";
const CONFIG = { appId: "2582678412103949", appSecret: "segredo" };

function fakeAdmin() {
  const health = new Map<string, any>();
  const notifications: any[] = [];
  const client: any = {
    from(table: string) {
      const filters: [string, unknown][] = [];
      const builder: any = {
        select: () => builder,
        eq: (column: string, value: unknown) => { filters.push([column, value]); return builder; },
        maybeSingle: async () => ({ data: table === "meta_lead_page_health" ? health.get(String(filters.find(([c]) => c === "page_id")?.[1])) ?? null : null, error: null }),
        upsert: async (row: any) => { health.set(row.page_id, { ...(health.get(row.page_id) ?? {}), ...row }); return { error: null }; },
        insert: async (row: any) => { notifications.push(row); return { error: null }; },
      };
      return builder;
    },
  };
  return { client, health, notifications };
}

const graph = (handler: (url: URL) => { status?: number; body: unknown }) =>
  (async (input: URL | string) => {
    const { status = 200, body } = handler(new URL(String(input)));
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;

describe("vigilância dos leads da Meta", () => {
  it("pede só leads recentes e segue a paginação", async () => {
    const seen: URL[] = [];
    const fetchImpl = graph((url) => {
      seen.push(url);
      return url.searchParams.get("after")
        ? { body: { data: [{ id: "3" }] } }
        : { body: { data: [{ id: "1" }, { id: "2" }], paging: { next: "https://x", cursors: { after: "abc" } } } };
    });
    const result = await fetchRecentLeads(CONFIG, "token", "29967420322844561", 1795900000, fetchImpl);
    expect(result).toEqual({ ok: true, items: [
      { form_id: "29967420322844561", id: "1" }, { form_id: "29967420322844561", id: "2" }, { form_id: "29967420322844561", id: "3" },
    ] });
    expect(seen[0].pathname).toBe("/v26.0/29967420322844561/leads");
    expect(JSON.parse(seen[0].searchParams.get("filtering")!)).toEqual([{ field: "time_created", operator: "GREATER_THAN", value: 1795900000 }]);
    expect(seen[1].searchParams.get("after")).toBe("abc");
  });

  it("ENSI sem acesso: avisa a Pharliss uma vez, não repete antes de 12 h e avisa quando volta com leads recuperados", async () => {
    const { client, health, notifications } = fakeAdmin();
    const denied = graph(() => ({ status: 400, body: { error: { code: 200 } } }));
    const ingested: string[] = [];
    const ensi = (token: string | null) => ({
      pageId: "113692350807474", pageName: "ENSI", formId: "29967420322844561", workspaceId: PHARLISS, token, config: CONFIG,
      ingest: async (item: Record<string, unknown>) => { ingested.push(String(item.id)); return item.id === "9" ? "duplicate" as const : "accepted" as const; },
    });
    const t0 = new Date("2026-11-29T08:00:00Z");

    const first = await reconcileEnsi(client, ensi("token"), { sinceUnix: 0, fetchImpl: denied, now: t0 });
    expect(first.ok).toBe(false);
    expect(health.get("113692350807474")).toMatchObject({ status: "error", error_code: 200, workspace_id: PHARLISS, source: "ensi" });
    expect(notifications).toHaveLength(1);
    expect(notifications[0]).toMatchObject({ workspace_id: PHARLISS, type: "alert" });

    await reconcileEnsi(client, ensi("token"), { sinceUnix: 0, fetchImpl: denied, now: new Date("2026-11-29T09:00:00Z") });
    expect(notifications).toHaveLength(1);
    await reconcileEnsi(client, ensi("token"), { sinceUnix: 0, fetchImpl: denied, now: new Date("2026-11-29T20:30:00Z") });
    expect(notifications).toHaveLength(2);

    const back = graph(() => ({ body: { data: [{ id: "7" }, { id: "8" }, { id: "9" }] } }));
    const restored = await reconcileEnsi(client, ensi("token"), { sinceUnix: 0, fetchImpl: back, now: new Date("2026-11-29T21:00:00Z") });
    expect(restored).toMatchObject({ ok: true, counts: { recovered: 2, duplicates: 1 } });
    expect(ingested).toEqual(["7", "8", "9"]);
    expect(health.get("113692350807474")).toMatchObject({ status: "ok", alerted_at: null, failing_since: null, recovered_total: 2 });
    expect(notifications.slice(2).map((item) => item.type)).toEqual(["alert", "lead"]);
    expect(notifications[3].title).toBe("2 leads recuperados da Meta");
  });

  it("falha temporária da Meta não marca a Página como sem acesso", async () => {
    const { client, health, notifications } = fakeAdmin();
    const flaky = graph(() => ({ status: 500, body: { error: { code: 2 } } }));
    const result = await reconcileEnsi(client, {
      pageId: "113692350807474", pageName: "ENSI", formId: "29967420322844561", workspaceId: PHARLISS, token: "t", config: CONFIG,
      ingest: async () => "accepted",
    }, { sinceUnix: 0, fetchImpl: flaky });
    expect(result.ok).toBe(true);
    expect(health.size).toBe(0);
    expect(notifications).toHaveLength(0);
  });

  it("Página a funcionar e sem leads em falta: só regista, sem avisos", async () => {
    const { client, health, notifications } = fakeAdmin();
    await recordPageHealth(client, { pageId: "1099529166585791", workspaceId: PHARLISS, source: "generic", pageName: "Mymia", ok: true, errorCode: null, recovered: 0 });
    expect(health.get("1099529166585791")).toMatchObject({ status: "ok" });
    expect(notifications).toHaveLength(0);
  });
});
