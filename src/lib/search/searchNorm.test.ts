import { describe, it, expect, vi } from "vitest";
import { applySearchNormWords, resolveSearchNormWords, searchNormWords, supportsSearchNorm } from "./searchNorm";

function fakeClient(error: unknown) {
  const calls: string[] = [];
  const builder = {
    select: () => builder,
    ilike: (column: string) => {
      calls.push(column);
      return builder;
    },
    limit: async () => ({ error }),
  };
  return { client: { from: vi.fn(() => builder) }, calls };
}

describe("pesquisa sem acentos no servidor", () => {
  it("separa o termo em palavras sem acentos", () => {
    expect(searchNormWords("  João  Conceição ")).toEqual(["joao", "conceicao"]);
    expect(searchNormWords("Silva, Lda (Porto)")).toEqual(["silva", "lda", "porto"]);
    expect(searchNormWords("   ")).toEqual([]);
    // A migração search_norm_nfd_parity aplica a mesma regra no servidor (NFD sem diacríticos).
    expect(searchNormWords("Peña Muñoz")).toEqual(["pena", "munoz"]);
  });

  it("verifica o servidor uma só vez por tabela", async () => {
    const { client } = fakeClient(null);
    expect(await supportsSearchNorm(client, "contacts")).toBe(true);
    expect(await supportsSearchNorm(client, "contacts")).toBe(true);
    expect(client.from).toHaveBeenCalledTimes(1);
  });

  it("sem o campo na base de dados volta ao filtro antigo", async () => {
    const { client } = fakeClient({ code: "42703" });
    expect(await resolveSearchNormWords(client, "companies", "joao")).toBeNull();
  });

  it("números de telefone ficam no filtro próprio", async () => {
    const { client } = fakeClient(null);
    expect(await resolveSearchNormWords(client, "contacts", "+351 964 449 703")).toBeNull();
    expect(await resolveSearchNormWords(client, "contacts", "João Silva")).toEqual(["joao", "silva"]);
  });

  it("exige todas as palavras", () => {
    const { client, calls } = fakeClient(null);
    applySearchNormWords(client.from(), ["joao", "silva"]);
    expect(calls).toEqual(["search_norm", "search_norm"]);
  });
});
