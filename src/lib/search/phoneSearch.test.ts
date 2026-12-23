import { describe, it, expect } from "vitest";
import { matchesAllWords, normalizeSearchTerm } from "./normalize";
import { phoneIlikePattern, phoneQueryDigits } from "./phoneSearch";
import { buildCompanySearchOr, buildContactSearchOr, buildLeadSearchOr } from "@/lib/contacts/searchFilter";

const pasted = "\u202A+351 964 449 703\u202C";

describe("pesquisa por telefone em qualquer formato", () => {
  it("reconhece o número com espaços, indicativo e caracteres invisíveis", () => {
    expect(phoneQueryDigits(pasted)).toBe("964449703");
    expect(phoneQueryDigits("00351 964-449-703")).toBe("964449703");
    expect(phoneQueryDigits("+34 612 345 678")).toBe("34612345678");
    expect(phoneQueryDigits("ana 9")).toBeNull();
    expect(phoneQueryDigits("12")).toBeNull();
  });

  it("remove caracteres invisíveis da pesquisa de texto", () => {
    expect(normalizeSearchTerm("\u200BJoão\u00A0Silva\uFEFF")).toBe("joao silva");
  });

  it("listas encontram o telefone guardado sem espaços e vice-versa", () => {
    expect(matchesAllWords(["Ana", "+351964449703"], pasted)).toBe(true);
    expect(matchesAllWords(["Ana", "+351964449703"], "00351964449703")).toBe(true);
    expect(matchesAllWords(["Ana", "+351 964 449 703"], "964449703")).toBe(true);
    expect(matchesAllWords(["Ana", "+351964449703"], "912 000 000")).toBe(false);
    expect(matchesAllWords(["Simone Marques"], "marques simone")).toBe(true);
  });

  it("filtro da base de dados aceita o número com ou sem espaços", () => {
    expect(phoneIlikePattern("964449703")).toBe("%9%6%4%4%4%9%7%0%3%");
    expect(phoneIlikePattern("9644")).toBe("%9644%");
    for (const build of [buildContactSearchOr, buildLeadSearchOr, buildCompanySearchOr]) {
      const or = build(pasted)!;
      expect(or).toContain("phone.ilike.%9%6%4%4%4%9%7%0%3%");
      expect(or).not.toMatch(/[\u202A\u202C]/);
    }
    expect(buildContactSearchOr("Silva")).not.toContain("phone");
  });
});
