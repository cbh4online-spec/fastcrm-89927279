/**
 * «Completar fichas» em massa com o mesmo resultado da edição de um produto:
 * junta a pesquisa pelo código («Pesquisar ficha e fotos na internet pelo código»)
 * e os dados técnicos do «Preencher com IA (AI Commerce)».
 *
 * Regras iguais às do formulário de edição: só preenche o que está vazio.
 * O nome só é substituído quando é apenas o SKU.
 */
export interface CodeSearchResult {
  found?: boolean;
  technicalName?: string;
  commercialName?: string;
  name?: string;
  technicalDescription?: string;
  commercialDescription?: string;
  description?: string;
  category?: string;
  specifications?: Record<string, unknown> | null;
}

export interface TechnicalSuggestion {
  brand?: string | null;
  manufacturer?: string | null;
  model?: string | null;
  warranty_months?: number | null;
  warranty_type?: string | null;
  specifications?: Record<string, unknown> | null;
}

export interface ProductSnapshot {
  name?: string | null;
  sku?: string | null;
  short_description?: string | null;
  category?: string | null;
  brand?: string | null;
  manufacturer?: string | null;
  model?: string | null;
  warranty_months?: number | null;
  warranty_type?: string | null;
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
      if (candidate) patch.name = candidate.slice(0, 200);
    }
    if (blank(product.short_description)) {
      const description = (search.technicalDescription || search.description || search.commercialDescription || "").trim();
      if (description) patch.short_description = description;
    }
    if (blank(product.category) && !blank(search.category)) patch.category = String(search.category).trim();
  }

  if (technical) {
    if (blank(product.brand) && !blank(technical.brand)) patch.brand = String(technical.brand).trim();
    if (blank(product.manufacturer) && !blank(technical.manufacturer)) patch.manufacturer = String(technical.manufacturer).trim();
    if (blank(product.model) && !blank(technical.model)) patch.model = String(technical.model).trim();
    if (!product.warranty_months && typeof technical.warranty_months === "number" && technical.warranty_months > 0) {
      patch.warranty_months = Math.round(technical.warranty_months);
    }
    if (blank(product.warranty_type) && !blank(technical.warranty_type)) patch.warranty_type = String(technical.warranty_type).trim();
  }

  // Especificações: as existentes mantêm-se; só entram chaves novas.
  const current = asSpecs(product.specifications);
  const merged = { ...current };
  for (const source of [asSpecs(search?.found === false ? null : search?.specifications), asSpecs(technical?.specifications)]) {
    for (const [key, value] of Object.entries(source)) {
      if (!(key in merged)) merged[key] = value;
    }
  }
  if (Object.keys(merged).length > Object.keys(current).length) patch.specifications = merged;

  return patch;
}
