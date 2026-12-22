import { formatStorePrice } from "@/lib/store/formatStorePrice";
import { usePublicStoreSettings } from "@/hooks/useStoreSettings";
import { publicPaymentLabels } from "@/lib/store/storePaymentMethods";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  advertisedFreeShipping,
  methodServiceType,
  type ShippingAppliesTo,
} from "@/lib/store/storeShipping";
import { Truck, RotateCcw, ShieldCheck, Headset } from "lucide-react";
import {
  DEFAULT_PRODUCT_PAGE_CONFIG,
  type ProductPageConfig,
} from "@/lib/store/productPageConfig";

interface StoreTrustStripProps {
  workspaceId: string;
  className?: string | undefined;
  /** Configuração da loja; usa defaults quando omitida. */
  config?: ProductPageConfig | undefined;
}

/**
 * Faixa de confiança da ficha de produto.
 * Só mostra informação real: métodos de envio ativos configurados na loja.
 * Os restantes sinais são factuais (direito de livre resolução PT e pagamento seguro).
 */
export function StoreTrustStrip({
  workspaceId,
  className,
  config = DEFAULT_PRODUCT_PAGE_CONFIG,
}: StoreTrustStripProps) {
  const { data: settings } = usePublicStoreSettings(workspaceId);
  const { data: shipping } = useQuery({
    queryKey: ["store-trust-shipping", workspaceId],
    enabled: !!workspaceId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("shipping_methods")
        .select(
          "name, base_price, estimated_delivery, free_shipping_threshold, service_type, applies_to",
        )
        .eq("workspace_id", workspaceId)
        .eq("is_active", true)
        .order("base_price", { ascending: true });
      if (error) throw error;
      return (data || []) as Array<{
        name: string;
        base_price: number | null;
        estimated_delivery: string | null;
        free_shipping_threshold: number | null;
        service_type: string | null;
        applies_to: ShippingAppliesTo | null;
      }>;
    },
  });

  // Só o transporte: a montagem e a recolha não têm prazo nem portes de entrega.
  const cheapest = shipping?.find((s) => methodServiceType(s) === "transport");
  const freeShipping = advertisedFreeShipping(shipping ?? []);

  const items = [
    config.trust_delivery && cheapest?.estimated_delivery
      ? { icon: Truck, title: "Entrega", text: cheapest.estimated_delivery }
      : null,
    // O mesmo limiar que o checkout aplica (quoteStoreShipping), com o método a que pertence.
    config.trust_free_shipping && freeShipping
      ? {
          icon: Truck,
          title: "Portes grátis",
          text: `A partir de ${formatStorePrice(freeShipping.threshold)} (${freeShipping.methodName})`,
        }
      : null,
    config.trust_returns
      ? {
          icon: RotateCcw,
          title: "Devoluções",
          text: config.trust_returns_text,
        }
      : null,
    config.trust_secure_payment
      ? {
          icon: ShieldCheck,
          title: "Pagamento seguro",
          text: publicPaymentLabels(settings?.payment_methods).join(", "),
        }
      : null,
    config.trust_support
      ? {
          icon: Headset,
          title: "Apoio ao cliente",
          text: config.trust_support_text,
        }
      : null,
  ].filter(Boolean) as Array<{
    icon: typeof Truck;
    title: string;
    text: string;
  }>;

  if (items.length === 0) return null;

  return (
    <ul className={`grid gap-3 sm:grid-cols-2 ${className || ""}`}>
      {items.map((item) => (
        <li
          key={item.title}
          className="flex items-start gap-3 rounded-xl border bg-card/50 p-3"
        >
          <item.icon
            className="mt-0.5 h-4 w-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-sm font-medium">{item.title}</p>
            <p className="text-xs text-muted-foreground">{item.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
