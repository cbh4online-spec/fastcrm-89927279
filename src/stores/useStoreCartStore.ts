import { create } from "zustand";
import { safeStorageGet } from "@/lib/browser/safeBrowser";
import { persist, createJSONStorage } from "zustand/middleware";
import { supabase } from "@/integrations/supabase/client";
import { Sentry } from "@/lib/sentry";
import { trackEvent } from "@/lib/analytics";
import { calcSubtotal, moneyToNumber } from "@/lib/money";
import { trackStoreEvent } from "@/lib/storeTracking";
import { trackAddToCart } from "@/lib/ecommerceTracking";
import { cartLineId, type SelectedStoreOption } from "@/lib/store/productOptions";

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  currency: string;
  quantity: number;
  image?: string | undefined;
  sku?: string | undefined;
  /** SKU do produto (`sku` pode ser o da variante): id no catálogo da Meta. null = produto sem SKU, usa-se o id. */
  catalogSku?: string | null | undefined;
  /** Escolhas do cliente (Material, Tecido, Tamanho). Ausente em carrinhos antigos. */
  options?: SelectedStoreOption[] | undefined;
  /**
   * Identificador da linha: o produto, ou produto + escolhas. Linhas guardadas
   * antes desta versão não o têm e usam o productId (ver lineIdOf).
   */
  lineId?: string | undefined;
  /**
   * Prazo quando o produto é «Por encomenda» no momento em que foi adicionado
   * (só para mostrar; o carrinho e o checkout confirmam com o produto atual).
   */
  madeToOrderLeadTime?: string | undefined;
  /** Texto de prazo mostrado quando o artigo foi adicionado (até o carrinho reler os dados atuais). */
  availabilityDetail?: string | undefined;
}

/** Identificador estável de uma linha do carrinho (compatível com carrinhos antigos). */
export function lineIdOf(item: Pick<CartItem, "productId" | "lineId" | "options">): string {
  return item.lineId || cartLineId(item.productId, item.options);
}

/** SKU a enviar à Meta; undefined = usa-se o id do produto. Carrinhos antigos só têm `sku`. */
export const catalogSkuOf = (
  item: Pick<CartItem, "sku" | "catalogSku">,
): string | undefined =>
  item.catalogSku === undefined ? item.sku : item.catalogSku || undefined;

interface StoreCartState {
  items: CartItem[];
  isOpen: boolean;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  /** Aceita o lineId (ou o productId em linhas sem escolhas). */
  removeItem: (lineId: string) => void;
  updateQuantity: (lineId: string, quantity: number) => void;
  clearCart: () => void;
  setIsOpen: (open: boolean) => void;
  /** Derived — kept as number for backward compat */
  totalItems: number;
  subtotal: number;
  /** Internal — workspace context for analytics */
  _wsSlug: string;
  _wsId: string | undefined;
}

const SESSION_KEY = "store_view_session_id";
const SYNC_DEBOUNCE_MS = 2000;

// Debounced sync timers per workspace
const syncTimers = new Map<string, ReturnType<typeof setTimeout>>();

function syncToDb(items: CartItem[], subtotal: number) {
  const sessionId = safeStorageGet("local", SESSION_KEY);
  if (!sessionId) return;

  const cartData =
    items.length > 0
      ? items.map((i) => ({
          productId: i.productId,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          sku: i.sku,
          ...(i.options && i.options.length > 0 ? { options: i.options } : {}),
        }))
      : null;

  (supabase as any)
    .rpc("sync_store_visitor_cart", {
      p_session_id: sessionId,
      p_cart_items: cartData,
      p_cart_subtotal: items.length > 0 ? subtotal : 0,
    })
    .then(({ error }: any) => {
      if (error) {
        console.warn("[ECOMMERCE] CART_SYNC_FAILED", error.message);
        try { Sentry.captureException(new Error(`Cart sync failed: ${error.message}`)); } catch {}
      }
    });
}

function debouncedSync(wsSlug: string, items: CartItem[], subtotal: number) {
  const existing = syncTimers.get(wsSlug);
  if (existing) clearTimeout(existing);

  syncTimers.set(
    wsSlug,
    setTimeout(() => {
      syncToDb(items, subtotal);
      syncTimers.delete(wsSlug);
    }, SYNC_DEBOUNCE_MS),
  );
}

function computeDerived(items: CartItem[]) {
  return {
    totalItems: items.reduce((s, i) => s + i.quantity, 0),
    subtotal: moneyToNumber(calcSubtotal(items)),
  };
}

// Factory — one store per workspaceSlug
const storeCache = new Map<string, ReturnType<typeof createCartStore>>();

function createCartStore(wsSlug: string) {
  return create<StoreCartState>()(
    persist(
      (set, get) => ({
        items: [],
        isOpen: false,
        totalItems: 0,
        subtotal: 0,
        _wsSlug: wsSlug,
        _wsId: undefined,

        addItem: (item, quantity = 1) => {
          set((state) => {
            const options = item.options && item.options.length > 0 ? item.options : undefined;
            const lineId = cartLineId(item.productId, options);
            const existing = state.items.find((i) => lineIdOf(i) === lineId);
            const newItems = existing
              ? state.items.map((i) =>
                  lineIdOf(i) === lineId ? { ...i, quantity: i.quantity + quantity } : i,
                )
              : [...state.items, { ...item, options, lineId, quantity }];
            const derived = computeDerived(newItems);
            debouncedSync(wsSlug, newItems, derived.subtotal);
            trackEvent("add_to_cart", {
              workspaceSlug: wsSlug,
              productId: item.productId,
              productName: item.name,
              quantity,
              currency: item.currency,
            });
            // DB event tracking
            const wsId = state._wsId;
            if (wsId) {
              trackStoreEvent(wsId, "add_to_cart", {
                productId: item.productId,
                quantity,
                price: item.price,
                currency: item.currency,
              });
            }
            // GA4 + Meta Pixel standard event
            trackAddToCart({
              item_id: item.productId,
              item_name: item.name,
              price: item.price,
              quantity,
              currency: item.currency,
              sku: catalogSkuOf(item),
            });
            return { items: newItems, isOpen: true, ...derived };
          });
        },

        removeItem: (id) => {
          set((state) => {
            const removed = state.items.find((i) => lineIdOf(i) === id);
            const productId = removed?.productId ?? id;
            const newItems = state.items.filter((i) => lineIdOf(i) !== id);
            const derived = computeDerived(newItems);
            debouncedSync(wsSlug, newItems, derived.subtotal);
            if (removed) {
              trackEvent("remove_from_cart", {
                workspaceSlug: wsSlug,
                productId,
                productName: removed.name,
              });
              const wsId = state._wsId;
              if (wsId) {
                trackStoreEvent(wsId, "remove_from_cart", {
                  productId,
                  price: removed.price,
                  currency: removed.currency,
                });
              }
            }
            return { items: newItems, ...derived };
          });
        },

        updateQuantity: (id, quantity) => {
          set((state) => {
            const newItems =
              quantity <= 0
                ? state.items.filter((i) => lineIdOf(i) !== id)
                : state.items.map((i) => (lineIdOf(i) === id ? { ...i, quantity } : i));
            const derived = computeDerived(newItems);
            debouncedSync(wsSlug, newItems, derived.subtotal);
            return { items: newItems, ...derived };
          });
        },

        clearCart: () => {
          const wsId = get()._wsId;
          debouncedSync(wsSlug, [], 0);
          trackEvent("cart_cleared", { workspaceSlug: wsSlug });
          if (wsId) {
            trackStoreEvent(wsId, "cart_cleared", {});
          }
          set({ items: [], totalItems: 0, subtotal: 0 });
        },

        setIsOpen: (open) => set({ isOpen: open }),
      }),
      {
        name: `store-cart:${wsSlug}`,
        storage: createJSONStorage(() => localStorage),
        partialize: (state) => ({ items: state.items }),
        onRehydrateStorage: () => (state) => {
          if (state) {
            const derived = computeDerived(state.items);
            state.totalItems = derived.totalItems;
            state.subtotal = derived.subtotal;
          }
        },
      },
    ),
  );
}

export function getStoreCartStore(wsSlug: string) {
  if (!storeCache.has(wsSlug)) {
    storeCache.set(wsSlug, createCartStore(wsSlug));
  }
  return storeCache.get(wsSlug)!;
}
