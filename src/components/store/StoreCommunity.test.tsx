import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseProductPageConfig } from "@/lib/store/productPageConfig";
import { parseCommunityConfig, parseTelegramUrl } from "@/lib/store/community";
import { writeStoreConsent } from "@/lib/store/storeConsent";
import {
  StoreCommunityBanner,
  StoreCommunityFooterLink,
  StoreCommunityInvite,
  StoreCommunityMenuButton,
} from "./StoreCommunity";

const URL = "https://t.me/+s9Wr5UbWx0MyYWQ8";
const state = vi.hoisted(() => ({
  config: {} as unknown,
  pathname: "/store/loja",
  insert: vi.fn(() => Promise.resolve({ error: null })),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ insert: state.insert }) },
}));
vi.mock("@/lib/router-compat", () => ({
  useLocation: () => ({ pathname: state.pathname }),
}));
vi.mock("@/hooks/store/useProductPageConfig", () => ({
  useProductPageConfig: () => ({ data: state.config }),
}));

const setCommunity = (community: unknown) => {
  state.config = parseProductPageConfig({ community });
};
const all = (
  <>
    <StoreCommunityBanner workspaceId="ws-1" />
    <StoreCommunityMenuButton workspaceId="ws-1" />
    <StoreCommunityInvite workspaceId="ws-1" location="product_page" />
    <StoreCommunityInvite workspaceId="ws-1" location="order_confirmation" />
    <StoreCommunityFooterLink workspaceId="ws-1" />
  </>
);

describe("comunidade da loja no Telegram", () => {
  const gtag = vi.fn();
  beforeEach(() => {
    localStorage.clear();
    gtag.mockClear();
    state.insert.mockClear();
    state.pathname = "/store/loja";
    window.history.replaceState(null, "", "/store/loja");
    Object.assign(window, { gtag, __fcGALoaded: true });
    localStorage.setItem("store_view_session_id", "s-1");
    setCommunity({ enabled: true, url: URL });
  });

  it("fica desligada por omissão e sem ligação válida", () => {
    for (const community of [
      undefined,
      { url: URL },
      { enabled: true },
      { enabled: true, url: "https://exemplo.pt/t.me" },
    ]) {
      setCommunity(community);
      const { container, unmount } = render(all);
      expect(container.innerHTML).toBe("");
      unmount();
    }
  });

  it("só aceita ligações https do Telegram", () => {
    expect(parseTelegramUrl(` ${URL} `)).toBe(URL);
    for (const bad of [
      "javascript:alert(1)",
      "http://t.me/x",
      "https://t.me/",
      "https://t.me.evil.com/x",
      "https://evil@t.me/x",
      null,
    ])
      expect(parseTelegramUrl(bad)).toBe("");
  });

  it("os cinco pontos abrem a ligação oficial e respeitam o interruptor de cada um", () => {
    const { unmount } = render(all);
    const links = screen.getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual(
      Array(5).fill(URL),
    );
    unmount();
    setCommunity({ enabled: true, url: URL, locations: { footer: false } });
    render(all);
    expect(screen.getAllByRole("link")).toHaveLength(4);
  });

  it("não aparece no menu do checkout", () => {
    state.pathname = "/store/loja/checkout";
    render(<StoreCommunityMenuButton workspaceId="ws-1" />);
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("mede o clique com a localização só depois do consentimento", () => {
    render(all);
    const links = screen.getAllByRole("link");
    links.forEach((l) => fireEvent.click(l));
    writeStoreConsent({
      value: "rejected",
      analytics: false,
      marketing: false,
    });
    links.forEach((l) => fireEvent.click(l));
    expect(gtag).not.toHaveBeenCalled();
    expect(state.insert).not.toHaveBeenCalled();

    writeStoreConsent({ value: "custom", analytics: true, marketing: false });
    localStorage.setItem("store_view_session_id", "s-1");
    links.forEach((l) => fireEvent.click(l));
    const locations = [
      "home_banner",
      "main_menu",
      "product_page",
      "order_confirmation",
      "footer",
    ];
    expect(gtag.mock.calls).toEqual(
      locations.map((button_location) => [
        "event",
        "telegram_community_click",
        { button_location },
      ]),
    );
    expect(state.insert.mock.calls.map((c: unknown[]) => c[0])).toEqual(
      locations.map((button_location) =>
        expect.objectContaining({
          workspace_id: "ws-1",
          event_type: "telegram_community_click",
          event_data: { button_location },
        }),
      ),
    );
  });

  it("limpa textos e cores inválidos", () => {
    const c = parseCommunityConfig({
      name: "  RADAR ",
      cta: "",
      accent_color: "red",
    });
    expect([c.name, c.cta, c.accent_color]).toEqual([
      "RADAR",
      "Aderir gratuitamente",
      "#2563EB",
    ]);
  });
});
