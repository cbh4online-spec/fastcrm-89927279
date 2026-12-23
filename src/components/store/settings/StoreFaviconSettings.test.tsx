import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PRODUCT_PAGE_CONFIG } from "@/lib/store/productPageConfig";
import { StoreFaviconSettings } from "./StoreFaviconSettings";

const mutate = vi.fn();
const png = new Blob(["x"], { type: "image/png" });
let favicon = "";

vi.mock("@/contexts/WorkspaceContext", () => ({
  useWorkspace: () => ({ currentWorkspace: { id: "ws-1" } }),
}));
vi.mock("@/hooks/store/useProductPageConfig", () => ({
  useProductPageConfig: () => ({
    data: { ...DEFAULT_PRODUCT_PAGE_CONFIG, favicon_url: favicon },
    isPlaceholderData: false,
    isError: false,
  }),
  useUpdateStoreFavicon: () => ({ mutate, isPending: false }),
}));
vi.mock("@/lib/store/storeFavicon", async (original) => ({
  ...(await original<typeof import("@/lib/store/storeFavicon")>()),
  imageToFaviconPng: async () => png,
}));

const saveButton = () => screen.getByRole("button", { name: /guardar ícone/i });

describe("definições do ícone da loja", () => {
  beforeEach(() => {
    mutate.mockClear();
    favicon = "";
    URL.createObjectURL = () => "blob:icone";
    URL.revokeObjectURL = () => undefined;
  });

  it("só guarda depois de escolher uma imagem válida", async () => {
    render(<StoreFaviconSettings storeName="Loja" />);
    expect(saveButton()).toHaveProperty("disabled", true);
    const input = screen.getByLabelText("Escolher ícone da loja");
    fireEvent.change(input, {
      target: {
        files: [new File(["x"], "a.pdf", { type: "application/pdf" })],
      },
    });
    expect(saveButton()).toHaveProperty("disabled", true);
    fireEvent.change(input, {
      target: { files: [new File(["x"], "a.png", { type: "image/png" })] },
    });
    await waitFor(() => expect(saveButton()).toHaveProperty("disabled", false));
    fireEvent.click(saveButton());
    expect(mutate).toHaveBeenCalledWith(png, expect.anything());
  });

  it("remover volta ao ícone da plataforma ao guardar", () => {
    favicon = "https://exemplo.pt/favicon-1.png";
    render(<StoreFaviconSettings storeName="Loja" />);
    fireEvent.click(screen.getByRole("button", { name: /remover/i }));
    fireEvent.click(saveButton());
    expect(mutate).toHaveBeenCalledWith(null, expect.anything());
  });
});
