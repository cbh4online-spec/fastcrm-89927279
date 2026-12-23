import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { StoreProductTabs } from "../StoreProductTabs";
import { resolveStoreProductContent } from "@/lib/store/productContent";
import type { StoreProductDocument } from "../StoreProductDocuments";

const content = resolveStoreProductContent(
  {
    short_description: "Sirene exterior",
    commercial_description: "Descrição completa da sirene.",
    benefits: [],
  },
  {
    ai_target_audience: "Instaladores de segurança",
    ai_faq: [
      { question: "Funciona à chuva?", answer: "Sim, tem proteção IP65." },
    ],
  },
);
const specs = { marca: "AJAX", cor: "Branco" };
const additionalSpecs = { frecuencia_radio: "868 MHz" };
const packageContents = [
  "Pack de 10 cobertas",
  "Manual de instruções",
  "Material de montagem",
];
const documents: StoreProductDocument[] = [
  {
    id: "d1",
    type: "datasheet",
    name: "Ficha técnica 10XAJ",
    url: "https://example.com/ficha.pdf",
    language: "pt",
    version: "1.0",
    file_size: 204800,
  },
];
const full = { content, specs, additionalSpecs, packageContents, documents };

const panel = (id: string) =>
  document.querySelector(`[data-tab="${id}"]`) as HTMLElement;

beforeEach(() => {
  // jsdom não implementa scrollIntoView
  Element.prototype.scrollIntoView = vi.fn();
  window.history.replaceState(null, "", "/store/loja/product/sirene");
});
afterEach(cleanup);

describe("StoreProductTabs", () => {
  it("mostra os quatro separadores pela ordem pedida, com Descrição ativo", () => {
    render(<StoreProductTabs {...full} />);
    const tabs = within(screen.getByRole("tablist")).getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual([
      "Descrição",
      "Especificações",
      "Conteúdo da embalagem",
      "Documentos",
    ]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(panel("descricao").dataset["active"]).toBe("true");
  });

  it("o texto de todos os separadores está na página desde o início (os inativos só escondidos por CSS)", () => {
    render(<StoreProductTabs {...full} />);
    const text = screen.getByTestId("store-product-tabs").textContent ?? "";
    for (const t of [
      "Descrição completa da sirene.",
      "Instaladores de segurança",
      "Funciona à chuva?",
      "AJAX",
      "868 MHz",
      "Especificações adicionais",
      "Material de montagem",
      "Ficha técnica 10XAJ",
    ]) {
      expect(text).toContain(t);
    }
    // Inativos: presentes no DOM, escondidos só por classes (sem atributo hidden nem remoção)
    expect(panel("especificacoes").className).toContain("md:hidden");
    expect(panel("especificacoes").hasAttribute("hidden")).toBe(false);
    expect(panel("descricao").className).toContain("md:block");
  });

  it("especificações em tabela completa, sem botão «ver todas»", () => {
    const many = Object.fromEntries(
      Array.from({ length: 14 }, (_, i) => [`campo_${i}`, `valor ${i}`]),
    );
    render(<StoreProductTabs {...full} specs={many} />);
    expect(panel("especificacoes").querySelectorAll("tbody tr").length).toBe(
      14 + 1,
    );
    expect(screen.queryByText(/Ver todas/i)).toBeNull();
  });

  it("produto sem documentos e sem conteúdo da embalagem: só Descrição e Especificações", () => {
    render(<StoreProductTabs {...full} packageContents={[]} documents={[]} />);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual([
      "Descrição",
      "Especificações",
    ]);
    expect(panel("conteudo")).toBeNull();
    expect(panel("documentos")).toBeNull();
  });

  it("com um só separador não há barra de separadores nem acordeão", () => {
    render(
      <StoreProductTabs
        content={resolveStoreProductContent({
          short_description: null,
          commercial_description: null,
          benefits: [],
        })}
        specs={specs}
        additionalSpecs={{}}
        packageContents={[]}
        documents={[]}
      />,
    );
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryByRole("tab")).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Especificações" }),
    ).toBeInTheDocument();
    expect(panel("especificacoes").className).not.toContain("hidden");
  });

  it("sem nenhum dado não mostra nada", () => {
    const { container } = render(
      <StoreProductTabs
        content={resolveStoreProductContent({
          short_description: null,
          commercial_description: null,
          benefits: [],
        })}
        specs={{}}
        additionalSpecs={{}}
        packageContents={[]}
        documents={[]}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("abrir o endereço com #tab=especificacoes abre logo Especificações", () => {
    window.history.replaceState(
      null,
      "",
      "/store/loja/product/sirene#tab=especificacoes",
    );
    render(<StoreProductTabs {...full} />);
    expect(screen.getByRole("tab", { name: "Especificações" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(panel("especificacoes").dataset["active"]).toBe("true");
    expect(panel("descricao").dataset["active"]).toBe("false");
    // No telemóvel (acordeão) fica aberto o separador pedido
    expect(
      screen.getByTestId("store-accordion-especificacoes"),
    ).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByTestId("store-accordion-descricao")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("mudar de separador atualiza o endereço sem recarregar e mantém a pesquisa", () => {
    window.history.replaceState(
      { key: "abc" },
      "",
      "/store/loja/product/sirene?template_preview=draft",
    );
    render(<StoreProductTabs {...full} />);
    fireEvent.click(screen.getByRole("tab", { name: "Documentos" }));
    expect(window.location.hash).toBe("#tab=documentos");
    expect(window.location.search).toBe("?template_preview=draft");
    expect(window.history.state).toEqual({ key: "abc" });
    expect(screen.getByRole("tab", { name: "Documentos" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(panel("documentos").dataset["active"]).toBe("true");
  });

  it("um separador pedido que só chega depois (documentos a carregar) abre quando existir", () => {
    window.history.replaceState(
      null,
      "",
      "/store/loja/product/sirene#tab=documentos",
    );
    const { rerender } = render(<StoreProductTabs {...full} documents={[]} />);
    expect(screen.getByRole("tab", { name: "Descrição" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    rerender(<StoreProductTabs {...full} />);
    expect(screen.getByRole("tab", { name: "Documentos" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("acordeão do telemóvel: Descrição aberto e os outros fechados; cada um abre e fecha", () => {
    render(<StoreProductTabs {...full} />);
    expect(screen.getByTestId("store-accordion-descricao")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    for (const id of ["especificacoes", "conteudo", "documentos"]) {
      expect(screen.getByTestId(`store-accordion-${id}`)).toHaveAttribute(
        "aria-expanded",
        "false",
      );
      expect(panel(id).className.split(" ")).toContain("hidden");
    }
    fireEvent.click(screen.getByTestId("store-accordion-conteudo"));
    expect(screen.getByTestId("store-accordion-conteudo")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByTestId("store-accordion-descricao")).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(window.location.hash).toBe("#tab=conteudo");
    fireEvent.click(screen.getByTestId("store-accordion-conteudo"));
    expect(screen.getByTestId("store-accordion-conteudo")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });
});
