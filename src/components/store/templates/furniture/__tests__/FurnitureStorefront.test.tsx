import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "@/lib/router-compat-testing";

// A predefinição de disponibilidade da loja vem de usePublicStoreSettings (react-query); aqui: sem predefinição
vi.mock("@/hooks/useStoreAvailability", async () => {
  const { storeAvailabilityDisplay } = await import("@/lib/store/storeAvailability");
  return {
    useStoreAvailabilityDefault: () => null,
    useStoreAvailabilityDefaultState: () => ({ storeDefault: null, isLoading: false }),
    useStoreAvailabilityDisplay: (p: any) => (p ? storeAvailabilityDisplay(p, null) : null),
  };
});

vi.mock("@/hooks/useStoreProducts", () => ({
  // Categoria «Sala» visível; a do produto oculto não
  usePublicCategoryVisibility: () => new Set(["c0000000-0000-4000-8000-000000000001"]),
  useStoreProducts: () => ({ data: [], isLoading: false }),
  useStoreCategoryTreeWithCounts: () => ({ tree: undefined, productRows: undefined, isLoading: true }),
}));

import { FurnitureBenefitsBar, FurnitureHome, FurnitureRoomNav } from "../FurnitureStorefront";
import { FurnitureProductCard } from "../FurnitureProductCard";
import { buildStoreNavTree, type NavCategory } from "@/lib/store/templates/storeNavigation";
import { parseTemplateConfig, setSectionVisible, moveSection, defaultTemplateConfig } from "@/lib/store/templates/storeTemplates";
import type { StoreProduct } from "@/hooks/useStoreProducts";

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const C = (n: number) => `c0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const nodes: NavCategory[] = [
  { id: C(1), workspace_id: WS, parent_id: null, name: "Sala", store_visible: true },
  { id: C(2), workspace_id: WS, parent_id: C(1), name: "Sofás", store_visible: true },
  { id: C(3), workspace_id: WS, parent_id: C(1), name: "Aparadores", store_visible: false },
  { id: C(4), workspace_id: WS, parent_id: null, name: "Quarto", store_visible: false },
  { id: C(5), workspace_id: WS, parent_id: C(4), name: "Camas", store_visible: true },
  { id: C(6), workspace_id: WS, parent_id: null, name: "Exterior", store_visible: true },
];

const wrap = (ui: React.ReactNode, path = "/store/loja-a") => render(<MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>);

describe("Template Casa & Mobiliário (loja pública)", () => {
  it("faixa de benefícios: só aparece com texto escrito e com a secção visível", () => {
    const empty = defaultTemplateConfig("furniture");
    const { container, rerender } = wrap(<FurnitureBenefitsBar config={empty} />);
    expect(container).toBeEmptyDOMElement();
    const withText = parseTemplateConfig({ template: "furniture", benefits: [{ icon: "truck", text: "Montagem em Lisboa" }] });
    rerender(
      <MemoryRouter>
        <FurnitureBenefitsBar config={withText} primaryColor="#ffffff" />
      </MemoryRouter>,
    );
    const bar = screen.getByRole("complementary", { name: "Vantagens da loja" });
    expect(bar).toHaveTextContent("Montagem em Lisboa");
    expect(bar).toHaveStyle({ color: "#000000" });
    rerender(
      <MemoryRouter>
        <FurnitureBenefitsBar config={setSectionVisible(withText, "benefits", false)} />
      </MemoryRouter>,
    );
    expect(screen.queryByRole("complementary")).toBeNull();
  });

  it("navegação por divisões: subcategorias abrem num painel; ocultas e as de divisões ocultas não aparecem", () => {
    const tree = buildStoreNavTree(nodes, WS);
    wrap(<FurnitureRoomNav rooms={tree} />, "/store/loja-a?template_preview=draft");
    const nav = screen.getByRole("navigation", { name: "Divisões" });
    expect(within(nav).queryByText("Quarto")).toBeNull();
    expect(within(nav).queryByText("Camas")).toBeNull();
    // Divisão sem subcategorias é ligação direta (mantém os parâmetros, ex.: pré-visualização)
    expect(within(nav).getByRole("link", { name: "Exterior" }).getAttribute("href")).toBe(
      `/store/loja-a?template_preview=draft&category=${C(6)}`,
    );
    const sala = within(nav).getByRole("button", { name: "Sala" });
    expect(sala).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(sala);
    expect(sala).toHaveAttribute("aria-expanded", "true");
    expect(within(nav).getByRole("link", { name: "Sofás" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Ver tudo em Sala" })).toBeInTheDocument();
    expect(within(nav).queryByText("Aparadores")).toBeNull();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(sala).toHaveAttribute("aria-expanded", "false");
  });

  it("secções da página inicial seguem a ordem e a visibilidade configuradas", () => {
    let config = defaultTemplateConfig("furniture");
    config = moveSection(config, "featured_products", -1);
    config = moveSection(config, "featured_products", -1);
    config = moveSection(config, "featured_products", -1);
    config = setSectionVisible(config, "popular_categories", false);
    const product = { id: "p1", name: "Sofá Linho", base_price: 100, currency: "EUR", images: [], workspace_id: WS } as unknown as StoreProduct;
    wrap(
      <FurnitureHome
        config={config}
        layout={{ rooms: [], popular: [{ id: C(2), name: "Sofás", imageUrl: null, productCount: 1, children: [] }], productSections: [] }}
        workspaceId={WS}
        wsSlug="loja-a"
        storeName="Loja A"
        featuredProducts={[product]}
      />,
    );
    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual(["Em destaque", "Loja A"]);
    expect(screen.queryByText("Categorias populares")).toBeNull();
  });

  it("cartão de produto: só dados da ficha, sem avaliações nem descontos; categoria oculta não aparece", () => {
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
    const { rerender } = wrap(<FurnitureProductCard product={base} workspaceSlug="loja-a" />);
    expect(screen.getByRole("img", { name: "Mesa Carvalho" })).toBeInTheDocument();
    expect(screen.getByText("Sala")).toBeInTheDocument();
    expect(screen.getByText(/249,90/)).toBeInTheDocument();
    expect(screen.queryByText(/400/)).toBeNull();
    expect(screen.queryByText(/avalia|★|%/i)).toBeNull();

    rerender(
      <MemoryRouter>
        <FurnitureProductCard
          product={{ ...base, store_category_id: C(3), category: "Aparadores", price_on_request: true, stock_status: "out_of_stock" } as StoreProduct}
          workspaceSlug="loja-a"
        />
      </MemoryRouter>,
    );
    expect(screen.queryByText("Aparadores")).toBeNull();
    expect(screen.getByText("Preço sob consulta")).toBeInTheDocument();
    expect(screen.getByText("Esgotado")).toBeInTheDocument();
  });
});
