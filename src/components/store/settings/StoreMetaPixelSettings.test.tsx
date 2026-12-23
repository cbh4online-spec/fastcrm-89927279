import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { StoreMetaPixelSettings } from "./StoreMetaPixelSettings";

const mutate = vi.fn();
let data = { pixel_id: "", has_capi_token: false };

vi.mock("@/contexts/WorkspaceContext", () => ({
  useWorkspace: () => ({ currentWorkspace: { id: "ws-1" } }),
}));
vi.mock("@/hooks/store/useStoreMetaTracking", () => ({
  useStoreMetaTracking: () => ({ data, isError: false }),
  useSaveStoreMetaTracking: () => ({ mutate, isPending: false }),
}));

const button = () => screen.getByRole("button", { name: /guardar medição/i });
const pixel = () => screen.getByLabelText("ID do pixel");

describe("definições do pixel da loja", () => {
  beforeEach(() => {
    mutate.mockClear();
    data = { pixel_id: "", has_capi_token: false };
  });

  it("só guarda um ID válido e mantém o token quando não se escreve outro", () => {
    render(<StoreMetaPixelSettings />);
    expect(button()).toHaveProperty("disabled", true);
    fireEvent.change(pixel(), { target: { value: "abc" } });
    expect(screen.getByText(/só tem números/)).toBeTruthy();
    expect(button()).toHaveProperty("disabled", true);
    fireEvent.change(pixel(), { target: { value: " 840827740778371 " } });
    fireEvent.click(button());
    expect(mutate).toHaveBeenCalledWith(
      { pixelId: "840827740778371", capiToken: null },
      expect.anything(),
    );
  });

  it("remover o token não altera o pixel guardado", () => {
    data = { pixel_id: "840827740778371", has_capi_token: true };
    render(<StoreMetaPixelSettings />);
    fireEvent.change(pixel(), { target: { value: "123" } });
    fireEvent.click(screen.getByRole("button", { name: /remover token/i }));
    expect(mutate).toHaveBeenCalledWith(
      { pixelId: "840827740778371", capiToken: "" },
      expect.anything(),
    );
  });
});
