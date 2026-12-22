import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { safeRandomId } from "@/lib/browser/safeBrowser";
import { supabase } from "@/integrations/supabase/client";
import { parsePhoneNumber } from "libphonenumber-js";
import { trackEvent } from "@/lib/analytics";
import { trackBeginCheckout } from "@/lib/ecommerceTracking";
import { checkoutStep1Schema, checkoutStep2Schema } from "./checkoutSchema";
import type { CartItem } from "@/contexts/StoreCartContext";
import { catalogSkuOf } from "@/stores/useStoreCartStore";

interface UseCheckoutFormOptions {
  wsId: string;
  wsSlug: string;
  items: CartItem[];
  subtotal: number;
}

export function useCheckoutForm({ wsId, wsSlug, items, subtotal }: UseCheckoutFormOptions) {
  const sessionId = useMemo(() => safeRandomId(), []);
  const [contactId, setContactId] = useState<string | null>(null);
  const emailCapturedRef = useRef(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [isProcessing, setIsProcessing] = useState(false);

  const [formData, setFormData] = useState({ name: "", email: "", phone: "", taxId: "", company: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Uma vez por entrada no checkout, assim que o carrinho e a loja estão carregados.
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || !wsId || items.length === 0) return;
    checkoutTracked.current = true;
    trackBeginCheckout(
      items.map((i) => ({
        item_id: i.productId,
        item_name: i.name,
        price: i.price,
        quantity: i.quantity,
        currency: i.currency,
        sku: catalogSkuOf(i),
      })),
      subtotal,
      items[0]?.currency || "EUR",
    );
  }, [wsId, items, subtotal]);

  const captureLead = useCallback(
    async (data: { name: string; phone: string; email?: string | undefined }) => {
      try {
        const { data: result, error } = await supabase.functions.invoke("store-capture-lead", {
          body: {
            workspaceId: wsId,
            sessionId,
            name: data.name,
            phone: data.phone,
            email: data.email || undefined,
            cartItems: items.map((item) => ({
              productId: item.productId,
              name: item.name,
              price: item.price,
              quantity: item.quantity,
            })),
          },
        });
        if (!error && result?.contactId) {
          setContactId(result.contactId);
        }
      } catch {
        // Non-blocking
      }
    },
    [wsId, sessionId, items]
  );

  const updateField = (field: string, value: string) => {
    setFormData((p) => ({ ...p, [field]: value }));
    setFieldErrors((p) => ({ ...p, [field]: "" }));
  };

  const isStep1Valid = () => {
    return checkoutStep1Schema.safeParse(formData).success;
  };

  const handleStep1Continue = (e: React.FormEvent) => {
    e.preventDefault();
    const result = checkoutStep1Schema.safeParse(formData);
    if (!result.success) {
      const errors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const key = issue.path[0] as string;
        if (!errors[key]) errors[key] = issue.message;
      });
      setFieldErrors(errors);
      return;
    }

    // Normalize phone
    try {
      const parsed = parsePhoneNumber(formData.phone, "PT");
      if (parsed) setFormData((p) => ({ ...p, phone: parsed.formatInternational() }));
    } catch {}

    captureLead({ name: formData.name, phone: formData.phone, email: formData.email || undefined });
    trackEvent("begin_checkout", { workspaceSlug: wsSlug, subtotal, itemCount: items.length });
    setStep(2);
  };

  const handleEmailBlur = () => {
    if (formData.email.trim() && !emailCapturedRef.current) {
      emailCapturedRef.current = true;
      captureLead({ name: formData.name, phone: formData.phone, email: formData.email });
    }
  };

  const handleEmailChange = (value: string) => {
    updateField("email", value);
    emailCapturedRef.current = false;
  };

  // O aceite vem do estado controlado da caixa (ação humana); nunca de formData nem de valores restaurados.
  const validateStep2 = (acceptTerms: boolean): boolean => {
    const result = checkoutStep2Schema.safeParse({ acceptTerms: acceptTerms === true });
    if (!result.success) {
      const errors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const key = issue.path[0] as string;
        if (!errors[key]) errors[key] = issue.message;
      });
      setFieldErrors((prev) => ({ ...prev, ...errors }));
      return false;
    }
    setFieldErrors((prev) => {
      if (!prev["acceptTerms"]) return prev;
      const { acceptTerms: _ignored, ...rest } = prev;
      return rest;
    });
    return true;
  };

  return {
    formData,
    fieldErrors,
    step,
    setStep,
    isProcessing,
    setIsProcessing,
    contactId,
    sessionId,
    updateField,
    isStep1Valid,
    handleStep1Continue,
    handleEmailBlur,
    handleEmailChange,
    validateStep2,
  };
}
