import { describe, expect, it } from "vitest";
import {
  hasUnfilledPlaceholder,
  normalizeEmail,
  plainTextToHtml,
  validateEmailDraft,
} from "../reviewQueue";

describe("reviewQueue", () => {
  it("normaliza emails válidos e recusa os inválidos", () => {
    expect(normalizeEmail("  Geral@UnirStore.pt ")).toBe("geral@unirstore.pt");
    expect(normalizeEmail("sem-arroba.pt")).toBeNull();
    expect(normalizeEmail("a@b")).toBeNull();
    expect(normalizeEmail(null)).toBeNull();
  });

  it("deteta campos por preencher sem confundir links", () => {
    expect(hasUnfilledPlaceholder("Olá {{nome}}")).toBe(true);
    expect(hasUnfilledPlaceholder("Olá {empresa}")).toBe(true);
    expect(hasUnfilledPlaceholder("Olá [NOME DA EMPRESA]")).toBe(true);
    expect(
      hasUnfilledPlaceholder(
        "Veja https://fastcrm.metodopare.ai/mymya-hub/book/demonstracao-mymia",
      ),
    ).toBe(false);
  });

  it("valida assunto e texto", () => {
    expect(
      validateEmailDraft({ subject: "Parceria myMIA", body: "Bom dia," }),
    ).toBeNull();
    expect(validateEmailDraft({ subject: " ", body: "Bom dia," })).toMatch(
      /assunto/,
    );
    expect(validateEmailDraft({ subject: "Parceria", body: "  " })).toMatch(
      /texto/,
    );
    expect(
      validateEmailDraft({ subject: "Linha 1\nLinha 2", body: "Bom dia," }),
    ).toMatch(/quebras/);
    expect(
      validateEmailDraft({ subject: "Parceria", body: "Olá {{nome}}" }),
    ).toMatch(/preencher/);
  });

  it("converte texto simples em HTML seguro", () => {
    expect(plainTextToHtml("a <b>\nhttps://mymia.world.")).toBe(
      'a &lt;b&gt;<br/><a href="https://mymia.world">https://mymia.world</a>.',
    );
  });
});
