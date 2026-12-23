import { publicStoreProducts } from "@/lib/store/publicStoreProducts";
import { isNonPhysicalProduct } from "@/lib/store/purchaseRules";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  classifyRelationIntent,
  isRelationAvailable,
  isRelationType,
  rankRelationOffers,
  type RelationIntent,
  type RelationOffer,
  type RelationType,
} from "@/lib/ai-commerce/relationIntent";
import { lineIdOf, type CartItem } from "@/stores/useStoreCartStore";
import {
  describeOptionProblem,
  parseStoreOptions,
  validateStoreOptionSelection,
  withOptionAvailability,
} from "@/lib/store/productOptions";
import { loadStoreVariants, selectedVariant, variantStockProblem, withVariantOptions } from "@/lib/store/productVariants";
import { isRecurringBilling } from "@/lib/store/storeKlarna";
import { aggregateQuantities } from "@/lib/store/cartStock";
import {
  effectiveStoreAvailability,
  evaluateStorePurchase,
  leadTimeDetail,
  madeToOrderDetail,
} from "@/lib/store/storeAvailability";
import { useStoreAvailabilityDefaultState } from "@/hooks/useStoreAvailability";

/**
 * Ofertas do carrinho / checkout alinhadas com o AI Commerce.
 *
 * Regras não negociáveis:
 * - Preço, IVA, stock e disponibilidade vêm sempre do produto real (base de dados).
 * - Só relações aprovadas (is_active + validation_status aceite) alimentam sugestões.
 * - Nunca perder a venda: se um artigo do carrinho deixou de estar disponível,
 *   apresentamos alternativas equivalentes reais (down-sell prioritário).
 */

export interface StoreOfferProduct {
  id: string;
  name: string;
  slug: string | null;
  price: number;
  currency: string;
  image?: string | undefined;
  sku?: string | undefined;
  stockStatus: string | null;
  trackStock: boolean | null;
  stockQuantity: number | null;
  availableQuantity: number | null;
}

export interface CartComplement extends StoreOfferProduct {
  relationType: RelationType;
  intent: RelationIntent;
  /** Artigo do carrinho que originou a sugestão. */
  forProductId: string;
  forProductName: string;
}

export interface CartUnavailableItem {
  productId: string;
  name: string;
  requestedQuantity: number;
  /** Quantidade que ainda é possível comprar (0 = esgotado). */
  availableQuantity: number;
  reason: "out_of_stock" | "unpublished" | "insufficient_stock" | "unavailable";
  alternatives: CartComplement[];
}

const REJECTED_VALIDATION = new Set(["pending", "rejected"]);
const COMPLEMENT_TYPES: RelationType[] = ["accessory", "required", "bundle", "compatible", "upgrade"];
const SUBSTITUTE_TYPES: RelationType[] = ["alternative", "compatible", "upgrade"];

const PRODUCT_FIELDS =
  "id, name, product_type, billing_type, store_slug, base_price, currency, tax_included, tax_rate_estimate_pct, images, primary_image_index, sku, status, store_published, stock_status, track_stock, stock_quantity, stock_reserved, metadata";

type RawProduct = Record<string, any>;

function resolveImage(p: RawProduct): string | undefined {
  const images: string[] | null = p["images"] ?? null;
  if (!images?.length) return undefined;
  const idx = typeof p["primary_image_index"] === "number" ? p["primary_image_index"] : 0;
  return images[idx] || images[0] || undefined;
}

function availableQuantity(p: RawProduct): number | null {
  if (!p["track_stock"]) return null;
  const qty = typeof p["stock_quantity"] === "number" ? p["stock_quantity"] : 0;
  const reserved = typeof p["stock_reserved"] === "number" ? p["stock_reserved"] : 0;
  return Math.max(0, qty - reserved);
}

function toOfferProduct(p: RawProduct): StoreOfferProduct {
  return {
    id: p["id"],
    name: p["name"],
    slug: p["store_slug"] ?? null,
    price: Number(p["base_price"] ?? 0),
    currency: p["currency"] || "EUR",
    image: resolveImage(p),
    sku: p["sku"] || undefined,
    stockStatus: p["stock_status"] ?? null,
    trackStock: p["track_stock"] ?? null,
    stockQuantity: typeof p["stock_quantity"] === "number" ? p["stock_quantity"] : null,
    availableQuantity: availableQuantity(p),
  };
}

function toFacts(p: RawProduct) {
  return {
    id: p["id"],
    name: p["name"],
    price: Number(p["base_price"] ?? 0),
    status: p["status"] ?? null,
    stockStatus: p["stock_status"] ?? null,
    trackStock: p["track_stock"] ?? null,
    stockQuantity: availableQuantity(p),
    storePublished: p["store_published"] ?? null,
  };
}

/** Linha do carrinho com escolhas em falta ou que o produto deixou de oferecer. */
export interface CartOptionIssue {
  lineId: string;
  productId: string;
  name: string;
  slug: string | null;
  message: string;
}

interface CartOffersResult {
  complements: CartComplement[];
  unavailable: CartUnavailableItem[];
  optionIssues: CartOptionIssue[];
  /** Há produtos por subscrição no carrinho (nem todos os métodos de pagamento servem). */
  hasRecurring: boolean;
  /** Linhas «Por encomenda» (lineId) → prazo de produção e entrega (dados atuais). */
  madeToOrder: Record<string, string>;
  /** Linha (lineId) → texto de prazo atual (estado + prazo do valor, do produto ou da loja, ou «prazo a confirmar»). */
  deliveryDetails: Record<string, string>;
}

/**
 * Texto de prazo de uma linha do carrinho: dados atuais quando carregados; até lá, o texto
 * guardado quando o artigo foi adicionado (ou o prazo «Por encomenda» de carrinhos antigos).
 */
export function lineDeliveryDetail(
  item: Pick<CartItem, "productId" | "lineId" | "options" | "madeToOrderLeadTime" | "availabilityDetail">,
  deliveryDetails: Record<string, string> | null | undefined,
): string | null {
  if (deliveryDetails) {
    const key = lineIdOf(item);
    return Object.prototype.hasOwnProperty.call(deliveryDetails, key) ? deliveryDetails[key]! : null;
  }
  if (item.availabilityDetail) return item.availabilityDetail;
  return item.madeToOrderLeadTime !== undefined ? madeToOrderDetail(item.madeToOrderLeadTime) : null;
}

/**
 * Prazo «Por encomenda» de uma linha do carrinho: usa os dados atuais do produto quando
 * já carregados; até lá, o prazo guardado quando o artigo foi adicionado. null = não é por encomenda.
 */
export function lineMadeToOrderLeadTime(
  item: Pick<CartItem, "productId" | "lineId" | "options" | "madeToOrderLeadTime">,
  madeToOrder: Record<string, string> | null | undefined,
): string | null {
  if (madeToOrder) {
    const key = lineIdOf(item);
    return Object.prototype.hasOwnProperty.call(madeToOrder, key) ? madeToOrder[key]! : null;
  }
  return item.madeToOrderLeadTime ?? null;
}

export function useStoreCartOffers(
  workspaceId: string | undefined,
  items: CartItem[],
  options: { limit?: number | undefined; enabled?: boolean | undefined } = {},
) {
  const limit = options.limit ?? 4;
  const cartKey = useMemo(
    () =>
      items
        .map((i) => `${lineIdOf(i)}:${i.quantity}`)
        .sort()
        .join("|"),
    [items],
  );

  // Predefinição da loja deste workspace (a mesma que o checkout no servidor aplica)
  const { storeDefault, isLoading: storeDefaultLoading } = useStoreAvailabilityDefaultState(workspaceId);
  const storeDefaultKey = storeDefault ? JSON.stringify(storeDefault) : "none";

  const query = useQuery<CartOffersResult>({
    queryKey: ["store-cart-offers", workspaceId, cartKey, limit, storeDefaultKey],
    enabled: !!workspaceId && items.length > 0 && options.enabled !== false && !storeDefaultLoading,
    staleTime: 30_000,
    queryFn: async () => {
      const cartIds = items.map((i) => i.productId);

      // 1. Estado real dos artigos no carrinho.
      const { data: cartProducts, error: cartError } = await publicStoreProducts()
        .select(PRODUCT_FIELDS)
        .eq("workspace_id", workspaceId!)
        .in("id", cartIds);
      if (cartError) throw cartError;

      // Variantes ativas da ficha juntas às escolhas, como no checkout no servidor
      const variantsByProduct = await loadStoreVariants(supabase, workspaceId!, cartIds);
      const cartById = new Map<string, RawProduct>(
        (cartProducts || []).map((p: RawProduct) => [
          p["id"],
          withVariantOptions(p as any, variantsByProduct.get(p["id"]), storeDefault) as RawProduct,
        ]),
      );

      // 2. Relações aprovadas para todos os artigos do carrinho.
      const { data: relations } = await supabase
        .from("product_relations")
        .select("source_product_id, target_product_id, relation_type, commercial_intent, validation_status, sort_order")
        .eq("workspace_id", workspaceId!)
        .in("source_product_id", cartIds)
        .eq("is_active", true)
        .order("sort_order");

      const approved = (relations || []).filter(
        (r: RawProduct) =>
          isRelationType(r["relation_type"]) &&
          !REJECTED_VALIDATION.has(String(r["validation_status"] || "").toLowerCase()),
      );

      const targetIds = Array.from(
        new Set(approved.map((r: RawProduct) => r["target_product_id"] as string)),
      ).filter((id) => !cartIds.includes(id));

      let targetById = new Map<string, RawProduct>();
      if (targetIds.length > 0) {
        const { data: targets } = await publicStoreProducts()
          .select(PRODUCT_FIELDS)
          .in("id", targetIds)
          .eq("store_published", true)
          .eq("status", "active");
        targetById = new Map<string, RawProduct>((targets || []).map((p: RawProduct) => [p["id"], p]));
      }

      const buildOffers = (
        sourceId: string,
        types: RelationType[],
      ): RelationOffer<RawProduct>[] => {
        const source = cartById.get(sourceId);
        const sourcePrice = source ? Number(source["base_price"] ?? 0) : null;
        return approved
          .filter((r: RawProduct) => r["source_product_id"] === sourceId)
          .filter((r: RawProduct) => types.includes(r["relation_type"] as RelationType))
          .map((r: RawProduct) => {
            const target = targetById.get(r["target_product_id"]);
            if (!target) return null;
            // Produtos marcados «Indisponível» na loja não são sugeridos
            if (effectiveStoreAvailability(target, storeDefault)?.mode === "unavailable") return null;
            const relationType = r["relation_type"] as RelationType;
            const intent = (r["commercial_intent"] ||
              classifyRelationIntent(relationType, sourcePrice, Number(target["base_price"] ?? 0))) as RelationIntent;
            return { relationType, intent, target: toFacts(target), payload: target };
          })
          .filter(Boolean) as RelationOffer<RawProduct>[];
      };

      // 3. Complementos: sobem o ticket, nunca repetem o que já está no carrinho.
      const complements: CartComplement[] = [];
      const seen = new Set<string>(cartIds);
      for (const item of items) {
        const source = cartById.get(item.productId);
        const sourcePrice = source ? Number(source["base_price"] ?? 0) : null;
        const ranked = rankRelationOffers<RawProduct>(buildOffers(item.productId, COMPLEMENT_TYPES), {
          sourcePrice,
          sourceAvailable: true,
          limit,
        });
        for (const offer of ranked.upsell) {
          if (seen.has(offer.payload["id"])) continue;
          seen.add(offer.payload["id"]);
          complements.push({
            ...toOfferProduct(offer.payload),
            relationType: offer.relationType,
            intent: offer.intent,
            forProductId: item.productId,
            forProductName: item.name,
          });
        }
      }

      // 4. Artigos indisponíveis + alternativas equivalentes reais.
      const unavailable: CartUnavailableItem[] = [];
      // Regra única por produto (src/lib/store/storeAvailability.ts, a mesma do servidor):
      // Em stock / Por encomenda / Indisponível; sem configuração, track_stock real
      // + quantidade − reservado. Linhas repetidas somadas.
      const totals = aggregateQuantities(items);
      const madeToOrder: Record<string, string> = {};
      const deliveryDetails: Record<string, string> = {};
      // Disponibilidade de cada linha: a do produto, substituída pela dos valores escolhidos
      // (ex.: uma cor em entrega rápida, outra por encomenda) — a mesma regra do servidor.
      const lineFacts = items.map((item) => {
        const product = cartById.get(item.productId);
        if (!product) return null;
        const validation = validateStoreOptionSelection(parseStoreOptions(product["metadata"]), item.options ?? []);
        return withOptionAvailability(product, validation.availability);
      });
      const singleChecks = items.map((item, i) =>
        lineFacts[i] ? evaluateStorePurchase(lineFacts[i]!, item.quantity, storeDefault) : null,
      );
      // O stock é do produto: as linhas que mexem no stock (tudo menos «Por encomenda») somam-se
      const stockTotals = new Map<string, number>();
      items.forEach((item, i) => {
        const c = singleChecks[i];
        if (c && c.ok === true && c.madeToOrder) return;
        stockTotals.set(item.productId, (stockTotals.get(item.productId) ?? 0) + item.quantity);
      });
      for (const [i, item] of items.entries()) {
        // Uma só entrada por produto mesmo com várias linhas (escolhas diferentes)
        if (unavailable.some((u) => u.productId === item.productId)) continue;
        const product = cartById.get(item.productId);
        const published = product
          ? isRelationAvailable(
              { ...toFacts(product), trackStock: false, stockQuantity: null, stockStatus: null },
              { requireStorePublished: true },
            )
          : false;
        const single = singleChecks[i];
        const stock =
          single && single.ok === true && single.madeToOrder
            ? single
            : lineFacts[i]
              ? evaluateStorePurchase(lineFacts[i]!, stockTotals.get(item.productId) ?? item.quantity, storeDefault)
              : null;

        if (published && stock?.ok) {
          const key = lineIdOf(item);
          if (!isNonPhysicalProduct(product?.["product_type"])) {
            if (stock.madeToOrder) madeToOrder[key] = stock.leadTime ?? "";
            deliveryDetails[key] = leadTimeDetail(stock.mode, stock.leadTime);
          }
          continue;
        }

        const failure = stock && stock.ok === false ? (stock as Extract<typeof stock, { ok: false }>) : null;
        const available = failure ? failure.available : 0;
        const sellable = published && available > 0;
        const reason: CartUnavailableItem["reason"] = !published
          ? "unpublished"
          : failure
            ? failure.reason
            : "out_of_stock";

        const sourcePrice = product ? Number(product["base_price"] ?? 0) : item.price;
        const ranked = rankRelationOffers<RawProduct>(buildOffers(item.productId, SUBSTITUTE_TYPES), {
          sourcePrice,
          sourceAvailable: false,
          limit,
        });
        const ordered = [...ranked.downsell, ...ranked.upsell];
        const alternatives: CartComplement[] = [];
        for (const offer of ordered) {
          if (alternatives.some((a) => a.id === offer.payload["id"])) continue;
          alternatives.push({
            ...toOfferProduct(offer.payload),
            relationType: offer.relationType,
            intent: offer.intent,
            forProductId: item.productId,
            forProductName: item.name,
          });
          if (alternatives.length >= limit) break;
        }

        unavailable.push({
          productId: item.productId,
          name: product?.["name"] || item.name,
          requestedQuantity: stockTotals.get(item.productId) ?? totals.get(item.productId) ?? item.quantity,
          availableQuantity: sellable ? (available ?? item.quantity) : 0,
          reason,
          alternatives,
        });
      }

      // 5. Escolhas obrigatórias (Material, Tecido, Tamanho) — mesma regra do checkout no servidor.
      const optionIssues: CartOptionIssue[] = [];
      const variantTotals = new Map<string, number>();
      for (const [i, item] of items.entries()) {
        const product = cartById.get(item.productId);
        if (!product) continue;
        const groups = parseStoreOptions(product["metadata"]);
        if (groups.length === 0 && !(item.options && item.options.length > 0)) continue;
        const validation = validateStoreOptionSelection(groups, item.options ?? []);
        let message = describeOptionProblem(product["name"] || item.name, validation);
        // Stock da variante escolhida (somado entre linhas; «Por encomenda» não depende de stock)
        const variant = selectedVariant(variantsByProduct.get(item.productId), validation.options);
        const check = singleChecks[i];
        if (!message && variant && !(check?.ok === true && check.madeToOrder)) {
          const total = (variantTotals.get(variant.id) ?? 0) + item.quantity;
          variantTotals.set(variant.id, total);
          message = variantStockProblem(product["name"] || item.name, variant, total);
        }
        if (message) {
          optionIssues.push({
            lineId: lineIdOf(item),
            productId: item.productId,
            name: product["name"] || item.name,
            slug: product["store_slug"] ?? null,
            message,
          });
        }
      }

      const hasRecurring = Array.from(cartById.values()).some((p) =>
        isRecurringBilling(p["billing_type"]),
      );

      return {
        complements: complements.slice(0, limit),
        unavailable,
        optionIssues,
        hasRecurring,
        madeToOrder,
        deliveryDetails,
      };
    },
  });

  return {
    complements: query.data?.complements ?? [],
    unavailable: query.data?.unavailable ?? [],
    optionIssues: query.data?.optionIssues ?? [],
    hasRecurring: query.data?.hasRecurring ?? false,
    /** null enquanto os dados atuais não chegam (ver lineMadeToOrderLeadTime). */
    madeToOrder: query.data ? query.data.madeToOrder ?? {} : null,
    deliveryDetails: query.data ? query.data.deliveryDetails ?? {} : null,
    hasBlockingIssue:
      (query.data?.unavailable.length ?? 0) > 0 || (query.data?.optionIssues.length ?? 0) > 0,
    isLoading: query.isLoading,
    /** A confirmar disponibilidade (inclui refetch): não deixar avançar. */
    isChecking: query.isFetching || storeDefaultLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
