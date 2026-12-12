import { describe, expect, it } from "vitest";
import { normalizeStoreFaq, resolveStoreProductContent } from "@/lib/store/productContent";

describe("resolveStoreProductContent", () => {
  it("dá prioridade ao conteúdo próprio do produto", () => {
    const result = resolveStoreProductContent(
      {
        short_description: "Resumo próprio",
        commercial_description: "Descrição própria",
        benefits: ["Benefício próprio"],
      },
      {
        ai_short_description: "Resumo IA",
        ai_long_description: "Descrição IA",
        ai_key_features: ["Funcionalidade IA"],
      },
    );

    expect(result.shortDescription).toBe("Resumo próprio");
    expect(result.longDescription).toBe("Descrição própria");
    expect(result.highlights).toEqual(["Benefício próprio"]);
  });

  it("preenche lacunas com o AI Commerce", () => {
    const result = resolveStoreProductContent(
      { short_description: "  ", commercial_description: null, benefits: [] },
      {
        ai_short_description: "Resumo IA",
        ai_long_description: "Descrição IA",
        ai_key_features: ["Funcionalidade IA", " "],
        ai_target_audience: "Instaladores",
        ai_use_cases: ["Casa", ""],
      },
    );

    expect(result.shortDescription).toBe("Resumo IA");
    expect(result.longDescription).toBe("Descrição IA");
    expect(result.highlights).toEqual(["Funcionalidade IA"]);
    expect(result.useCases).toEqual(["Casa"]);
    expect(result.hasAIContext).toBe(true);
  });

  it("não inventa conteúdo quando não existe AI Commerce", () => {
    const result = resolveStoreProductContent({ short_description: null }, null);
    expect(result.shortDescription).toBeNull();
    expect(result.longDescription).toBeNull();
    expect(result.highlights).toEqual([]);
    expect(result.faq).toEqual([]);
    expect(result.hasAIContext).toBe(false);
  });
});

describe("resolveStoreProductContent — campos da ficha que antes eram ignorados", () => {
  it("usa main_benefits da ficha antes das funcionalidades do AI Commerce", () => {
    const result = resolveStoreProductContent(
      { benefits: null, main_benefits: ["Proteção dupla", " "], features: ["Alcance 12 m"] },
      { ai_key_features: ["Funcionalidade IA"] },
    );
    expect(result.highlights).toEqual(["Proteção dupla"]);
  });

  it("benefits continua a ter prioridade sobre main_benefits", () => {
    const result = resolveStoreProductContent({ benefits: ["Próprio"], main_benefits: ["Principal"] }, null);
    expect(result.highlights).toEqual(["Próprio"]);
  });

  it("usa features da ficha só quando não há benefícios nem AI Commerce", () => {
    const result = resolveStoreProductContent({ features: ["Alcance 12 m"] }, null);
    expect(result.highlights).toEqual(["Alcance 12 m"]);
  });

  it("mostra público, problema e casos de uso da ficha sem AI Commerce", () => {
    const result = resolveStoreProductContent(
      { target_audience: "Instaladores", problem_solved: "Menos falsos alarmes", use_cases: ["Lojas", ""] },
      null,
    );
    expect(result.targetAudience).toBe("Instaladores");
    expect(result.problemSolved).toBe("Menos falsos alarmes");
    expect(result.useCases).toEqual(["Lojas"]);
    expect(result.hasAIContext).toBe(true);
  });

  it("a ficha tem prioridade sobre o AI Commerce e o AI Commerce preenche o que falta", () => {
    const result = resolveStoreProductContent(
      { target_audience: "Da ficha", problem_solved: "  ", use_cases: [] },
      { ai_target_audience: "Da IA", ai_problem_solved: "Problema IA", ai_use_cases: ["Caso IA"] },
    );
    expect(result.targetAudience).toBe("Da ficha");
    expect(result.problemSolved).toBe("Problema IA");
    expect(result.useCases).toEqual(["Caso IA"]);
  });

  it("campos vazios continuam vazios (não inventa)", () => {
    const result = resolveStoreProductContent(
      { main_benefits: [], features: ["  "], target_audience: "", use_cases: null },
      null,
    );
    expect(result.highlights).toEqual([]);
    expect(result.targetAudience).toBeNull();
    expect(result.hasAIContext).toBe(false);
  });
});

describe("normalizeStoreFaq", () => {
  it("descarta entradas inválidas e limita o total", () => {
    const faq = normalizeStoreFaq([
      { question: "P1", answer: "R1" },
      { question: " ", answer: "R2" },
      { question: "P3" },
      "texto",
    ]);
    expect(faq).toEqual([{ question: "P1", answer: "R1" }]);
    expect(normalizeStoreFaq(null)).toEqual([]);
  });
});
