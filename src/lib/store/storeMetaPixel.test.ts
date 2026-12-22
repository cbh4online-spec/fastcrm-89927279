import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const WS = "1d208cbe-3285-45d0-8d9e-7d2bd6e9b2d6";
const PIXEL = "840827740778371";
const PLATFORM = "1751152942391229";
const item = {
  item_id: "uuid-1",
  item_name: "Hub 2",
  price: 100,
  quantity: 2,
  sku: "AJ-HUB2",
};
const consent = (marketing: boolean) => ({
  value: "custom" as const,
  analytics: false,
  marketing,
});

let fetchMock: ReturnType<typeof vi.fn>;
let stop: () => void;

/** Módulos novos em cada teste: o estado do pixel vive no módulo. */
async function load() {
  vi.resetModules();
  const pixel = await import("./storeMetaPixel");
  const tracking = await import("@/lib/ecommerceTracking");
  const cookies = await import("./storeConsent");
  stop = pixel.watchStoreMetaConsent();
  return { ...pixel, ...tracking, ...cookies };
}
const calls = () => (window.fbq?.queue ?? []) as unknown[][];
const tracked = () =>
  calls()
    .filter((c) => c[0] === "trackSingle")
    .map((c) => [c[1], c[2]]);

describe("pixel da Meta por loja", () => {
  beforeEach(() => {
    localStorage.clear();
    delete window.fbq;
    delete window._fbq;
    vi.stubEnv("VITE_SUPABASE_PROJECT_ID", "proj");
    fetchMock = vi.fn(() => Promise.resolve(new Response("{}")));
    vi.stubGlobal("fetch", fetchMock);
    window.history.pushState({}, "", "/store/ajax/product/hub-2");
  });
  afterEach(() => {
    stop();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("reconhece as páginas de loja, em /store e no domínio próprio", async () => {
    const { isStoreLocation } = await load();
    expect(isStoreLocation("fastcrm.metodopare.ai", "/store/ajax")).toBe(true);
    expect(isStoreLocation("vigiatotal.com", "/")).toBe(true);
    expect(isStoreLocation("fastcrm.metodopare.ai", "/precos")).toBe(false);
    expect(isStoreLocation("fastcrm.metodopare.ai", "/storefront")).toBe(false);
  });

  it("não carrega nem envia nada antes da resposta e mede a página atual depois do sim", async () => {
    const m = await load();
    m.trackStorePageView();
    m.trackStorePageView();
    m.trackViewItem(item);
    m.setStoreMetaTarget({ workspaceId: WS, pixelId: PIXEL });
    expect(window.fbq).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();

    m.writeStoreConsent({
      value: "accepted",
      analytics: true,
      marketing: true,
    });
    expect(tracked()).toEqual([
      [PIXEL, "PageView"],
      [PIXEL, "ViewContent"],
    ]);
    expect(calls().some((c) => c.includes(PLATFORM))).toBe(false);
    const view = calls().find((c) => c[2] === "ViewContent")!;
    expect(view[3]).toMatchObject({
      content_ids: ["AJ-HUB2"],
      value: 100,
      currency: "EUR",
    });
    const relayed = JSON.parse(fetchMock.mock.calls[0]![1].body);
    expect(relayed).toMatchObject({
      workspace_id: WS,
      event_id: (view[4] as { eventID: string }).eventID,
    });
  });

  it("quem recusa o marketing nunca é medido", async () => {
    const m = await load();
    m.setStoreMetaTarget({ workspaceId: WS, pixelId: PIXEL });
    m.trackViewItem(item);
    m.writeStoreConsent(consent(false));
    m.trackAddToCart(item);
    expect(window.fbq).toBeUndefined();
    expect(m.storeCheckoutMetaSignals()).toBeUndefined();
  });

  it("retirar o consentimento apaga o que estava em fila e suspende o pixel", async () => {
    const m = await load();
    m.writeStoreConsent(consent(true));
    m.setStoreMetaTarget({ workspaceId: WS, pixelId: PIXEL });
    m.trackViewItem(item);
    expect(tracked()).toHaveLength(1);
    m.writeStoreConsent(consent(false));
    m.trackAddToCart(item);
    expect(tracked()).toEqual([]);
    expect(calls().at(-1)).toEqual(["consent", "revoke"]);
    m.writeStoreConsent(consent(true));
    m.trackAddToCart(item);
    expect(calls()).toContainEqual(["consent", "grant"]);
    expect(tracked()).toEqual([[PIXEL, "AddToCart"]]);
  });

  it("não envia as páginas vistas antes de aceitar, só a atual", async () => {
    const m = await load();
    m.setStoreMetaTarget({ workspaceId: WS, pixelId: PIXEL });
    m.trackViewItem(item);
    window.history.pushState({}, "", "/store/ajax");
    m.trackStorePageView();
    m.writeStoreConsent(consent(true));
    expect(tracked()).toEqual([[PIXEL, "PageView"]]);
  });

  it("loja sem pixel não envia nada, mesmo com consentimento", async () => {
    const m = await load();
    m.writeStoreConsent(consent(true));
    m.trackViewItem(item);
    m.setStoreMetaTarget(null);
    m.trackAddToCart(item);
    expect(window.fbq).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("a compra usa o id da encomenda e não é repetida pelo browser no servidor", async () => {
    const m = await load();
    m.writeStoreConsent(consent(true));
    m.setStoreMetaTarget({ workspaceId: WS, pixelId: PIXEL });
    m.trackPurchase("o1", [item], 205.9);
    const purchase = calls().find((c) => c[2] === "Purchase")!;
    expect(purchase[3]).toMatchObject({
      value: 205.9,
      num_items: 2,
      content_ids: ["AJ-HUB2"],
    });
    expect(purchase[4]).toEqual({ eventID: "purchase_o1" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("não envia o endereço das páginas pessoais", async () => {
    const m = await load();
    m.writeStoreConsent(consent(true));
    m.setStoreMetaTarget({ workspaceId: WS, pixelId: PIXEL });
    window.history.pushState({}, "", "/store/ajax/recover/segredo");
    m.trackStorePageView();
    expect(tracked()).toEqual([]);
  });

  it("aceitar numa loja não vale para outra", async () => {
    const m = await load();
    m.writeStoreConsent(consent(true));
    window.history.pushState({}, "", "/store/outra");
    m.setStoreMetaTarget({ workspaceId: "outra", pixelId: "111111111111111" });
    m.trackStorePageView();
    m.trackViewItem(item);
    expect(m.readStoreConsent()).toBeNull();
    expect(m.storeCheckoutMetaSignals()).toBeUndefined();
    expect(tracked()).toEqual([]);
  });

  it("voltar à loja depois de sair conta como visita nova", async () => {
    const m = await load();
    m.writeStoreConsent(consent(true));
    const target = { workspaceId: WS, pixelId: PIXEL };
    m.setStoreMetaTarget(target);
    m.trackStorePageView();
    window.history.pushState({}, "", "/precos");
    m.setStoreMetaTarget(undefined);
    window.history.pushState({}, "", "/store/ajax/product/hub-2");
    m.setStoreMetaTarget(target);
    m.trackStorePageView();
    expect(tracked()).toHaveLength(2);
  });

  it("produto sem SKU usa o id, mesmo que a variante tenha SKU", async () => {
    const { catalogSkuOf } = await import("@/stores/useStoreCartStore");
    expect(catalogSkuOf({ sku: "VAR-1", catalogSku: null })).toBeUndefined();
    expect(catalogSkuOf({ sku: "VAR-1", catalogSku: "PAI" })).toBe("PAI");
    expect(catalogSkuOf({ sku: "ANTIGO" })).toBe("ANTIGO");
  });

  it("o GA4 só recebe eventos com consentimento de análise e carrega se ainda não estiver", async () => {
    const m = await load();
    const gtag = vi.fn();
    const w = window as unknown as Record<string, unknown>;
    w["gtag"] = gtag;
    w["__fcLoadGA"] = () => {
      w["__fcGALoaded"] = true;
    };
    m.trackViewItem(item);
    expect(w["__fcGALoaded"]).toBeUndefined();
    m.writeStoreConsent({ value: "custom", analytics: true, marketing: false });
    m.trackViewItem(item);
    expect(gtag).toHaveBeenCalledTimes(1);
    for (const k of ["gtag", "__fcLoadGA", "__fcGALoaded"]) delete w[k];
  });

  it("fora da loja nada vai para o pixel da loja", async () => {
    const m = await load();
    m.writeStoreConsent(consent(true));
    m.setStoreMetaTarget({ workspaceId: WS, pixelId: PIXEL });
    window.history.pushState({}, "", "/precos");
    m.trackViewItem(item);
    expect(tracked()).toEqual([]);
  });

  it("cada disparo leva um id próprio, incluindo a visita, a pesquisa e o pedido", async () => {
    const m = await load();
    m.writeStoreConsent(consent(true));
    m.setStoreMetaTarget({ workspaceId: WS, pixelId: PIXEL });
    m.trackStorePageView();
    m.trackSearch(" hub ");
    m.trackSearch("hub");
    m.trackSearch("");
    m.trackLead("Pedido de orçamento");
    m.trackAddToCart(item);
    expect(tracked().map((c) => c[1])).toEqual([
      "PageView",
      "Search",
      "Lead",
      "AddToCart",
    ]);
    const events = calls().filter((c) => c[0] === "trackSingle");
    expect(events[1]![3]).toEqual({ search_string: "hub" });
    const ids = events.map((c) => (c[4] as { eventID: string }).eventID);
    expect(ids.every(Boolean)).toBe(true);
    expect(new Set(ids).size).toBe(4);
    // O servidor só aceita os eventos de produto.
    expect(
      fetchMock.mock.calls.map((c) => JSON.parse(c[1].body).event_name),
    ).toEqual(["AddToCart"]);
  });
});
