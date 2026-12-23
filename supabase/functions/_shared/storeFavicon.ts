// Partilhado com a loja (src/lib/store/storeFavicon.ts reexporta) e com store-page-meta. Sem dependências.
/**
 * Ícone do separador do browser (favicon) de cada loja, em
 * store_settings.product_page_config.favicon_url. Vazio = ícone da plataforma.
 */
export function parseFaviconUrl(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const value = raw.trim();
  if (!value || value.length > 1000 || /[\s"'<>]/.test(value)) return "";
  try {
    return new URL(value).protocol === "https:" ? value : "";
  } catch {
    return "";
  }
}
