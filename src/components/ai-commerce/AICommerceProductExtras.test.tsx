import { act, render } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { writeStoreConsent } from "@/lib/store/storeConsent";
import { AICommerceProductExtras } from "./AICommerceProductExtras";

const track = vi.hoisted(() => vi.fn());
vi.mock("@/lib/ai-commerce/tracking", () => ({
  captureAttribution: vi.fn(),
  trackCommerceEvent: track,
}));
vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: undefined }),
}));

beforeEach(() => localStorage.clear());

it("conta o produto aberto quando o visitante aceita as estatísticas, e só uma vez", () => {
  render(<AICommerceProductExtras productId="p1" workspaceId="w1" />);
  expect(track).not.toHaveBeenCalled();
  const accepted = {
    value: "accepted",
    analytics: true,
    marketing: true,
  } as const;
  act(() => writeStoreConsent(accepted));
  act(() => writeStoreConsent(accepted));
  expect(track).toHaveBeenCalledTimes(1);
});
