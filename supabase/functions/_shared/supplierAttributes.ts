/**
 * Atributos de produto enviados pelos fornecedores (ex.: Visiotech) — regra única
 * partilhada pela importação no browser (src/lib/products/supplierAttributes.ts reexporta)
 * e pela sincronização de feeds no servidor (supplier-feed-sync).
 *
 * Princípios:
 *   - Mapeamento EXPLÍCITO por fornecedor: cada chave conhecida tem um destino fixo
 *     (especificação, categoria ou stock). Nada é decidido por semelhança de nomes ou IA.
 *   - Nomes equivalentes (color/cor/colour…) caem na mesma especificação, com rótulo em português.
 *   - Valores vazios nunca criam especificações; o valor bruto acompanha o resultado (raw,
 *     emptyKeys) para diagnóstico no registo da importação, nunca na ficha pública.
 *   - Atributos desconhecidos não se perdem: vão para «Especificações adicionais».
 *   - Stock: só se aceita um nível textual que o mapeamento do fornecedor conheça, ou um número
 *     inteiro explícito. Um nível nunca é convertido em quantidade.
 *   - Reimportar não apaga nem substitui valores já preenchidos (manuais ou anteriores).
 *
 * Este ficheiro não importa nada de Deno nem do browser: é TypeScript puro.
 */

export type SupplierFormat = "generic" | "visiotech";

/** Nível de disponibilidade no fornecedor (igual a supplier_products.reported_stock_level). */
export type SupplierStockLevel = "high" | "low" | "none";

export type AttributeTarget =
  | { kind: "spec"; id: string; label: string }
  | { kind: "category" }
  | { kind: "subcategory" }
  | { kind: "stock" };

export interface SupplierAttributeMapping {
  format: SupplierFormat;
  label: string;
  /** chave normalizada (ver normalizeAttributeKey) → destino */
  fields: Record<string, AttributeTarget>;
  /** valor de stock normalizado → nível. Valores fora desta tabela ficam por interpretar. */
  stockLevels: Record<string, SupplierStockLevel>;
  /**
   * Coluna do ficheiro do fornecedor com o conteúdo da embalagem (lista em HTML).
   * Só os fornecedores que a enviam a declaram; lê-se com parsePackageContents.
   */
  packageContentsColumn?: string;
}

/** Especificações canónicas: id estável → rótulo em português + nomes equivalentes. */
export const CANONICAL_SPECS: Record<string, { label: string; aliases: string[] }> = {
  marca: { label: "Marca", aliases: ["marca", "brand", "marque"] },
  gama: { label: "Gama", aliases: ["gama", "range", "linha", "line", "serie", "series"] },
  cor: { label: "Cor", aliases: ["cor", "color", "colour", "couleur"] },
  utilizacao: { label: "Utilização", aliases: ["utilizacao", "uso", "use", "usage", "ambiente"] },
  tipo: { label: "Tipo", aliases: ["tipo", "type"] },
  grau: { label: "Grau", aliases: ["grau", "grado", "grade", "grau_de_seguranca", "security_grade"] },
  modelo: { label: "Modelo", aliases: ["modelo", "model"] },
  material: { label: "Material", aliases: ["material"] },
  peso: { label: "Peso", aliases: ["peso", "weight"] },
  dimensoes: { label: "Dimensões", aliases: ["dimensoes", "dimensions", "medidas"] },
  garantia: { label: "Garantia", aliases: ["garantia", "warranty"] },
};

/** Normaliza uma chave: minúsculas, sem acentos, separadores → "_". */
export function normalizeAttributeKey(key: string): string {
  return String(key ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function specTarget(id: keyof typeof CANONICAL_SPECS & string): AttributeTarget {
  return { kind: "spec", id, label: CANONICAL_SPECS[id]!.label };
}

function aliasesFor(...ids: string[]): Record<string, AttributeTarget> {
  const out: Record<string, AttributeTarget> = {};
  for (const id of ids) {
    for (const alias of CANONICAL_SPECS[id]!.aliases) out[normalizeAttributeKey(alias)] = specTarget(id);
  }
  return out;
}

const GENERIC_MAPPING: SupplierAttributeMapping = {
  format: "generic",
  label: "Genérico",
  fields: {
    ...aliasesFor("marca", "cor", "tipo", "modelo", "material", "peso", "dimensoes", "garantia"),
    categoria: { kind: "category" },
    category: { kind: "category" },
    subcategoria: { kind: "subcategory" },
    subcategory: { kind: "subcategory" },
    stock: { kind: "stock" },
  },
  stockLevels: {},
};

/**
 * Visiotech: atributos do catálogo (gama, color, uso, grado, tipo, categoria, marca, stock).
 * O stock chega como nível, não como quantidade. No feed de 15/12/2026 aparecem high, medium,
 * low e none; medium é guardado como low (há stock, limitado), na escala de supplier_products
 * (high/low/none). Qualquer outro valor fica por interpretar e guardado em bruto.
 */
const VISIOTECH_MAPPING: SupplierAttributeMapping = {
  format: "visiotech",
  label: "Visiotech",
  packageContentsColumn: "content",
  fields: {
    ...aliasesFor("marca", "gama", "cor", "utilizacao", "tipo", "grau", "modelo", "material", "peso", "dimensoes", "garantia"),
    categoria: { kind: "category" },
    category: { kind: "category" },
    subcategoria: { kind: "subcategory" },
    subcategory: { kind: "subcategory" },
    stock: { kind: "stock" },
  },
  stockLevels: {
    high: "high",
    // «medium» aparece no feed da Visiotech (dez/2026): há stock, mas limitado.
    medium: "low",
    low: "low",
    none: "none",
    no_stock: "none",
    out_of_stock: "none",
  },
};

export const SUPPLIER_ATTRIBUTE_MAPPINGS: Record<SupplierFormat, SupplierAttributeMapping> = {
  generic: GENERIC_MAPPING,
  visiotech: VISIOTECH_MAPPING,
};

export function getSupplierMapping(format: string | null | undefined): SupplierAttributeMapping {
  return SUPPLIER_ATTRIBUTE_MAPPINGS[(format ?? "") as SupplierFormat] ?? GENERIC_MAPPING;
}

export interface SupplierStock {
  raw: string;
  /** Nível conhecido pelo mapeamento, ou null. */
  level: SupplierStockLevel | null;
  /** Só quando o fornecedor envia um número inteiro explícito. */
  quantity: number | null;
  /** true quando o valor não foi reconhecido (fica só em bruto). */
  unrecognized: boolean;
}

export interface NormalizedSupplierAttributes {
  format: SupplierFormat;
  /** Especificações conhecidas, por id canónico (ex.: "cor"). */
  specs: Array<{ id: string; label: string; value: string; sourceKey: string }>;
  /** Atributos desconhecidos com valor: rótulo legível → valor. */
  additional: Array<{ label: string; value: string; sourceKey: string }>;
  category: string | null;
  subcategory: string | null;
  stock: SupplierStock | null;
  /** Chaves recebidas sem valor (ex.: grado: ""). Não geram linhas. */
  emptyKeys: string[];
  /** Cópia fiel do que chegou, para diagnóstico. */
  raw: Record<string, unknown>;
}

function toText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.replace(/\s+/g, " ").trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(toText).filter(Boolean).join(", ");
  return "";
}

const PLACEHOLDER_VALUES = new Set(["", "-", "—", "n/a", "na", "n.a.", "null", "undefined"]);

function isEmptyValue(text: string): boolean {
  return PLACEHOLDER_VALUES.has(text.toLowerCase());
}

/** Rótulo legível para um atributo desconhecido: «tipo_de_montagem» → «Tipo de montagem». */
export function humanizeAttributeKey(key: string): string {
  const spaced = String(key ?? "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_\-.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!spaced) return "";
  const lower = spaced === spaced.toUpperCase() ? spaced.toLowerCase() : spaced;
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function parseSupplierStock(rawValue: unknown, mapping: SupplierAttributeMapping): SupplierStock | null {
  const raw = toText(rawValue);
  if (isEmptyValue(raw)) return null;
  if (/^\d+(?:[.,]0+)?$/.test(raw)) {
    return { raw, level: null, quantity: parseInt(raw, 10), unrecognized: false };
  }
  const level = mapping.stockLevels[normalizeAttributeKey(raw)] ?? null;
  return { raw, level, quantity: null, unrecognized: level === null };
}

/**
 * Lê o objeto de atributos de um fornecedor. Aceita um objeto ou o texto JSON desse objeto.
 * Devolve null quando o valor não é um objeto (ex.: texto livre de especificações).
 */
export function parseAttributesPayload(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text.startsWith("{") || !text.endsWith("}")) return null;
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function normalizeSupplierAttributes(
  input: Record<string, unknown>,
  format: SupplierFormat | string | null | undefined,
): NormalizedSupplierAttributes {
  const mapping = getSupplierMapping(format);
  const result: NormalizedSupplierAttributes = {
    format: mapping.format,
    specs: [],
    additional: [],
    category: null,
    subcategory: null,
    stock: null,
    emptyKeys: [],
    raw: { ...input },
  };
  const seenSpecIds = new Set<string>();
  const seenAdditional = new Set<string>();

  for (const [sourceKey, rawValue] of Object.entries(input)) {
    const value = toText(rawValue);
    const target = mapping.fields[normalizeAttributeKey(sourceKey)];

    if (isEmptyValue(value)) {
      result.emptyKeys.push(sourceKey);
      continue;
    }

    if (!target) {
      const label = humanizeAttributeKey(sourceKey);
      const dedupeKey = normalizeAttributeKey(label);
      if (!label || seenAdditional.has(dedupeKey)) continue;
      seenAdditional.add(dedupeKey);
      result.additional.push({ label, value, sourceKey });
      continue;
    }

    switch (target.kind) {
      case "category":
        if (!result.category) result.category = value;
        break;
      case "subcategory":
        if (!result.subcategory) result.subcategory = value;
        break;
      case "stock":
        if (!result.stock) result.stock = parseSupplierStock(value, mapping);
        break;
      case "spec":
        // Nomes equivalentes (color + cor) → uma só especificação; fica o primeiro valor.
        if (seenSpecIds.has(target.id)) break;
        seenSpecIds.add(target.id);
        result.specs.push({ id: target.id, label: target.label, value, sourceKey });
        break;
    }
  }
  return result;
}

/** Id canónico de uma chave de especificação já gravada (ex.: "color" → "cor"), ou null. */
export function canonicalSpecId(key: string): string | null {
  const normalized = normalizeAttributeKey(key);
  for (const [id, def] of Object.entries(CANONICAL_SPECS)) {
    if (normalizeAttributeKey(def.label) === normalized) return id;
    if (def.aliases.some((alias) => normalizeAttributeKey(alias) === normalized)) return id;
  }
  return null;
}

export interface MergeSupplierSpecsResult {
  specifications: Record<string, string>;
  /** Rótulos das especificações adicionais (atributos desconhecidos) presentes no resultado. */
  additionalKeys: string[];
  added: string[];
  filled: string[];
  /** Mantidas porque já tinham valor (manual ou importação anterior). */
  kept: string[];
}

/**
 * Junta os atributos normalizados às especificações já gravadas no produto.
 * Precedência: um valor já preenchido nunca é substituído; uma chave equivalente existente
 * (ex.: "color" para «Cor») é reutilizada em vez de criar outra linha; valores vazios
 * existentes são preenchidos. Reimportar o mesmo produto é idempotente.
 */
export function mergeSupplierSpecs(
  existing: Record<string, unknown> | null | undefined,
  normalized: Pick<NormalizedSupplierAttributes, "specs" | "additional">,
  previousAdditionalKeys: string[] = [],
): MergeSupplierSpecsResult {
  const specifications: Record<string, string> = {};
  for (const [key, value] of Object.entries(existing && typeof existing === "object" ? existing : {})) {
    specifications[key] = toText(value);
  }
  const added: string[] = [];
  const filled: string[] = [];
  const kept: string[] = [];

  const findExistingKey = (matches: (key: string) => boolean) =>
    Object.keys(specifications).find(matches);

  const apply = (existingKey: string | undefined, newKey: string, value: string) => {
    if (existingKey === undefined) {
      specifications[newKey] = value;
      added.push(newKey);
      return newKey;
    }
    if (isEmptyValue(specifications[existingKey] ?? "")) {
      specifications[existingKey] = value;
      filled.push(existingKey);
    } else {
      kept.push(existingKey);
    }
    return existingKey;
  };

  for (const spec of normalized.specs) {
    apply(findExistingKey((k) => canonicalSpecId(k) === spec.id), spec.label, spec.value);
  }

  const additionalKeys = new Set(
    previousAdditionalKeys.filter((k) => Object.prototype.hasOwnProperty.call(specifications, k)),
  );
  for (const extra of normalized.additional) {
    const target = normalizeAttributeKey(extra.label);
    const key = apply(findExistingKey((k) => normalizeAttributeKey(k) === target), extra.label, extra.value);
    // Classificação do mapeamento escolhido (ex.: no genérico, «gama» é adicional).
    additionalKeys.add(key);
  }

  return { specifications, additionalKeys: [...additionalKeys], added, filled, kept };
}

/**
 * Acrescenta especificações (já em pares chave → valor) às existentes sem substituir nada:
 * chaves iguais ou equivalentes (ex.: "color" e «Cor») só preenchem um valor vazio.
 * Usada na reimportação, para que dados manuais nunca sejam apagados.
 */
export function fillMissingSpecs(
  existing: Record<string, unknown> | null | undefined,
  incoming: Record<string, unknown> | null | undefined,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(existing && typeof existing === "object" ? existing : {})) {
    out[key] = toText(value);
  }
  for (const [key, rawValue] of Object.entries(incoming && typeof incoming === "object" ? incoming : {})) {
    const value = toText(rawValue);
    if (!key.trim() || isEmptyValue(value)) continue;
    const canonical = canonicalSpecId(key);
    const normalized = normalizeAttributeKey(key);
    const match = Object.keys(out).find((k) =>
      canonical ? canonicalSpecId(k) === canonical : normalizeAttributeKey(k) === normalized,
    );
    if (match === undefined) out[key] = value;
    else if (isEmptyValue(out[match] ?? "")) out[match] = value;
  }
  return out;
}

/**
 * Rótulos das especificações adicionais (atributos desconhecidos do fornecedor), guardados em
 * products.metadata.additional_spec_keys. Só rótulos: a metadata é lida pela loja pública, por
 * isso o valor bruto do fornecedor (e o nome do fornecedor) nunca é gravado no produto.
 */
export const ADDITIONAL_SPEC_KEYS_FIELD = "additional_spec_keys";

export function readAdditionalSpecKeys(metadata: unknown): string[] {
  const keys = (metadata as Record<string, unknown> | null)?.[ADDITIONAL_SPEC_KEYS_FIELD];
  return Array.isArray(keys) ? keys.filter((k): k is string => typeof k === "string") : [];
}

export interface ExistingProductSnapshot {
  specifications?: unknown;
  metadata?: unknown;
  [field: string]: unknown;
}

const isBlank = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0);

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

/**
 * Regra de precedência na reimportação de um produto que já existe:
 *  - especificações: juntam-se às existentes; um valor já preenchido (manual ou anterior)
 *    nunca é substituído e chaves equivalentes não se duplicam (fillMissingSpecs);
 *  - metadata: só se acrescentam/atualizam as chaves enviadas (ex.: additional_spec_keys);
 *    as restantes (opções da loja, disponibilidade, página de oferta…) mantêm-se;
 *  - campos em `fillOnly` (ex.: marca ou categoria vindas dos atributos do fornecedor)
 *    só preenchem quando o produto ainda não tem valor.
 */
export function applyImportPrecedence(
  patch: Record<string, unknown>,
  existing: ExistingProductSnapshot,
  fillOnly: readonly string[] = [],
): Record<string, unknown> {
  const out = { ...patch };

  if ("specifications" in out) {
    const current = asRecord(existing.specifications);
    const merged = fillMissingSpecs(current, asRecord(out["specifications"]));
    if (JSON.stringify(merged) === JSON.stringify(current)) delete out["specifications"];
    else out["specifications"] = merged;
  }

  if ("metadata" in out) {
    const current = asRecord(existing.metadata);
    const incoming = { ...asRecord(out["metadata"]) };
    if (Array.isArray(incoming[ADDITIONAL_SPEC_KEYS_FIELD])) {
      // União com as chaves adicionais anteriores, só as que continuam nas especificações.
      const specs = asRecord(out["specifications"] ?? existing.specifications);
      // Cada rótulo é resolvido para a chave que ficou nas especificações (ex.: «Frecuencia radio»
      // → "frecuencia_radio" já existente), para a classificação não se perder.
      const byNormalized = new Map(Object.keys(specs).map((k) => [normalizeAttributeKey(k), k]));
      const keys = new Set<string>();
      for (const k of [...readAdditionalSpecKeys(current), ...readAdditionalSpecKeys(incoming)]) {
        const retained = Object.prototype.hasOwnProperty.call(specs, k) ? k : byNormalized.get(normalizeAttributeKey(k));
        if (retained) keys.add(retained);
      }
      incoming[ADDITIONAL_SPEC_KEYS_FIELD] = [...keys];
    }
    const merged = { ...current, ...incoming };
    if (JSON.stringify(merged) === JSON.stringify(current)) delete out["metadata"];
    else out["metadata"] = merged;
  }

  for (const field of fillOnly) {
    if (field in out && !isBlank(existing[field])) delete out[field];
  }
  return out;
}

/**
 * Divide as especificações para a ficha: principais vs. adicionais (atributos desconhecidos
 * do fornecedor), mantendo a ordem original.
 */
export function splitAdditionalSpecs(
  specs: Record<string, string>,
  additionalKeys: string[],
): { main: Record<string, string>; additional: Record<string, string> } {
  const extra = new Set(additionalKeys);
  const main: Record<string, string> = {};
  const additional: Record<string, string> = {};
  for (const [key, value] of Object.entries(specs)) {
    (extra.has(key) ? additional : main)[key] = value;
  }
  return { main, additional };
}

export const PACKAGE_CONTENTS_LIMITS = { items: 40, itemLength: 300 } as const;

const HTML_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
};

function decodeHtmlEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1]?.toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
    }
    return HTML_ENTITIES[code.toLowerCase()] ?? match;
  });
}

/**
 * Conteúdo da embalagem (products.package_contents) a partir do que o fornecedor envia
 * ou do que o utilizador escreve: cada <li> é um item; sem lista, cada linha (ou <br>) é um item.
 * Devolve texto simples (sem HTML), sem itens vazios nem repetidos. Nada é inventado.
 */
export function parsePackageContents(value: unknown): string[] {
  const raw = Array.isArray(value) ? value.map((v) => (typeof v === "string" ? v : "")).join("\n") : typeof value === "string" ? value : "";
  if (!raw.trim()) return [];
  const listItems = [...raw.matchAll(/<li\b[^>]*>([\s\S]*?)(?=<\/li>|<li\b|<\/ul>|<\/ol>|$)/gi)].map((m) => m[1] ?? "");
  const parts = listItems.length > 0 ? listItems : raw.split(/<br\s*\/?>|<\/p>|\r?\n/i);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    const text = decodeHtmlEntities(part.replace(/<[^>]*>/g, " "))
      .replace(/\s+/g, " ")
      .replace(/^[-•*·]\s*/, "")
      .trim()
      .slice(0, PACKAGE_CONTENTS_LIMITS.itemLength);
    if (isEmptyValue(text)) continue;
    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length >= PACKAGE_CONTENTS_LIMITS.items) break;
  }
  return out;
}

/**
 * Coluna do ficheiro que traz o conteúdo da embalagem para o formato de fornecedor escolhido
 * (ex.: «content» na Visiotech). null quando o formato não a declara ou o ficheiro não a tem.
 */
export function findPackageContentsHeader(headers: readonly string[], format: string | null | undefined): string | null {
  const column = getSupplierMapping(format).packageContentsColumn;
  if (!column) return null;
  const wanted = normalizeAttributeKey(column);
  return headers.find((h) => normalizeAttributeKey(h) === wanted) ?? null;
}
