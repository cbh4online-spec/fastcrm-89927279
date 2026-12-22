import { usePublicStorePolicies } from "@/hooks/useStorePolicies";
import {
  EMPTY_STORE_POLICIES,
  storeLegalLinks,
} from "@/lib/store/storePolicies";
import { useState } from "react";
import { useParams, Link, useSearchParams } from "@/lib/router-compat";
import { getPublicBaseUrl } from "@/utils/getPublicDomain";
import { Helmet } from "react-helmet-async";
import { StoreHeader } from "@/components/store/StoreHeader";
import { useStoreCart } from "@/contexts/StoreCartContext";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ShoppingBag, CheckCircle2, ChevronRight, Lock } from "lucide-react";
import { CheckoutAssurance } from "@/components/store/checkout/CheckoutAssurance";
import { klarnaProblem } from "@/lib/store/storeKlarna";
import { revolutPayAvailable } from "@/lib/store/storeRevolutPay";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useResolveStoreWorkspace } from "@/hooks/useResolveStoreWorkspace";
import { usePublicStoreSettings } from "@/hooks/useStoreSettings";
import { Sentry } from "@/lib/sentry";
import { trackEvent } from "@/lib/analytics";
import { storeCheckoutMetaSignals } from "@/lib/store/storeMetaPixel";
import { trackCommerceEvent } from "@/lib/ai-commerce/tracking";
import { CheckoutLeadStep } from "@/components/store/checkout/CheckoutLeadStep";
import { CheckoutPaymentStep } from "@/components/store/checkout/CheckoutPaymentStep";
import { CheckoutSummaryCard } from "@/components/store/checkout/CheckoutSummaryCard";
import { useCheckoutForm } from "@/components/store/checkout/useCheckoutForm";
import { useCheckoutPricing } from "@/components/store/checkout/useCheckoutPricing";
import { CheckoutBankTransferInfo } from "@/components/store/checkout/CheckoutBankTransferInfo";
import { formatMoney } from "@/lib/money";
import { useStoreCartOffers } from "@/hooks/useStoreCartOffers";
import { StoreCartComplements } from "@/components/store/StoreCartComplements";
import { StoreCartStockGuard } from "@/components/store/StoreCartStockGuard";
import { StoreCartOptionsGuard } from "@/components/store/StoreCartOptionsGuard";
import type { PaymentMethodType } from "@/components/store/checkout/CheckoutPaymentMethodPicker";
import { CheckoutIfthenpayPayment, type IfthenpayCheckoutState } from "@/components/store/checkout/CheckoutIfthenpayPayment";
import { enabledStorePaymentMethods } from "@/lib/store/storePaymentMethods";
import { shippingAddressProblems, type ShippingAddressField } from "@/lib/store/storeShippingAddress";

export default function StoreCheckoutPage() {
  const { workspaceSlug } = useParams<{ workspaceSlug: string }>();
  const [searchParams] = useSearchParams();
  const abandonedCartId = searchParams.get("abandoned_cart_id") || undefined;
  const { items, subtotal, clearCart } = useStoreCart();
  const { workspaceId: wsId, slug: wsSlug } = useResolveStoreWorkspace(workspaceSlug);
  const { data: storeSettings } = usePublicStoreSettings(wsId || "");
  const storeName = storeSettings?.store_name || "Loja";
  const logoUrl = (storeSettings as any)?.logo_url;

  const [chosenPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethodType>("stripe_card");
  const [bankTransferOrder, setBankTransferOrder] = useState<{ orderNumber: string; bankDetails: any } | null>(null);
  const [ifthenpayOrder, setIfthenpayOrder] = useState<IfthenpayCheckoutState | null>(null);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [termsError, setTermsError] = useState<string | null>(null);


  const form = useCheckoutForm({ wsId, wsSlug, items, subtotal });
  const offers = useStoreCartOffers(wsId, items, { limit: 3 });
  const { data: policyData } = usePublicStorePolicies(wsId);
  const privacyHref = storeLegalLinks(
    wsSlug,
    policyData?.policies ?? EMPTY_STORE_POLICIES,
  ).privacy;
  const pricing = useCheckoutPricing({ items, subtotal, wsId, wsSlug, customerEmail: form.formData.email });
  const [addressErrors, setAddressErrors] = useState<ShippingAddressField[]>([]);
  // Envio até à morada (não recolha): a morada completa é pedida aqui e não no pagamento.
  const addressRequired =
    pricing.requiresShipping && !!pricing.selectedShippingOption && pricing.selectedShippingOption.serviceType !== "pickup";

  // Formato antigo (booleanos) e novo ({ enabled, provider }): mesma regra do servidor.
  const acceptedMethods = enabledStorePaymentMethods((storeSettings as any)?.payment_methods || { stripe_card: true });
  // Mesma regra do servidor: a Klarna só é oferecida quando pode ser paga.
  const klarnaNote = acceptedMethods.klarna
    ? klarnaProblem({
        total: pricing.finalTotal,
        currency: items[0]?.currency,
        country: pricing.requiresShipping ? pricing.shippingCountry : null,
        recurring: offers.hasRecurring,
        taxId: form.formData.taxId,
        company: form.formData.company,
      })
    : null;
  const paymentMethods = {
    ...acceptedMethods,
    klarna: acceptedMethods.klarna && !klarnaNote,
    revolut_pay:
      acceptedMethods.revolut_pay &&
      revolutPayAvailable({
        currency: items[0]?.currency,
        recurring: offers.hasRecurring,
      }),
  };
  // Se o total, o país ou os dados da empresa mudarem depois da escolha, volta ao cartão.
  const selectedPaymentMethod: PaymentMethodType =
    (chosenPaymentMethod === "klarna" && !paymentMethods.klarna) ||
    (chosenPaymentMethod === "revolut_pay" && !paymentMethods.revolut_pay)
      ? "stripe_card"
      : chosenPaymentMethod;
  const bankTransferDetails = (storeSettings as any)?.bank_transfer_details || {};

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.validateStep2(acceptTerms)) {
      setTermsError("Deve aceitar os Termos e Condições para prosseguir");
      return;
    }
    setTermsError(null);
    if (pricing.shippingLoading) {
      toast.info("A calcular os portes…");
      return;
    }
    if (pricing.requiresShipping && (pricing.shippingError || !pricing.selectedShippingOption)) {
      toast.error(
        pricing.shippingMessages[0] ||
          "Não foi possível calcular os portes. Escolha um método de envio ou tente novamente.",
      );
      return;
    }
    if (addressRequired) {
      const problems = shippingAddressProblems(pricing.shippingAddress, pricing.shippingPostalCode, pricing.shippingCountry);
      setAddressErrors(problems);
      if (problems.length > 0) {
        toast.error("Complete a morada de entrega.");
        document.getElementById(problems[0] === "postal_code" ? "shipping-postal-code" : `shipping-${problems[0]}`)?.focus();
        return;
      }
    }

    // Nunca perder a venda: revalidar disponibilidade real antes de pagar.
    const fresh = await offers.refetch();
    if (fresh.isError || !fresh.data) {
      toast.error("Não foi possível confirmar o stock. Verifique a ligação e tente novamente.");
      return;
    }
    if (fresh.data.unavailable.length > 0) {
      toast.error("Há artigos indisponíveis. Escolha uma alternativa no resumo para continuar.");
      return;
    }
    if ((fresh.data.optionIssues ?? []).length > 0) {
      toast.error(fresh.data.optionIssues[0]!.message);
      return;
    }


    trackEvent("checkout_submit", { workspaceSlug: wsSlug, subtotal, total: pricing.finalTotal, itemCount: items.length, currency: items[0]?.currency });
    if (wsId) {
      void trackCommerceEvent({
        workspaceId: wsId,
        eventType: "checkout_start",
        value: pricing.finalTotal,
        currency: items[0]?.currency || "EUR",
      });
    }
    form.setIsProcessing(true);

    try {
      const { data, error } = await supabase.functions.invoke("create-store-checkout", {
        body: {
          workspaceId: wsId,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            name: item.name,
            // Só informativo: o servidor recalcula o preço a partir da ficha (produto + acréscimos)
            price: item.price,
            ...(item.options && item.options.length > 0
              ? {
                  // Só o grupo e o valor: o acréscimo é sempre o da ficha, nunca o do browser
                  options: item.options.map((o) => ({ kind: o.kind, value: o.value, ...(o.group ? { group: o.group } : {}) })),
                }
              : {}),
          })),
          customerName: form.formData.name,
          customerEmail: form.formData.email,
          customerPhone: form.formData.phone || undefined,
          customerTaxId: form.formData.taxId?.trim() || undefined,
          customerCompany: form.formData.company?.trim() || undefined,
          contactId: form.contactId || undefined,
          couponCode: pricing.appliedCoupon?.code || undefined,
          giftCardCode: pricing.appliedGiftCard?.code || undefined,
          shippingMethodId: pricing.requiresShipping ? pricing.selectedShippingId || undefined : undefined,
          shippingCost: pricing.effectiveShippingCost,
          shippingMethodName: pricing.selectedShippingOption?.name || undefined,
          shippingCountry: pricing.requiresShipping ? pricing.shippingCountry || undefined : undefined,
          shippingPostalCode: pricing.requiresShipping ? pricing.quotePostalCode || undefined : undefined,
          // Morada completa: o Stripe recebe-a e só pede o pagamento.
          ...(addressRequired
            ? {
                shippingAddress: {
                  line1: pricing.shippingAddress.line1.trim(),
                  line2: pricing.shippingAddress.line2.trim() || undefined,
                  city: pricing.shippingAddress.city.trim(),
                },
              }
            : {}),
          // Só os produtos: o preço da montagem é sempre o da ficha/categoria, calculado no servidor
          ...((pricing.selectedAssemblyIds ?? []).length > 0 ? { assemblyProductIds: pricing.selectedAssemblyIds } : {}),
          abandonedCartId: abandonedCartId || undefined,
          paymentMethod: selectedPaymentMethod,
            metaSignals: storeCheckoutMetaSignals(),
          successUrl: `${getPublicBaseUrl()}/store/${wsSlug}/success`,
          cancelUrl: `${getPublicBaseUrl()}/store/${wsSlug}/cancel`,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      if (data?.paidWithGiftCard) {
        clearCart();
        window.location.href = `/store/${wsSlug}/success?order_id=${data.orderId || ""}`;
      } else if (data?.ifthenpay && data?.payment) {
        // Referência / pedido MB WAY criado no servidor com o valor calculado lá.
        trackEvent("checkout_ifthenpay_created", { workspaceSlug: wsSlug, method: data.payment.method });
        clearCart();
        setIfthenpayOrder({
          orderId: data.orderId,
          orderNumber: data.orderNumber,
          statusToken: data.statusToken,
          payment: data.payment,
        });
        form.setIsProcessing(false);
      } else if (data?.bankTransfer) {
        clearCart();
        setBankTransferOrder({
          orderNumber: data.orderNumber,
          bankDetails: bankTransferDetails,
        });
      } else if (data?.url) {
        trackEvent("checkout_redirect_stripe", { workspaceSlug: wsSlug, total: pricing.finalTotal });
        clearCart();
        window.location.href = data.url;
      } else {
        throw new Error("URL de checkout não recebida");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao criar checkout";
      toast.error(message);
      try { Sentry.captureException(err); } catch {}
      form.setIsProcessing(false);
    }
  };

  if (ifthenpayOrder) {
    return (
      <div className="min-h-screen bg-background">
        <Helmet>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <StoreHeader workspaceSlug={wsSlug} />
        <div className="container mx-auto px-4 py-12 max-w-lg space-y-6">
          <CheckoutIfthenpayPayment state={ifthenpayOrder} />
          <div className="text-center">
            <Link to={`/store/${wsSlug}`}>
              <Button variant="outline" className="gap-2"><ArrowLeft className="h-4 w-4" /> Voltar à Loja</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Bank transfer confirmation view
  if (bankTransferOrder) {
    return (
      <div className="min-h-screen bg-background">
        <StoreHeader workspaceSlug={wsSlug} />
        <div className="container mx-auto px-4 py-12 max-w-lg text-center space-y-6">
          <CheckCircle2 className="h-16 w-16 text-primary mx-auto" />
          <h2 className="text-2xl font-bold">Encomenda registada!</h2>
          <p className="text-muted-foreground">
            Complete o pagamento por transferência bancária para que possamos processar a sua encomenda.
          </p>
          <CheckoutBankTransferInfo
            bankDetails={bankTransferOrder.bankDetails}
            orderTotal={formatMoney(pricing.finalTotal)}
            orderNumber={bankTransferOrder.orderNumber}
          />
          <Link to={`/store/${wsSlug}`}>
            <Button variant="outline" className="gap-2"><ArrowLeft className="h-4 w-4" /> Voltar à Loja</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <StoreHeader workspaceSlug={wsSlug} />
        <div className="container mx-auto px-4 py-20 text-center">
          <ShoppingBag className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
          <h2 className="text-xl font-semibold mb-2">Carrinho vazio</h2>
          <p className="text-muted-foreground mb-4">Adicione produtos antes de finalizar.</p>
          <Link to={`/store/${wsSlug}`}>
            <Button variant="outline" className="gap-2"><ArrowLeft className="h-4 w-4" /> Voltar à Loja</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Checkout | {storeName}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="min-h-screen bg-background">
        <StoreHeader workspaceSlug={wsSlug} />

        <div className="container mx-auto px-4 py-8 max-w-5xl">
          {/* Breadcrumb */}
          <Link to={`/store/${wsSlug}`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors">
            <ArrowLeft className="h-4 w-4" /> Voltar à Loja
          </Link>

          {/* Checkout header with store branding */}
          <div className="flex items-center gap-3 mb-6">
            {logoUrl && (
              <img src={logoUrl} alt={storeName} className="h-10 w-auto max-w-[140px] object-contain rounded-xs" />
            )}
            <div>
              <h1 className="text-xl font-bold">Finalizar Encomenda</h1>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Lock className="h-3 w-3" /> Checkout seguro • {storeName}
              </p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mb-8">
            <div className="flex items-center gap-0">
              {/* Step 1 */}
              <button
                type="button"
                onClick={() => form.step === 2 && form.setStep(1)}
                className={cn(
                  "flex items-center gap-2 text-sm font-medium px-4 py-2.5 rounded-l-lg border transition-colors flex-1",
                  form.step === 1
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted/50 text-muted-foreground border-border hover:bg-muted cursor-pointer"
                )}
              >
                {form.step > 1 ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <span className="h-5 w-5 rounded-full bg-primary-foreground/20 flex items-center justify-center text-xs font-bold">1</span>
                )}
                <span className="hidden sm:inline">Dados pessoais</span>
                <span className="sm:hidden">Dados</span>
              </button>

              {/* Step 2 */}
              <div
                className={cn(
                  "flex items-center gap-2 text-sm font-medium px-4 py-2.5 rounded-r-lg border border-l-0 flex-1",
                  form.step === 2
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted/30 text-muted-foreground border-border"
                )}
              >
                <span className={cn(
                  "h-5 w-5 rounded-full flex items-center justify-center text-xs font-bold",
                  form.step === 2 ? "bg-primary-foreground/20" : "bg-muted"
                )}>2</span>
                <span className="hidden sm:inline">Pagamento</span>
                <span className="sm:hidden">Pagar</span>
              </div>
            </div>
            {/* Progress indicator */}
            <div className="h-1 bg-muted rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-500 ease-out"
                style={{ width: form.step === 1 ? "50%" : "100%" }}
              />
            </div>
          </div>

          <div className="grid lg:grid-cols-5 gap-8">
            {/* Form area */}
            <div className="lg:col-span-3 space-y-6">
              {form.step === 1 ? (
                <CheckoutLeadStep
                  formData={form.formData}
                  fieldErrors={form.fieldErrors}
                  isStep1Valid={form.isStep1Valid}
                  onFieldChange={form.updateField}
                  onSubmit={form.handleStep1Continue}
                  privacyHref={privacyHref}
                />
              ) : (
                <CheckoutPaymentStep
                  privacyHref={privacyHref}
                  formData={form.formData}
                  fieldErrors={termsError ? { ...form.fieldErrors, acceptTerms: termsError } : form.fieldErrors}
                  isProcessing={form.isProcessing}

                  onFieldChange={form.handleEmailChange}
                  onEmailBlur={form.handleEmailBlur}
                  onStepBack={() => form.setStep(1)}
                  onSubmit={handleSubmit}
                  requiresShipping={pricing.requiresShipping}
                  totalWeight={pricing.totalWeight}
                  shippingLoading={pricing.shippingLoading}
                  shippingError={pricing.shippingError}
                  shippingMessages={pricing.shippingMessages}
                  shippingOptions={pricing.shippingOptions}
                  selectedShippingId={pricing.selectedShippingId}
                  onSelectShipping={pricing.setSelectedShippingId}
                  shippingCountry={pricing.shippingCountry}
                  servedCountries={pricing.servedCountries}
                  onCountryChange={pricing.setShippingCountry}
                  postalCodeRequired={pricing.postalCodeRequired}
                  shippingPostalCode={pricing.shippingPostalCode}
                  onPostalCodeChange={pricing.setShippingPostalCode}
                  addressRequired={addressRequired}
                  shippingAddress={pricing.shippingAddress}
                  onAddressChange={(field, value) => {
                    pricing.updateShippingAddress(field, value);
                    if (addressErrors.length > 0) setAddressErrors([]);
                  }}
                  addressErrors={addressErrors}
                  assemblyOffers={pricing.assemblyOffers}
                  selectedAssemblyIds={pricing.selectedAssemblyIds}
                  onToggleAssembly={pricing.toggleAssembly}
                  enabledPaymentMethods={paymentMethods}
                  selectedPaymentMethod={selectedPaymentMethod}
                  onSelectPaymentMethod={setSelectedPaymentMethod}
                  klarnaNote={klarnaNote}
                  acceptTerms={acceptTerms}
                  storeSlug={wsSlug || workspaceSlug}
                  onAcceptTermsChange={(v) => {
                    setAcceptTerms(v);
                    if (v) setTermsError(null);
                  }}
                />

              )}

              <CheckoutAssurance
                workspaceId={wsId || ""}
                storeSlug={wsSlug}
                paymentMethods={storeSettings?.payment_methods}
                sellerName={storeSettings?.seller_legal_name}
                sellerNif={storeSettings?.seller_tax_id}
              />
            </div>

            {/* Summary sidebar */}
            <div className="lg:col-span-2 space-y-4">
              <StoreCartOptionsGuard issues={offers.optionIssues ?? []} workspaceSlug={wsSlug} />
              <StoreCartStockGuard
                unavailable={offers.unavailable}
                onResolved={() => void offers.refetch()}
              />
              <CheckoutSummaryCard
                items={items}
                subtotal={subtotal}
                step={form.step}
                wsSlug={wsSlug}
                couponCode={pricing.couponCode}
                onCouponCodeChange={pricing.setCouponCode}
                appliedCoupon={pricing.appliedCoupon}
                onApplyCoupon={pricing.handleApplyCoupon}
                onRemoveCoupon={() => pricing.setAppliedCoupon(null)}
                couponLoading={pricing.couponLoading}
                discountAmount={pricing.discountAmount}
                appliedGiftCard={pricing.appliedGiftCard}
                onApplyGiftCard={pricing.setAppliedGiftCard}
                onRemoveGiftCard={() => pricing.setAppliedGiftCard(null)}
                giftCardAmount={pricing.giftCardAmount}
                effectiveShippingCost={pricing.effectiveShippingCost}
                assemblyAmount={pricing.assemblyAmount}
                selectedCttOptionName={pricing.selectedShippingOption?.name}
                finalTotal={pricing.finalTotal}
                deliveryDetails={offers.deliveryDetails}
              />
              {offers.complements.length > 0 && (
                <div className="rounded-xl border bg-card p-4">
                  <StoreCartComplements
                    complements={offers.complements}
                    title="Adicione antes de pagar"
                    compact
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
