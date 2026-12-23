import { describe, expect, it } from "vitest";
import { parseAst } from "vite";
import {
  assignStoreChunks,
  reach,
  readModuleUsage,
  type UsageGraph,
} from "../../../scripts/store-chunks";

/** Grafo a partir de código: cada chave é o nome do ficheiro. */
function graphOf(files: Record<string, string>): UsageGraph {
  return {
    usage: async (id) => {
      const code = files[id];
      if (code === undefined) return null;
      const found = readModuleUsage(parseAst(code));
      return {
        uses: found.imports.map((i) => ({ id: i.source, names: [i.name] })),
        reexports: new Map(
          [...found.reexports].map(([name, from]) => [
            name,
            { id: from.source, name: from.name },
          ]),
        ),
        stars: found.stars,
        own: found.own,
      };
    },
  };
}

describe("reach", () => {
  it("um índice só arrasta os ficheiros dos nomes pedidos", async () => {
    const graph = graphOf({
      page: `import { Bell } from "icons"; import { cn } from "utils"; export default Bell;`,
      icons: `export { default as Bell } from "bell"; export { default as Car } from "car";`,
      bell: `export default 1;`,
      car: `export default 2;`,
      utils: `export * from "a"; export * from "b";`,
      a: `export const cn = 1;`,
      b: `export const other = 2;`,
    });
    expect([...(await reach(graph, ["page"]))].sort()).toEqual([
      "a",
      "bell",
      "page",
    ]);
  });

  it("segue importações reexportadas à mão e aguenta ciclos", async () => {
    const graph = graphOf({
      page: `import { x } from "middle"; x();`,
      middle: `import { x } from "source"; export { x };`,
      source: `import "page"; import { y } from "loop"; export function x() { y(); }`,
      loop: `import { x } from "source"; export const { y, z: [w] } = x;`,
    });
    expect([...(await reach(graph, ["page"]))].sort()).toEqual([
      "loop",
      "page",
      "source",
    ]);
  });
});

describe("assignStoreChunks", () => {
  it("separa o que é da loja do que é partilhado com o CRM", async () => {
    const graph = graphOf({
      entry: `import { r } from "react"; r();`,
      react: `export const r = 1;`,
      texts: `export const t = 1;`,
      login: `import { i } from "input"; i();`,
      input: `export const i = 1;`,
      crm: `import { d } from "dialog"; import { c } from "chart"; d(c);`,
      dialog: `export const d = 1;`,
      chart: `export const c = 1;`,
      list: `import { r } from "react"; import { i } from "input"; import { d } from "dialog"; import { k } from "card"; r(i, d, k);`,
      product: `import { c } from "chart"; import { k } from "card"; c(k);`,
      card: `export const k = 1;`,
    });
    const chunks = await assignStoreChunks(graph, {
      i18n: ["texts"],
      entries: ["entry"],
      login: ["login"],
      list: ["list"],
      product: ["product"],
      elsewhere: ["login", "crm"],
    });
    expect(Object.fromEntries(chunks)).toEqual({
      texts: "i18n",
      entry: "app-base",
      react: "app-base",
      input: "app-base",
      dialog: "store-shared",
      chart: "product-shared",
      card: "store-common",
      list: "store-list",
      product: "store-product",
    });
    // As páginas do CRM ficam com a divisão automática.
    expect(chunks.has("crm")).toBe(false);
  });
});
