/**
 * Leitura das categorias e fichas de uma loja para /llms.txt e /sitemap.xml.
 * Partilhada por store-public-files e store-sitemap, para os dois darem o mesmo sitemap.
 */
import type { PublicFilesCategory, PublicFilesProduct } from "./storePublicFiles.ts";

/** Colunas de store_settings que os ficheiros públicos usam (PublicFilesStore). */
export const STORE_FILES_COLUMNS =
  "workspace_id, store_name, store_description, store_slug, custom_domain, prices_include_vat, vat_rate, seller_legal_name, seller_tax_id, seller_address, delivery_business_days, store_policies, business_page, product_page_config";

const PAGE = 1000;
const MAX_CATEGORIES = 5000;
const MAX_PRODUCTS = 50000;

/** `admin` lê as categorias; `pub` lê como visitante anónimo, para só entrar o que a loja mostra. */
export async function loadStoreCatalogue(
  // deno-lint-ignore no-explicit-any
  admin: any,
  // deno-lint-ignore no-explicit-any
  pub: any,
  workspaceId: string,
): Promise<{ categories: PublicFilesCategory[]; products: PublicFilesProduct[] }> {
  const categories: PublicFilesCategory[] = [];
  for (let from = 0; from < MAX_CATEGORIES; from += PAGE) {
    const { data, error } = await admin
      .from("product_categories")
      .select("id, workspace_id, parent_id, name, slug, position, store_visible, is_active")
      .eq("workspace_id", workspaceId)
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    categories.push(...((data ?? []) as PublicFilesCategory[]));
    if (!data || data.length < PAGE) break;
  }

  const products: PublicFilesProduct[] = [];
  for (let from = 0; from < MAX_PRODUCTS; from += PAGE) {
    const { data, error } = await pub
      .from("public_store_products")
      .select(
        "id, workspace_id, name, store_slug, short_description, images, updated_at, stock_status, track_stock, stock_quantity, stock_reserved, store_category_id, store_availability:metadata->store_availability",
      )
      .eq("workspace_id", workspaceId)
      .eq("store_published", true)
      .eq("status", "active")
      .eq("ai_commerce_gate_blocked", false)
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    products.push(...((data ?? []) as PublicFilesProduct[]));
    if (!data || data.length < PAGE) break;
  }
  return { categories, products };
}
