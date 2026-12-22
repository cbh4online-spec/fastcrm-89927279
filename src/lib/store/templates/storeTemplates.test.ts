import { describe, expect, it } from "vitest";
import {
  LIMITS,
  buildPreviewUrl,
  defaultTemplateConfig,
  moveSection,
  parseTemplateConfig,
  sameConfig,
  publishState,
  publishSummary,
  readPreviewRequest,
  readableTextColor,
  safeSlideUrl,
  sectionLabel,
  resolveStorefrontConfig,
  setSectionVisible,
  switchTemplate,
} from "./storeTemplates";

const U = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

describe("parseTemplateConfig", () => {
  it("JSON inválido ou vazio → Clássico (loja atual), sem lançar", () => {
    for (const raw of [null, undefined, "x", 42, [], {}]) {
      const c = parseTemplateConfig(raw);
      expect(c.template).toBe("classic");
      expect(c.sections).toEqual([]);
      expect(c.benefits).toEqual([]);
    }
  });

  it("template desconhecido cai para Clássico", () => {
    expect(parseTemplateConfig({ template: "marca-x" }).template).toBe("classic");
  });

  it("mobiliário: mantém a ordem guardada, remove duplicados/desconhecidas, acrescenta as em falta, topo sempre no topo", () => {
    const c = parseTemplateConfig({
      template: "furniture",
      sections: [
        { id: "featured_products", visible: false },
        { id: "benefits", visible: true },
        { id: "featured_products", visible: true },
        { id: "nao-existe", visible: true },
        { id: "hero" },
      ],
    });
    expect(c.sections.map((s) => s.id)).toEqual([
      "benefits",
      "rooms_nav",
      "featured_products",
      "hero",
      "popular_categories",
      "category_products",
    ]);
    expect(c.sections.find((s) => s.id === "featured_products")!.visible).toBe(false);
  });

  it("benefícios: só texto escrito pelo workspace, limitado e com ícone válido", () => {
    const c = parseTemplateConfig({
      template: "furniture",
      benefits: [
        { icon: "truck", text: "  Entrega   em Lisboa " },
        { icon: "hack", text: "Pagamento seguro" },
        { icon: "truck", text: "   " },
        { text: "x".repeat(200) },
        { text: "4" },
        { text: "5" },
      ],
    });
    expect(c.benefits).toHaveLength(LIMITS.benefits);
    expect(c.benefits[0]).toEqual({ icon: "truck", text: "Entrega em Lisboa" });
    expect(c.benefits[1]!.icon).toBe("sparkles");
    expect(c.benefits[2]!.text).toHaveLength(LIMITS.benefitText);
  });

  it("ids de categorias: só UUID, sem duplicados, limitados", () => {
    const c = parseTemplateConfig({
      template: "furniture",
      rooms: [U(1), U(1), "drop table", 5, U(2)],
      popular: Array.from({ length: 20 }, (_, i) => U(i + 1)),
      productSections: [{ categoryId: U(3), title: " Sala " }, { categoryId: U(3) }, { categoryId: "x" }, { categoryId: U(4) }],
    });
    expect(c.rooms).toEqual([U(1), U(2)]);
    expect(c.popular).toHaveLength(LIMITS.popular);
    expect(c.productSections).toEqual([{ categoryId: U(3), title: "Sala" }, { categoryId: U(4) }]);
  });
});

describe("seleção de template e secções", () => {
  it("escolher outro template mantém benefícios e categorias escolhidas", () => {
    const base = parseTemplateConfig({ template: "furniture", benefits: [{ icon: "truck", text: "A" }], rooms: [U(1)] });
    const classic = switchTemplate(base, "classic");
    expect(classic.template).toBe("classic");
    expect(classic.sections).toEqual([]);
    const back = switchTemplate(classic, "furniture");
    expect(back.benefits).toEqual([{ icon: "truck", text: "A" }]);
    expect(back.rooms).toEqual([U(1)]);
    expect(back.sections.every((s) => s.visible)).toBe(true);
  });

  it("mover secções só mexe na página inicial e respeita os limites", () => {
    const c = defaultTemplateConfig("furniture");
    const moved = moveSection(c, "featured_products", -1);
    expect(moved.sections.map((s) => s.id).slice(2)).toEqual(["hero", "popular_categories", "featured_products", "category_products"]);
    expect(moveSection(c, "hero", -1)).toBe(c);
    expect(moveSection(c, "benefits", 1)).toBe(c);
    const hidden = setSectionVisible(c, "hero", false);
    expect(hidden.sections.find((s) => s.id === "hero")!.visible).toBe(false);
  });
});

describe("publicação", () => {
  const furniture = defaultTemplateConfig("furniture");

  it("sem linha: ativo = Clássico, nada por publicar", () => {
    expect(publishState(null)).toEqual({ activeKey: "classic", hasPublished: false, draftKey: "classic", hasUnpublishedChanges: false });
  });

  it("rascunho nunca publicado → por publicar; ativo continua Clássico", () => {
    const s = publishState({ draft: furniture, published: null, published_at: null });
    expect(s.activeKey).toBe("classic");
    expect(s.draftKey).toBe("furniture");
    expect(s.hasUnpublishedChanges).toBe(true);
    expect(publishSummary({ draft: furniture, published: null, published_at: null })[0]).toContain("«Clássico» para «Casa & Mobiliário»");
  });

  it("rascunho igual ao publicado → nada por publicar; diferente → por publicar e o resumo avisa que substitui", () => {
    const row = { draft: furniture, published: furniture, published_at: "2026-12-12T10:00:00Z" };
    expect(publishState(row)).toMatchObject({ activeKey: "furniture", hasUnpublishedChanges: false });
    const changed = { ...row, draft: setSectionVisible(furniture, "hero", false) };
    expect(publishState(changed).hasUnpublishedChanges).toBe(true);
    expect(publishSummary(changed).join(" ")).toContain("substituída");
  });
});

describe("pré-visualização", () => {
  it("monta e lê o endereço de pré-visualização", () => {
    const url = buildPreviewUrl("/store/minha-loja/", "furniture");
    expect(url).toBe("/store/minha-loja?template_preview=draft&template=furniture");
    const params = new URLSearchParams(url.split("?")[1]);
    expect(readPreviewRequest(params)).toEqual({ enabled: true, template: "furniture" });
    expect(readPreviewRequest(new URLSearchParams("template_preview=draft&template=xpto"))).toEqual({ enabled: true });
    expect(readPreviewRequest(new URLSearchParams("template=furniture"))).toEqual({ enabled: false });
  });

  it("loja normal usa só a publicada; pré-visualização usa o rascunho com o template pedido", () => {
    const published = defaultTemplateConfig("classic");
    const draft = { ...defaultTemplateConfig("furniture"), benefits: [{ icon: "truck", text: "Rascunho" }] };
    expect(resolveStorefrontConfig({ published, draft, preview: { enabled: false } }).config.template).toBe("classic");
    // Pedido de pré-visualização sem acesso ao rascunho (draft undefined) → publicada
    expect(resolveStorefrontConfig({ published, preview: { enabled: true } })).toMatchObject({ isPreview: false });
    const pv = resolveStorefrontConfig({ published, draft, preview: { enabled: true } });
    expect(pv).toMatchObject({ isPreview: true });
    expect(pv.config.benefits[0]!.text).toBe("Rascunho");
    const asClassic = resolveStorefrontConfig({ published, draft, preview: { enabled: true, template: "classic" } });
    expect(asClassic.config.template).toBe("classic");
    expect(resolveStorefrontConfig({ published: null, preview: { enabled: false } }).config.template).toBe("classic");
  });
});

describe("readableTextColor", () => {
  it("escolhe a cor com mais contraste", () => {
    expect(readableTextColor("#ffffff")).toBe("#000000");
    expect(readableTextColor("#111827")).toBe("#ffffff");
    expect(readableTextColor("#f59e0b")).toBe("#000000");
    expect(readableTextColor("inválida")).toBe("#ffffff");
  });
});

describe("página de produto (productLayout)", () => {
  it("configuração antiga, sem o campo → \"stacked\" (ficha atual)", () => {
    const old = { version: 1, template: "furniture", sections: [], benefits: [], rooms: [], popular: [], productSections: [] };
    expect(parseTemplateConfig(old).productLayout).toBe("stacked");
    expect(parseTemplateConfig(null).productLayout).toBe("stacked");
    expect(defaultTemplateConfig().productLayout).toBe("stacked");
  });

  it("valor inválido → \"stacked\"", () => {
    for (const v of ["grid", "TABS", "", 1, true, null, ["tabs"], { key: "tabs" }]) {
      expect(parseTemplateConfig({ productLayout: v }).productLayout).toBe("stacked");
    }
  });

  it("\"tabs\" é aceite e mantém-se ao mudar de template", () => {
    const c = parseTemplateConfig({ template: "classic", productLayout: "tabs" });
    expect(c.productLayout).toBe("tabs");
    expect(switchTemplate(c, "furniture").productLayout).toBe("tabs");
  });

  it("mudar só a página de produto conta como alteração por publicar e aparece no resumo", () => {
    const published = parseTemplateConfig({ template: "classic" });
    const draft = { ...published, productLayout: "tabs" as const };
    expect(sameConfig(draft, published)).toBe(false);
    const row = { draft, published, published_at: "2026-12-01T10:00:00Z" };
    expect(publishState(row).hasUnpublishedChanges).toBe(true);
    expect(publishSummary(row).join(" ")).toContain("«Clássico (empilhado)» para «Técnico (separadores)»");
  });

  it("loja pública só usa a versão publicada; o rascunho só na pré-visualização", () => {
    const published = parseTemplateConfig({ template: "classic" });
    const draft = { ...published, productLayout: "tabs" as const };
    expect(resolveStorefrontConfig({ published, preview: { enabled: false } }).config.productLayout).toBe("stacked");
    expect(resolveStorefrontConfig({ published, draft, preview: { enabled: false } }).config.productLayout).toBe("stacked");
    const preview = resolveStorefrontConfig({ published, draft, preview: { enabled: true } });
    expect(preview.isPreview).toBe(true);
    expect(preview.config.productLayout).toBe("tabs");
    // Pré-visualização pedida sem acesso ao rascunho (draft undefined) → versão publicada
    expect(resolveStorefrontConfig({ published, preview: { enabled: true, productLayout: "tabs" } }).config.productLayout).toBe("stacked");
  });

  it("o endereço de pré-visualização pode pedir uma arrumação concreta", () => {
    const url = buildPreviewUrl("/store/loja/product/camara-x", undefined, "tabs");
    expect(url).toBe("/store/loja/product/camara-x?template_preview=draft&product_layout=tabs");
    const req = readPreviewRequest(new URLSearchParams(url.split("?")[1]));
    expect(req).toEqual({ enabled: true, productLayout: "tabs" });
    expect(readPreviewRequest(new URLSearchParams("template_preview=draft&product_layout=x"))).toEqual({ enabled: true });
    const published = parseTemplateConfig({ productLayout: "tabs" });
    expect(resolveStorefrontConfig({ published, draft: null, preview: { enabled: true, productLayout: "stacked" } }).config.productLayout).toBe("stacked");
  });
});

describe("templates Tecnologia & Segurança, Promoções primeiro e Essencial", () => {
  it("cada um tem as suas secções pela ordem por omissão, com o topo sempre primeiro", () => {
    expect(defaultTemplateConfig("tech").sections.map((s) => s.id)).toEqual([
      "benefits",
      "rooms_nav",
      "hero",
      "popular_categories",
      "best_sellers",
      "on_sale",
      "category_products",
      "brands",
      "new_arrivals",
    ]);
    expect(
      defaultTemplateConfig("deals")
        .sections.map((s) => s.id)
        .slice(0, 3),
    ).toEqual(["benefits", "rooms_nav", "on_sale"]);
    // Essencial: sem menu extra nem faixas por categoria
    const essential = defaultTemplateConfig("essential").sections.map(
      (s) => s.id,
    );
    expect(essential).not.toContain("rooms_nav");
    expect(essential).not.toContain("category_products");
    expect(essential.slice(0, 3)).toEqual([
      "benefits",
      "hero",
      "featured_products",
    ]);
  });

  it("o «Casa & Mobiliário» publicado não ganha secções novas (a loja publicada não muda)", () => {
    const c = parseTemplateConfig({ template: "furniture" });
    expect(c.sections.map((s) => s.id)).toEqual([
      "benefits",
      "rooms_nav",
      "hero",
      "popular_categories",
      "category_products",
      "featured_products",
    ]);
  });

  it("secções de outro template são descartadas ao normalizar", () => {
    const c = parseTemplateConfig({
      template: "essential",
      sections: [
        { id: "brands", visible: true },
        { id: "rooms_nav", visible: true },
      ],
    });
    expect(
      c.sections.some((s) => s.id === "brands" || s.id === "rooms_nav"),
    ).toBe(false);
  });

  it("mudar de template mantém o conteúdo escrito e a página de produto", () => {
    const base = parseTemplateConfig({
      template: "furniture",
      benefits: [{ icon: "truck", text: "Envio em 24 h" }],
      popular: [U(1)],
      productLayout: "tabs",
    });
    const tech = switchTemplate(base, "tech");
    expect(tech.template).toBe("tech");
    expect(tech.benefits).toEqual(base.benefits);
    expect(tech.popular).toEqual([U(1)]);
    expect(tech.productLayout).toBe("tabs");
    expect(tech.sections.every((s) => s.visible)).toBe(true);
  });

  it("textos: o mobiliário fala em divisões, os outros em categorias", () => {
    expect(sectionLabel("furniture", "rooms_nav").label).toBe(
      "Navegação por divisões",
    );
    expect(sectionLabel("tech", "rooms_nav").label).toBe("Menu de categorias");
    expect(sectionLabel("deals", "category_products").label).toBe(
      "Produtos por categoria",
    );
    expect(sectionLabel("tech", "best_sellers").label).toBe("Mais vendidos");
  });

  it("publicar um template novo aparece no resumo", () => {
    const row = {
      draft: defaultTemplateConfig("tech"),
      published: defaultTemplateConfig("classic"),
      published_at: "2026-12-20T00:00:00Z",
    };
    expect(publishState(row).hasUnpublishedChanges).toBe(true);
    expect(publishSummary(row)[0]).toBe(
      "O template ativo passa de «Clássico» para «Tecnologia & Segurança».",
    );
  });
});

describe("slides da página inicial", () => {
  it("configurações antigas (sem o campo) ficam sem slides e iguais", () => {
    expect(parseTemplateConfig({ template: "tech" }).slides).toEqual([]);
    expect(
      sameConfig({ template: "tech" }, { template: "tech", slides: [] }),
    ).toBe(true);
  });

  it("guarda só slides com imagem ou título, até ao limite", () => {
    const c = parseTemplateConfig({
      template: "tech",
      slides: [
        { text: "sem imagem nem título" },
        null,
        { imageUrl: "https://x.pt/a.jpg" },
        ...Array.from({ length: 20 }, (_, i) => ({ title: `  Slide   ${i} ` })),
      ],
    });
    expect(c.slides).toHaveLength(LIMITS.slides);
    expect(c.slides[0]!.imageUrl).toBe("https://x.pt/a.jpg");
    expect(c.slides[1]!.title).toBe("Slide 0");
  });

  it("só com imagem de telemóvel, usa-a nos dois tamanhos", () => {
    const [s] = parseTemplateConfig({
      template: "tech",
      slides: [{ mobileImageUrl: "https://x.pt/m.jpg" }],
    }).slides;
    expect(s!.imageUrl).toBe("https://x.pt/m.jpg");
  });

  it("recusa endereços perigosos e ligações inválidas", () => {
    for (const bad of [
      "javascript:alert(1)",
      "//outro.pt",
      "/\\outro.pt",
      "data:text/html,x",
      "www.x.pt",
      "https://",
      " ",
    ])
      expect(safeSlideUrl(bad)).toBe("");
    expect(safeSlideUrl(" https://vigiatotal.com/p?a=1 ")).toBe(
      "https://vigiatotal.com/p?a=1",
    );
    expect(safeSlideUrl("/store/ajax")).toBe("/store/ajax");
    const { slides } = parseTemplateConfig({
      template: "tech",
      slides: [
        { title: "a", linkType: "url", linkValue: "javascript:alert(1)" },
        { title: "b", linkType: "category", linkValue: "nao-e-id" },
        { title: "c", linkType: "category", linkValue: U(1) },
        { title: "d", linkType: "catalog", linkValue: "lixo" },
      ],
    });
    expect(slides.map((s) => [s.linkType, s.linkValue])).toEqual([
      ["none", ""],
      ["none", ""],
      ["category", U(1)],
      ["catalog", ""],
    ]);
  });

  it("mudar de template mantém os slides", () => {
    const c = parseTemplateConfig({
      template: "tech",
      slides: [{ title: "Natal" }],
    });
    expect(switchTemplate(c, "deals").slides[0]!.title).toBe("Natal");
  });
});
