import { describe, expect, it } from "vitest";
import type { AICommerceSuggestion } from "@/components/products/AICommerceAssistantPanel";
import { buildButtonParityUpdate } from "./aiCommerceButtonParity";

const suggestion = {
  ai_title: "Câmara IP Hikvision ColorVu 4 MP bullet",
  ai_category: "câmaras bullet",
  ai_short_description: "Câmara bullet a cores de dia e de noite.",
  ai_long_description: "Descrição comercial longa.",
  ai_target_audience: "Casas e empresas",
  ai_problem_solved: "Imagem nítida à noite",
  ai_use_cases: ["Entrada de casa"],
  ai_key_features: ["4 MP"],
  ai_keywords: ["câmara"],
  ai_recommendation_context: "",
  ai_exclusions: "",
  ai_faq: [],
  main_benefits: ["Cores à noite"],
  seo_title: "Câmara ColorVu 4 MP",
  seo_description: "Compre a câmara ColorVu.",
  schema_type: "Product",
  brand: "Hikvision",
  manufacturer: "Hikvision",
  model: "DS-2CD2T47G2",
  warranty_months: 36,
  warranty_type: "fabricante",
  specifications: { Resolução: "4 MP", Lente: "2,8 mm" },
} as unknown as AICommerceSuggestion;

const categories = [
  { id: "c1", name: "Câmaras Bullet" },
  { id: "c2", name: "Alarmes" },
];

describe("buildButtonParityUpdate", () => {
  it("aplica nome, descrição e textos da IA como o botão, mesmo sobre valores existentes", () => {
    const update = buildButtonParityUpdate(
      { name: "Nome antigo", sku: "DS-2CD2T47G2", short_description: "Descrição técnica da pesquisa" },
      suggestion,
      categories,
    );
    expect(update["name"]).toBe("Câmara IP Hikvision ColorVu 4 MP bullet");
    expect(update["short_description"]).toBe("Câmara bullet a cores de dia e de noite.");
    expect(update["commercial_description"]).toBe("Descrição comercial longa.");
    expect(update["main_benefits"]).toEqual(["Cores à noite"]);
    expect(update["features"]).toEqual(["4 MP"]);
    expect(update["seo_title"]).toBe("Câmara ColorVu 4 MP");
  });

  it("não substitui um MPN já preenchido", () => {
    const update = buildButtonParityUpdate({ name: "x", sku: "DS-1", mpn: "MPN-REAL" }, suggestion, categories);
    expect(update).not.toHaveProperty("mpn");
  });

  it("só aceita a categoria quando corresponde a uma existente e grava o id", () => {
    const update = buildButtonParityUpdate({ name: "x", sku: "y" }, suggestion, categories);
    expect(update["category"]).toBe("Câmaras Bullet");
    expect(update["store_category_id"]).toBe("c1");

    const none = buildButtonParityUpdate({ name: "x", sku: "y" }, { ...suggestion, ai_category: "Nova categoria" }, categories);
    expect(none).not.toHaveProperty("category");
    expect(none).not.toHaveProperty("store_category_id");
  });

  it("dados técnicos só entram em campos vazios e nunca há preços, GTIN ou MPN", () => {
    const update = buildButtonParityUpdate(
      { name: "x", sku: "y", brand: "Ajax", specifications: { Resolução: "8 MP" } },
      suggestion,
      categories,
    );
    expect(update).not.toHaveProperty("brand");
    expect(update["model"]).toBe("DS-2CD2T47G2");
    expect(update["specifications"]).toEqual({ Resolução: "8 MP", Lente: "2,8 mm" });
    expect(update["mpn"]).toBe("y");
    for (const key of ["price", "public_price", "cost_price", "stock", "gtin"]) {
      expect(update).not.toHaveProperty(key);
    }
  });
});
