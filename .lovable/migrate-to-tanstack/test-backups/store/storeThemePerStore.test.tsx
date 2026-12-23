import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, fireEvent, render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseProductPageConfig, DEFAULT_PRODUCT_PAGE_CONFIG } from "@/lib/store/productPageConfig";
import {
  DEFAULT_STORE_THEME,
  parseStoreThemeConfig,
  resolveStoreTheme,
  storeThemeVisitorKey,
} from "@/lib/store/storeTheme";
import { mergeProductPageSave, mergeStoreThemeSave } from "@/hooks/store/useProductPageConfig";

/**
 * Duas lojas com temas diferentes: A escura com escolha do visitante, B sem configuração
 * (fica clara, como todas as lojas estavam). O tema do CRM nunca é lido nem gravado.
 */
const WS_A = "aaaaaaaa-0000-0000-0000-000000000001";
const WS_B = "bbbbbbbb-0000-0000-0000-000000000002";

const STORE_CONFIG: Record<string, Record<string, unknown>> = {
  [WS_A]: { bundles_enabled: false, store_theme: { default_mode: "dark", visitor_toggle: true } },
  [WS_B]: { bundles_enabled: true },
};
const SLUG_TO_WS: Record<string, string> = { "loja-a": WS_A, "loja-b": WS_B };

let crmResolvedTheme = "light";
vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: crmResolvedTheme, setTheme: vi.fn() }),
}));

vi.mock("@/hooks/useResolveStoreWorkspace", () => ({
  useResolveStoreWorkspace: (slug: string | undefined) => ({
    workspaceId: (slug && SLUG_TO_WS[slug]) || "",
    slug: slug || "",
    isLoading: false,
    notFound: !slug || !SLUG_TO_WS[slug],
  }),
}));

vi.mock("@/hooks/store/useProductPageConfig", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/hooks/store/useProductPageConfig")>();
  return {
    ...actual,
    useProductPageConfig: (ws?: string) =>
      ws
        ? { data: parseProductPageConfig(STORE_CONFIG[ws]), isSuccess: true, isPlaceholderData: false }
        : { data: DEFAULT_PRODUCT_PAGE_CONFIG, isSuccess: false, isPlaceholderData: true },
  };
});

// Importados depois dos mocks
const { StoreThemeLayout } = await import("@/components/store/theme/StoreThemeScope");
const { StoreThemeToggle } = await import("@/components/store/theme/StoreThemeToggle");

const root = () => document.documentElement;

function Page({ name }: { name: string }) {
  const navigate = useNavigate();
  return (
    <div>
      <p>{name}</p>
      <StoreThemeToggle />
      <button onClick={() => navigate("/store/loja-b/checkout")}>ir loja B</button>
      <button onClick={() => navigate("/dashboard")}>ir CRM</button>
    </div>
  );
}

function renderStore(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/store/:workspaceSlug" element={<StoreThemeLayout />}>
          <Route index element={<Page name="catálogo" />} />
          <Route path="product/:productId" element={<Page name="ficha" />} />
          <Route path="checkout" element={<Page name="checkout" />} />
        </Route>
        <Route path="/dashboard" element={<p>crm</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  crmResolvedTheme = "light";
  root().className = "";
  root().removeAttribute("data-store-theme");
  root().style.colorScheme = "";
});
afterEach(() => cleanup());

describe("configuração do tema por loja", () => {
  it("sem configuração a loja fica clara e sem escolha do visitante (identidade atual)", () => {
    expect(parseProductPageConfig(STORE_CONFIG[WS_B]).store_theme).toEqual(DEFAULT_STORE_THEME);
    expect(parseProductPageConfig(null).store_theme).toEqual({ default_mode: "light", visitor_toggle: false });
    expect(parseStoreThemeConfig({ default_mode: "roxo", visitor_toggle: "sim" })).toEqual(DEFAULT_STORE_THEME);
    expect(parseProductPageConfig(STORE_CONFIG[WS_A]).store_theme).toEqual({ default_mode: "dark", visitor_toggle: true });
  });

  it("a escolha do visitante só conta se a loja deixar escolher", () => {
    expect(resolveStoreTheme({ default_mode: "dark", visitor_toggle: true }, "light")).toBe("light");
    expect(resolveStoreTheme({ default_mode: "light", visitor_toggle: false }, "dark")).toBe("light");
    expect(resolveStoreTheme({ default_mode: "dark", visitor_toggle: false }, null)).toBe("dark");
  });

  it("guardar a ficha não apaga o tema e guardar o tema não mexe no resto", () => {
    const stored = { store_theme: { default_mode: "dark", visitor_toggle: true }, campo_futuro: 1, bundles_enabled: true };
    const form = { ...parseProductPageConfig({}), bundles_enabled: false }; // store_theme do formulário = claro (desatualizado)
    const saved = mergeProductPageSave(stored, form);
    expect(saved.store_theme).toEqual({ default_mode: "dark", visitor_toggle: true });
    expect(saved.bundles_enabled).toBe(false);
    expect(saved.campo_futuro).toBe(1);

    const themed = mergeStoreThemeSave({ bundles_enabled: false, exit_popup: { enabled: true } }, { default_mode: "dark", visitor_toggle: false });
    expect(themed).toEqual({ bundles_enabled: false, exit_popup: { enabled: true }, store_theme: { default_mode: "dark", visitor_toggle: false } });
  });
});

describe("duas lojas com temas diferentes no browser", () => {
  it("loja A abre escura em catálogo, ficha e checkout; loja B abre clara; o CRM não muda", () => {
    crmResolvedTheme = "light";
    localStorage.setItem("theme", "light"); // escolha do CRM (next-themes)

    for (const path of ["/store/loja-a", "/store/loja-a/product/p1", "/store/loja-a/checkout"]) {
      const { unmount } = renderStore(path);
      expect(root().classList.contains("dark")).toBe(true);
      expect(root().classList.contains("light")).toBe(false);
      expect(root().getAttribute("data-store-theme")).toBe("dark");
      expect(root().style.colorScheme).toBe("dark");
      unmount();
    }

    const { unmount } = renderStore("/store/loja-b");
    expect(root().classList.contains("light")).toBe(true);
    expect(root().classList.contains("dark")).toBe(false);
    unmount();

    expect(localStorage.getItem("theme")).toBe("light");
  });

  it("um utilizador com o CRM escuro vê a loja B clara e volta ao CRM escuro ao sair", () => {
    crmResolvedTheme = "dark";
    localStorage.setItem("theme", "dark");
    root().classList.add("dark");

    renderStore("/store/loja-b/checkout");
    expect(root().classList.contains("light")).toBe(true);
    expect(root().classList.contains("dark")).toBe(false);

    fireEvent.click(screen.getByText("ir CRM"));
    expect(screen.getByText("crm")).toBeTruthy();
    expect(root().classList.contains("dark")).toBe(true);
    expect(root().hasAttribute("data-store-theme")).toBe(false);
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  it("passar da loja A para a loja B no mesmo separador aplica o tema da loja B", () => {
    renderStore("/store/loja-a");
    expect(root().getAttribute("data-store-theme")).toBe("dark");
    fireEvent.click(screen.getByText("ir loja B"));
    expect(screen.getByText("checkout")).toBeTruthy();
    expect(root().getAttribute("data-store-theme")).toBe("light");
  });

  it("o visitante muda o tema da loja A sem afetar a loja B nem o CRM", () => {
    localStorage.setItem("theme", "light");
    const { unmount } = renderStore("/store/loja-a");
    const toggle = screen.getByRole("button", { name: "Mudar para tema claro" });
    fireEvent.click(toggle);
    expect(root().getAttribute("data-store-theme")).toBe("light");
    expect(localStorage.getItem(storeThemeVisitorKey(WS_A))).toBe("light");
    expect(screen.getByRole("button", { name: "Mudar para tema escuro" })).toBeTruthy();
    unmount();

    // A escolha persiste para a loja A
    const again = renderStore("/store/loja-a/product/p1");
    expect(root().getAttribute("data-store-theme")).toBe("light");
    again.unmount();

    // Loja B não deixa escolher: sem botão, e uma escolha antiga guardada para B é ignorada
    localStorage.setItem(storeThemeVisitorKey(WS_B), "dark");
    renderStore("/store/loja-b");
    expect(screen.queryByTestId("store-theme-toggle")).toBeNull();
    expect(root().getAttribute("data-store-theme")).toBe("light");
    expect(localStorage.getItem(storeThemeVisitorKey(WS_B))).toBe("dark");
    expect(localStorage.getItem("theme")).toBe("light");
  });

  it("se o tema do CRM reescrever a classe enquanto a loja está aberta, a loja mantém o seu tema", async () => {
    renderStore("/store/loja-a");
    await act(async () => {
      root().classList.remove("dark");
      root().classList.add("light");
      await Promise.resolve();
    });
    expect(root().classList.contains("dark")).toBe(true);
    expect(root().classList.contains("light")).toBe(false);
  });
});

/* ── Contraste dos tokens nos dois temas (WCAG 2.1 AA) ─────────────────────── */

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}
function luminance([r, g, b]: [number, number, number]) {
  const c = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
}
function contrast(a: string, b: string) {
  const parse = (v: string) => {
    const [h, s, l] = v.replace(/%/g, "").trim().split(/\s+/).map(Number);
    return hslToRgb(h, s, l);
  };
  const x = luminance(parse(a));
  const y = luminance(parse(b));
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function tokensOf(css: string, selector: RegExp): Record<string, string> {
  const m = css.match(selector);
  if (!m) throw new Error(`bloco não encontrado: ${selector}`);
  const out: Record<string, string> = {};
  for (const [, name, value] of m[1].matchAll(/--([a-z-]+):\s*([^;]+);/g)) out[name] = value.replace(/\/\*.*?\*\//g, "").trim();
  return out;
}

describe("contraste e foco nos dois temas da loja", () => {
  const css = readFileSync(resolve(__dirname, "../../index.css"), "utf8");
  const light = tokensOf(css, /@layer base \{\s*:root \{([\s\S]*?)\n {2}\}/);
  const dark = tokensOf(css, /\n {2}\.dark \{([\s\S]*?)\n {2}\}/);

  const TEXT_PAIRS: Array<[string, string]> = [
    ["foreground", "background"],
    ["card-foreground", "card"],
    ["popover-foreground", "popover"],
    ["muted-foreground", "background"],
    ["muted-foreground", "card"],
    ["primary-foreground", "primary"],
    ["secondary-foreground", "secondary"],
  ];

  for (const [name, tokens] of [["claro", light], ["escuro", dark]] as const) {
    it(`tema ${name}: texto com contraste ≥ 4,5:1`, () => {
      for (const [fg, bg] of TEXT_PAIRS) {
        expect(tokens[fg], `--${fg}`).toBeTruthy();
        expect(contrast(tokens[fg], tokens[bg]), `${fg} sobre ${bg}`).toBeGreaterThanOrEqual(4.5);
      }
    });

    it(`tema ${name}: anel de foco visível (≥ 3:1 sobre fundo e cartão)`, () => {
      expect(contrast(tokens.ring, tokens.background)).toBeGreaterThanOrEqual(3);
      expect(contrast(tokens.ring, tokens.card)).toBeGreaterThanOrEqual(3);
    });
  }

  it("a loja tem um indicador de foco por omissão para elementos sem anel próprio", () => {
    expect(css).toMatch(/:where\(html\[data-store-theme\]\)[^{]*:focus-visible\s*\{\s*outline: 2px solid hsl\(var\(--ring\)\)/);
  });
});
