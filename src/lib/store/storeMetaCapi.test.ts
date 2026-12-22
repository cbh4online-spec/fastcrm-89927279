import { describe, expect, it, vi } from "vitest";
import {
  buildBrowserEvent,
  normalizeMetaPhone,
  parseCheckoutMetaSignals,
  sendStorePurchaseToMeta,
  sha256Hex,
} from "../../../supabase/functions/_shared/storeMetaCapi";

const WS = "1d208cbe-3285-45d0-8d9e-7d2bd6e9b2d6";
const order = {
  id: "o1",
  total: 205.9,
  currency: "eur",
  paid_at: "2026-12-22T10:00:00Z",
  customer_email: " Ana@Exemplo.pt ",
  customer_phone: "+351 912 345 678",
  items: [{ product_id: "p1", quantity: 2, unit_price: 100, sku: "HUB-PRETO" }],
};
const signals = {
  fbp: "fb.1.1700000000000.123",
  fbc: null,
  user_agent: "UA",
  source_url: "https://vigiatotal.com/store/ajax/checkout",
};

/** Base de dados mínima: devolve as linhas por tabela e regista as escritas. */
function db({
  pixel = "840827740778371",
  token = "t".repeat(30),
  claims = [[signals], []] as unknown[][],
} = {}) {
  const updates: unknown[] = [];
  const from = (table: string) => {
    let updating = false;
    const q: Record<string, unknown> = {
      select: () => q,
      eq: () => q,
      in: () => q,
      is: () => q,
      update: (v: unknown) => {
        updating = true;
        updates.push(v);
        return q;
      },
      maybeSingle: async () => ({
        data:
          table === "store_settings"
            ? { facebook_pixel_id: pixel }
            : token
              ? { capi_token: token }
              : null,
      }),
      then: (ok: (r: unknown) => unknown) =>
        ok({
          data: updating
            ? (claims.shift() ?? [])
            : [{ id: "p1", sku: "AJ-HUB2" }],
          error: null,
        }),
    };
    return q;
  };
  return { from, updates };
}

describe("API de conversões da loja", () => {
  it("envia a compra paga uma só vez, com o SKU do produto e os contactos cifrados", async () => {
    const fetcher = vi.fn(async () => new Response("{}"));
    const supabase = db();
    expect(
      await sendStorePurchaseToMeta(supabase, WS, order, fetcher as never),
    ).toBe("sent");
    expect(
      await sendStorePurchaseToMeta(supabase, WS, order, fetcher as never),
    ).toBe("skipped");
    expect(fetcher).toHaveBeenCalledTimes(1);

    const [url, init] = fetcher.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toContain("/840827740778371/events");
    expect(url).not.toContain("ttt");
    const body = String(init.body);
    expect(body).not.toMatch(/ana@exemplo|912345678/i);
    const event = JSON.parse(body).data[0];
    expect(event).toMatchObject({
      event_name: "Purchase",
      event_id: "purchase_o1",
      action_source: "website",
    });
    expect(event.custom_data).toMatchObject({
      value: 205.9,
      currency: "EUR",
      content_ids: ["AJ-HUB2"],
      num_items: 2,
    });
    expect(event.user_data.em).toEqual([await sha256Hex("ana@exemplo.pt")]);
    expect(event.user_data.ph).toEqual([await sha256Hex("351912345678")]);
  });

  it("sem consentimento guardado, sem token ou sem pixel não envia", async () => {
    const fetcher = vi.fn();
    expect(
      await sendStorePurchaseToMeta(db({ claims: [[]] }), WS, order, fetcher),
    ).toBe("skipped");
    expect(
      await sendStorePurchaseToMeta(db({ token: "" }), WS, order, fetcher),
    ).toBe("skipped");
    expect(
      await sendStorePurchaseToMeta(db({ pixel: "" }), WS, order, fetcher),
    ).toBe("skipped");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("uma falha da Meta ou da base de dados nunca chega à encomenda", async () => {
    const refused = vi.fn(
      async () =>
        new Response('{"error":{"message":"Invalid token"}}', { status: 400 }),
    );
    const supabase = db();
    expect(
      await sendStorePurchaseToMeta(supabase, WS, order, refused as never),
    ).toBe("failed");
    expect(supabase.updates).toContainEqual({ error: "Invalid token" });
    const broken = {
      from: () => {
        throw new Error("sem tabela");
      },
    };
    expect(await sendStorePurchaseToMeta(broken, WS, order)).toBe("failed");
  });

  it("o checkout só guarda sinais com consentimento e descarta o que não tem o formato esperado", () => {
    expect(parseCheckoutMetaSignals({ fbp: signals.fbp }, "UA")).toBeNull();
    expect(
      parseCheckoutMetaSignals(
        {
          marketingConsent: true,
          fbp: "<x>",
          sourceUrl: "https://a.pt/c?email=x",
        },
        "UA",
      ),
    ).toEqual({
      fbp: null,
      fbc: null,
      user_agent: "UA",
      source_url: "https://a.pt/c",
    });
  });

  it("recusa do browser compras, eventos sem consentimento e eventos desconhecidos", () => {
    const ok = {
      workspace_id: WS,
      marketing_consent: true,
      event_name: "AddToCart",
      event_id: "abcdefgh1",
      custom_data: { value: 10, content_ids: ["A"] },
    };
    const request = { userAgent: "UA", ip: "1.2.3.4" };
    expect(buildBrowserEvent(ok, request)?.event).toMatchObject({
      event_id: "abcdefgh1",
      custom_data: { content_ids: ["A"] },
    });
    for (const bad of [
      { event_name: "Purchase" },
      { marketing_consent: false },
      { workspace_id: "x" },
      { event_name: "Outro" },
    ]) {
      expect(buildBrowserEvent({ ...ok, ...bad }, request)).toBeNull();
    }
    expect(buildBrowserEvent(null, request)).toBeNull();
  });

  it("normaliza telefones portugueses e estrangeiros", () => {
    expect(normalizeMetaPhone("912 345 678")).toBe("351912345678");
    expect(normalizeMetaPhone("0034 612 345 678")).toBe("34612345678");
  });
});
