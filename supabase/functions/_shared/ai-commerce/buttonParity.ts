/**
 * Regras partilhadas do «Completar fichas» (browser e servidor).
 *
 * 1) buildEditParityPatch: igual à edição de um produto — junta a pesquisa pelo
 *    código («Pesquisar ficha e fotos na internet pelo código») e os dados técnicos
 *    do «Preencher com IA (AI Commerce)»; só preenche o que está vazio e o nome só
 *    é substituído quando é apenas o SKU.
 *
 * 2) buildButtonParityUpdate: o mesmo resultado que o botão «Preencher com IA
 *    (AI Commerce)» seguido de Guardar (ver AICommerceAssistantPanel.applyAll):
 *    - Nome ← título comercial da IA; descrição curta ← a da IA.
 *    - Categoria ← só quando corresponde a UMA categoria existente (nunca cria).
 *    - Descrição comercial, benefícios, funcionalidades, casos de uso, público-alvo,
 *      problema resolvido, SEO e schema ← conteúdo da IA.
 *    - Marca, fabricante, modelo, garantia e especificações ← só em campos vazios.
 *    - MPN ← o SKU, só quando o MPN está vazio (decisão do utilizador, 14/12/2026).
 *
 * Nunca toca em preços, stock ou GTIN/EAN (a IA inventaria códigos de barras).
 *
 * Usado em src/lib/products (hook do browser) e em ai-commerce-bulk-worker
 * (processamento no servidor), para que os dois caminhos gravem o mesmo.
 */
export interface CodeSearchResult {
  found?: boolean | undefined;
  technicalName?: string | undefined;
  commercialName?: string | undefined;
  name?: string | undefined;
  technicalDescription?: string | undefined;
  commercialDescription?: string | undefined;
  description?: string | undefined;
  category?: string | undefined;
  specifications?: Record<string, unknown> | null | undefined;
}

export interface TechnicalSuggestion {
  brand?: string | null | undefined;
  manufacturer?: string | null | undefined;
  model?: string | null | undefined;
  warranty_months?: number | null | undefined;
  warranty_type?: string | null | undefined;
  specifications?: Record<string, unknown> | null | undefined;
}

export interface ProductSnapshot {
  name?: string | null | undefined;
  sku?: string | null | undefined;
  short_description?: string | null | undefined;
  category?: string | null | undefined;
  brand?: string | null | undefined;
  manufacturer?: string | null | undefined;
  model?: string | null | undefined;
  warranty_months?: number | null | undefined;
  warranty_type?: string | null | undefined;
  specifications?: unknown;
}

const alnum = (value: string | null | undefined) => (value ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const blank = (value: unknown) => value === null || value === undefined || (typeof value === "string" && value.trim() === "");

/** O nome ainda é o valor de recurso (igual ao SKU)? */
export function nameIsSku(product: Pick<ProductSnapshot, "name" | "sku">): boolean {
  const sku = alnum(product.sku);
  return sku.length > 0 && alnum(product.name) === sku;
}

/** A pesquisa pelo código só é precisa quando falta o nome real, a descrição ou as especificações. */
export function needsCodeSearch(product: ProductSnapshot): boolean {
  if (blank(product.sku)) return false;
  return nameIsSku(product) || blank(product.short_description) || Object.keys(asSpecs(product.specifications)).length === 0;
}

function asSpecs(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, string> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (typeof raw !== "string" && typeof raw !== "number" && typeof raw !== "boolean") continue;
    const text = String(raw).trim();
    if (key.trim() && text) out[key] = text;
  }
  return out;
}

export function buildEditParityPatch(
  product: ProductSnapshot,
  search: CodeSearchResult | null,
  technical: TechnicalSuggestion | null,
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};

  if (search?.found !== false && search) {
    if (nameIsSku(product)) {
      const candidate = [search.technicalName, search.name, search.commercialName]
        .map((n) => (n ?? "").trim())
        .find((n) => n.length >= 4 && alnum(n) !== alnum(product.sku));
      if (candidate) patch["name"] = candidate.slice(0, 200);
    }
    if (blank(product.short_description)) {
      const description = (search.technicalDescription || search.description || search.commercialDescription || "").trim();
      if (description) patch["short_description"] = description;
    }
    if (blank(product.category) && !blank(search.category)) patch["category"] = String(search.category).trim();
  }

  if (technical) {
    if (blank(product.brand) && !blank(technical.brand)) patch["brand"] = String(technical.brand).trim();
    if (blank(product.manufacturer) && !blank(technical.manufacturer)) patch["manufacturer"] = String(technical.manufacturer).trim();
    if (blank(product.model) && !blank(technical.model)) patch["model"] = String(technical.model).trim();
    if (!product.warranty_months && typeof technical.warranty_months === "number" && technical.warranty_months > 0) {
      patch["warranty_months"] = Math.round(technical.warranty_months);
    }
    if (blank(product.warranty_type) && !blank(technical.warranty_type)) patch["warranty_type"] = String(technical.warranty_type).trim();
  }

  // Especificações: as existentes mantêm-se; só entram chaves novas.
  const current = asSpecs(product.specifications);
  const merged = { ...current };
  for (const source of [asSpecs(search?.found === false ? null : search?.specifications), asSpecs(technical?.specifications)]) {
    for (const [key, value] of Object.entries(source)) {
      if (!(key in merged)) merged[key] = value;
    }
  }
  if (Object.keys(merged).length > Object.keys(current).length) patch["specifications"] = merged;

  return patch;
}

export interface ButtonParitySuggestion extends TechnicalSuggestion {
  ai_title?: string | null | undefined;
  ai_short_description?: string | null | undefined;
  ai_category?: string | null | undefined;
  ai_long_description?: string | null | undefined;
  main_benefits?: string[] | null | undefined;
  ai_key_features?: string[] | null | undefined;
  ai_use_cases?: string[] | null | undefined;
  ai_target_audience?: string | null | undefined;
  ai_problem_solved?: string | null | undefined;
  seo_title?: string | null | undefined;
  seo_description?: string | null | undefined;
  schema_type?: string | null | undefined;
}

const normName = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();

/** Categoria existente com este nome, só quando há UMA correspondência exata (sem maiúsculas/espaços). */
export function findUniqueCategoryByName<T extends { name: string }>(name: string | null | undefined, categories: T[]): T | null {
  const n = normName(name);
  if (!n) return null;
  const hits = categories.filter((c) => normName(c.name) === n);
  return hits.length === 1 ? hits[0]! : null;
}

export interface CategoryRef {
  id: string;
  name: string;
}

const filled = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

export function buildButtonParityUpdate(
  product: ProductSnapshot & { mpn?: string | null | undefined },
  suggestion: ButtonParitySuggestion,
  categories: CategoryRef[],
): Record<string, unknown> {
  const update: Record<string, unknown> = {};

  if (filled(suggestion.ai_title)) update["name"] = suggestion.ai_title.trim().slice(0, 200);
  if (filled(suggestion.ai_short_description)) update["short_description"] = suggestion.ai_short_description;

  if (filled(suggestion.ai_category)) {
    const match = findUniqueCategoryByName(suggestion.ai_category, categories);
    if (match) {
      update["category"] = match.name;
      update["store_category_id"] = match.id;
    }
  }

  if (filled(suggestion.ai_long_description)) update["commercial_description"] = suggestion.ai_long_description;
  if (suggestion.main_benefits?.length) update["main_benefits"] = suggestion.main_benefits;
  if (suggestion.ai_key_features?.length) update["features"] = suggestion.ai_key_features;
  if (suggestion.ai_use_cases?.length) update["use_cases"] = suggestion.ai_use_cases;
  if (filled(suggestion.ai_target_audience)) update["target_audience"] = suggestion.ai_target_audience;
  if (filled(suggestion.ai_problem_solved)) update["problem_solved"] = suggestion.ai_problem_solved;
  if (filled(suggestion.seo_title)) update["seo_title"] = suggestion.seo_title;
  if (filled(suggestion.seo_description)) update["seo_description"] = suggestion.seo_description;
  if (filled(suggestion.schema_type)) update["schema_type"] = suggestion.schema_type;

  Object.assign(update, buildEditParityPatch(product, null, suggestion));

  if (!filled(product.mpn) && filled(product.sku)) update["mpn"] = product.sku.trim().slice(0, 70);

  return update;
}
