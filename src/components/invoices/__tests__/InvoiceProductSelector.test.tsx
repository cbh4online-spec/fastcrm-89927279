import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { Product } from "@/types/product";

const catalog = [
  { id: "1", name: "Teclado sem fios KeyPad Plus", sku: "AJ-KEYPADPLUS-W", category: "Acessórios de Segurança", base_price: 50, tax_included: false },
  { id: "2", name: "Teclado sem fios KeyPad", sku: "AJ-KEYPAD-W", category: "Acessórios de Segurança", base_price: 40, tax_included: false },
  { id: "4", name: "Abreporta elétrico", sku: "AB-100", category: "Abreportas elétricos", base_price: 30, tax_included: false },
] as unknown as Product[];

const useProductsMock = vi.fn();
vi.mock("@/hooks/useProducts", () => ({ useProducts: (f: unknown) => useProductsMock(f) }));
vi.mock("@/hooks/useProductCategories", () => ({
  useProductCategoriesList: () => ({
    data: Array.from({ length: 60 }, (_, i) => ({ id: `c${i}`, name: `Categoria ${i}` })),
  }),
}));

import { InvoiceProductSelector } from "../InvoiceProductSelector";

function renderSelector() {
  return render(<InvoiceProductSelector selectedProductIds={[]} onAddProduct={vi.fn()} onRemoveProduct={vi.fn()} />);
}

describe("InvoiceProductSelector", () => {
  beforeEach(() => {
    // Simula o servidor: devolve sempre o catálogo todo (como os resultados antigos de placeholderData).
    useProductsMock.mockReset();
    useProductsMock.mockReturnValue({ data: catalog, isLoading: false, isFetching: false });
  });

  it("pesquisa por código exato mostra o produto e esconde os chips de categoria", async () => {
    renderSelector();
    expect(screen.getByTestId("invoice-category-chips")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Pesquisar produtos..."), { target: { value: "AJ-KEYPAD-W" } });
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
    fireEvent.change(screen.getByPlaceholderText("Pesquisar produtos..."), { target: { value: "aj-keypad" } });
    await waitFor(() => expect(screen.getByText("Teclado sem fios KeyPad Plus")).toBeInTheDocument());
    expect(screen.getByText("Teclado sem fios KeyPad")).toBeInTheDocument();
    expect(screen.queryByText("Abreporta elétrico")).not.toBeInTheDocument();
  });

  it("produto inexistente mostra «Sem produtos encontrados»", async () => {
    renderSelector();
    fireEvent.change(screen.getByPlaceholderText("Pesquisar produtos..."), { target: { value: "AJ-NAOEXISTE-Z" } });
    await waitFor(() => expect(screen.getByText("Sem produtos encontrados")).toBeInTheDocument());
  });
});
