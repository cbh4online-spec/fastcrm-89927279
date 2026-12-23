import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Outlet, useLocation, useParams } from "@/lib/router-compat";
import { useTheme } from "next-themes";
import { StoreFavicon } from "@/components/store/StoreFavicon";
import { StoreMetaPixel } from "@/components/store/StoreMetaPixel";
import { StoreWhatsAppButton } from "@/components/store/StoreWhatsAppButton";
import { useResolveStoreWorkspace } from "@/hooks/useResolveStoreWorkspace";
import { useProductPageConfig } from "@/hooks/store/useProductPageConfig";
import {
  applyStoreThemeToRoot,
  DEFAULT_STORE_THEME,
  readCachedStoreDefault,
  readVisitorStoreTheme,
  resolveStoreTheme,
  restoreCrmThemeOnRoot,
  rootHasStoreTheme,
  writeCachedStoreDefault,
  writeVisitorStoreTheme,
  type StoreThemeConfig,
  type StoreThemeMode,
} from "@/lib/store/storeTheme";

interface StoreThemeContextValue {
  mode: StoreThemeMode;
  canToggle: boolean;
  toggle: () => void;
}

const StoreThemeContext = createContext<StoreThemeContextValue | null>(null);

/** Tema da loja atual; null fora de uma loja (ex.: páginas do CRM). */
export function useStoreTheme(): StoreThemeContextValue | null {
  return useContext(StoreThemeContext);
}

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Aplica o tema da loja ao <html> enquanto a loja está aberta, sem chamar o setTheme do
 * next-themes (que gravaria a escolha como tema do CRM). Diálogos e o carrinho lateral
 * são renderizados fora da árvore (portais), por isso o tema tem de estar no <html>.
 * Ao sair da loja, repõe o tema atual do CRM.
 */
export function StoreThemeProvider({
  workspaceId,
  config,
  configReady,
  children,
}: {
  workspaceId: string;
  config: StoreThemeConfig;
  configReady: boolean;
  children: ReactNode;
}) {
  const { resolvedTheme } = useTheme();
  const crmModeRef = useRef<StoreThemeMode>("light");
  crmModeRef.current = resolvedTheme === "dark" ? "dark" : "light";

  const [visitorChoice, setVisitorChoice] = useState<StoreThemeMode | null>(() => readVisitorStoreTheme(workspaceId));
  useEffect(() => {
    setVisitorChoice(readVisitorStoreTheme(workspaceId));
  }, [workspaceId]);

  // Antes de as definições chegarem, usa o último tema mostrado nesta loja (ou claro),
  // para não piscar; depois manda sempre a configuração da loja.
  const mode: StoreThemeMode = configReady
    ? resolveStoreTheme(config, visitorChoice)
    : readCachedStoreDefault(workspaceId) ?? DEFAULT_STORE_THEME.default_mode;

  useEffect(() => {
    if (configReady && workspaceId) writeCachedStoreDefault(workspaceId, mode);
  }, [configReady, workspaceId, mode]);

  useIsoLayoutEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    applyStoreThemeToRoot(root, mode);
    // O next-themes pode voltar a escrever a classe (mudança noutro separador ou do sistema).
    const observer = typeof MutationObserver !== "undefined"
      ? new MutationObserver(() => {
          if (!rootHasStoreTheme(root, mode)) applyStoreThemeToRoot(root, mode);
        })
      : null;
    observer?.observe(root, { attributes: true, attributeFilter: ["class", "style", "data-store-theme"] });
    return () => observer?.disconnect();
  }, [mode]);

  // Só ao desmontar a loja: devolve o <html> ao tema do CRM.
  useEffect(() => {
    return () => {
      if (typeof document !== "undefined") restoreCrmThemeOnRoot(document.documentElement, crmModeRef.current);
    };
  }, []);

  const canToggle = configReady && config.visitor_toggle;
  const toggle = useCallback(() => {
    if (!canToggle) return;
    const next: StoreThemeMode = mode === "dark" ? "light" : "dark";
    writeVisitorStoreTheme(workspaceId, next);
    setVisitorChoice(next);
  }, [canToggle, mode, workspaceId]);

  const value = useMemo(() => ({ mode, canToggle, toggle }), [mode, canToggle, toggle]);
  return <StoreThemeContext.Provider value={value}>{children}</StoreThemeContext.Provider>;
}

/** Rota-mãe de /store/:workspaceSlug/*: resolve a loja e aplica o seu tema a todas as páginas. */
export function StoreThemeLayout() {
  const { workspaceSlug } = useParams<{ workspaceSlug: string }>();
  const { workspaceId } = useResolveStoreWorkspace(workspaceSlug);
  const { data, isPlaceholderData, isSuccess } = useProductPageConfig(workspaceId || undefined);
  const { pathname } = useLocation();
  const configReady = !!workspaceId && isSuccess && !isPlaceholderData;
  const config = data?.store_theme ?? DEFAULT_STORE_THEME;

  return (
    <StoreThemeProvider workspaceId={workspaceId || ""} config={config} configReady={configReady}>
      <StoreFavicon url={data?.favicon_url ?? ""} />
      <StoreMetaPixel workspaceId={workspaceId || ""} />
      <Outlet />
      {/* Na ficha de produto é a própria página que o mostra, com o produto na mensagem. */}
      {!pathname.includes("/product/") && <StoreWhatsAppButton workspaceId={workspaceId || undefined} />}
    </StoreThemeProvider>
  );
}
