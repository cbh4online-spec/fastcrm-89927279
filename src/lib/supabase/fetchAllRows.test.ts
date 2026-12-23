import { describe, expect, it } from "vitest";
import { fetchAllRows } from "./fetchAllRows";

function source(size: number) {
  const calls: number[] = [];
  const build = (withCount: boolean) => ({
    range: async (from: number, to: number) => {
      calls.push(from);
      const data = Array.from({ length: size }, (_, i) => ({
        id: String(i),
      })).slice(from, Math.min(to + 1, from + 1000));
      return { data, error: null, count: withCount ? size : null };
    },
  });
  return { build, calls };
}

describe("fetchAllRows", () => {
  it("lê todas as linhas e procura as acrescentadas no fim", async () => {
    const { build, calls } = source(2100);
    expect((await fetchAllRows(build)).rows).toHaveLength(2100);
    expect(calls).toEqual([0, 1000, 2000, 2100]);
  });

  it("com tail: false lê as mesmas linhas sem o pedido final", async () => {
    const { build, calls } = source(2100);
    expect((await fetchAllRows(build, { tail: false })).rows).toHaveLength(
      2100,
    );
    expect(calls).toEqual([0, 1000, 2000]);
  });
});
