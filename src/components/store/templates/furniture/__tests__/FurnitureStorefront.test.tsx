import { describe, expect, it, vi } from "vitest";
import { act, render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "@/lib/router-compat-testing";

// A predefinição de disponibilidade da loja vem de usePublicStoreSettings (react-query); aqui: sem predefinição
vi.mock("@/hooks/useStoreAvailability", async () => {
  const { storeAvailabilityDisplay } =
    await import("@/lib/store/storeAvailability");
  return {
    useStoreAvailabilityDefault: () => null,
    useStoreAvailabilityDefaultState: () => ({
      storeDefault: null,
      isLoading: false,
    }),
    useStoreAvailabilityDisplay: (p: any) =>
      p ? storeAvailabilityDisplay(p, null) : null,
  };
});

vi.mock("@/hooks/useStoreProducts", () => ({
  // Categoria «Sala» visível; a do produto oculto não
  usePublicCategoryVisibility: () =>
    new Set(["c0000000-0000-4000-8000-000000000001"]),
  useStoreProducts: () => ({ data: [], isLoading: false }),
  useStoreCategoryTreeWithCounts: () => ({
    tree: undefined,
    productRows: undefined,
    isLoading: true,
  }),
  // Faixas dos templates: «Mais vendidos» com um produto, «Promoções» e «Novidades» vazias
  useStoreHomeProducts: (_ws: string, kind: string) => ({
    data:
      kind === "best_sellers"
        ? [
            {
              id: "bs1",
              name: "Hub 2 Plus",
              base_price: 199,
              currency: "EUR",
              images: [],
              workspace_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            },
          ]
        : [],
    isLoading: false,
  }),
}));

import {
  FurnitureBenefitsBar,
  FurnitureHome,
  FurnitureRoomNav,
  HomeBrands,
} from "../FurnitureStorefront";
import { FurnitureProductCard } from "../FurnitureProductCard";
import {
  buildStoreNavTree,
  type NavCategory,
} from "@/lib/store/templates/storeNavigation";
import {
  parseTemplateConfig,
  setSectionVisible,
  moveSection,
  defaultTemplateConfig,
} from "@/lib/store/templates/storeTemplates";
import type { StoreProduct } from "@/hooks/useStoreProducts";

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const C = (n: number) =>
  `c0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const nodes: NavCategory[] = [
  {
    id: C(1),
    workspace_id: WS,
    parent_id: null,
    name: "Sala",
    store_visible: true,
  },
  {
    id: C(2),
    workspace_id: WS,
    parent_id: C(1),
    name: "Sofás",
    store_visible: true,
  },
  {
    id: C(3),
    workspace_id: WS,
    parent_id: C(1),
    name: "Aparadores",
    store_visible: false,
  },
  {
    id: C(4),
    workspace_id: WS,
    parent_id: null,
    name: "Quarto",
    store_visible: false,
  },
  {
    id: C(5),
    workspace_id: WS,
    parent_id: C(4),
    name: "Camas",
    store_visible: true,
  },
  {
    id: C(6),
    workspace_id: WS,
    parent_id: null,
    name: "Exterior",
    store_visible: true,
  },
];

// O MemoryRouter (TanStack) faz a primeira renderização de forma assíncrona: esperar que assente.
const settle = () =>
  act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
const wrap = async (ui: React.ReactNode, path = "/store/loja-a") => {
  const result = render(
    <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>,
  );
  await settle();
  const rerender = async (next: React.ReactNode) => {
    result.rerender(next);
    await settle();
  };
  return { ...result, rerender };
};

describe("Template Casa & Mobiliário (loja pública)", () => {
  it("faixa de benefícios: só aparece com texto escrito e com a secção visível", async () => {
    const empty = defaultTemplateConfig("furniture");
    const { container, rerender } = await wrap(
      <FurnitureBenefitsBar config={empty} />,
    );
    expect(container).toBeEmptyDOMElement();
    const withText = parseTemplateConfig({
      template: "furniture",
      benefits: [{ icon: "truck", text: "Montagem em Lisboa" }],
    });
    await rerender(
      <MemoryRouter>
        <FurnitureBenefitsBar config={withText} primaryColor="#ffffff" />
      </MemoryRouter>,
    );
    const bar = screen.getByRole("complementary", {
      name: "Vantagens da loja",
    });
    expect(bar).toHaveTextContent("Montagem em Lisboa");
    expect(bar).toHaveStyle({ color: "#000000" });
    await rerender(
      <MemoryRouter>
        <FurnitureBenefitsBar
          config={setSectionVisible(withText, "benefits", false)}
        />
      </MemoryRouter>,
    );
    expect(screen.queryByRole("complementary")).toBeNull();
  });

  it("navegação por divisões: subcategorias abrem num painel; ocultas e as de divisões ocultas não aparecem", async () => {
    const tree = buildStoreNavTree(nodes, WS);
    await wrap(
      <FurnitureRoomNav rooms={tree} />,
      "/store/loja-a?template_preview=draft",
    );
    const nav = screen.getByRole("navigation", { name: "Divisões" });
    expect(within(nav).queryByText("Quarto")).toBeNull();
    expect(within(nav).queryByText("Camas")).toBeNull();
    // Divisão sem subcategorias é ligação direta (mantém os parâmetros, ex.: pré-visualização)
    // (no teste o router só tem a rota raiz, por isso o caminho base do href não conta)
    expect(
      within(nav).getByRole("link", { name: "Exterior" }).getAttribute("href"),
    ).toMatch(new RegExp(`\\?template_preview=draft&category=${C(6)}$`));
    const sala = within(nav).getByRole("button", { name: "Sala" });
    expect(sala).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(sala);
    expect(sala).toHaveAttribute("aria-expanded", "true");
    expect(
      within(nav).getByRole("link", { name: "Sofás" }),
    ).toBeInTheDocument();
    expect(
      within(nav).getByRole("link", { name: "Ver tudo em Sala" }),
    ).toBeInTheDocument();
    expect(within(nav).queryByText("Aparadores")).toBeNull();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(sala).toHaveAttribute("aria-expanded", "false");
  });

  it("secções da página inicial seguem a ordem e a visibilidade configuradas", async () => {
    let config = defaultTemplateConfig("furniture");
    config = moveSection(config, "featured_products", -1);
    config = moveSection(config, "featured_products", -1);
    config = moveSection(config, "featured_products", -1);
    config = setSectionVisible(config, "popular_categories", false);
    const product = {
      id: "p1",
      name: "Sofá Linho",
      base_price: 100,
      currency: "EUR",
      images: [],
      workspace_id: WS,
    } as unknown as StoreProduct;
    await wrap(
      <FurnitureHome
        config={config}
        layout={{
          rooms: [],
          popular: [
            {
              id: C(2),
              name: "Sofás",
              imageUrl: null,
              productCount: 1,
              children: [],
            },
          ],
          productSections: [],
          slides: [],
        }}
        workspaceId={WS}
        wsSlug="loja-a"
        storeName="Loja A"
        featuredProducts={[product]}
      />,
    );
    const headings = screen
      .getAllByRole("heading")
      .filter((h) => /^H[12]$/.test(h.tagName))
      .map((h) => h.textContent);
    expect(headings).toEqual(["Em destaque", "Loja A"]);
    // O nome da loja é o título principal da página.
    expect(
      screen.getByRole("heading", { level: 1, name: "Loja A" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Categorias populares")).toBeNull();
  });

  it("cartão de produto: só dados da ficha, sem avaliações nem descontos; categoria oculta não aparece", async () => {
    const base = {
      id: "p1",
      name: "Mesa Carvalho",
      base_price: 249.9,
      currency: "EUR",
      images: ["https://img/1.jpg", "https://img/2.jpg"],
      primary_image_index: 0,
      workspace_id: WS,
      category: "Sala",
      store_category_id: C(1),
      tax_included: true,
      compare_at_price: 400,
      stock_status: "in_stock",
    } as unknown as StoreProduct;
    const { rerender } = await wrap(
      <FurnitureProductCard product={base} workspaceSlug="loja-a" />,
    );
    expect(
      screen.getByRole("img", { name: "Mesa Carvalho" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Sala")).toBeInTheDocument();
    expect(screen.getByText(/249,90/)).toBeInTheDocument();
    expect(screen.queryByText(/400/)).toBeNull();
    expect(screen.queryByText(/avalia|★|%/i)).toBeNull();

    await rerender(
      <MemoryRouter>
        <FurnitureProductCard
          product={
            {
              ...base,
              store_category_id: C(3),
              category: "Aparadores",
              price_on_request: true,
              stock_status: "out_of_stock",
            } as StoreProduct
          }
          workspaceSlug="loja-a"
        />
      </MemoryRouter>,
    );
    expect(screen.queryByText("Aparadores")).toBeNull();
    expect(screen.getByText("Preço sob consulta")).toBeInTheDocument();
    expect(screen.getByText("Esgotado")).toBeInTheDocument();
  });

  it("Tecnologia & Segurança: mais vendidos e marcas aparecem; secções sem dados reais ficam escondidas", async () => {
    const onSelectBrand = vi.fn();
    await wrap(
      <FurnitureHome
        config={defaultTemplateConfig("tech")}
        layout={{ rooms: [], popular: [], productSections: [], slides: [] }}
        workspaceId={WS}
        wsSlug="loja-a"
        storeName="Vigia"
        featuredProducts={[]}
        salesCounts={new Map([["bs1", 3]])}
        brandFacets={[
          { value: "Ajax", count: 40, variants: ["Ajax", "AJAX"] },
          { value: "Hikvision", count: 90, variants: ["Hikvision"] },
        ]}
        onSelectBrand={onSelectBrand}
      />,
    );
    const headings = screen
      .getAllByRole("heading")
      .filter((h) => /^H[12]$/.test(h.tagName))
      .map((h) => h.textContent);
    expect(headings).toEqual(["Vigia", "Mais vendidos", "Marcas"]);
    expect(screen.getByText("Hub 2 Plus")).toBeInTheDocument();
    // Marcas pela quantidade de produtos; clicar filtra o catálogo
    const brands = screen.getAllByRole("button").map((b) => b.textContent);
    expect(brands).toEqual(["Hikvision(90)", "Ajax(40)"]);
    fireEvent.click(screen.getByRole("button", { name: /Ajax/ }));
    expect(onSelectBrand).toHaveBeenCalledWith("Ajax");
  });

  it("marcas: com menos de 2 marcas a faixa não aparece", async () => {
    const { container } = await wrap(
      <HomeBrands
        brands={[{ value: "Ajax", count: 4, variants: ["Ajax"] }]}
        onSelectBrand={() => {}}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("navegação: nome acessível «Categorias» nos templates que não são de mobiliário", async () => {
    await wrap(
      <FurnitureRoomNav
        rooms={buildStoreNavTree(nodes, WS)}
        label="Categorias"
      />,
    );
    expect(
      screen.getByRole("navigation", { name: "Categorias" }),
    ).toBeInTheDocument();
  });

  it("cartão: o desconto só aparece na faixa Promoções, com o preço mais baixo dos 30 dias", async () => {
    const p = {
      id: "p9",
      name: "Sirene",
      base_price: 80,
      currency: "EUR",
      images: [],
      workspace_id: WS,
      tax_included: true,
      compare_at_price: 100,
      lowest_price_30d: 95,
    } as unknown as StoreProduct;
    const { rerender } = await wrap(
      <FurnitureProductCard product={p} workspaceSlug="loja-a" />,
    );
    expect(screen.queryByText(/%/)).toBeNull();
    await rerender(
      <MemoryRouter>
        <FurnitureProductCard product={p} workspaceSlug="loja-a" showPromo />
      </MemoryRouter>,
    );
    expect(screen.getByText("-16%")).toBeInTheDocument();
    expect(
      screen.getByText(/Preço mais baixo nos últimos 30 dias: 95,00/),
    ).toBeInTheDocument();
  });
});
