// Dados com que a página de uma loja abre, enviados já no HTML (função store-page-meta) para o browser não
// ter de esperar pelo código e depois por três idas ao servidor. Partilhado com o browser
// (src/lib/store/storeBoot.ts). Só leva o que qualquer visitante já lê da loja.

/** Id do <script> com os dados. */
export const STORE_BOOT_ID = "store-boot";

/** Colunas da ficha de produto na loja (vista public_store_products). */
export const STORE_PRODUCT_COLUMNS =
  "id, store_slug, name, product_type, category, base_price, tax_included, tax_rate_estimate_pct, currency, billing_type, short_description, commercial_description, images, primary_image_index, benefits, sku, stock_status, stock_quantity, stock_reserved, track_stock, store_featured, store_sort_order, store_category_id, specifications, demo_video_url, workspace_id, created_at, product_condition, price_on_request, compare_at_price, promo_start_at, promo_end_at, promo_label, lowest_price_30d, metadata, seo_title, seo_description, schema_type, canonical_url, package_contents, brand, mpn, gtin, barcode, main_benefits, features, target_audience, problem_solved, use_cases";

export interface StoreBoot {
  /** Quando foram lidos (ms): o HTML fica até 10 minutos em cache e a página volta a pedi-los. */
  at: number;
  workspaceId: string;
  slug: string;
  /** Linha de public_store_settings. */
  settings: Record<string, unknown>;
  /** Resposta de get_public_store_template (null = sem template publicado). */
  template: unknown;
  /** Página de categoria: qual é, para não esperar pela árvore das categorias. */
  category?: { id: string; slug: string };
  /** Ficha: linha de public_store_products com STORE_PRODUCT_COLUMNS. */
  product?: Record<string, unknown>;
}

export interface BootImage {
  desktop: string;
  mobile: string;
}

const httpsUrl = (value: unknown) =>
  typeof value === "string" && /^https:\/\/[^\s\\"'<>]+$/.test(value)
    ? value
    : "";

/** Imagem do primeiro slide, quando a página inicial publicada a mostra. */
export function firstSlideImage(template: unknown): BootImage | null {
  const config = template as { slides?: unknown; sections?: unknown } | null;
  const slide = Array.isArray(config?.slides) ? config.slides[0] : undefined;
  const hero = Array.isArray(config?.sections)
    ? config.sections.find((s) => s?.id === "hero")
    : undefined;
  if (!hero || hero.visible === false) return null;
  const mobile = httpsUrl(slide?.mobileImageUrl);
  const desktop = httpsUrl(slide?.imageUrl) || mobile;
  return desktop ? { desktop, mobile: mobile || desktop } : null;
}

/** Imagem com que a ficha de produto abre. */
export function productMainImage(
  product:
    { images?: unknown; primary_image_index?: unknown } | null | undefined,
): BootImage | null {
  const images = Array.isArray(product?.images) ? product.images : [];
  const index = Number(product?.primary_image_index ?? 0);
  const url = httpsUrl(images[index] || images[0]);
  return url ? { desktop: url, mobile: url } : null;
}

const attr = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

/** Etiquetas para o <head>: a imagem principal, pedida já, e os dados. */
export function renderStoreBoot(boot: StoreBoot, image: BootImage | null) {
  const preload = (url: string, media = "") =>
    `<link rel="preload" as="image" fetchpriority="high" href="${attr(url)}"${media ? ` media="${media}"` : ""}/>`;
  const links = !image
    ? []
    : image.desktop === image.mobile
      ? [preload(image.desktop)]
      : // O mesmo limite do <source> de HomeSlides.
        [
          preload(image.mobile, "(max-width: 639px)"),
          preload(image.desktop, "(min-width: 640px)"),
        ];
  // «<» escapado para o JSON nunca fechar a etiqueta <script>.
  const data = JSON.stringify(boot).replace(/</g, "\\u003c");
  return [
    ...links,
    `<script type="application/json" id="${STORE_BOOT_ID}">${data}</script>`,
  ].join("\n");
}
