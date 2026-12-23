import { describe, expect, it } from "vitest";
import { resolveStoreProductContent } from "./productContent";

describe("resolveStoreProductContent — campos da ficha que antes eram ignorados", () => {
  it("as características concretas ficam à frente dos benefícios gerais", () => {
    const sheet = {
      main_benefits: ["Proteção dupla", " "],
      features: ["Alcance 12 m"],
    };
    expect(
      resolveStoreProductContent(sheet, { ai_key_features: ["IR 30 m"] })
        .highlights,
    ).toEqual(["IR 30 m"]);
    expect(resolveStoreProductContent(sheet, null).highlights).toEqual([
      "Alcance 12 m",
    ]);
  });

  it("os benefícios escritos à mão têm prioridade sobre tudo", () => {
    const result = resolveStoreProductContent(
      { benefits: ["Próprio"], main_benefits: ["Principal"] },
      { ai_key_features: ["IR 30 m"] },
    );
    expect(result.highlights).toEqual(["Próprio"]);
  });

  it("usa main_benefits quando não há características", () => {
    const result = resolveStoreProductContent(
      { main_benefits: ["Proteção dupla", " "] },
      null,
    );
    expect(result.highlights).toEqual(["Proteção dupla"]);
  });

  it("mostra público, problema e casos de uso da ficha sem AI Commerce", () => {
    const result = resolveStoreProductContent(
      {
        target_audience: "Instaladores",
        problem_solved: "Menos falsos alarmes",
        use_cases: ["Lojas", ""],
      },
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
      {
        ai_target_audience: "Da IA",
        ai_problem_solved: "Problema IA",
        ai_use_cases: ["Caso IA"],
      },
    );
    expect(result.targetAudience).toBe("Da ficha");
    expect(result.problemSolved).toBe("Problema IA");
    expect(result.useCases).toEqual(["Caso IA"]);
  });

  it("campos vazios continuam vazios (não inventa)", () => {
    const result = resolveStoreProductContent(
      {
        main_benefits: [],
        features: ["  "],
        target_audience: "",
        use_cases: null,
      },
      null,
    );
    expect(result.highlights).toEqual([]);
    expect(result.targetAudience).toBeNull();
    expect(result.hasAIContext).toBe(false);
  });
});
