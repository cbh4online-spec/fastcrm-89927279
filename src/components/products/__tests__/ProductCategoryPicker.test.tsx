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
const open = () => fireEvent.click(screen.getByRole("combobox"));

describe("ProductCategoryPicker", () => {
  beforeEach(() => onChange.mockReset());

  it("mostra a árvore, expande subcategorias e escolhe por caixa de seleção", () => {
    render(<ProductCategoryPicker value="" onChange={onChange} />);
    open();
    expect(screen.getByLabelText("Mobiliário")).toBeInTheDocument();
    expect(screen.queryByLabelText("Mobiliário › Sofás")).not.toBeInTheDocument();
    expect(screen.queryByText("Descontinuada")).not.toBeInTheDocument(); // inativa não aparece
    fireEvent.click(screen.getByRole("button", { name: "Abrir subcategorias de Mobiliário" }));
    fireEvent.click(screen.getByRole("button", { name: "Abrir subcategorias de Sofás" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Mobiliário › Sofás › Chaise Longue" }));
    expect(onChange).toHaveBeenCalledWith("Chaise Longue", "chs");
  });

  it("pesquisa abre o ramo da subcategoria encontrada", () => {
    render(<ProductCategoryPicker value="" onChange={onChange} />);
    open();
    fireEvent.change(screen.getByPlaceholderText("Pesquisar categorias e subcategorias…"), { target: { value: "chaise" } });
    expect(screen.getByRole("checkbox", { name: "Mobiliário › Sofás › Chaise Longue" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Camas")).not.toBeInTheDocument();
  });

  it("uma única categoria: a escolhida está marcada e desmarcar limpa", () => {
    render(<ProductCategoryPicker value="Chaise Longue" categoryId="chs" onChange={onChange} />);
    expect(screen.getByRole("combobox")).toHaveTextContent("Mobiliário › Sofás › Chaise Longue");
    open();
    const box = screen.getByRole("checkbox", { name: "Mobiliário › Sofás › Chaise Longue" });
    expect(box).toHaveAttribute("data-state", "checked");
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledWith("", null);
  });

  it("não há campo para escrever categorias novas; texto antigo sem correspondência fica assinalado", () => {
    render(<ProductCategoryPicker value="Sofas - Canto" onChange={onChange} />);
    expect(screen.getByText(/não corresponde a uma única categoria existente/)).toBeInTheDocument();
    open();
    fireEvent.change(screen.getByPlaceholderText("Pesquisar categorias e subcategorias…"), { target: { value: "Nova categoria" } });
    expect(screen.getByText("Nenhuma categoria encontrada.")).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });
});
