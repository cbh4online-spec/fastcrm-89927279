import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { TooltipProvider } from "@/components/ui/tooltip";

const categories = [
  {
    id: "mob",
    workspace_id: "ws",
    name: "Mobiliário",
    parent_id: null,
    position: 0,
    is_active: true,
    store_visible: true,
  },
  {
    id: "sof",
    workspace_id: "ws",
    name: "Sofás",
    parent_id: "mob",
    position: 0,
    is_active: true,
    store_visible: true,
  },
  {
    id: "cam",
    workspace_id: "ws",
    name: "Camas",
    parent_id: null,
    position: 1,
    is_active: true,
    store_visible: true,
  },
  {
    id: "esc",
    workspace_id: "ws",
    name: "Escondida",
    parent_id: null,
    position: 2,
    is_active: true,
    store_visible: false,
  },
];
const mutate = vi.fn();
const countProducts = vi.fn();

vi.mock("@/contexts/WorkspaceContext", () => ({
  useWorkspace: () => ({ currentWorkspace: { id: "ws" } }),
}));
vi.mock("@/hooks/useProductCategories", () => ({
  useProductCategoriesList: () => ({ data: categories, isLoading: false }),
  useProductCategoryRows: () => ({
    data: [
      { category: "Sofás", status: "active" },
      { category: "Sofás", status: "archived" },
      { category: "Mobiliário", status: "active" },
    ],
  }),
  useDeleteProductCategory: () => ({ mutateAsync: vi.fn() }),
  useUpdateProductCategory: () => ({ mutate: vi.fn() }),
  useMoveProductCategory: () => ({ mutate }),
  countProductsInCategories: (...a: unknown[]) => countProducts(...a),
}));
vi.mock("../CategoryDialog", () => ({ CategoryDialog: () => null }));
vi.mock("../CategoryProductsSheet", () => ({
  CategoryProductsSheet: () => null,
}));
vi.mock("../CreateProductDialog", () => ({ CreateProductDialog: () => null }));
vi.mock("../ProductDetailDialog", () => ({ ProductDetailDialog: () => null }));

import { CategoriesTabContent } from "../CategoriesTabContent";

const openMenu = (name: string) => {
  const row = screen
    .getByRole("button", { name: `Arrastar «${name}»` })
    .closest("tr")!;
  const trigger = within(row).getAllByRole("button").at(-1)!;
  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
  fireEvent.keyDown(trigger, { key: "Enter" });
};

describe("Gestão de categorias: mover", () => {
  beforeEach(() => {
    mutate.mockReset();
    countProducts.mockReset();
  });

  it("a categoria principal soma os produtos das subcategorias", () => {
    render(
      <TooltipProvider>
        <CategoriesTabContent />
      </TooltipProvider>,
    );
    const row = (n: string) =>
      screen.getByRole("button", { name: `Arrastar «${n}»` }).closest("tr")!;
    expect(within(row("Mobiliário")).getByText("2")).toBeInTheDocument();
    expect(
      within(row("Mobiliário")).getByText("3 com não ativos"),
    ).toBeInTheDocument();
    expect(within(row("Sofás")).getByText("1")).toBeInTheDocument();
    expect(within(row("Camas")).getByText("0")).toBeInTheDocument();
  });

  it("cada linha tem pega acessível para arrastar", () => {
    render(
      <TooltipProvider>
        <CategoriesTabContent />
      </TooltipProvider>,
    );
    for (const n of ["Mobiliário", "Sofás", "Camas", "Escondida"]) {
      expect(
        screen.getByRole("button", { name: `Arrastar «${n}»` }),
      ).toBeInTheDocument();
    }
  });

  it("«Mover para categoria…» sem produtos grava logo, com a ordem completa do destino", async () => {
    countProducts.mockResolvedValue(0);
    render(
      <TooltipProvider>
        <CategoriesTabContent />
      </TooltipProvider>,
    );
    openMenu("Sofás");
    fireEvent.click(await screen.findByText("Mover para categoria…"));
    const select = await screen.findByLabelText("Fica dentro de");
    // a própria não aparece como destino
    expect(
      Array.from((select as HTMLSelectElement).options).map(
        (o) => o.textContent,
      ),
    ).not.toContain("Mobiliário › Sofás");
    fireEvent.change(select, { target: { value: "cam" } });
    fireEvent.click(screen.getByRole("button", { name: "Mover" }));
    await waitFor(() =>
      expect(mutate).toHaveBeenCalledWith({
        categoryId: "sof",
        newParentId: "cam",
        orderedIds: ["sof"],
      }),
    );
  });

  it("pede confirmação quando há produtos ou o destino está oculto", async () => {
    countProducts.mockResolvedValue(4);
    render(
      <TooltipProvider>
        <CategoriesTabContent />
      </TooltipProvider>,
    );
    openMenu("Sofás");
    fireEvent.click(await screen.findByText("Mover para categoria…"));
    fireEvent.change(await screen.findByLabelText("Fica dentro de"), {
      target: { value: "esc" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Mover" }));
    expect(
      await screen.findByText(/4 produto\(s\) desta categoria/),
    ).toBeInTheDocument();
    expect(screen.getByText(/deixam de aparecer na loja/)).toBeInTheDocument();
    expect(mutate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Mover" }));
    expect(mutate).toHaveBeenCalledWith({
      categoryId: "sof",
      newParentId: "esc",
      orderedIds: ["sof"],
    });
  });

  it("«Subir» reordena no mesmo nível sem pedir confirmação", async () => {
    render(
      <TooltipProvider>
        <CategoriesTabContent />
      </TooltipProvider>,
    );
    openMenu("Camas");
    fireEvent.click(await screen.findByText("Subir"));
    await waitFor(() =>
      expect(mutate).toHaveBeenCalledWith({
        categoryId: "cam",
        newParentId: null,
        orderedIds: ["cam", "mob", "esc"],
      }),
    );
    expect(countProducts).not.toHaveBeenCalled();
  });
});
