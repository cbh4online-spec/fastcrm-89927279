import { describe, it, expect } from "vitest";
import { escapeIlikeTerm, sanitizeIlikeTerm } from "@/lib/contacts/searchFilter";
import { matchesSearch, normalizeSearchTerm } from "@/lib/search/normalize";

describe("termos de pesquisa colados ou mal formatados", () => {
  it("e-mail colado com espaços e caracteres invisíveis", () => {
    expect(sanitizeIlikeTerm("  ana.silva@exemplo.pt \u00A0\u200B")).toBe("ana.silva@exemplo.pt");
    expect(matchesSearch("ana.silva@exemplo.pt", " Ana.Silva@Exemplo.pt ")).toBe(true);
  });

  it("nome com espaços a mais, vírgulas e parênteses não parte o filtro", () => {
    expect(sanitizeIlikeTerm("  João   Silva ")).toBe("João Silva");
    expect(sanitizeIlikeTerm("Silva, Lda (Porto)")).toBe("Silva_ Lda _Porto_");
    expect(sanitizeIlikeTerm(" , ")).toBe("");
    expect(escapeIlikeTerm(" Pack (10), azul ")).toBe("Pack (10), azul");
    expect(escapeIlikeTerm("ACME_Inc")).toBe("ACME\\_Inc");
    expect(sanitizeIlikeTerm(undefined)).toBe("");
  });

  it("sublinhado e percentagem são procurados à letra", () => {
    expect(sanitizeIlikeTerm("ana_silva")).toBe("ana\\_silva");
    expect(sanitizeIlikeTerm("50%")).toBe("50\\%");
  });

  it("nomes sem acentos nem maiúsculas", () => {
    expect(normalizeSearchTerm(" JOÃO ")).toBe("joao");
    expect(matchesSearch("Conceição Gonçalves", "conceicao goncalves")).toBe(true);
  });
});
