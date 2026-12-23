import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within, waitFor } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import type { ReactNode } from "react";

const WS = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const saveMutateAsync = vi.fn();
const publishMutateAsync = vi.fn();
let row: Record<string, unknown> | null = null;
let sampleProduct: string | null = "camara-x";

vi.mock("@/components/layout/DashboardLayout", () => ({ DashboardLayout: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock("@/contexts/WorkspaceContext", () => ({ useWorkspace: () => ({ currentWorkspace: { id: WS, name: "Loja A" } }) }));
vi.mock("@/hooks/useStoreSettings", () => ({
  useStoreSettings: () => ({ data: { store_slug: "loja-a", primary_color: "#112233", accent_color: "#f59e0b" } }),
}));
vi.mock("@/hooks/useStoreProducts", () => ({
  useStoreCategoryTreeWithCounts: () => ({
    tree: [
      { id: "c0000000-0000-4000-8000-000000000001", workspace_id: WS, parent_id: null, name: "Sala", store_visible: true },
      { id: "c0000000-0000-4000-8000-000000000002", workspace_id: WS, parent_id: null, name: "Quarto", store_visible: false },
    ],
    productRows: [],
    isLoading: false,
  }),
}));
vi.mock("@/hooks/store/useStoreTemplate", () => ({
  useStoreTemplateAdmin: () => ({ data: row, isLoading: false, isError: false, refetch: vi.fn() }),
  useSaveStoreTemplateDraft: () => ({ mutateAsync: saveMutateAsync, isPending: false }),
  usePublishStoreTemplate: () => ({ mutateAsync: publishMutateAsync, isPending: false }),
  useStoreTemplateSampleProduct: () => ({ data: sampleProduct, isLoading: false }),
  publishErrorMessage: (e: { message?: string | undefined }) => e?.message ?? "erro",
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import StoreTemplatesPage from "@/pages/StoreTemplatesPage";

const renderPage = () =>
  render(
    <HelmetProvider>
      <StoreTemplatesPage />
    </HelmetProvider>,
  );

beforeEach(() => {
  row = null;
  sampleProduct = "camara-x";
  saveMutateAsync.mockReset().mockResolvedValue({});
  publishMutateAsync.mockReset().mockResolvedValue("2026-12-12T12:00:00.000000+00:00");
});

describe("Templates da loja", () => {
  it("mostra os templates em cartões e identifica o ativo (Clássico quando nunca publicado)", () => {
    renderPage();
    const classic = screen.getByTestId("template-card-classic");
    const furniture = screen.getByTestId("template-card-furniture");
    expect(within(classic).getByText("Clássico")).toBeInTheDocument();
    expect(within(classic).getByText("Ativo na loja")).toBeInTheDocument();
    expect(within(furniture).getByText("Casa & Mobiliário")).toBeInTheDocument();
    expect(within(furniture).queryByText("Ativo na loja")).toBeNull();
    expect(screen.getByText(/nunca publicado/)).toBeInTheDocument();
  });

  it("escolher um template guarda só o rascunho; publicar fica bloqueado até guardar", async () => {
    renderPage();
    const publish = screen.getByRole("button", { name: /^Publicar$/ });
    expect(publish).toBeDisabled();
    fireEvent.click(within(screen.getByTestId("template-card-furniture")).getByRole("button", { name: "Escolher" }));
    expect(within(screen.getByTestId("template-card-furniture")).getByText("No rascunho")).toBeInTheDocument();
    // Editor do template de mobiliário com as categorias visíveis; a oculta não é opção
    expect(screen.getByRole("button", { name: /Adicionar benefício/ })).toBeInTheDocument();
    expect(screen.getAllByLabelText("Sala").length).toBeGreaterThan(0);
    expect(screen.queryByLabelText("Quarto")).toBeNull();
    expect(publish).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /Guardar rascunho/ }));
    await waitFor(() => expect(saveMutateAsync).toHaveBeenCalledTimes(1));
    const arg = saveMutateAsync.mock.calls[0]![0];
    expect(arg.exists).toBe(false);
    expect(arg.config.template).toBe("furniture");
    expect(publishMutateAsync).not.toHaveBeenCalled();
  });

  it("publicar pede confirmação e envia a versão publicada que o utilizador viu", async () => {
    row = {
      workspace_id: WS,
      draft: { version: 1, template: "furniture" },
      published: { version: 1, template: "classic" },
      published_at: "2026-12-10T09:00:00.123456+00:00",
      draft_updated_at: null,
    };
    renderPage();
    expect(screen.getByText(/rascunho por publicar/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Publicar$/ }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText(/«Clássico» para «Casa & Mobiliário»/)).toBeInTheDocument();
    expect(within(dialog).getByText(/substituída/)).toBeInTheDocument();
    expect(publishMutateAsync).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Publicar" }));
    await waitFor(() => expect(publishMutateAsync).toHaveBeenCalledWith("2026-12-10T09:00:00.123456+00:00"));
  });

  it("pré-visualização em computador e telemóvel com o endereço do rascunho", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Pré-visualizar Casa & Mobiliário" }));
    const frame = (await screen.findByTitle(/Pré-visualização do template Casa & Mobiliário em computador/)) as HTMLIFrameElement;
    expect(frame.getAttribute("src")).toBe("/store/loja-a?template_preview=draft&template=furniture");
    expect(frame.dataset["device"]).toBe("desktop");
    fireEvent.click(screen.getByRole("radio", { name: /Telemóvel/ }));
    const mobile = screen.getByTitle(/em telemóvel/) as HTMLIFrameElement;
    expect(mobile.dataset["device"]).toBe("mobile");
    expect(mobile.style.width).toBe("390px");
  });

  it("página de produto: Clássico (empilhado) ativo por omissão; escolher «Técnico (separadores)» só altera o rascunho", async () => {
    renderPage();
    const stacked = screen.getByTestId("product-layout-card-stacked");
    const tabs = screen.getByTestId("product-layout-card-tabs");
    expect(within(stacked).getByText("Ativo na loja")).toBeInTheDocument();
    expect(within(tabs).queryByText("Ativo na loja")).toBeNull();
    fireEvent.click(within(tabs).getByRole("button", { name: "Escolher" }));
    expect(within(tabs).getByText("No rascunho")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Publicar$/ })).toBeDisabled();
    expect(publishMutateAsync).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Guardar rascunho/ }));
    await waitFor(() => expect(saveMutateAsync).toHaveBeenCalledTimes(1));
    expect(saveMutateAsync.mock.calls[0]![0].config.productLayout).toBe("tabs");
    expect(saveMutateAsync.mock.calls[0]![0].config.template).toBe("classic");
  });

  it("página de produto: o publicado manda no «Ativo na loja»; o rascunho por publicar fica «No rascunho»", () => {
    row = {
      workspace_id: WS,
      draft: { template: "classic", productLayout: "tabs" },
      draft_updated_at: "2026-12-12T12:00:00Z",
      published: { template: "classic" },
      published_at: "2026-12-10T12:00:00Z",
    };
    renderPage();
    expect(within(screen.getByTestId("product-layout-card-stacked")).getByText("Ativo na loja")).toBeInTheDocument();
    expect(within(screen.getByTestId("product-layout-card-tabs")).getByText("No rascunho")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Publicar$/ })).toBeEnabled();
  });

  it("página de produto: a pré-visualização abre um produto da loja com o rascunho e a arrumação pedida", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Pré-visualizar Técnico (separadores)" }));
    const frame = document.querySelector("iframe")!;
    expect(frame.getAttribute("src")).toBe("/store/loja-a/product/camara-x?template_preview=draft&product_layout=tabs");
  });

  it("página de produto: sem produtos publicados não há pré-visualização", () => {
    sampleProduct = null;
    renderPage();
    expect(screen.getByRole("button", { name: "Pré-visualizar Técnico (separadores)" })).toBeDisabled();
    expect(screen.getByText(/precisa de pelo menos um produto publicado/)).toBeInTheDocument();
  });
});
