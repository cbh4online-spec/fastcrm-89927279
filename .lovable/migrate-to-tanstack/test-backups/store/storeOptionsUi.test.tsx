import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const removeItem = vi.fn();
vi.mock("@/contexts/StoreCartContext", () => ({ useStoreCart: () => ({ removeItem }) }));

import { StoreProductOptionsPicker, type OptionSelection } from "@/components/store/purchase/StoreProductOptionsPicker";
import { StoreCartOptionsGuard } from "@/components/store/StoreCartOptionsGuard";
import { StoreStockLevel } from "@/components/store/StoreStockLevel";
import { parseStoreOptions, validateStoreOptionSelection } from "@/lib/store/productOptions";

const groups = parseStoreOptions({
  store_options: {
    groups: [
      { kind: "material", required: false, values: ["Pinho", "Carvalho"] },
      { kind: "size", required: true, values: ["140x190", "160x200"] },
    ],
  },
});

function Harness({ onAdd }: { onAdd: (r: ReturnType<typeof validateStoreOptionSelection>) => void }) {
  const [value, setValue] = useState<OptionSelection>({});
  const [errors, setErrors] = useState(false);
  return (
    <>
      <StoreProductOptionsPicker groups={groups} value={value} onChange={setValue} showErrors={errors} />
      <button
        onClick={() => {
          const r = validateStoreOptionSelection(groups, value);
          if (!r.ok) setErrors(true);
          onAdd(r);
        }}
      >
        Adicionar ao carrinho
      </button>
    </>
  );
}

describe("ficha do produto: escolhas antes do carrinho", () => {
  it("mostra só as opções configuradas e exige a obrigatória", () => {
    const onAdd = vi.fn();
    render(<Harness onAdd={onAdd} />);
    expect(screen.getByText("Material")).toBeTruthy();
    expect(screen.getByText("Tamanho")).toBeTruthy();
    expect(screen.queryByText("Tecido")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Adicionar ao carrinho" }));
    expect(onAdd.mock.calls[0][0].ok).toBe(false);
    expect(screen.getByText("Escolha tamanho para continuar.")).toBeTruthy();

    fireEvent.click(screen.getByRole("radio", { name: /160x200/ }));
    fireEvent.click(screen.getByRole("button", { name: "Adicionar ao carrinho" }));
    const ok = onAdd.mock.calls[1][0];
    expect(ok.ok).toBe(true);
    expect(ok.options).toEqual([{ kind: "size", label: "Tamanho", value: "160x200", group: "size" }]);
  });

  it("carrinho bloqueia linhas sem escolha e leva à ficha", () => {
    render(
      <MemoryRouter>
        <StoreCartOptionsGuard
          workspaceSlug="moveis-baratos"
          issues={[{ lineId: "p1", productId: "p1", name: "Cama Alba", slug: "cama-alba", message: 'Escolha Tamanho para "Cama Alba".' }]}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole("alert").textContent).toContain('Escolha Tamanho para "Cama Alba".');
    expect(screen.getByRole("link", { name: /escolher na ficha/i }).getAttribute("href")).toBe(
      "/store/moveis-baratos/product/cama-alba",
    );
    fireEvent.click(screen.getByRole("button", { name: /retirar do carrinho/i }));
    expect(removeItem).toHaveBeenCalledWith("p1");
  });

  it("distintivo segue a disponibilidade de cada produto", () => {
    const { rerender } = render(<StoreStockLevel product={{ stock_status: "available", track_stock: false }} />);
    expect(screen.getByText("Em stock")).toBeTruthy();
    rerender(
      <StoreStockLevel
        product={{
          track_stock: true,
          stock_quantity: 0,
          metadata: { store_availability: { mode: "made_to_order", lead_time: "1 mês" } },
        }}
      />,
    );
    expect(screen.getByText("Por encomenda")).toBeTruthy();
    expect(screen.getByRole("img").getAttribute("title")).toBe("Por encomenda — produção e entrega: 1 mês");
    rerender(
      <StoreStockLevel product={{ track_stock: true, stock_quantity: 0, store_availability: { mode: "in_stock" } }} />,
    );
    expect(screen.getByText("Esgotado")).toBeTruthy();
    expect(screen.queryByText("Em stock")).toBeNull();
    rerender(<StoreStockLevel product={{ track_stock: true, stock_quantity: 9, store_availability: { mode: "unavailable" } }} />);
    expect(screen.getByText("Indisponível")).toBeTruthy();
  });
});
