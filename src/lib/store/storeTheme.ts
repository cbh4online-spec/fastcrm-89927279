/**
 * Tema claro/escuro da loja online, por loja (store_settings.product_page_config.store_theme).
 *
 * Independente do tema da área CRM: o CRM guarda a escolha do utilizador no next-themes
 * (localStorage «theme»); a loja nunca lê nem escreve essa chave. Enquanto uma página
 * /store/:slug/* está aberta, a classe do <html> segue o tema da loja e, ao sair, volta
 * ao tema do CRM.
 *
 * Por omissão a loja é clara e o visitante não escolhe — é o aspeto que todas as lojas
 * já tinham para visitantes sem sessão no CRM.
 */
import { safeStorageGet, safeStorageSet } from "@/lib/browser/safeBrowser";

export type StoreThemeMode = "light" | "dark";

export interface StoreThemeConfig {
  /** Tema com que a loja abre. */
  default_mode: StoreThemeMode;
  /** Mostrar ao visitante um botão para alternar (a escolha fica só no browser dele, por loja). */
  visitor_toggle: boolean;
}

export const DEFAULT_STORE_THEME: StoreThemeConfig = {
  default_mode: "light",
  visitor_toggle: false,
};

export function isStoreThemeMode(v: unknown): v is StoreThemeMode {
  return v === "light" || v === "dark";
}

export function parseStoreThemeConfig(raw: unknown): StoreThemeConfig {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    default_mode: isStoreThemeMode(obj["default_mode"]) ? obj["default_mode"] : DEFAULT_STORE_THEME.default_mode,
    visitor_toggle: typeof obj["visitor_toggle"] === "boolean" ? obj["visitor_toggle"] : DEFAULT_STORE_THEME.visitor_toggle,
  };
}

/** Escolha do visitante, por loja (workspace). Nunca a chave «theme» do CRM. */
export function storeThemeVisitorKey(workspaceId: string): string {
  return `fastcrm_store_theme:${workspaceId}`;
}

/** Último tema mostrado nesta loja, só para evitar um piscar antes de as definições chegarem. */
export function storeThemeCacheKey(workspaceId: string): string {
  return `fastcrm_store_theme_default:${workspaceId}`;
}

export function readVisitorStoreTheme(workspaceId: string): StoreThemeMode | null {
  if (!workspaceId) return null;
  const v = safeStorageGet("local", storeThemeVisitorKey(workspaceId));
  return isStoreThemeMode(v) ? v : null;
}

export function writeVisitorStoreTheme(workspaceId: string, mode: StoreThemeMode): void {
  if (!workspaceId) return;
  safeStorageSet("local", storeThemeVisitorKey(workspaceId), mode);
}

export function readCachedStoreDefault(workspaceId: string): StoreThemeMode | null {
  if (!workspaceId) return null;
  const v = safeStorageGet("local", storeThemeCacheKey(workspaceId));
  return isStoreThemeMode(v) ? v : null;
}

export function writeCachedStoreDefault(workspaceId: string, mode: StoreThemeMode): void {
  if (!workspaceId) return;
  safeStorageSet("local", storeThemeCacheKey(workspaceId), mode);
}

/**
 * Tema efetivo: a escolha do visitante só conta se a loja deixar escolher;
 * caso contrário, o tema predefinido da loja.
 */
export function resolveStoreTheme(config: StoreThemeConfig, visitorChoice: StoreThemeMode | null): StoreThemeMode {
  if (config.visitor_toggle && visitorChoice) return visitorChoice;
  return config.default_mode;
}

/** Aplica o tema da loja ao elemento raiz (classe + color-scheme + data-store-theme). */
export function applyStoreThemeToRoot(root: HTMLElement, mode: StoreThemeMode): void {
  const other = mode === "dark" ? "light" : "dark";
  if (root.classList.contains(other)) root.classList.remove(other);
  if (!root.classList.contains(mode)) root.classList.add(mode);
  if (root.style.colorScheme !== mode) root.style.colorScheme = mode;
  if (root.getAttribute("data-store-theme") !== mode) root.setAttribute("data-store-theme", mode);
}

/** Repõe o tema do CRM ao sair da loja. */
export function restoreCrmThemeOnRoot(root: HTMLElement, crmMode: StoreThemeMode): void {
  root.removeAttribute("data-store-theme");
  root.classList.remove("light", "dark");
  root.classList.add(crmMode);
  root.style.colorScheme = crmMode;
}

export function rootHasStoreTheme(root: HTMLElement, mode: StoreThemeMode): boolean {
  const other = mode === "dark" ? "light" : "dark";
  return (
    root.classList.contains(mode) &&
    !root.classList.contains(other) &&
    root.getAttribute("data-store-theme") === mode
  );
}
