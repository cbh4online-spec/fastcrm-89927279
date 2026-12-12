import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const categories = [
  { id: "mob", workspace_id: "ws", name: "Mobiliário", parent_id: null, position: 0, is_active: true },
  { id: "sof", workspace_id: "ws", name: "Sofás", parent_id: "mob", position: 0, is_active: true },
  { id: "chs", workspace_id: "ws", name: "Chaise Longue", parent_id: "sof", position: 0, is_active: true },
  { id: "cam", workspace_id: "ws", name: "Camas", parent_id: null, position: 1, is_active: true },
  { id: "old", workspace_id: "ws", name: "Descontinuada", parent_id: null, position: 2, is_active: false },
];
vi.mock("@/hooks/useProductCategories", () => ({
  useProductCategoriesList: () => ({ data: categories, isLoading: false }),
}));

import { ProductCategoryPicker } from "../ProductCategoryPicker";

const onChange = vi.fn();
const optionsOf = (label: string) =>
  Array.from((screen.getByLabelText(label) as HTMLSelectElement).options).map((o) => o.textContent);

describe("ProductCategoryPicker (campos em cascata)", () => {
  beforeEach(() => onChange.mockReset());

  it("começa só com a categoria principal; inativas não aparecem", () => {
    render(<ProductCategoryPicker value="" onChange={onChange} />);
    expect(optionsOf("Categoria principal")).toEqual(["Sem categoria", "Camas", "Mobiliário"]);
    expect(screen.queryByLabelText("Subcategoria")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Categoria principal"), { target: { value: "mob" } });
    expect(onChange).toHaveBeenCalledWith("Mobiliário", "mob");
  });

  it("abre um campo por nível enquanto a escolhida tiver subcategorias (sem limite de 2 níveis)", () => {
    render(<ProductCategoryPicker value="Sofás" categoryId="sof" onChange={onChange} />);
    expect((screen.getByLabelText("Categoria principal") as HTMLSelectElement).value).toBe("mob");
    expect((screen.getByLabelText("Subcategoria") as HTMLSelectElement).value).toBe("sof");
    expect(optionsOf("Subcategoria (nível 3)")).toEqual(["Sem subcategoria", "Chaise Longue"]);
    fireEvent.change(screen.getByLabelText("Subcategoria (nível 3)"), { target: { value: "chs" } });
    expect(onChange).toHaveBeenCalledWith("Chaise Longue", "chs");
  });

  it("mostra o caminho e «Sem subcategoria» volta à categoria de cima", () => {
    render(<ProductCategoryPicker value="Chaise Longue" categoryId="chs" onChange={onChange} />);
    expect(screen.getByTestId("category-path")).toHaveTextContent("Mobiliário › Sofás › Chaise Longue");
    fireEvent.change(screen.getByLabelText("Subcategoria"), { target: { value: "" } });
    expect(onChange).toHaveBeenCalledWith("Mobiliário", "mob");
    fireEvent.change(screen.getByLabelText("Categoria principal"), { target: { value: "" } });
    expect(onChange).toHaveBeenLastCalledWith("", null);
  });

  it("seletores por ordem alfabética, sem distinguir maiúsculas nem acentos (a posição da loja é ignorada)", () => {
    categories.push(
      { id: "a1", workspace_id: "ws", name: "Árvores", parent_id: null, position: 9, is_active: true },
      { id: "a2", workspace_id: "ws", name: "almofadas", parent_id: null, position: 8, is_active: true },
      { id: "a3", workspace_id: "ws", name: "Zebra", parent_id: null, position: -1, is_active: true },
    );
    try {
      render(<ProductCategoryPicker value="" onChange={onChange} />);
      expect(optionsOf("Categoria principal")).toEqual(["Sem categoria", "almofadas", "Árvores", "Camas", "Mobiliário", "Zebra"]);
    } finally {
      categories.splice(categories.length - 3, 3);
    }
  });

  it("não há campo de texto livre; texto antigo sem correspondência fica assinalado", () => {
    render(<ProductCategoryPicker value="Sofas - Canto" onChange={onChange} />);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByText(/não corresponde a uma única categoria existente/)).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });
});
