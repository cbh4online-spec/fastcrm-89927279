import { describe, expect, it } from "vitest";
import {
  type CatalogProduct,
  type FeedItem,
  draftProductName,
  emptySummary,
  isFeedDue,
  minimumPrice,
  normalizeStockLevel,
  parseFeedPrice,
  planLeftFeed,
  planProductChange,
  recordPlanned,
  resolveFeedColumns,
  summaryEmailHtml,
  summaryHeadline,
  toFeedItem,
} from "@/lib/procurement/supplierFeedDailySync";

const product = (over: Partial<CatalogProduct> = {}): CatalogProduct => ({
  id: "p1",
  sku: "AJ-HUB2-W",
  name: "Hub 2",
  status: "active",
  base_price: 200,
  direct_cost: 100,
  tax_included: true,
  stock_status: "available",
  store_published: true,
  track_stock: false,
  stock_quantity: 0,
  stock_reserved: 0,
  ...over,
});

const item = (over: Partial<FeedItem> = {}): FeedItem => ({
  sku: "AJ-HUB2-W",
  key: "AJ-HUB2-W",
  stockLevel: "high",
  cost: 100,
  ean: null,
  shortDescription: null,
  image: null,
  brand: null,
  ...over,
});

describe("supplierFeedDailySync", () => {
  it("reconhece o formato Visiotech sem mapeamento", () => {
    const cols = resolveFeedColumns({}, ["name", "image_path", "stock", "brand", "short_description", "precio_neto_compra", "ean"]);
    expect(cols).toEqual({
      sku: "name", cost: "precio_neto_compra", stock: "stock", ean: "ean",
      shortDescription: "short_description", image: "image_path", brand: "brand",
    });
    expect(resolveFeedColumns({}, ["foo"])).toBeNull();
  });

  it("lê uma linha do feed", () => {
    const cols = resolveFeedColumns({}, ["name", "stock", "precio_neto_compra", "short_description"])!;
    const it1 = toFeedItem({ name: " aj-hub2-w ", stock: "Medium", precio_neto_compra: "42.66", short_description: "<p>Hub &amp; mais</p> - extra" }, cols)!;
    expect(it1).toMatchObject({ sku: "aj-hub2-w", key: "AJ-HUB2-W", stockLevel: "medium", cost: 42.66, shortDescription: "Hub & mais - extra" });
    expect(draftProductName(it1)).toBe("Hub & mais");
    expect(toFeedItem({ name: "", stock: "high", precio_neto_compra: "1", short_description: "" }, cols)).toBeNull();
  });

  it("normaliza stock e preços", () => {
    expect(normalizeStockLevel("none")).toBe("none");
    expect(normalizeStockLevel("3")).toBe("low");
    expect(normalizeStockLevel("12")).toBe("high");
    expect(normalizeStockLevel("talvez")).toBeNull();
    expect(parseFeedPrice("1.234,56")).toBe(1234.56);
    expect(parseFeedPrice("1234.56")).toBe(1234.56);
    expect(parseFeedPrice("0")).toBeNull();
  });

  it("preço mínimo com 15% de margem e IVA", () => {
    expect(minimumPrice(85, true)).toBe(123);
    expect(minimumPrice(85, false)).toBe(100);
  });

  it("sobe o preço abaixo da margem mínima, nunca desce", () => {
    const up = planProductChange(product({ base_price: 130 }), item({ cost: 100 }));
    expect(up.change?.base_price).toBe(144.71);
    expect(up.price?.reason).toBe("margem_minima");

    const below = planProductChange(product({ base_price: 100 }), item({ cost: 100 }));
    expect(below.price?.reason).toBe("abaixo_do_custo");

    const cheaper = planProductChange(product({ base_price: 300, direct_cost: 100 }), item({ cost: 50 }));
    expect(cheaper.change?.base_price).toBeUndefined();
    expect(cheaper.change?.direct_cost).toBe(50);

    const fixed = planProductChange(product({ base_price: 100, auto_price_excluded: true }), item({ cost: 100 }));
    expect(fixed.change?.base_price).toBeUndefined();
  });

  it("stock: esgotado só sem stock próprio", () => {
    expect(planProductChange(product(), item({ stockLevel: "none" })).change?.stock_status).toBe("out_of_stock");
    const own = product({ track_stock: true, stock_quantity: 3, stock_reserved: 1 });
    expect(planProductChange(own, item({ stockLevel: "none" })).change).toBeNull();
    expect(planProductChange(product({ stock_status: "out_of_stock" }), item({ stockLevel: "low" })).change?.stock_status).toBe("limited");
    expect(planProductChange(product(), item())).toEqual({ change: null });
  });

  it("produto que saiu do feed fica esgotado", () => {
    expect(planLeftFeed(product())).toEqual({ id: "p1", stock_status: "out_of_stock" });
    expect(planLeftFeed(product({ stock_status: "out_of_stock" }))).toBeNull();
  });

  it("resumo e email", () => {
    const s = emptySummary(false);
    const p = product({ base_price: 100, stock_status: "out_of_stock" });
    recordPlanned(s, p, planProductChange(p, item({ cost: 110, stockLevel: "high" })));
    expect(s).toMatchObject({ stock_changes: 1, back_in_stock: 1, cost_changes: 1, cost_up: 1, price_raises: 1 });
    expect(summaryHeadline(s).join("\n")).toContain("Preços subidos para a margem mínima de 15%: 1.");
    const html = summaryEmailHtml("Visiotech <x>", s);
    expect(html).toContain("Visiotech &lt;x&gt;");
    expect(html).toContain("AJ-HUB2-W");
  });

  it("decide quando o feed está na hora", () => {
    const now = new Date("2026-12-17T06:15:00Z");
    expect(isFeedDue(null, 24, now)).toBe(true);
    expect(isFeedDue("2026-12-16T06:20:00Z", 24, now)).toBe(true);
    expect(isFeedDue("2026-12-16T10:00:00Z", 24, now)).toBe(false);
  });
});
