/**
 * Sincronização diária de um feed de fornecedor (lógica pura, sem acesso à base de dados).
 *
 * Usada pela função supplier-feed-daily-sync e testada em src/test/procurement.
 * Regras (pedido do utilizador, dez/2026):
 *  - stock: o nível do fornecedor define products.stock_status (none → esgotado, salvo se houver
 *    stock próprio vendável; low/medium → limitado; high → disponível);
 *  - custo: products.direct_cost passa a ser o custo do feed;
 *  - preço: nunca desce sozinho; só sobe quando fica abaixo da margem mínima de 15%
 *    (custo ÷ 0,85, mais IVA quando o preço inclui IVA);
 *  - produtos novos no feed entram como rascunho, nunca publicados;
 *  - produtos que saem do feed ficam esgotados (a loja esconde-os) e vão para o resumo.
 */

export type StockLevel = 'high' | 'medium' | 'low' | 'none'
export type CatalogStockStatus = 'available' | 'limited' | 'backorder' | 'out_of_stock'

export const MIN_MARGIN = 0.15
export const VAT_RATE = 0.23

export interface FeedColumns {
  sku: string
  cost?: string | undefined
  stock?: string | undefined
  ean?: string | undefined
  shortDescription?: string | undefined
  image?: string | undefined
  brand?: string | undefined
}

export interface FeedItem {
  sku: string
  key: string
  stockLevel: StockLevel | null
  cost: number | null
  ean: string | null
  shortDescription: string | null
  image: string | null
  brand: string | null
}

export interface CatalogProduct {
  id: string
  sku: string | null
  name: string | null
  status: string | null
  base_price: number | null
  direct_cost: number | null
  tax_included: boolean | null
  stock_status: CatalogStockStatus | null
  store_published: boolean | null
  track_stock: boolean | null
  stock_quantity: number | null
  stock_reserved: number | null
  /** Preço fixado à mão: a sincronização nunca lhe mexe. */
  auto_price_excluded?: boolean | null | undefined
}

export interface ProductChange {
  id: string
  direct_cost?: number | undefined
  base_price?: number | undefined
  stock_status?: CatalogStockStatus | undefined
}

export const skuKey = (sku: string | null | undefined): string => (sku ?? '').trim().toUpperCase()

/**
 * Colunas do feed: o mapeamento guardado no feed quando existe; senão, o formato da
 * Visiotech (Visiotech Connect) reconhecido pelos cabeçalhos.
 */
export function resolveFeedColumns(mapping: Record<string, string> | null | undefined, headers: string[]): FeedColumns | null {
  const has = (h: string | undefined) => !!h && headers.includes(h)
  const m = mapping ?? {}
  if (has(m["sku"])) {
    return {
      sku: m["sku"]!,
      cost: has(m["cost_price"]) ? m["cost_price"] : undefined,
      stock: has(m["stock"]) ? m["stock"] : undefined,
      ean: has(m["barcode"]) ? m["barcode"] : has(m["ean"]) ? m["ean"] : undefined,
      shortDescription: has(m["description"]) ? m["description"] : undefined,
      image: has(m["image"]) ? m["image"] : has(m["image_url"]) ? m["image_url"] : undefined,
      brand: has(m["brand"]) ? m["brand"] : undefined,
    }
  }
  if (has('name') && has('precio_neto_compra')) {
    return {
      sku: 'name',
      cost: 'precio_neto_compra',
      stock: has('stock') ? 'stock' : undefined,
      ean: has('ean') ? 'ean' : undefined,
      shortDescription: has('short_description') ? 'short_description' : undefined,
      image: has('image_path') ? 'image_path' : undefined,
      brand: has('brand') ? 'brand' : undefined,
    }
  }
  return null
}

/** Nível de stock do fornecedor; quantidades: 0 esgotado, 1–4 baixo, ≥5 alto. Desconhecido → null. */
export function normalizeStockLevel(raw: string | null | undefined): StockLevel | null {
  const v = (raw ?? '').trim().toLowerCase()
  if (!v) return null
  if (v === 'high' || v === 'alto' || v === 'alta' || v === 'in stock') return 'high'
  if (v === 'medium' || v === 'medio' || v === 'médio' || v === 'media') return 'medium'
  if (v === 'low' || v === 'baixo' || v === 'bajo' || v === 'baja') return 'low'
  if (v === 'none' || v === 'no' || v === 'sem stock' || v === 'out of stock' || v === 'agotado') return 'none'
  if (/^-?\d+([.,]\d+)?$/.test(v)) {
    const q = parseFloat(v.replace(',', '.'))
    if (q <= 0) return 'none'
    return q < 5 ? 'low' : 'high'
  }
  return null
}

export function parseFeedPrice(value: string | null | undefined): number | null {
  if (!value) return null
  const cleaned = value.replace(/[^\d,.]/g, '')
  if (!cleaned) return null
  // «1.234,56» ou «1234.56»
  const normalized = cleaned.includes(',') && cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')
    ? cleaned.replace(/\./g, '').replace(',', '.')
    : cleaned.replace(/,/g, '')
  const n = parseFloat(normalized)
  return Number.isFinite(n) && n > 0 ? Math.round(n * 10000) / 10000 : null
}

export function stripHtml(value: string | null | undefined): string {
  if (!value) return ''
  return value
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?(p|div|li|tr|td|th|ul|ol|table|thead|tbody|h[1-6])[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function toFeedItem(row: Record<string, string>, cols: FeedColumns): FeedItem | null {
  const sku = (row[cols.sku] ?? '').trim()
  if (!sku || sku.length > 80 || /<[^>]+>/.test(sku)) return null
  return {
    sku,
    key: skuKey(sku),
    stockLevel: cols.stock ? normalizeStockLevel(row[cols.stock]) : null,
    cost: cols.cost ? parseFeedPrice(row[cols.cost]) : null,
    ean: cols.ean ? (row[cols.ean] || '').trim() || null : null,
    shortDescription: cols.shortDescription ? stripHtml(row[cols.shortDescription]).slice(0, 500) || null : null,
    image: cols.image ? (row[cols.image] || '').trim() || null : null,
    brand: cols.brand ? (row[cols.brand] || '').trim() || null : null,
  }
}

/**
 * Nome provisório de um produto novo: a primeira parte da descrição curta do fornecedor
 * («Pack 10 cobertas … - Personalizável …» → «Pack 10 cobertas …»); sem descrição, o SKU.
 * O «Completar fichas» trata depois do nome comercial.
 */
export function draftProductName(item: FeedItem): string {
  const first = (item.shortDescription ?? '').split(/\s+-\s+/)[0]!.trim()
  if (first.length < 4) return item.sku
  return first.length > 120 ? `${first.slice(0, 117).trimEnd()}…` : first
}

/** Preço mínimo com 15% de margem: custo ÷ 0,85 (+ IVA quando o preço inclui IVA), arredondado para cima ao cêntimo. */
export function minimumPrice(cost: number, taxIncluded: boolean | null | undefined): number {
  const raw = (cost / (1 - MIN_MARGIN)) * (taxIncluded === false ? 1 : 1 + VAT_RATE)
  return Math.ceil(raw * 100 - 1e-6) / 100
}

export function hasOwnSellableStock(p: Pick<CatalogProduct, 'track_stock' | 'stock_quantity' | 'stock_reserved'>): boolean {
  return p.track_stock === true && (p.stock_quantity ?? 0) - (p.stock_reserved ?? 0) > 0
}

export function targetStockStatus(level: StockLevel, product: CatalogProduct): CatalogStockStatus {
  if (level === 'none') return hasOwnSellableStock(product) ? 'available' : 'out_of_stock'
  if (level === 'high') return 'available'
  return 'limited'
}

export interface PlannedChange {
  change: ProductChange | null
  stock?: { from: CatalogStockStatus | null; to: CatalogStockStatus } | undefined
  cost?: { from: number | null; to: number } | undefined
  price?: { from: number | null; to: number; reason: 'sem_preco' | 'abaixo_do_custo' | 'margem_minima' } | undefined
}

/** O que muda num produto do catálogo com a linha do feed. */
export function planProductChange(product: CatalogProduct, item: FeedItem): PlannedChange {
  const change: ProductChange = { id: product.id }
  const out: PlannedChange = { change: null }

  if (item.stockLevel) {
    const to = targetStockStatus(item.stockLevel, product)
    if (to !== product.stock_status) {
      change.stock_status = to
      out.stock = { from: product.stock_status, to }
    }
  }

  const currentCost = product.direct_cost != null ? Number(product.direct_cost) : null
  if (item.cost != null && (currentCost == null || Math.abs(currentCost - item.cost) > 0.005)) {
    change.direct_cost = item.cost
    out.cost = { from: currentCost, to: item.cost }
  }

  const cost = item.cost ?? currentCost
  if (cost != null && cost > 0 && product.auto_price_excluded !== true) {
    const min = minimumPrice(cost, product.tax_included)
    const price = product.base_price != null ? Number(product.base_price) : null
    if (price == null || price <= 0 || price < min - 0.005) {
      const net = price != null && price > 0 ? (product.tax_included === false ? price : price / (1 + VAT_RATE)) : null
      change.base_price = min
      out.price = {
        from: price,
        to: min,
        reason: net == null ? 'sem_preco' : net < cost ? 'abaixo_do_custo' : 'margem_minima',
      }
    }
  }

  if (change.stock_status || change.direct_cost != null || change.base_price != null) out.change = change
  return out
}

/** Produto que saiu do feed: fica esgotado (salvo stock próprio). */
export function planLeftFeed(product: CatalogProduct): ProductChange | null {
  if (hasOwnSellableStock(product) || product.stock_status === 'out_of_stock') return null
  return { id: product.id, stock_status: 'out_of_stock' }
}

export interface SummaryLine {
  sku: string
  name?: string | null | undefined
  from?: string | number | null | undefined
  to?: string | number | null | undefined
  note?: string | undefined
  published?: boolean | undefined
}

export interface SyncSummary {
  feed_rows: number
  feed_skus: number
  matched_products: number
  unknown_stock_values: number
  stock_changes: number
  now_out_of_stock: number
  back_in_stock: number
  cost_changes: number
  cost_up: number
  cost_down: number
  price_raises: number
  new_products: number
  new_products_not_created: number
  new_products_without_stock: number
  archived_skipped: number
  left_feed: number
  left_feed_published: number
  errors: number
  dry_run: boolean
  details: {
    out_of_stock: SummaryLine[]
    back_in_stock: SummaryLine[]
    cost_changes: SummaryLine[]
    price_raises: SummaryLine[]
    new_products: SummaryLine[]
    left_feed: SummaryLine[]
  }
}

/** Linhas guardadas por tipo no resumo (lista completa para rever; o email mostra 50). */
export const SUMMARY_DETAIL_LIMIT = 20000

export function emptySummary(dryRun: boolean): SyncSummary {
  return {
    feed_rows: 0, feed_skus: 0, matched_products: 0, unknown_stock_values: 0,
    stock_changes: 0, now_out_of_stock: 0, back_in_stock: 0,
    cost_changes: 0, cost_up: 0, cost_down: 0, price_raises: 0,
    new_products: 0, new_products_not_created: 0, new_products_without_stock: 0, archived_skipped: 0, left_feed: 0, left_feed_published: 0,
    errors: 0, dry_run: dryRun,
    details: { out_of_stock: [], back_in_stock: [], cost_changes: [], price_raises: [], new_products: [], left_feed: [] },
  }
}

export function pushDetail(list: SummaryLine[], line: SummaryLine): void {
  if (list.length < SUMMARY_DETAIL_LIMIT) list.push(line)
}

/** Acrescenta ao resumo o que um produto muda. */
export function recordPlanned(summary: SyncSummary, product: CatalogProduct, planned: PlannedChange): void {
  const base = { sku: product.sku ?? '', name: product.name, published: product.store_published === true }
  if (planned.stock) {
    summary.stock_changes++
    if (planned.stock.to === 'out_of_stock') {
      summary.now_out_of_stock++
      pushDetail(summary.details.out_of_stock, { ...base, from: planned.stock.from, to: planned.stock.to })
    } else if (planned.stock.from === 'out_of_stock') {
      summary.back_in_stock++
      pushDetail(summary.details.back_in_stock, { ...base, from: planned.stock.from, to: planned.stock.to })
    }
  }
  if (planned.cost) {
    summary.cost_changes++
    if (planned.cost.from != null && planned.cost.to > planned.cost.from) summary.cost_up++
    else if (planned.cost.from != null) summary.cost_down++
    pushDetail(summary.details.cost_changes, { ...base, from: planned.cost.from, to: planned.cost.to })
  }
  if (planned.price) {
    summary.price_raises++
    pushDetail(summary.details.price_raises, { ...base, from: planned.price.from, to: planned.price.to, note: planned.price.reason })
  }
}

/** Um feed com sincronização automática está na hora de correr? */
export function isFeedDue(lastSyncAt: string | null, intervalHours: number | null, now: Date): boolean {
  if (!lastSyncAt) return true
  const hours = Math.max(1, intervalHours ?? 24)
  // Meia hora de folga para o agendador horário não saltar um dia.
  return now.getTime() - new Date(lastSyncAt).getTime() >= (hours - 0.5) * 3_600_000
}

const fmtEur = (v: unknown) => (typeof v === 'number' ? `${v.toFixed(2).replace('.', ',')} €` : v == null ? '—' : String(v))
const STOCK_PT: Record<string, string> = { available: 'disponível', limited: 'limitado', out_of_stock: 'esgotado', backorder: 'por encomenda' }
const escapeHtml = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Texto curto do resumo (uma linha por tipo de alteração). */
export function summaryHeadline(s: SyncSummary): string[] {
  return [
    `${s.feed_skus} artigos no feed, ${s.matched_products} produtos do catálogo encontrados.`,
    `Stock: ${s.stock_changes} alterações (${s.now_out_of_stock} esgotaram, ${s.back_in_stock} voltaram a ter stock).`,
    `Custos: ${s.cost_changes} alterados (${s.cost_up} subiram, ${s.cost_down} desceram).`,
    `Preços subidos para a margem mínima de 15%: ${s.price_raises}.`,
    `Produtos novos no fornecedor (criados como rascunho): ${s.new_products}${s.new_products_not_created ? `; ${s.new_products_not_created} ficam para a próxima sincronização` : ''}${s.new_products_without_stock ? `; ${s.new_products_without_stock} sem stock não foram criados` : ''}.`,
    `Saíram do feed (possivelmente descatalogados): ${s.left_feed}, dos quais ${s.left_feed_published} publicados (ficam esgotados e escondidos).`,
    ...(s.errors ? [`Erros: ${s.errors}.`] : []),
  ]
}

function sectionHtml(title: string, lines: SummaryLine[], total: number, kind: 'stock' | 'eur' | 'plain'): string {
  if (!total) return ''
  const rows = lines.slice(0, 50).map((l) => {
    const change = kind === 'plain'
      ? (l.note ?? '')
      : kind === 'stock'
        ? `${STOCK_PT[String(l.from)] ?? l.from ?? '—'} → ${STOCK_PT[String(l.to)] ?? l.to}`
        : `${fmtEur(l.from)} → ${fmtEur(l.to)}`
    return `<tr><td style="padding:4px 8px;border-bottom:1px solid #eee;font-family:monospace">${escapeHtml(l.sku)}</td><td style="padding:4px 8px;border-bottom:1px solid #eee">${escapeHtml((l.name ?? '').slice(0, 70))}${l.published ? '' : ' <span style="color:#888">(não publicado)</span>'}</td><td style="padding:4px 8px;border-bottom:1px solid #eee;white-space:nowrap">${escapeHtml(change)}</td></tr>`
  }).join('')
  const more = total > 50 ? `<p style="color:#666;font-size:12px">… e mais ${total - 50}. A lista completa está em Fornecedores → feed → Histórico.</p>` : ''
  return `<h3 style="margin:20px 0 6px">${escapeHtml(title)} (${total})</h3><table style="width:100%;border-collapse:collapse;font-size:13px">${rows}</table>${more}`
}

export function summaryEmailHtml(feedName: string, s: SyncSummary): string {
  const head = summaryHeadline(s).map((l) => `<li>${escapeHtml(l)}</li>`).join('')
  return `<div style="font-family:sans-serif;max-width:720px;margin:0 auto;color:#222">
<h2 style="margin-bottom:4px">Resumo da sincronização: ${escapeHtml(feedName)}</h2>
<p style="color:#666;margin-top:0">${s.dry_run ? 'Simulação: nada foi gravado.' : 'Alterações gravadas automaticamente no catálogo.'}</p>
<ul>${head}</ul>
${sectionHtml('Esgotaram', s.details.out_of_stock, s.now_out_of_stock, 'stock')}
${sectionHtml('Voltaram a ter stock', s.details.back_in_stock, s.back_in_stock, 'stock')}
${sectionHtml('Preços subidos para a margem mínima', s.details.price_raises, s.price_raises, 'eur')}
${sectionHtml('Custos alterados', s.details.cost_changes, s.cost_changes, 'eur')}
${sectionHtml('Saíram do feed (confirmar se foram descatalogados)', s.details.left_feed, s.left_feed, 'plain')}
${sectionHtml('Produtos novos (rascunho, por publicar)', s.details.new_products, s.new_products, 'plain')}
<p style="color:#666;font-size:12px;margin-top:24px">Os preços nunca descem sozinhos; só sobem quando ficam abaixo da margem mínima. Nenhum produto foi publicado ou despublicado.</p>
</div>`
}
