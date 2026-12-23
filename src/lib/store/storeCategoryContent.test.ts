import { describe, expect, it } from "vitest";
import { parseCategoryContent, parseCategoryFaq } from "./storeCategoryContent";
import {
  buildCategoryPageMeta,
  renderStorePageBody,
  type PageMetaStore,
} from "./storePageMeta";

const TEXT =
  "## Como escolher\nEscolha a [central](/store/ajax/categoria/centrais) primeiro.\n\nDepois os detetores.";

describe("texto da categoria", () => {
  it("lê títulos, parágrafos e ligações", () => {
    const c = parseCategoryContent(TEXT, null)!;
    expect(c.blocks.map((b) => b.type)).toEqual([
      "heading",
      "paragraph",
      "paragraph",
    ]);
    expect(c.blocks[1]!.parts[1]).toEqual({
      text: "central",
      href: "/store/ajax/categoria/centrais",
    });
  });
  it("sem texto nem perguntas não há nada para mostrar", () => {
    expect(parseCategoryContent("  \n ", [])).toBeNull();
    expect(parseCategoryContent(null, "x")).toBeNull();
  });
  it("só fica com perguntas completas", () => {
    expect(
      parseCategoryFaq([
        { question: " A? ", answer: "Sim" },
        { question: "B?", answer: " " },
        null,
      ]),
    ).toEqual([{ question: "A?", answer: "Sim" }]);
  });
  it("ligações perigosas ficam só em texto", () => {
    for (const href of [
      "javascript:alert`1`",
      "//mau.pt",
      "/\\mau.pt",
      "http://x.pt",
    ]) {
      const c = parseCategoryContent(`[a](${href})`, null)!;
      expect(c.blocks[0]!.parts).toEqual([{ text: "a" }]);
    }
  });
});

describe("texto da categoria no HTML para o Google", () => {
  const WS = "11111111-1111-4111-8111-111111111111";
  const store = {
    workspace_id: WS,
    store_name: "Loja",
    store_slug: "loja",
    custom_domain: "loja.pt",
  } as unknown as PageMetaStore;
  const cats = [
    {
      id: "a",
      workspace_id: WS,
      parent_id: null,
      name: "Alarmes",
      slug: "alarmes",
      description: "Curta.",
      position: 0,
      store_visible: true,
      is_active: true,
    },
  ];
  const body = (content: string | null, faq: unknown) =>
    renderStorePageBody(
      buildCategoryPageMeta(
        store,
        cats,
        "a",
        [],
        parseCategoryContent(content, faq),
      )!,
    );
  it("inclui o texto e as perguntas, sem mudar a descrição", () => {
    const html = body(TEXT, [{ question: "E se falhar?", answer: "Avisa." }]);
    expect(html).toContain("<p>Curta.</p>");
    expect(html).toContain("<h2>Como escolher</h2>");
    expect(html).toContain(
      '<a href="/store/ajax/categoria/centrais">central</a>',
    );
    expect(html).toContain("<h3>E se falhar?</h3><p>Avisa.</p>");
  });
  it("nunca deixa passar HTML", () => {
    const html = body("<script>x</script>", [
      { question: "<img src=x>", answer: "<b>y</b>" },
    ]);
    expect(html).not.toMatch(/<script|<img|<b>/);
  });
  it("sem texto fica igual", () => {
    expect(body(null, null)).not.toContain("<h2>");
  });
});
