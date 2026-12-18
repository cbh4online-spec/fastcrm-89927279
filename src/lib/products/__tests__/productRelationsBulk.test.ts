import { describe, expect, it } from "vitest";
import {
  findDocumentedMention, indexCatalogBySku, pairKey, parseRelatedSkus, planSupplierRelations, rankCandidates,
  skuFamily, supplierRowFromCsv, validateAISuggestions, type AICatalogProduct, type CatalogRef,
} from "@/lib/products/productRelationsBulk";

const catalog: CatalogRef[] = [
  { id: "plates", sku: "10XAJ-BRANDPLATES-B", status: "active", price: 99 },
  { id: "siren", sku: "AJ-STREETSIRENCUSTOM-B", status: "active", price: 120 },
  { id: "fibra", sku: "FIBRA-STREETSIRENCUSTOM-B", status: "active", price: 140 },
  { id: "dup1", sku: "DUP-1", status: "active" },
  { id: "dup2", sku: "dup-1 ", status: "draft" },
  { id: "old", sku: "OLD-1", status: "archived" },
];

const row = (sku: string, related: string, spec = "") =>
  supplierRowFromCsv({ name: sku, related_products: related, specifications: spec, description: "", content: "", short_description: "" })!;

describe("parseRelatedSkus", () => {
  it("normaliza, tira repetidos e o próprio SKU", () => {
    expect(parseRelatedSkus(" a-1,A-1, b-2 ,,SELF", "SELF")).toEqual(["A-1", "B-2"]);
  });
});

describe("findDocumentedMention", () => {
  it("encontra a referência como palavra inteira", () => {
    expect(findDocumentedMention("Compatibilidade: AJ-STREETSIRENCUSTOM-B e FIBRA-STREETSIRENCUSTOM-B", "AJ-STREETSIRENCUSTOM-B")).toContain("AJ-STREETSIRENCUSTOM-B");
  });
  it("não aceita a referência dentro de outra mais longa", () => {
    expect(findDocumentedMention("Hub AJ-HUB2PLUS-W", "AJ-HUB2")).toBeNull();
    expect(findDocumentedMention("Modelo AJ-HUB2-W", "AJ-HUB2")).toBeNull();
    expect(findDocumentedMention("Liga ao AJ-HUB2 (branco)", "AJ-HUB2")).not.toBeNull();
  });
});

describe("planSupplierRelations", () => {
  const idx = indexCatalogBySku(catalog);

  it("liga referências exatas do mesmo workspace e marca compatível só com documentação", () => {
    const plan = planSupplierRelations({
      rows: [row("10XAJ-BRANDPLATES-B", "FIBRA-STREETSIRENCUSTOM-B,AJ-STREETSIRENCUSTOM-B,NAO-EXISTE", "Compatibilidade AJ-STREETSIRENCUSTOM-B")],
      catalog: idx, existing: [], supplierName: "Visiotech",
    });
    expect(plan.stats.pairs_new).toBe(2);
    expect(plan.stats.pairs_target_missing).toBe(1);
    const byTarget = Object.fromEntries(plan.relations.map((r) => [r.target_product_id, r]));
    expect(byTarget["siren"]!.relation_type).toBe("compatible");
    expect(byTarget["siren"]!.evidence.join(" ")).toContain("Ficha Visiotech");
    expect(byTarget["fibra"]!.relation_type).toBe("related");
  });

  it("preserva pares existentes de qualquer tipo/estado (manuais e rejeitados incluídos)", () => {
    const plan = planSupplierRelations({
      rows: [row("10XAJ-BRANDPLATES-B", "AJ-STREETSIRENCUSTOM-B,FIBRA-STREETSIRENCUSTOM-B")],
      catalog: idx,
      existing: [
        { source_product_id: "plates", target_product_id: "siren", relation_type: "accessory", source: "manual", validation_status: "approved" },
        { source_product_id: "plates", target_product_id: "fibra", relation_type: "related", source: "supplier_feed", validation_status: "rejected" },
      ],
      supplierName: "Visiotech",
    });
    expect(plan.relations).toHaveLength(0);
    expect(plan.stats.pairs_existing).toBe(2);
    expect(plan.stale).toHaveLength(0);
  });

  it("ignora SKUs repetidos e produtos arquivados", () => {
    const plan = planSupplierRelations({ rows: [row("DUP-1", "SIREN"), row("10XAJ-BRANDPLATES-B", "DUP-1,OLD-1")], catalog: idx, existing: [], supplierName: "V" });
    expect(plan.stats.sources_ambiguous).toBe(1);
    expect(plan.stats.pairs_target_ambiguous).toBe(1);
    expect(plan.stats.pairs_target_missing).toBe(1);
    expect(plan.relations).toHaveLength(0);
  });

  it("sincronização incremental: SKU sem alterações não é reprocessado; pendentes que saíram do feed são retiráveis", () => {
    const first = planSupplierRelations({ rows: [row("10XAJ-BRANDPLATES-B", "AJ-STREETSIRENCUSTOM-B")], catalog: idx, existing: [], supplierName: "V" });
    const again = planSupplierRelations({ rows: [row("10XAJ-BRANDPLATES-B", "AJ-STREETSIRENCUSTOM-B")], catalog: idx, existing: [], supplierName: "V", previousHashes: first.hashes });
    expect(again.stats.rows_unchanged).toBe(1);
    expect(again.relations).toHaveLength(0);

    const changed = planSupplierRelations({
      rows: [row("10XAJ-BRANDPLATES-B", "FIBRA-STREETSIRENCUSTOM-B")], catalog: idx, supplierName: "V", previousHashes: first.hashes,
      existing: [{ source_product_id: "plates", target_product_id: "siren", relation_type: "related", source: "supplier_feed", validation_status: "pending" }],
    });
    expect(changed.relations.map((r) => r.target_product_id)).toEqual(["fibra"]);
    expect(changed.stale).toEqual([{ source_product_id: "plates", target_product_id: "siren" }]);
  });

  it("respeita o âmbito por categoria", () => {
    const plan = planSupplierRelations({ rows: [row("10XAJ-BRANDPLATES-B", "AJ-STREETSIRENCUSTOM-B")], catalog: idx, existing: [], supplierName: "V", scopeProductIds: new Set(["siren"]) });
    expect(plan.stats.rows_out_of_scope).toBe(1);
    expect(plan.relations).toHaveLength(0);
  });
});

const p = (id: string, sku: string, over: Partial<AICatalogProduct> = {}): AICatalogProduct => ({
  id, sku, name: sku, brand: "Ajax", categoryId: "hubs", rootCategoryId: "alarm", categoryName: "Centrais", price: 100, status: "active", stockStatus: "in_stock", ...over,
});

describe("rankCandidates", () => {
  const hub = p("hub", "AJ-HUB2-W", { name: "Hub 2 central de alarme" });
  const all = [
    hub,
    p("hubplus", "AJ-HUB2PLUS-W", { name: "Hub 2 Plus central de alarme", price: 200 }),
    p("hubb", "AJ-HUB2-B", { name: "Hub 2 central de alarme preto" }),
    p("siren", "AJ-HOMESIREN-W", { categoryId: "sirens", name: "Sirene interior" }),
    p("camera", "DS-2CD1043", { brand: "Hikvision", categoryId: "cams", rootCategoryId: "video", name: "Câmara IP" }),
    p("gone", "AJ-HUB2-OLD", { stockStatus: "out_of_stock" }),
  ];

  it("procura em todo o catálogo e exige um sinal além de marca/categoria principal", () => {
    const c = rankCandidates(hub, all, { supplierLinks: new Set(["camera"]), limit: 10 });
    const ids = c.map((x) => x.product.id);
    expect(ids).toContain("hubplus");
    expect(ids).toContain("camera"); // só pela ligação do fornecedor
    expect(ids).not.toContain("gone"); // esgotado
    expect(ids).not.toContain("hub");
    expect(ids[0]).toBe("camera");
  });

  it("família de referência ignora cor e gama", () => {
    expect(skuFamily("AJ-HUB2PLUS-W")).toBe("HUB2PLUS");
    expect(skuFamily("AJ-MOTIONCAM-G3-B")).toBe("MOTIONCAM");
    expect(skuFamily("FIBRA-STREETSIRENCUSTOM-B")).toBe("STREETSIRENCUSTOM");
  });
});

describe("validateAISuggestions", () => {
  const hub = p("hub", "AJ-HUB2-W");
  const all = [hub, p("hubplus", "AJ-HUB2PLUS-W", { price: 200 }), p("siren", "AJ-HOMESIREN-W", { categoryId: "sirens" }), p("cheap", "AJ-HUB-W", { price: 60 })];

  it("compatível/obrigatório exigem documentação explícita", () => {
    // Ligada pelo fornecedor, mas sem ficha que o prove.
    const candidates = rankCandidates(hub, all, { limit: 10, supplierLinks: new Set(["siren"]) });
    const res = validateAISuggestions({
      source: hub, candidates, existingPairs: new Set(),
      suggestions: [{ target_id: "siren", relation_type: "compatible", justification: "funciona com o hub" }],
    });
    expect(res.accepted).toHaveLength(0);
    expect(res.rejected[0]!.reason).toMatch(/documentação/);

    const documented = rankCandidates(hub, all, { limit: 10, sourceDocText: "Compatível com a sirene AJ-HOMESIREN-W." });
    const ok = validateAISuggestions({
      source: hub, candidates: documented, existingPairs: new Set(),
      suggestions: [{ target_id: "siren", relation_type: "compatible", justification: "A ficha refere a sirene" }],
    });
    expect(ok.accepted).toHaveLength(1);
    expect(ok.accepted[0]!.evidence.join(" ")).toContain("Ficha:");
    expect(ok.accepted[0]!.confidence).toBe("high");
  });

  it("rejeita ids inventados, pares existentes e upgrade mais barato", () => {
    const candidates = rankCandidates(hub, all, { limit: 10 });
    const res = validateAISuggestions({
      source: hub, candidates, existingPairs: new Set([pairKey("hub", "hubplus")]),
      suggestions: [
        { target_id: "inventado", relation_type: "related" },
        { target_id: "hubplus", relation_type: "upgrade" },
        { target_id: "cheap", relation_type: "upgrade" },
        { target_id: "cheap", relation_type: "alternative", justification: "Mais barato, mesma função" },
      ],
    });
    expect(res.accepted.map((a) => [a.target_product_id, a.relation_type, a.commercial_intent])).toEqual([["cheap", "alternative", "downsell"]]);
    expect(res.rejected.map((r) => r.reason)).toEqual(["Produto fora da lista de candidatos", "Relação já existe", "Versão superior exige preço superior"]);
  });
});
