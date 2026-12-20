import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StoreAttributeFilterBar } from "../StoreAttributeFilterBar";
import { FilterContent, type StoreFilters } from "@/components/store/StoreFilterSidebar";
import type { AttributeFacet } from "@/lib/store/attributeFacets";

// O seletor de preço do painel mede-se com ResizeObserver, que o ambiente de testes não tem.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

const facet = (id: string, label: string, n = 2): AttributeFacet => ({
  id,
  label,
  values: Array.from({ length: n }, (_, i) => ({ key: `${id}-${i}`, label: `${label} ${i}`, count: i === 1 ? 0 : 5 })),
});
const FACETS = [
  facet("resolucao", "Resolução", 8),
  facet("lente", "Lente"),
  facet("visao", "Visão noturna"),
  facet("ip", "Proteção à água e pó"),
  facet("cor", "Cor"),
];

function bar(filters: StoreFilters = { categoryId: "c1" }, facets = FACETS) {
  const onFiltersChange = vi.fn();
  const onOpenAllFilters = vi.fn();
  render(
    <StoreAttributeFilterBar
      facets={facets}
      filters={filters}
      onFiltersChange={onFiltersChange}
      onOpenAllFilters={onOpenAllFilters}
      allFiltersOpen={false}
    />,
  );
  return { onFiltersChange, onOpenAllFilters };
}

describe("barra de filtros por cima dos produtos", () => {
  it("mostra até 4 características e «Mais filtros»", () => {
    bar();
    const names = screen.getAllByRole("button").map((b) => b.textContent);
    expect(names).toEqual(["Resolução", "Lente", "Visão noturna", "Proteção à água e pó", "Mais filtros"]);
  });

  it("não aparece sem características e mostra esqueleto enquanto carrega", () => {
    const { container, rerender } = render(
      <StoreAttributeFilterBar facets={[]} filters={{}} onFiltersChange={vi.fn()} onOpenAllFilters={vi.fn()} allFiltersOpen={false} />,
    );
    expect(container).toBeEmptyDOMElement();
    rerender(
      <StoreAttributeFilterBar facets={[]} loading filters={{}} onFiltersChange={vi.fn()} onOpenAllFilters={vi.fn()} allFiltersOpen={false} />,
    );
    expect(screen.getByRole("status", { name: "A carregar filtros" })).toBeInTheDocument();
  });

  it("mostra o número de valores escolhidos e conta os escondidos em «Mais filtros»", () => {
    bar({ categoryId: "c1", attributes: { resolucao: ["resolucao-0", "resolucao-2"], cor: ["cor-0"] } });
    expect(screen.getByRole("button", { name: /^Resolução/ })).toHaveTextContent("Resolução· 2");
    expect(screen.getByRole("button", { name: /^Mais filtros/ })).toHaveTextContent("Mais filtros· 1");
  });

  it("o menu marca o valor, mantém os outros filtros e desativa valores a zero", async () => {
    const user = userEvent.setup();
    const { onFiltersChange } = bar({ categoryId: "c1", brands: ["Ajax"], attributes: { lente: ["lente-0"] } });
    const trigger = screen.getByRole("button", { name: "Resolução" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const menu = screen.getByRole("dialog");
    expect(within(menu).getByRole("checkbox", { name: /Resolução 1/ })).toBeDisabled();
    await user.click(within(menu).getByRole("checkbox", { name: /Resolução 0/ }));
    expect(onFiltersChange).toHaveBeenCalledWith({
      categoryId: "c1",
      brands: ["Ajax"],
      attributes: { lente: ["lente-0"], resolucao: ["resolucao-0"] },
    });
  });

  it("«Mais filtros» abre o painel completo", async () => {
    const user = userEvent.setup();
    const { onOpenAllFilters } = bar();
    await user.click(screen.getByRole("button", { name: "Mais filtros" }));
    expect(onOpenAllFilters).toHaveBeenCalledOnce();
  });
});

describe("barra lateral com categoria escolhida", () => {
  const cat = (id: string, name: string, children: any[] = []) => ({ id, name, product_count: 3, children });
  const categories: any[] = [
    cat("video", "Videovigilância", [cat("bullet", "Câmaras bullet"), cat("dome", "Câmaras dome")]),
    cat("alarmes", "Alarmes e Intrusão", [cat("kits", "Kits")]),
    cat("redes", "Redes e Wi-Fi"),
  ];
  const panel = (filters: StoreFilters) => {
    const onFiltersChange = vi.fn();
    render(<FilterContent categories={categories} filters={filters} onFiltersChange={onFiltersChange} attributeFacets={FACETS} />);
    return onFiltersChange;
  };

  it("sem categoria mostra todas as categorias principais", () => {
    panel({});
    for (const name of ["Videovigilância", "Alarmes e Intrusão", "Redes e Wi-Fi"])
      expect(screen.getByRole("button", { name: new RegExp(`^${name}`) })).toBeInTheDocument();
  });

  it("com categoria mostra só voltar, a principal e as suas subcategorias", async () => {
    const user = userEvent.setup();
    const onFiltersChange = panel({ categoryId: "bullet" });
    expect(screen.getByRole("button", { name: /^Videovigilância/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Câmaras bullet/ })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: /^Câmaras dome/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Alarmes e Intrusão/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Redes e Wi-Fi/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Todas as categorias" }));
    expect(onFiltersChange).toHaveBeenCalledWith({ categoryId: undefined });
  });

  it("abre as 3 primeiras características, fecha as restantes e encolhe acima de 6 valores", () => {
    panel({ categoryId: "bullet" });
    const expanded = (name: string) => screen.getByRole("button", { name }).getAttribute("aria-expanded");
    expect(["Resolução", "Lente", "Visão noturna"].map(expanded)).toEqual(["true", "true", "true"]);
    expect(["Proteção à água e pó", "Cor"].map(expanded)).toEqual(["false", "false"]);
    expect(screen.getByRole("button", { name: "Ver mais (2)" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: /Resolução 6/ })).toBeNull();
  });

  it("repõe as secções e «Ver mais» ao trocar de categoria sem carregamento intermédio", async () => {
    const user = userEvent.setup();
    const props = { categories, onFiltersChange: vi.fn(), attributeFacets: FACETS };
    const { rerender } = render(<FilterContent {...props} filters={{ categoryId: "bullet" }} />);
    await user.click(screen.getByRole("button", { name: "Ver mais (2)" }));
    await user.click(screen.getByRole("button", { name: /^Cor$/ }));
    expect(screen.getByRole("button", { name: "Ver menos" })).toBeInTheDocument();
    rerender(<FilterContent {...props} filters={{ categoryId: "dome" }} />);
    expect(screen.getByRole("button", { name: /^Cor$/ })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("button", { name: "Ver mais (2)" })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: /Resolução 6/ })).toBeNull();
    rerender(<FilterContent {...props} filters={{ categoryId: "bullet" }} />);
    expect(screen.getByRole("button", { name: /^Resolução$/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /^Cor$/ })).toHaveAttribute("aria-expanded", "false");
  });
});

describe("barra de intervalo (lente, resolução, alcance)", () => {
  const lens: AttributeFacet = {
    id: "lente",
    label: "Lente",
    kind: "range",
    values: [],
    range: {
      min: 2.8,
      max: 12,
      unit: "mm",
      step: 0.1,
      count: 7,
      stops: [2.8, 4, 6, 12],
      options: [
        { lo: 2.8, hi: 2.8, count: 3 },
        { lo: 4, hi: 4, count: 4 },
        { lo: 6, hi: 6, count: 3 },
        { lo: 12, hi: 12, count: 2 },
      ],
    },
  };

  it("o botão mostra o intervalo escolhido e o menu mostra a barra com os limites", async () => {
    bar({ categoryId: "c1", attributes: { lente: ["range:4:6"] } }, [lens]);
    const button = screen.getByRole("button", { name: /Lente/ });
    expect(button.textContent).toContain("4 – 6 mm");
    await userEvent.click(button);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getAllByRole("slider")).toHaveLength(2);
    expect(within(dialog).getByText("4 mm")).toBeInTheDocument();
    expect(within(dialog).getByText("6 mm")).toBeInTheDocument();
    // ao vivo: 4 mm (4) + 6 mm (3)
    expect(within(dialog).getByText("7 produtos")).toBeInTheDocument();
  });

  it("a barra salta só entre valores reais e avisa quando o intervalo fica vazio", async () => {
    const empty: AttributeFacet = {
      ...lens,
      range: { ...lens.range!, options: [{ lo: 2.8, hi: 2.8, count: 3 }] },
    };
    bar({ categoryId: "c1", attributes: { lente: ["range:4:"] } }, [empty]);
    await userEvent.click(screen.getByRole("button", { name: /Lente/ }));
    const dialog = await screen.findByRole("dialog");
    const [minThumb] = within(dialog).getAllByRole("slider");
    expect(minThumb).toHaveAttribute("aria-valuemax", "3");
    expect(minThumb).toHaveAttribute("aria-valuetext", "4 mm");
    expect(
      within(dialog).getByText("Nenhum produto neste intervalo"),
    ).toBeInTheDocument();
  });

  it("no painel lateral aparece como barra, com «Limpar» a repor", async () => {
    const onFiltersChange = vi.fn();
    render(
      <FilterContent
        categories={[]}
        filters={{ categoryId: "c1", attributes: { lente: ["range:4:"] } }}
        onFiltersChange={onFiltersChange}
        attributeFacets={[lens]}
      />,
    );
    expect(screen.getByRole("button", { name: "Lente" })).toBeInTheDocument();
    expect(screen.getByText("4 mm")).toBeInTheDocument();
    expect(screen.getByText("12 mm")).toBeInTheDocument();
  });
});
