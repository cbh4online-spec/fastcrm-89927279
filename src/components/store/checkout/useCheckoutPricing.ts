import { formatStorePrice } from "@/lib/store/formatStorePrice";
import { useMemo, useState, useEffect } from "react";
import { isValidPtPostalCode } from "@/lib/store/storeShipping";
import { supabase } from "@/integrations/supabase/client";
import { toMoney, moneySub, moneyAdd, moneyMul, moneyMin, moneyMax, moneyToNumber } from "@/lib/money";
import { trackEvent } from "@/lib/analytics";
import { toast } from "sonner";
import type { CartItem } from "@/contexts/StoreCartContext";

/** Morada de entrega escrita no checkout (código postal e país vêm dos portes). */
export interface CheckoutShippingAddress {
  line1: string;
  line2: string;
  city: string;
}

/** Opção de envio calculada pela função store-shipping-quote. */
export interface StoreShippingOption {
  id: string;
  name: string;
  price: number;
  estimate: string | null;
  zoneName: string | null;
  freeShippingApplied: boolean;
  /** transport (até à morada) ou pickup (recolha). Respostas antigas não o trazem. */
  serviceType?: "transport" | "pickup" | undefined;
  /** Recolha: local/indicações configurados pela loja. */
  details?: string | null | undefined;
}

/** Montagem opcional de um produto (store-shipping-quote). unitPrice null = «Montagem sob orçamento». */
export interface StoreAssemblyOffer {
  productId: string;
  name: string;
  quantity: number;
  methodId: string;
  methodName: string;
  details: string | null;
  unitPrice: number | null;
  onRequest: boolean;
}

interface UseCheckoutPricingOptions {
  items: CartItem[];
  subtotal: number;
  wsId: string;
  wsSlug: string;
  customerEmail: string;
}

export function useCheckoutPricing({ items, subtotal, wsId, wsSlug, customerEmail }: UseCheckoutPricingOptions) {
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount_type: string;
    discount_value: number;
    max_discount_amount?: number | null | undefined;
    category_ids?: string[] | null | undefined;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  const [selectedShippingId, setSelectedShippingId] = useState("");
  const [shippingCountry, setShippingCountry] = useState("");
  const [shippingOptions, setShippingOptions] = useState<StoreShippingOption[]>([]);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingError, setShippingError] = useState(false);
  const [totalWeight, setTotalWeight] = useState<number | null>(null);
  const [shippingMessages, setShippingMessages] = useState<string[]>([]);
  const [servedCountries, setServedCountries] = useState<string[]>([]);
  // Código postal de entrega: só conta para os portes quando o país tem zonas por código postal
  // (ex.: Madeira e Açores). Só é enviado ao servidor quando está completo.
  const [shippingPostalCode, setShippingPostalCode] = useState("");
  const [postalCodeCountries, setPostalCodeCountries] = useState<string[]>([]);
  // Morada de entrega pedida aqui: o Stripe recebe-a e não volta a pedi-la.
  const [shippingAddress, setShippingAddress] = useState<CheckoutShippingAddress>({ line1: "", line2: "", city: "" });
  const updateShippingAddress = (field: keyof CheckoutShippingAddress, value: string) =>
    setShippingAddress((prev) => ({ ...prev, [field]: value }));
  // PT: código completo (NNNN-NNN). Outros países: qualquer código com 3+ carateres (há códigos
  // alfanuméricos, ex.: «SW1A 1AA»); o servidor decide a zona.
  const quotePostalCode = (shippingCountry === "PT" ? isValidPtPostalCode(shippingPostalCode) : shippingPostalCode.trim().length >= 3)
    ? shippingPostalCode.trim()
    : "";
  const [requiresShipping, setRequiresShipping] = useState(true);
  const [assemblyOffers, setAssemblyOffers] = useState<StoreAssemblyOffer[]>([]);
  // Produtos com montagem escolhida pelo cliente (só ofertas com preço definido)
  const [selectedAssemblyIds, setSelectedAssemblyIds] = useState<string[]>([]);

  const [appliedGiftCard, setAppliedGiftCard] = useState<{
    id: string;
    code: string;
    current_balance: number;
  } | null>(null);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const { data, error } = await supabase
        .from("store_coupons")
        .select("id, code, discount_type, discount_value, min_order_amount, max_uses, used_count, valid_until, is_active, single_use_per_customer, category_ids, max_discount_amount")
        // Só cupões desta loja (o servidor também valida por workspace em validateCoupon)
        .eq("workspace_id", wsId)
        .eq("code", couponCode.toUpperCase().trim())
        .eq("is_active", true)
        .limit(1)
        .maybeSingle();

      if (error || !data) { toast.error("Cupão inválido"); return; }
      if (data.max_uses && (data.used_count ?? 0) >= data.max_uses) { toast.error("Cupão esgotado"); return; }
      if (data.valid_until && new Date(data.valid_until) < new Date()) { toast.error("Cupão expirado"); return; }
      if (data.min_order_amount && subtotal < data.min_order_amount) {
        toast.error(`Encomenda mínima de ${formatStorePrice(Number(data.min_order_amount))}`);
        return;
      }

      if (data.single_use_per_customer && customerEmail) {
        const { data: usageData } = await supabase
          .from("store_coupon_usage")
          .select("id")
          .eq("coupon_id", data.id)
          .eq("customer_email", customerEmail.toLowerCase().trim())
          .limit(1)
          .maybeSingle();
        if (usageData) { toast.error("Já utilizou este cupão anteriormente"); return; }
      }

      if (data.category_ids && data.category_ids.length > 0) {
        const cartCategories = items.map((item) => (item as any).category).filter(Boolean);
        const hasMatch = cartCategories.some((cat: string) => data.category_ids!.includes(cat));
        if (!hasMatch && cartCategories.length > 0) {
          toast.error("Cupão válido apenas para categorias específicas");
          return;
        }
      }

      setAppliedCoupon({
        code: data.code,
        discount_type: data.discount_type,
        discount_value: data.discount_value,
        max_discount_amount: data.max_discount_amount,
        category_ids: data.category_ids,
      });
      setCouponCode("");
      toast.success("Cupão aplicado!");
      trackEvent("apply_coupon", { workspaceSlug: wsSlug, code: data.code, discount_type: data.discount_type, discount_value: data.discount_value });
    } finally {
      setCouponLoading(false);
    }
  };

  const discountAmount = appliedCoupon
    ? (() => {
        const sub = toMoney(subtotal);
        let discount =
          appliedCoupon.discount_type === "percentage"
            ? moneyMul(sub, appliedCoupon.discount_value / 100)
            : moneyMin(appliedCoupon.discount_value, sub);
        if (appliedCoupon.discount_type === "percentage" && appliedCoupon.max_discount_amount) {
          discount = moneyMin(discount, appliedCoupon.max_discount_amount);
        }
        return moneyToNumber(discount);
      })()
    : 0;

  // Portes: peso da ficha de cada produto × quantidade + regras de envio da loja.
  // A cotação vem do servidor; a create-store-checkout volta a calcular.
  const cartKey = items
    .map((i) => `${i.productId}:${i.quantity}:${(i.options || []).map((o) => `${o.group ?? o.kind}=${o.value}`).join(",")}`)
    .join("|");
  const subtotalAfterDiscount = Math.max(0, subtotal - discountAmount);
  useEffect(() => {
    if (items.length === 0 || !wsId) return;
    let cancelled = false;
    const fetchShipping = async () => {
      setShippingLoading(true);
      setShippingError(false);
      try {
        const { data, error } = await supabase.functions.invoke("store-shipping-quote", {
          body: {
            workspaceId: wsId,
            // As escolhas só servem para saber a disponibilidade da linha (métodos por disponibilidade)
            items: items.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              ...(i.options && i.options.length > 0
                ? { options: i.options.map((o) => ({ kind: o.kind, value: o.value, ...(o.group ? { group: o.group } : {}) })) }
                : {}),
            })),
            country: shippingCountry || null,
            postalCode: quotePostalCode || null,
            subtotalAfterDiscount,
          },
        });
        if (cancelled) return;
        if (error || !data?.success) {
          setShippingError(true);
          setShippingOptions([]);
          return;
        }
        const options: StoreShippingOption[] = data.options || [];
        setShippingOptions(options);
        setTotalWeight(typeof data.totalWeightKg === "number" ? data.totalWeightKg : null);
        setShippingMessages(Array.isArray(data.messages) ? data.messages : []);
        setRequiresShipping(data.requiresShipping !== false);
        const assembly: StoreAssemblyOffer[] = Array.isArray(data.assembly) ? data.assembly : [];
        setAssemblyOffers(assembly);
        // Nunca manter uma escolha que deixou de ter preço (ou de existir) depois de mudar o carrinho
        setSelectedAssemblyIds((current) =>
          current.filter((id) => assembly.some((a) => a.productId === id && typeof a.unitPrice === "number" && a.unitPrice > 0)),
        );
        const served: string[] = Array.isArray(data.servedCountries) ? data.servedCountries : [];
        setServedCountries(served);
        setPostalCodeCountries(Array.isArray(data.postalCodeCountries) ? data.postalCodeCountries : []);
        // Destino por omissão só quando é inequívoco: Portugal servido, ou um único país.
        if (!shippingCountry && served.length > 0) {
          const fallback = served.includes("PT") ? "PT" : served.length === 1 ? served[0] : "";
          if (fallback) setShippingCountry(fallback);
        }
        setSelectedShippingId((current) =>
          options.some((o) => o.id === current) ? current : options[0]?.id ?? "",
        );
      } catch {
        if (!cancelled) setShippingError(true);
      } finally {
        if (!cancelled) setShippingLoading(false);
      }
    };
    fetchShipping();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey, wsId, shippingCountry, quotePostalCode, subtotalAfterDiscount]);

  const selectedShippingOption = shippingOptions.find((o) => o.id === selectedShippingId);
  const effectiveShippingCost = selectedShippingOption?.price ?? 0;

  const selectedAssembly = assemblyOffers.filter(
    (a) => selectedAssemblyIds.includes(a.productId) && typeof a.unitPrice === "number" && a.unitPrice > 0,
  );
  // Só para mostrar: a create-store-checkout recalcula a montagem a partir da ficha/categoria.
  const assemblyAmount = moneyToNumber(
    selectedAssembly.reduce((sum, a) => moneyAdd(sum, moneyMul(a.unitPrice as number, a.quantity)), toMoney(0)),
  );
  const toggleAssembly = (productId: string, checked: boolean) => {
    const offer = assemblyOffers.find((a) => a.productId === productId);
    if (checked && !(offer && typeof offer.unitPrice === "number" && offer.unitPrice > 0)) return;
    setSelectedAssemblyIds((current) =>
      checked ? [...new Set([...current, productId])] : current.filter((id) => id !== productId),
    );
  };

  const totalBeforeGiftCard = moneyAdd(moneyAdd(moneySub(subtotal, discountAmount), effectiveShippingCost), assemblyAmount);
  const giftCardAmount = appliedGiftCard
    ? moneyToNumber(moneyMin(appliedGiftCard.current_balance, totalBeforeGiftCard))
    : 0;

  const finalTotal = moneyToNumber(moneyMax(0, moneySub(totalBeforeGiftCard, giftCardAmount)));

  return {
    // Coupon
    couponCode,
    setCouponCode,
    appliedCoupon,
    setAppliedCoupon,
    couponLoading,
    handleApplyCoupon,
    discountAmount,
    // Shipping
    selectedShippingId,
    setSelectedShippingId,
    shippingOptions,
    shippingLoading,
    shippingError,
    totalWeight,
    shippingMessages,
    shippingCountry,
    setShippingCountry,
    servedCountries,
    shippingPostalCode,
    setShippingPostalCode,
    quotePostalCode,
    postalCodeRequired: postalCodeCountries.includes(shippingCountry),
    shippingAddress,
    updateShippingAddress,
    requiresShipping,
    selectedShippingOption,
    effectiveShippingCost,
    // Montagem
    assemblyOffers,
    selectedAssemblyIds: selectedAssembly.map((a) => a.productId),
    toggleAssembly,
    assemblyAmount,
    // Gift Card
    appliedGiftCard,
    setAppliedGiftCard,
    giftCardAmount,
    // Totals
    finalTotal,
  };
}
