/**
 * Separadores da ficha pública no modo «Técnico (separadores)».
 * Ordem fixa; um separador sem dados não existe; o ativo vive no endereço (#tab=…).
 */
export const PRODUCT_TABS = [
  { id: "descricao", label: "Descrição" },
  { id: "especificacoes", label: "Especificações" },
  { id: "conteudo", label: "Conteúdo da embalagem" },
  { id: "documentos", label: "Documentos" },
] as const;

export type ProductTabId = (typeof PRODUCT_TABS)[number]["id"];

export interface ProductTabData {
  hasDescription: boolean;
  hasSpecs: boolean;
  hasPackageContents: boolean;
  hasDocuments: boolean;
}

/** Separadores com dados, pela ordem fixa. */
export function visibleProductTabs(data: ProductTabData): ProductTabId[] {
  const has: Record<ProductTabId, boolean> = {
    descricao: data.hasDescription,
    especificacoes: data.hasSpecs,
    conteudo: data.hasPackageContents,
    documentos: data.hasDocuments,
  };
  return PRODUCT_TABS.map((t) => t.id).filter((id) => has[id]);
}

export function productTabLabel(id: ProductTabId): string {
  return PRODUCT_TABS.find((t) => t.id === id)!.label;
}

const HASH_PREFIX = "#tab=";

export function productTabHash(id: ProductTabId): string {
  return `${HASH_PREFIX}${id}`;
}

/** Lê o separador pedido no endereço («#tab=especificacoes»); null se não houver ou for desconhecido. */
export function readProductTabHash(
  hash: string | null | undefined,
): ProductTabId | null {
  const value = (hash || "").trim();
  if (!value.toLowerCase().startsWith(HASH_PREFIX)) return null;
  const id = decodeURIComponent(value.slice(HASH_PREFIX.length)).toLowerCase();
  return PRODUCT_TABS.some((t) => t.id === id) ? (id as ProductTabId) : null;
}

/** Separador a mostrar: o pedido, se tiver dados; senão o primeiro com dados. */
export function resolveActiveProductTab(
  requested: ProductTabId | null,
  visible: ProductTabId[],
): ProductTabId | null {
  if (requested && visible.includes(requested)) return requested;
  return visible[0] ?? null;
}

/** Conteúdo da embalagem tal como vem da base: só textos não vazios. */
export function cleanPackageContents(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => (typeof v === "string" ? v.trim() : ""))
    .filter((v) => v.length > 0);
}
