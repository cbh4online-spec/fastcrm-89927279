/**
 * Relações de produtos em massa — regras partilhadas (edge function product-relations-bulk,
 * ecrã «Gerir relações em massa» e testes vitest). Sem dependências de Deno nem npm.
 *
 * Duas fontes complementares:
 *  1. Fornecedor (Visiotech Connect, coluna `related_products`): cada referência listada é
 *     ligada ao produto do MESMO workspace com o mesmo SKU (comparação exata, sem acentos nem
 *     maiúsculas). SKUs repetidos no catálogo ficam de fora (ambíguos). A relação é
 *     «compatible» quando a ficha do fornecedor refere a outra referência (documentação
 *     explícita); caso contrário é «related».
 *  2. IA: candidatos escolhidos em TODO o catálogo por sinais verificáveis (fornecedor, ficha,
 *     vendas, família de SKU, categoria, marca, nome) e só depois enviados ao modelo; cada
 *     sugestão é validada aqui contra esses sinais.
 *
 * Princípios:
 *  - Nada novo fica visível na loja sem validação: tudo entra como `pending` e `is_active=false`.
 *  - Nunca se altera nem apaga uma relação manual, aprovada ou rejeitada. Um par (origem→alvo)
 *    que já exista com QUALQUER tipo ou estado não é recriado (uma rejeição não volta).
 *  - Compatibilidade técnica e produtos obrigatórios exigem documentação explícita (a ficha de
 *    um dos produtos refere a referência do outro).
 */

import { classifyRelationIntent, type RelationIntent, type RelationType } from "./ai-commerce/relationIntent.ts";

export const SUPPLIER_SOURCE = "supplier_feed";
export const AI_BULK_SOURCE = "ai_bulk";

export const RELATION_SOURCE_LABEL: Record<string, string> = {
  manual: "Manual",
  ai_commerce: "IA (produto a produto)",
  ai_bulk: "IA em massa",
  supplier_feed: "Fornecedor (Visiotech)",
};

export const RELATION_TYPE_LABEL: Record<RelationType, string> = {
  accessory: "Complemento",
  alternative: "Alternativa",
  required: "Obrigatório",
  upgrade: "Versão superior",
  compatible: "Compatível",
  bundle: "Kit",
  related: "Relacionado",
};

/** Tipos que exigem documentação explícita (ficha) para serem aceites. */
export const DOCUMENTED_TYPES: ReadonlySet<RelationType> = new Set(["compatible", "required"]);

/** Créditos de IA por produto analisado (1 chamada «light», como o botão por produto). */
export const AI_CREDITS_PER_PRODUCT = 1;
/** Candidatos enviados ao modelo por produto, escolhidos de todo o catálogo. */
export const AI_CANDIDATES_PER_PRODUCT = 60;
/** Sugestões aceites por produto. */
export const AI_MAX_SUGGESTIONS = 8;

// ── Texto e SKUs ─────────────────────────────────────────────────────────────

export const skuKey = (sku: string | null | undefined): string => (sku ?? "").trim().toUpperCase();

export function normalizeText(value?: string | null): string {
  return (value || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function stripHtml(html: string | null | undefined): string {
  return (html || "")
    .replace(/<\s*(br|\/p|\/li|\/tr|\/td|\/th)\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

/** Lista de referências de `related_products` (vírgulas), sem repetidos nem o próprio SKU. */
export function parseRelatedSkus(raw: string | null | undefined, selfKey?: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of (raw || "").split(",")) {
    const key = skuKey(part);
    if (!key || key === selfKey || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

const SKU_CHAR = /[A-Z0-9]/;

/**
 * Procura a referência `sku` no texto (maiúsculas) como palavra inteira: «AJ-HUB2» não
 * conta dentro de «AJ-HUB2PLUS». Devolve um excerto à volta da menção, ou null.
 */
export function findDocumentedMention(text: string | null | undefined, sku: string | null | undefined): string | null {
  const key = skuKey(sku);
  if (!text || key.length < 4) return null;
  const hay = text.toUpperCase();
  let from = 0;
  while (from <= hay.length) {
    const at = hay.indexOf(key, from);
    if (at < 0) return null;
    const before = at > 0 ? hay[at - 1] : " ";
    const after = hay[at + key.length] ?? " ";
    const nextAfter = hay[at + key.length + 1] ?? " ";
    // Um hífen seguido de letra/dígito continua a referência (ex.: «-B», «-G3»).
    const continues = SKU_CHAR.test(after) || (after === "-" && SKU_CHAR.test(nextAfter));
    if (!SKU_CHAR.test(before!) && before !== "-" && !continues) {
      const start = Math.max(0, at - 60);
      const end = Math.min(text.length, at + key.length + 60);
      return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
    }
    from = at + 1;
  }
  return null;
}

/** Hash estável (FNV-1a 32 bits) para a sincronização incremental. */
export function stableHash(value: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

// ── Catálogo ─────────────────────────────────────────────────────────────────

export interface CatalogRef {
  id: string;
  sku: string | null;
  name?: string | null | undefined;
  status?: string | null | undefined;
  price?: number | null | undefined;
  categoryId?: string | null | undefined;
}

/** Produtos que podem receber relações (rascunhos incluídos; arquivados nunca). */
export function isLinkable(p: CatalogRef): boolean {
  const s = (p.status || "active").toLowerCase();
  return s !== "archived" && s !== "inactive" && s !== "deleted";
}

export function indexCatalogBySku(products: CatalogRef[]): Map<string, CatalogRef[]> {
  const map = new Map<string, CatalogRef[]>();
  for (const p of products) {
    const key = skuKey(p.sku);
    if (!key || !isLinkable(p)) continue;
    const list = map.get(key);
    if (list) list.push(p);
    else map.set(key, [p]);
  }
  return map;
}

export interface ExistingRelation {
  source_product_id: string;
  target_product_id: string;
  relation_type: string;
  source?: string | null | undefined;
  validation_status?: string | null | undefined;
}

export const pairKey = (sourceId: string, targetId: string) => `${sourceId}>${targetId}`;

// ── Fonte 1: fornecedor ──────────────────────────────────────────────────────

export interface SupplierRelationRow {
  /** SKU do fornecedor (chave). */
  key: string;
  /** Referências de `related_products`, já normalizadas. */
  related: string[];
  /** Texto da ficha do fornecedor (descrição + especificações + conteúdo), sem HTML. */
  docText: string;
}

/** Colunas do feed Visiotech Connect usadas pelas relações. */
export const SUPPLIER_RELATION_COLUMNS = {
  sku: "name",
  related: "related_products",
  docs: ["specifications", "description", "content", "short_description"],
} as const;

export function supplierRowFromCsv(row: Record<string, string>): SupplierRelationRow | null {
  const key = skuKey(row[SUPPLIER_RELATION_COLUMNS.sku]);
  if (!key) return null;
  const related = parseRelatedSkus(row[SUPPLIER_RELATION_COLUMNS.related], key);
  const docText = related.length
    ? SUPPLIER_RELATION_COLUMNS.docs.map((c) => stripHtml(row[c])).filter(Boolean).join(" · ").slice(0, 20_000)
    : "";
  return { key, related, docText };
}

export interface PlannedRelation {
  source_product_id: string;
  target_product_id: string;
  relation_type: RelationType;
  commercial_intent: RelationIntent;
  reason: string;
  evidence: string[];
  confidence: "high" | "medium" | "low";
  source_sku: string;
  target_sku: string;
}

export interface SupplierPlanStats {
  feed_rows: number;
  rows_with_related: number;
  rows_unchanged: number;
  rows_out_of_scope: number;
  sources_missing: number;
  sources_ambiguous: number;
  /** Produtos do catálogo com pelo menos uma referência relacionada no fornecedor. */
  products_covered: number;
  /** Produtos que recebem pelo menos uma relação nova. */
  products_with_new: number;
  pairs_total: number;
  pairs_target_missing: number;
  pairs_target_ambiguous: number;
  pairs_existing: number;
  pairs_new: number;
  new_compatible_documented: number;
  new_related: number;
  stale_pending: number;
}

export interface SupplierPlan {
  relations: PlannedRelation[];
  /** Pendentes do fornecedor que deixaram de estar no feed (só estas podem ser retiradas). */
  stale: { source_product_id: string; target_product_id: string }[];
  /** Novo hash de cada SKU tratado (sincronização incremental). */
  hashes: Map<string, string>;
  stats: SupplierPlanStats;
}

export interface SupplierPlanInput {
  rows: Iterable<SupplierRelationRow>;
  catalog: Map<string, CatalogRef[]>;
  existing: ExistingRelation[];
  supplierName: string;
  /** Hash por SKU da última sincronização; SKUs com o mesmo hash não são reprocessados. */
  previousHashes?: Map<string, string> | null | undefined;
  /** Só estes produtos de origem (seleção por categoria); null = catálogo completo. */
  scopeProductIds?: Set<string> | null | undefined;
}

export function emptySupplierStats(): SupplierPlanStats {
  return {
    feed_rows: 0, rows_with_related: 0, rows_unchanged: 0, rows_out_of_scope: 0,
    sources_missing: 0, sources_ambiguous: 0, products_covered: 0, products_with_new: 0,
    pairs_total: 0, pairs_target_missing: 0, pairs_target_ambiguous: 0, pairs_existing: 0,
    pairs_new: 0, new_compatible_documented: 0, new_related: 0, stale_pending: 0,
  };
}

export function planSupplierRelations(input: SupplierPlanInput): SupplierPlan {
  const stats = emptySupplierStats();
  const relations: PlannedRelation[] = [];
  const stale: SupplierPlan["stale"] = [];
  const hashes = new Map<string, string>();

  const existingPairs = new Set<string>();
  const pendingSupplierBySource = new Map<string, Set<string>>();
  for (const r of input.existing) {
    existingPairs.add(pairKey(r.source_product_id, r.target_product_id));
    if (r.source === SUPPLIER_SOURCE && (r.validation_status ?? "pending") === "pending") {
      const set = pendingSupplierBySource.get(r.source_product_id) ?? new Set<string>();
      set.add(r.target_product_id);
      pendingSupplierBySource.set(r.source_product_id, set);
    }
  }

  const unique = (key: string): CatalogRef | null | undefined => {
    const list = input.catalog.get(key);
    if (!list || list.length === 0) return undefined;
    return list.length === 1 ? list[0] : null;
  };

  const planned = new Set<string>();
  const covered = new Set<string>();
  const withNew = new Set<string>();

  for (const row of input.rows) {
    stats.feed_rows++;
    if (row.related.length === 0) continue;
    stats.rows_with_related++;

    const source = unique(row.key);
    if (source === undefined) { stats.sources_missing++; continue; }
    if (source === null) { stats.sources_ambiguous++; continue; }
    if (input.scopeProductIds && !input.scopeProductIds.has(source.id)) { stats.rows_out_of_scope++; continue; }

    // Correspondência de cada referência + documentação; o hash inclui os ids encontrados,
    // por isso um produto novo no catálogo volta a tratar o SKU.
    const matches: { key: string; target: CatalogRef | null | undefined; doc: string | null }[] = row.related.map((key) => {
      const target = unique(key);
      return { key, target, doc: target ? findDocumentedMention(row.docText, key) : null };
    });
    const hash = stableHash(matches.map((m) => `${m.key}=${m.target ? m.target.id : m.target === null ? "?" : "-"}${m.doc ? "+d" : ""}`).join("|"));
    hashes.set(row.key, hash);
    covered.add(source.id);
    if (input.previousHashes?.get(row.key) === hash) { stats.rows_unchanged++; continue; }

    const currentTargets = new Set<string>();
    for (const m of matches) {
      stats.pairs_total++;
      if (m.target === undefined) { stats.pairs_target_missing++; continue; }
      if (m.target === null) { stats.pairs_target_ambiguous++; continue; }
      if (m.target.id === source.id) continue;
      currentTargets.add(m.target.id);
      const pk = pairKey(source.id, m.target.id);
      if (existingPairs.has(pk) || planned.has(pk)) { stats.pairs_existing++; continue; }
      planned.add(pk);

      const documented = !!m.doc;
      const relationType: RelationType = documented ? "compatible" : "related";
      const evidence = [`${input.supplierName}: ${row.key} lista ${m.key} nos produtos relacionados`];
      if (documented) evidence.push(`Ficha ${input.supplierName} de ${row.key}: «${m.doc}»`);
      relations.push({
        source_product_id: source.id,
        target_product_id: m.target.id,
        relation_type: relationType,
        commercial_intent: classifyRelationIntent(relationType, source.price ?? null, m.target.price ?? null),
        reason: documented ? `Compatível segundo a ficha ${input.supplierName}` : `Relacionado no catálogo ${input.supplierName}`,
        evidence,
        confidence: documented ? "high" : "medium",
        source_sku: row.key,
        target_sku: m.key,
      });
      stats.pairs_new++;
      if (documented) stats.new_compatible_documented++;
      else stats.new_related++;
      withNew.add(source.id);
    }

    for (const targetId of pendingSupplierBySource.get(source.id) ?? []) {
      if (!currentTargets.has(targetId)) {
        stale.push({ source_product_id: source.id, target_product_id: targetId });
        stats.stale_pending++;
      }
    }
  }

  stats.products_covered = covered.size;
  stats.products_with_new = withNew.size;
  return { relations, stale, hashes, stats };
}

// ── Fonte 2: IA — candidatos em todo o catálogo ──────────────────────────────

export interface AICatalogProduct {
  id: string;
  sku: string | null;
  name: string | null;
  brand: string | null;
  categoryId: string | null;
  rootCategoryId: string | null;
  categoryName?: string | null | undefined;
  price: number | null;
  status: string | null;
  stockStatus: string | null;
}

export type CandidateSignalKind = "supplier" | "documented" | "sales" | "family" | "subcategory" | "category" | "brand" | "name";

export interface CandidateSignal {
  kind: CandidateSignalKind;
  text: string;
}

export interface RankedCandidate {
  product: AICatalogProduct;
  score: number;
  signals: CandidateSignal[];
  documentation: string | null;
}

const SIGNAL_WEIGHT: Record<CandidateSignalKind, number> = {
  supplier: 50,
  documented: 45,
  sales: 30,
  family: 18,
  subcategory: 12,
  category: 5,
  brand: 5,
  name: 2,
};

const NAME_STOP = new Set([
  "para", "com", "que", "uma", "como", "dos", "das", "sem", "mais", "este", "esta", "branco", "preto",
  "black", "white", "cor", "kit", "pack", "unidade", "unidades", "ajax", "hikvision", "visiotech",
]);

export function nameTokens(value: string | null | undefined): string[] {
  return [...new Set(normalizeText(value).split(/[^a-z0-9]+/).filter((t) => t.length >= 4 && !NAME_STOP.has(t)))];
}

/**
 * Família de um SKU: sem prefixo de gama (AJ-, FIBRA-, WL-), sem cor/geração no fim.
 * Ex.: AJ-HUB2PLUS-W → HUB2PLUS ; AJ-MOTIONCAM-G3-B → MOTIONCAM ; DS-2CD2143G2-I → DS-2CD2143G2.
 */
export function skuFamily(sku: string | null | undefined): string {
  let k = skuKey(sku).replace(/\s+/g, "");
  k = k.replace(/^(AJ|FIBRA)-(WL|TR|BR)-/, "").replace(/^(AJ|FIBRA)-/, "");
  k = k.replace(/\((B|W|BL|WH|BLACK|WHITE)\)$/, "");
  for (let i = 0; i < 3; i++) {
    k = k.replace(/-(B|W|G|GRA|GREY|GRAY|BL|BK|WH|BLACK|WHITE|RED|BLUE|GREEN|YELLOW|S|G3|G2|PL|UK|EU|ASP|ASP2)$/, "");
  }
  return k;
}

function isAvailable(p: AICatalogProduct): boolean {
  if (p.status && !["active", "draft"].includes(p.status)) return false;
  return normalizeText(p.stockStatus) !== "out_of_stock";
}

export interface RankContext {
  /** Ligações do fornecedor (nos dois sentidos) a partir deste produto. */
  supplierLinks?: Set<string> | undefined;
  /** Nº de faturas em que o produto foi vendido com cada outro (dados reais). */
  cooccurrence?: Map<string, number> | undefined;
  /** Texto da ficha do produto de origem (especificações + descrição), sem HTML. */
  sourceDocText?: string | undefined;
  limit?: number | undefined;
}

/**
 * Pontua TODO o catálogo para um produto e devolve os melhores candidatos com os sinais
 * verificáveis que os justificam. Sem nenhum sinal, um produto nunca é candidato.
 * Mantém diversidade: no máximo 2/3 dos lugares para a mesma subcategoria, para que
 * complementos de outras categorias também cheguem ao modelo.
 */
export function rankCandidates(source: AICatalogProduct, catalog: AICatalogProduct[], ctx: RankContext = {}): RankedCandidate[] {
  const limit = ctx.limit ?? AI_CANDIDATES_PER_PRODUCT;
  const family = skuFamily(source.sku);
  const tokens = nameTokens(source.name);
  const brand = normalizeText(source.brand);
  const out: RankedCandidate[] = [];

  for (const p of catalog) {
    if (p.id === source.id || !isAvailable(p)) continue;
    const signals: CandidateSignal[] = [];
    let documentation: string | null = null;

    if (ctx.supplierLinks?.has(p.id)) signals.push({ kind: "supplier", text: "Relacionado no catálogo do fornecedor" });
    if (ctx.sourceDocText && p.sku) {
      documentation = findDocumentedMention(ctx.sourceDocText, p.sku);
      if (documentation) signals.push({ kind: "documented", text: `Ficha refere ${skuKey(p.sku)}` });
    }
    const sold = ctx.cooccurrence?.get(p.id) ?? 0;
    if (sold > 0) signals.push({ kind: "sales", text: `Faturados juntos ${sold}x` });
    const pf = skuFamily(p.sku);
    if (family.length >= 4 && pf.length >= 4 && pf !== family && (pf.startsWith(family) || family.startsWith(pf))) {
      signals.push({ kind: "family", text: `Mesma família de referência (${family})` });
    } else if (family.length >= 4 && pf === family) {
      signals.push({ kind: "family", text: `Mesmo modelo noutra versão (${family})` });
    }
    if (source.categoryId && p.categoryId === source.categoryId) signals.push({ kind: "subcategory", text: `Mesma subcategoria${source.categoryName ? ` (${source.categoryName})` : ""}` });
    else if (source.rootCategoryId && p.rootCategoryId === source.rootCategoryId) signals.push({ kind: "category", text: "Mesma categoria principal" });
    if (brand && normalizeText(p.brand) === brand) signals.push({ kind: "brand", text: `Mesma marca (${source.brand})` });

    let score = signals.reduce((s, x) => s + SIGNAL_WEIGHT[x.kind], 0);
    if (tokens.length) {
      const hay = normalizeText(`${p.name || ""}`);
      const common = tokens.filter((t) => hay.includes(t));
      if (common.length) {
        signals.push({ kind: "name", text: `Termos em comum no nome (${common.slice(0, 3).join(", ")})` });
        score += Math.min(10, common.length * SIGNAL_WEIGHT.name);
      }
    }
    // Só marca ou só categoria principal não chegam para ser candidato.
    const strong = signals.some((s) => s.kind !== "brand" && s.kind !== "category");
    if (!strong) continue;
    out.push({ product: p, score, signals, documentation });
  }

  out.sort((a, b) => b.score - a.score || (a.product.sku || "").localeCompare(b.product.sku || ""));
  const maxSameSub = Math.ceil((limit * 2) / 3);
  const picked: RankedCandidate[] = [];
  const overflow: RankedCandidate[] = [];
  let sameSub = 0;
  for (const c of out) {
    if (picked.length >= limit) break;
    const isSameSub = !!source.categoryId && c.product.categoryId === source.categoryId;
    const isPriority = c.signals.some((s) => s.kind === "supplier" || s.kind === "documented" || s.kind === "sales");
    if (isSameSub && !isPriority && sameSub >= maxSameSub) { overflow.push(c); continue; }
    if (isSameSub) sameSub++;
    picked.push(c);
  }
  for (const c of overflow) {
    if (picked.length >= limit) break;
    picked.push(c);
  }
  return picked;
}

// ── Fonte 2: IA — validação de cada sugestão ─────────────────────────────────

export const AI_RELATION_TYPES: RelationType[] = ["alternative", "upgrade", "accessory", "compatible", "required", "bundle", "related"];

export interface AISuggestionRaw {
  target_id?: unknown;
  relation_type?: unknown;
  justification?: unknown;
  documentation?: unknown;
  confidence?: unknown;
}

export interface ValidatedAISuggestion extends PlannedRelation {
  rank_score: number;
}

export interface AIValidationResult {
  accepted: ValidatedAISuggestion[];
  rejected: { target_id: string; relation_type: string; reason: string }[];
}

const PRICE_BAND = 0.05;

/**
 * Aceita só o que os dados comprovam:
 *  - alvo tem de estar na lista de candidatos (nunca um id inventado);
 *  - compatible/required: documentação explícita (ficha de um produto refere o outro);
 *  - bundle: vendas em conjunto;
 *  - upgrade: mesma (sub)categoria e preço superior; alternative: mesma (sub)categoria;
 *  - accessory: fornecedor, ficha, vendas ou família de referência;
 *  - related: fornecedor, vendas ou mesma subcategoria;
 *  - um par já existente (qualquer tipo/estado) nunca é recriado.
 */
export function validateAISuggestions(input: {
  source: AICatalogProduct;
  candidates: RankedCandidate[];
  suggestions: AISuggestionRaw[];
  existingPairs: Set<string>;
  /** Ficha de cada candidato (para documentação no sentido inverso), opcional. */
  targetDocText?: Map<string, string> | undefined;
  max?: number | undefined;
}): AIValidationResult {
  const byId = new Map(input.candidates.map((c) => [c.product.id, c]));
  const accepted: ValidatedAISuggestion[] = [];
  const rejected: AIValidationResult["rejected"] = [];
  const seen = new Set<string>();
  const max = input.max ?? AI_MAX_SUGGESTIONS;
  const src = input.source;

  for (const s of input.suggestions) {
    const targetId = String(s?.target_id ?? "");
    const type = String(s?.relation_type ?? "") as RelationType;
    const reject = (reason: string) => rejected.push({ target_id: targetId, relation_type: type, reason });
    const cand = byId.get(targetId);
    if (!cand) { reject("Produto fora da lista de candidatos"); continue; }
    if (!AI_RELATION_TYPES.includes(type)) { reject("Tipo de relação inválido"); continue; }
    if (seen.has(targetId)) continue;
    if (input.existingPairs.has(pairKey(src.id, targetId))) { reject("Relação já existe"); continue; }
    if (accepted.length >= max) { reject("Limite de sugestões por produto"); continue; }

    const has = (k: CandidateSignalKind) => cand.signals.some((x) => x.kind === k);
    const target = cand.product;
    let documentation = cand.documentation;
    if (!documentation && src.sku) {
      const reverse = findDocumentedMention(input.targetDocText?.get(targetId), src.sku);
      if (reverse) documentation = reverse;
    }
    const sameSub = has("subcategory");
    const sameCat = sameSub || has("category");

    if (DOCUMENTED_TYPES.has(type) && !documentation) { reject("Compatibilidade/obrigatório sem documentação explícita na ficha"); continue; }
    if (type === "bundle" && !has("sales")) { reject("Kit exige vendas em conjunto"); continue; }
    if (type === "alternative" && !sameCat) { reject("Alternativa exige a mesma categoria"); continue; }
    if (type === "upgrade") {
      if (!sameCat) { reject("Versão superior exige a mesma categoria"); continue; }
      const sp = src.price ?? 0;
      const tp = target.price ?? 0;
      if (!(sp > 0 && tp > sp * (1 + PRICE_BAND))) { reject("Versão superior exige preço superior"); continue; }
    }
    if (type === "accessory" && !(has("supplier") || documentation || has("sales") || has("family"))) {
      reject("Complemento sem ligação comprovada (fornecedor, ficha, vendas ou família)");
      continue;
    }
    if (type === "related" && !(has("supplier") || has("sales") || sameSub)) { reject("Relação genérica exige fornecedor, vendas ou a mesma subcategoria"); continue; }

    const justification = typeof s?.justification === "string" ? s.justification.trim().slice(0, 200) : "";
    const evidence = cand.signals.map((x) => x.text);
    if (documentation) evidence.push(`Ficha: «${documentation}»`);
    const strongSignals = cand.signals.filter((x) => x.kind === "supplier" || x.kind === "documented" || x.kind === "sales").length;
    const confidence: "high" | "medium" | "low" = documentation || strongSignals >= 2 ? "high" : strongSignals === 1 || has("family") ? "medium" : "low";

    seen.add(targetId);
    accepted.push({
      source_product_id: src.id,
      target_product_id: targetId,
      relation_type: type,
      commercial_intent: classifyRelationIntent(type, src.price, target.price),
      reason: justification || "Sugestão da IA",
      evidence,
      confidence,
      source_sku: skuKey(src.sku),
      target_sku: skuKey(target.sku),
      rank_score: cand.score,
    });
  }
  return { accepted, rejected };
}

// ── Prompt da IA (versionado) ────────────────────────────────────────────────

export const AI_PROMPT_VERSION = "2026-12-16.1";

export interface AIPromptInput {
  source: { name: string; sku: string; brand: string; category: string; price: number | null; doc: string };
  sales: boolean;
  candidates: { id: string; name: string; sku: string; brand: string; category: string; price: number | null; signals: string[] }[];
}

export function buildAIPromptInput(source: AICatalogProduct, sourceDoc: string, candidates: RankedCandidate[], hasSales: boolean): AIPromptInput {
  return {
    source: {
      name: source.name || "",
      sku: skuKey(source.sku),
      brand: source.brand || "",
      category: source.categoryName || "",
      price: source.price,
      doc: sourceDoc.slice(0, 1500),
    },
    sales: hasSales,
    candidates: candidates.map((c) => ({
      id: c.product.id,
      name: (c.product.name || "").slice(0, 120),
      sku: skuKey(c.product.sku),
      brand: c.product.brand || "",
      category: c.product.categoryName || "",
      price: c.product.price,
      signals: c.signals.map((s) => s.text),
    })),
  };
}

export const AI_SYSTEM_PROMPT =
  "És responsável pelas relações comerciais de uma loja online de segurança eletrónica. Trabalhas só com os factos fornecidos: nunca inventas compatibilidades, preços nem produtos. Responde sempre com a ferramenta.";

export function buildAIUserMessage(i: AIPromptInput): string {
  const lines = i.candidates.map(
    (c) => `ID:${c.id} | ${c.sku} | ${c.name} | marca:${c.brand || "N/A"} | cat:${c.category || "N/A"} | €${c.price ?? "N/A"} | sinais: ${c.signals.join("; ")}`,
  );
  return `PRODUTO:
- ${i.source.name} (${i.source.sku}) | marca:${i.source.brand || "N/A"} | cat:${i.source.category || "N/A"} | €${i.source.price ?? "N/A"}
- Ficha: ${i.source.doc || "N/A"}
${i.sales ? "" : "\n(Sem dados de vendas em conjunto para este produto.)\n"}
CANDIDATOS (única fonte permitida, escolhidos em todo o catálogo):
${lines.join("\n")}

TIPOS:
- alternative: substituto da mesma categoria (salva a venda)
- upgrade: versão superior e mais cara do mesmo tipo
- accessory: complemento que acrescenta ao produto
- compatible: funciona com o produto — SÓ se a ficha referir explicitamente o outro produto
- required: indispensável para funcionar — SÓ se a ficha o disser explicitamente
- bundle: kit — só com vendas em conjunto
- related: ligação genérica, último recurso

REGRAS:
1. Usa só IDs da lista. Máximo ${AI_MAX_SUGGESTIONS} sugestões, uma por produto, as mais úteis para vender.
2. "justification": porque é útil ao cliente, em português de Portugal, até 120 caracteres, citando o sinal usado.
3. Para compatible/required, "documentation" tem de citar o texto da ficha que o prova; sem isso, não uses esses tipos.
4. Prefere zero sugestões a uma sugestão sem evidência.`;
}

export const AI_TOOL = {
  name: "suggest_relations",
  description: "Devolve as relações sugeridas para o produto.",
  parameters: {
    type: "object",
    properties: {
      suggestions: {
        type: "array",
        items: {
          type: "object",
          properties: {
            target_id: { type: "string" },
            relation_type: { type: "string", enum: AI_RELATION_TYPES },
            justification: { type: "string" },
            documentation: { type: "string" },
            confidence: { type: "string", enum: ["high", "medium", "low"] },
          },
          required: ["target_id", "relation_type", "justification"],
        },
      },
    },
    required: ["suggestions"],
  },
};

export function parseAIOutput(raw: unknown): AISuggestionRaw[] | null {
  if (!raw || typeof raw !== "object") return null;
  const list = (raw as { suggestions?: unknown }).suggestions;
  if (!Array.isArray(list)) return null;
  return list.filter((x) => x && typeof x === "object") as AISuggestionRaw[];
}

// ── Estimativa (simulação da IA) ─────────────────────────────────────────────

export interface AIEstimate {
  products_in_scope: number;
  products_already_analysed: number;
  products_to_analyse: number;
  products_with_candidates: number;
  candidates_total: number;
  candidates_with_strong_signal: number;
  max_suggestions: number;
  credits_needed: number;
}

export function estimateAICredits(productsToAnalyse: number): number {
  return productsToAnalyse * AI_CREDITS_PER_PRODUCT;
}
