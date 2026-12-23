import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { calls, results } = vi.hoisted(() => ({
  calls: [] as { source: string; args?: unknown }[],
  results: { search: [] as string[], fail: false },
}));

vi.mock("@/integrations/supabase/client", () => {
  /** Consulta encadeável: filtra por `in("id")` e devolve uma linha por ID. */
  const query = (source: string, args?: Record<string, unknown>) => {
    let ids: string[] | null = null;
    const answer = (from = 0, to = 999) => {
      if (source === "rpc:search_public_store_products") {
        if (results.fail)
          return { data: null, error: { code: "57014" }, count: null };
        const limit = (args?.["p_limit"] as number | null) ?? Infinity;
        const found = results.search
          .slice(0, limit)
          .map((product_id) => ({ product_id }));
        return {
          data: found.slice(from, to + 1),
          error: null,
          count: found.length,
        };
      }
      if (source === "public_store_products") {
        // A base de dados não garante a ordem pedida em `in`.
        const rows = [...(ids ?? ["a", "b", "c"])]
          .sort()
          .map((id) => ({ id, name: id, base_price: 1 }));
        return {
          data: rows.slice(from, to + 1),
          error: null,
          count: rows.length,
        };
      }
      return { data: [], error: null, count: 0 };
    };
    const q: Record<string, unknown> = {
      in: (column: string, values: string[]) => {
        if (column === "id") ids = values;
        return q;
      },
      range: async (from: number, to: number) => {
        calls.push({ source, args });
        return answer(from, to);
      },
      then: (resolve: (value: unknown) => unknown) => {
        calls.push({ source, args });
        return Promise.resolve(answer()).then(resolve);
      },
    };
    for (const name of [
      "select",
      "eq",
      "ilike",
      "limit",
      "order",
      "or",
      "gte",
      "lte",
    ])
      q[name] = () => q;
    return q;
  };
  return {
    supabase: {
      from: (table: string) => query(table),
      rpc: (name: string, args: Record<string, unknown>) =>
        query(`rpc:${name}`, args),
    },
  };
});

import { useInfiniteStoreProducts, useStoreProducts } from "./useStoreProducts";

const wrapper = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
};
const count = (source: string) =>
  calls.filter((c) => c.source === source).length;

describe("pesquisa da loja no browser", () => {
  beforeEach(() => {
    calls.length = 0;
    results.fail = false;
    results.search = Array.from(
      { length: 30 },
      (_, i) => `p${String(30 - i).padStart(2, "0")}`,
    );
  });

  it("as sugestões pedem ao servidor só as que mostram, por relevância", async () => {
    const { result } = renderHook(
      () => useStoreProducts({ workspaceId: "ws", search: "camara", limit: 7 }),
      {
        wrapper: wrapper(),
      },
    );
    await waitFor(() => expect(result.current.data).toHaveLength(7));
    expect(result.current.data!.map((p) => p.id)).toEqual(
      results.search.slice(0, 7),
    );
    expect(calls.find((c) => c.source.startsWith("rpc:"))!.args).toMatchObject({
      p_limit: 7,
    });
    expect(calls).toHaveLength(3); // pesquisa, variantes e produtos
  });

  it("a lista usa a ordem do servidor sem ler o catálogo e não repete a pesquisa na página seguinte", async () => {
    const { result } = renderHook(
      () => useInfiniteStoreProducts({ workspaceId: "ws", search: "camara" }),
      {
        wrapper: wrapper(),
      },
    );
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(result.current.data!.pages[0]!.total).toBe(30);
    expect(result.current.data!.pages[0]!.items.map((p) => p.id)).toEqual(
      results.search.slice(0, 12),
    );
    expect(calls).toHaveLength(3);

    await result.current.fetchNextPage();
    await waitFor(() => expect(result.current.data!.pages).toHaveLength(2));
    expect(result.current.data!.pages[1]!.items.map((p) => p.id)).toEqual(
      results.search.slice(12, 24),
    );
    expect(count("rpc:search_public_store_products")).toBe(1);
    expect(calls).toHaveLength(4);
  });

  it("com ordenação por preço continua a ler o índice filtrado", async () => {
    results.search = ["a", "c"];
    const { result } = renderHook(
      () =>
        useInfiniteStoreProducts({
          workspaceId: "ws",
          search: "camara",
          sortBy: "price_asc",
        }),
      { wrapper: wrapper() },
    );
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(result.current.data!.pages[0]!.items.map((p) => p.id)).toEqual([
      "a",
      "c",
    ]);
  });

  it("se a pesquisa do servidor falhar, volta ao filtro por frase", async () => {
    results.fail = true;
    const { result } = renderHook(
      () => useInfiniteStoreProducts({ workspaceId: "ws", search: "camara" }),
      {
        wrapper: wrapper(),
      },
    );
    await waitFor(() => expect(result.current.data).toBeDefined());
    expect(result.current.data!.pages[0]!.total).toBe(3);
  });
});
