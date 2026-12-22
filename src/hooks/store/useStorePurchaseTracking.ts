import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { safeStorageGet, safeStorageSet } from "@/lib/browser/safeBrowser";
import { trackPurchase } from "@/lib/ecommerceTracking";

/** As funções desta migração ainda não estão nos tipos gerados. */
const db = supabase as unknown as {
  rpc(
    name: string,
    args: Record<string, unknown>,
  ): Promise<{ data: unknown; error: Error | null }>;
};

interface PurchaseSignal {
  paid: boolean;
  value?: number;
  currency?: string;
  contents?: Array<{
    id: string;
    product_id: string;
    quantity: number;
    item_price: number;
  }>;
}

const POLL_MS = 5_000;
const MAX_READS = 24;
const storageKey = (orderId: string) => `fastcrm_purchase_tracked:${orderId}`;

/**
 * Regista a compra (GA4 e Meta) uma só vez por encomenda e só depois de o servidor a dar como paga:
 * voltar do pagamento não prova que ele foi feito, e a confirmação pode chegar uns segundos depois.
 */
export function useStorePurchaseTracking(orderId: string | undefined): void {
  const pending = !!orderId && !safeStorageGet("local", storageKey(orderId));
  const { data } = useQuery({
    queryKey: ["store-purchase-signal", orderId],
    enabled: pending,
    retry: 1,
    queryFn: async (): Promise<PurchaseSignal> => {
      const { data, error } = await db.rpc("get_store_order_purchase_signal", {
        p_order_id: orderId,
      });
      if (error) throw error;
      return data as PurchaseSignal;
    },
    refetchInterval: (query) =>
      query.state.data?.paid === false &&
      query.state.dataUpdateCount < MAX_READS
        ? POLL_MS
        : false,
  });

  useEffect(() => {
    if (!orderId || !data?.paid || safeStorageGet("local", storageKey(orderId)))
      return;
    safeStorageSet("local", storageKey(orderId), "1");
    trackPurchase(
      orderId,
      (data.contents ?? []).map((c) => ({
        // O GA4 usa o id do produto, como nos outros eventos; a Meta usa o do catálogo.
        item_id: c.product_id,
        sku: c.id,
        item_name: "",
        price: Number(c.item_price),
        quantity: Number(c.quantity),
      })),
      Number(data.value ?? 0),
      data.currency || "EUR",
    );
  }, [orderId, data]);
}
