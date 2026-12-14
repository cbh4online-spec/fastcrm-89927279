/**
 * Alterações a gravar num produto com o mesmo resultado que o botão
 * «Preencher com IA (AI Commerce)» da edição de um produto, seguido de Guardar
 * (ver AICommerceAssistantPanel.applyAll e CreateProductDialog).
 *
 * - Nome ← título comercial da IA.
 * - Descrição curta ← descrição curta da IA.
 * - Categoria ← só quando corresponde a UMA categoria existente (nunca cria categorias).
 * - Descrição comercial, benefícios, funcionalidades, casos de uso, público-alvo,
 *   problema resolvido, SEO e schema ← conteúdo da IA.
 * - Marca, fabricante, modelo, garantia e especificações ← só em campos vazios.
 *
 * - MPN ← o SKU, só quando o MPN está vazio (nos artigos de marca o SKU é a
 *   referência do fabricante; decisão do utilizador, 14/12/2026).
 *
 * Nunca toca em preços, stock ou GTIN/EAN (a IA inventaria códigos de barras).
 */
import type { AICommerceSuggestion } from "@/components/products/AICommerceAssistantPanel";
import { findUniqueCategoryByName } from "@/lib/products/categoryOptions";
import { buildEditParityPatch, type ProductSnapshot } from "@/lib/products/editParityPatch";

export interface CategoryRef {
  id: string;
  name: string;
}

const filled = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

export function buildButtonParityUpdate(
  product: ProductSnapshot & { mpn?: string | null },
  suggestion: AICommerceSuggestion,
  categories: CategoryRef[],
): Record<string, unknown> {
  const update: Record<string, unknown> = {};

  if (filled(suggestion.ai_title)) update.name = suggestion.ai_title.trim().slice(0, 200);
  if (filled(suggestion.ai_short_description)) update.short_description = suggestion.ai_short_description;

  if (filled(suggestion.ai_category)) {
    const match = findUniqueCategoryByName(suggestion.ai_category, categories);
    if (match) {
      update.category = match.name;
      update.store_category_id = match.id;
    }
  }

  if (filled(suggestion.ai_long_description)) update.commercial_description = suggestion.ai_long_description;
  if (suggestion.main_benefits?.length) update.main_benefits = suggestion.main_benefits;
  if (suggestion.ai_key_features?.length) update.features = suggestion.ai_key_features;
  if (suggestion.ai_use_cases?.length) update.use_cases = suggestion.ai_use_cases;
  if (filled(suggestion.ai_target_audience)) update.target_audience = suggestion.ai_target_audience;
  if (filled(suggestion.ai_problem_solved)) update.problem_solved = suggestion.ai_problem_solved;
  if (filled(suggestion.seo_title)) update.seo_title = suggestion.seo_title;
  if (filled(suggestion.seo_description)) update.seo_description = suggestion.seo_description;
  if (filled(suggestion.schema_type)) update.schema_type = suggestion.schema_type;

  Object.assign(update, buildEditParityPatch(product, null, suggestion));

  if (!filled(product.mpn) && filled(product.sku)) update.mpn = product.sku.trim().slice(0, 70);

  return update;
}
