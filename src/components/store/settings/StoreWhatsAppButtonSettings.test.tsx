import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PRODUCT_PAGE_CONFIG } from "@/lib/store/productPageConfig";
import { StoreWhatsAppButtonSettings } from "./StoreWhatsAppButtonSettings";

const mutate = vi.fn();
vi.mock("@/contexts/WorkspaceContext", () => ({
  useWorkspace: () => ({ currentWorkspace: { id: "ws-1" } }),
}));
vi.mock("@/hooks/store/useProductPageConfig", () => ({
  useProductPageConfig: () => ({
    data: DEFAULT_PRODUCT_PAGE_CONFIG,
    isPlaceholderData: false,
    isError: false,
  }),
  useUpdateWhatsAppButton: () => ({ mutate, isPending: false }),
}));

describe("definições do botão do WhatsApp", () => {
  beforeEach(() => mutate.mockClear());

  it("não deixa ligar sem número válido e guarda o número em formato internacional", () => {
    render(<StoreWhatsAppButtonSettings />);
    const saveButton = screen.getByRole("button", { name: /guardar botões/i });
    fireEvent.click(screen.getByRole("radio", { name: /^WhatsApp/ }));
    expect(saveButton).toHaveProperty("disabled", true);

    const phone = screen.getByLabelText("Número do WhatsApp");
    fireEvent.change(phone, { target: { value: "123" } });
    expect(saveButton).toHaveProperty("disabled", true);

    fireEvent.change(phone, { target: { value: "912 345 678" } });
    fireEvent.click(saveButton);
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        enabled: true,
        show_advisor: false,
        phone: "+351912345678",
      }),
    );
  });
});
