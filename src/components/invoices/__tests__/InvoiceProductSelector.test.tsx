import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { Product } from "@/types/product";

const catalog = [
  { id: "1", name: "Teclado sem fios KeyPad Plus", sku: "AJ-KEYPADPLUS-W", category: "Teclados", base_price: 50, tax_included: false },
  { id: "2", name: "Teclado sem fios KeyPad", sku: "AJ-KEYPAD-W", category: "Teclados", base_price: 40, tax_included: false },
  { id: "3", name: "Detetor MotionCam PhOD", sku: "AJ-MOTIONCAM-PHOD-B", category: "Detetores", base_price: 90, tax_included: false },
  { id: "4", name: "Abreporta elétrico", sku: "AB-100", category: "Abreportas", base_price: 30, tax_included: false },
] as unknown as Product[];

const W = "ws";
const categories = [
  { id: "seg", workspace_id: W, name: "Segurança", parent_id: null },
  { id: "tec", workspace_id: W, name: "Teclados", parent_id: "seg" },
  { id: "det", workspace_id: W, name: "Detetores", parent_id: "seg" },
  { id: "abr", workspace_id: W, name: "Abreportas", parent_id: null },
];

const useProductsMock = vi.fn();
vi.mock("@/hooks/useProducts", () => ({ useProducts: (f: unknown) => useProductsMock(f) }));
vi.mock("@/hooks/useProductCategories", () => ({ useProductCategoriesList: () => ({ data: categories }) }));

import { InvoiceProductSelector } from "../InvoiceProductSelector";

const onAdd = vi.fn();
const onRemove = vi.fn();
function renderSelector(selected: string[] = []) {
  return render(<InvoiceProductSelector selectedProductIds={selected} onAddProduct={onAdd} onRemoveProduct={onRemove} />);
}
const searchBox = () => screen.getByPlaceholderText("Pesquisar produtos...");
const chips = () => screen.getByTestId("invoice-category-chips");

describe("InvoiceProductSelector", () => {
  beforeEach(() => {
    // Simula o servidor: devolve sempre o catálogo todo (como os resultados antigos de placeholderData).
    useProductsMock.mockReset();
    useProductsMock.mockReturnValue({ data: catalog, isLoading: false, isFetching: false });
    onAdd.mockReset();
    onRemove.mockReset();
  });

  it("pesquisa por código exato, sem categoria, mostra o produto e esconde as categorias", async () => {
    renderSelector();
    fireEvent.change(searchBox(), { target: { value: "AJ-KEYPAD-W" } });
    expect(screen.queryByTestId("invoice-category-chips")).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Teclado sem fios KeyPad")).toBeInTheDocument());
    expect(screen.getByText("AJ-KEYPAD-W")).toBeInTheDocument();
    expect(screen.queryByText("Abreporta elétrico")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(useProductsMock).toHaveBeenLastCalledWith({ status: "active", search: "AJ-KEYPAD-W" }),
    );
  });

  it("pesquisa parcial mostra todos os produtos que contêm o código", async () => {
    renderSelector();
    fireEvent.change(searchBox(), { target: { value: "aj-keypad" } });
    await waitFor(() => expect(screen.getByText("Teclado sem fios KeyPad Plus")).toBeInTheDocument());
    expect(screen.getByText("Teclado sem fios KeyPad")).toBeInTheDocument();
    expect(screen.queryByText("Abreporta elétrico")).not.toBeInTheDocument();
  });

  it("produto inexistente mostra «Sem produtos encontrados»", async () => {
    renderSelector();
    fireEvent.change(searchBox(), { target: { value: "AJ-NAOEXISTE-Z" } });
    await waitFor(() => expect(screen.getByText("Sem produtos encontrados")).toBeInTheDocument());
  });

  it("mostra primeiro só as categorias de topo e, ao abrir uma, só as subcategorias", () => {
    renderSelector();
    expect(within(chips()).getAllByRole("button").map((b) => b.textContent)).toEqual(["Segurança", "Abreportas"]);

    fireEvent.click(within(chips()).getByText("Segurança"));
    expect(within(chips()).getAllByRole("button").map((b) => b.textContent)).toEqual(["Teclados", "Detetores"]);
    expect(screen.getByTestId("invoice-category-path")).toHaveTextContent("Segurança");
    // Produtos de todas as subcategorias de «Segurança», sem os de «Abreportas».
    expect(screen.getByText("Teclado sem fios KeyPad")).toBeInTheDocument();
    expect(screen.getByText("Detetor MotionCam PhOD")).toBeInTheDocument();
    expect(screen.queryByText("Abreporta elétrico")).not.toBeInTheDocument();

    fireEvent.click(within(chips()).getByText("Detetores"));
    expect(screen.getByTestId("invoice-category-path")).toHaveTextContent("Segurança");
    expect(screen.getByTestId("invoice-category-path")).toHaveTextContent("Detetores");
    expect(screen.getByText("Detetor MotionCam PhOD")).toBeInTheDocument();
    expect(screen.queryByText("Teclado sem fios KeyPad")).not.toBeInTheDocument();

    // Voltar ao nível de cima pelo caminho.
    fireEvent.click(within(screen.getByTestId("invoice-category-path")).getByText("Segurança"));
    expect(within(chips()).getAllByRole("button").map((b) => b.textContent)).toEqual(["Teclados", "Detetores"]);
  });

  it("«Limpar filtros» volta a todas as categorias e limpa a pesquisa", () => {
    renderSelector();
    fireEvent.click(within(chips()).getByText("Abreportas"));
    expect(screen.queryByText("Teclado sem fios KeyPad")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Limpar filtros"));
    expect(screen.queryByTestId("invoice-category-path")).not.toBeInTheDocument();
    expect(screen.getByText("Teclado sem fios KeyPad")).toBeInTheDocument();
    expect(searchBox()).toHaveValue("");
  });

  it("mudar de categoria ou pesquisar não mexe nos itens já adicionados", async () => {
    renderSelector(["2"]);
    fireEvent.click(within(chips()).getByText("Abreportas"));
    fireEvent.click(screen.getByText("Limpar filtros"));
    fireEvent.change(searchBox(), { target: { value: "AJ-KEYPAD-W" } });
    await waitFor(() => expect(screen.getByText("Teclado sem fios KeyPad")).toBeInTheDocument());
    expect(onAdd).not.toHaveBeenCalled();
    expect(onRemove).not.toHaveBeenCalled();
    expect(screen.getByText("1 produto(s) selecionado(s)")).toBeInTheDocument();
  });
});
