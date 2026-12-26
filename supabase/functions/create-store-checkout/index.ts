import { resolveStoreEmailSender } from "../_shared/storeEmailSender.ts";
import { customerBillingFromInput } from "../_shared/storeCustomerTax.ts";
import { shippingAddressFromInput, type StoreShippingAddress } from "../_shared/storeShippingAddress.ts";
import { describeShippingIssue, quoteStoreShipping } from "../_shared/storeShipping.ts";
import { loadCategoryParents, loadShippingMethods, productRequiresShipping, toShippingLines } from "../_shared/storeShippingData.ts";
import { priceSelectedAssembly, quoteStoreAssembly, type AssemblyChargeLine } from "../_shared/storeAssembly.ts";
import { formatStoreOptions, MAX_OPTION_GROUPS } from "../_shared/storeProductOptions.ts";
import {
  ifthenpayReadyFor,
  makeIfthenpayOrderId,
  normalizeMbwayPhone,
  paymentExpiry,
  publicPaymentView,
  requestIfthenpayPayment,
  resolveStorePaymentProvider,
  type IfthenpayStoreMethod,
} from "../_shared/storeIfthenpay.ts";
import { isRecurringBilling, klarnaProblem } from "../_shared/storeKlarna.ts";
import { revolutPayAvailable } from "../_shared/storeRevolutPay.ts";
import { buildIfthenpayPaymentEmail } from "../_shared/storeIfthenpayEmail.ts";
import { Resend } from "../_shared/resendGateway.ts";
import { saveOrderMetaSignals, sendStorePurchaseToMeta } from "../_shared/storeMetaCapi.ts";
import { createBrandedCheckoutSession, storeCheckoutBranding } from "../_shared/storeCheckoutBranding.ts";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import {
  resolveStoreProducts,
  validateCoupon,
  calculateOrderTotals,
  normalizeCurrency,
  type CartItem,
  type ValidatedCoupon,
  type PricingBreakdown,
} from "../_shared/store-pricing.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const logStep = (step: string, details?: unknown) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[STORE-CHECKOUT] ${step}${detailsStr}`);
};

async function upsertContact(
  supabaseClient: ReturnType<typeof createClient>,
  workspaceId: string,
  name: string,
  email: string,
  phone: string | null
): Promise<string | null> {
  try {
    const { data: existing } = await supabaseClient
      .from("contacts")
      .select("id, name, phone")
      .eq("workspace_id", workspaceId)
      .eq("email", email)
      .limit(1)
      .maybeSingle();

    if (existing) {
      const updates: Record<string, string> = {};
      if (!existing.name && name) updates.name = name;
      if (!existing.phone && phone) updates.phone = phone;
      if (Object.keys(updates).length > 0) {
        await supabaseClient.from("contacts").update(updates).eq("id", existing.id);
        logStep("Updated existing contact", { contactId: existing.id, updates });
      }
      return existing.id;
    }

    const { data: newContact, error } = await supabaseClient
      .from("contacts")
      .insert({
        workspace_id: workspaceId,
        name,
        email,
        phone: phone || null,
        source: "store",
        tags: ["loja-online"],
      })
      .select("id")
      .single();

    if (error) {
      logStep("Contact insert error", { message: error.message });
      return null;
    }

    logStep("Created new CRM contact", { contactId: newContact.id });
    return newContact.id;
  } catch (err) {
    logStep("Contact upsert error", { message: String(err) });
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabaseClient = createClient(supabaseUrl, supabaseKey);

  try {
    logStep("Function started");

    const {
      workspaceId,
      items,
      customerName,
      customerEmail,
      customerPhone,
      customerTaxId,
      customerCompany,
      contactId: providedContactId,
      successUrl,
      cancelUrl,
      shippingMethodId,
      shippingCost,
      shippingMethodName,
      shippingCountry,
      shippingPostalCode,
      shippingAddress: shippingAddressInput,
      giftCardCode,
      couponCode,
      mode: checkoutMode,
      abandonedCartId,
      paymentMethod: requestedPaymentMethod,
      assemblyProductIds,
      metaSignals,
    } = await req.json();

    const paymentMethod = requestedPaymentMethod || "stripe_card";

    logStep("Request body", {
      workspaceId,
      itemCount: items?.length,
      customerEmail,
      mode: checkoutMode,
      giftCardCode: !!giftCardCode,
      couponCode: couponCode || null,
    });

    if (!workspaceId) throw new Error("Workspace ID is required");
    if (!items || items.length === 0) throw new Error("Cart is empty");
    if (!customerEmail) throw new Error("Customer email is required");
    if (!customerName) throw new Error("Customer name is required");
    if (!customerPhone) throw new Error("Customer phone is required");
    // Fatura com contribuinte (opcional): NIF português validado aqui, nunca só no browser.
    const billingInput = customerBillingFromInput(customerTaxId, customerCompany);
    if (!billingInput.ok) throw new Error(billingInput.error);
    const customerBilling = billingInput.billing;

    // ── FASE A: Server-side product resolution & pricing ──
    const cartItems: CartItem[] = items.map((i: any) => ({
      productId: i.productId,
      quantity: i.quantity,
      name: i.name,
      // price do browser é ignorado: resolveStoreProducts recalcula a partir da ficha
      price: i.price,
      options: Array.isArray(i.options) ? i.options.slice(0, MAX_OPTION_GROUPS) : undefined,
    }));

    let resolved: Awaited<ReturnType<typeof resolveStoreProducts>>;
    try {
      resolved = await resolveStoreProducts(supabaseClient, workspaceId, cartItems);
    } catch (resolveError) {
      // Stock, publicação ou escolhas (Material/Tecido/Tamanho): erro do cliente, não do servidor
      const msg = resolveError instanceof Error ? resolveError.message : String(resolveError);
      return new Response(JSON.stringify({ error: msg }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { products, normalized } = resolved;

    const currency = normalizeCurrency(products);
    // Bens físicos exigem método de envio válido antes de pagamento/encomenda.
    // O custo é recalculado mais abaixo (depois do cupão, por causa dos portes grátis).
    const hasPhysicalGoods = products.some((p: any) => productRequiresShipping(p));
    if (hasPhysicalGoods && !shippingMethodId) {
      return new Response(JSON.stringify({ error: "Escolha um método de envio para continuar" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── Fornecedor do pagamento: decidido pelas definições da loja, nunca pelo browser ──
    const { data: storePaymentSettings } = await supabaseClient
      .from("store_settings")
      .select("payment_methods, store_name, notification_email, logo_url, product_page_config")
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    const providerDecision = resolveStorePaymentProvider(storePaymentSettings?.payment_methods, paymentMethod);
    if (!providerDecision.ok) {
      return new Response(JSON.stringify({ error: providerDecision.error }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const paymentProvider = providerDecision.provider;

    let ifthenpaySettings: Record<string, any> | null = null;
    if (paymentProvider === "ifthenpay") {
      const { data } = await supabaseClient
        .from("ifthenpay_settings")
        .select("is_active, enabled_methods, mb_key, mbway_key, expiry_days")
        .eq("workspace_id", workspaceId)
        .maybeSingle();
      ifthenpaySettings = data;
      if (!ifthenpayReadyFor(ifthenpaySettings, paymentMethod as IfthenpayStoreMethod)) {
        return new Response(JSON.stringify({ error: "Este método de pagamento está temporariamente indisponível" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (paymentMethod === "mbway" && !normalizeMbwayPhone(customerPhone)) {
        return new Response(JSON.stringify({ error: "Indique um telemóvel português válido para MB WAY" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (giftCardCode) {
        return new Response(JSON.stringify({ error: "Os Gift Cards só podem ser usados com pagamento por cartão" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    // A Stripe só é carregada quando é mesmo usada (cartão, ou MB WAY/Multibanco pela Stripe).
    let stripeClient: Stripe | null = null;
    const getStripe = async (): Promise<Stripe> => {
      if (stripeClient) return stripeClient;
      const { data: stripeConfig, error: configError } = await supabaseClient
        .from("workspace_stripe_config")
        .select("stripe_secret_key_encrypted, is_active, test_mode")
        .eq("workspace_id", workspaceId)
        .eq("is_active", true)
        .single();
      if (configError || !stripeConfig?.stripe_secret_key_encrypted) {
        throw new Error("Stripe não configurado para este workspace");
      }
      logStep("Stripe config loaded", { testMode: stripeConfig.test_mode });
      stripeClient = new Stripe(stripeConfig.stripe_secret_key_encrypted, { apiVersion: "2025-08-27.basil" });
      return stripeClient;
    };
    if (paymentProvider === "stripe") await getStripe();


    // ── FASE B: Backend coupon validation ──
    let validatedCoupon: ValidatedCoupon | null = null;
    const itemCategoryIds = normalized
      .map((n) => n.category_id)
      .filter((c): c is string => !!c);

    const rawSubtotal = normalized.reduce((s, i) => s + i.unit_price * i.quantity, 0);

    if (couponCode) {
      try {
        validatedCoupon = await validateCoupon(
          supabaseClient,
          workspaceId,
          couponCode,
          customerEmail,
          rawSubtotal,
          itemCategoryIds,
        );
      } catch (couponError) {
        // Return coupon error with 400 so frontend can show it
        const msg = couponError instanceof Error ? couponError.message : String(couponError);
        logStep("Coupon validation failed", { couponCode, error: msg });
        return new Response(JSON.stringify({ error: msg }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        });
      }
    }

    // ── Portes: peso da ficha × quantidade + regras de envio do workspace ──
    // Mesma função da cotação (store-shipping-quote); nunca confia no valor do cliente.
    let parsedShippingCost = 0;
    let shippingWeightKg: number | null = null;
    let resolvedShippingMethodName: string | null = null;
    let resolvedShippingCountry: string | null = null;
    // Código postal usado nos portes (zonas por código postal, ex.: ilhas). O webhook compara-o
    // com a morada que o cliente der no Stripe e avisa a loja se não bater certo.
    let resolvedShippingPostalCode: string | null = null;
    // Morada completa pedida na loja (transporte): o Stripe já não a volta a pedir.
    let resolvedShippingAddress: StoreShippingAddress | null = null;
    let resolvedServiceType: "transport" | "pickup" | null = null;
    const storeMethods = hasPhysicalGoods || (Array.isArray(assemblyProductIds) && assemblyProductIds.length > 0)
      ? await loadShippingMethods(supabaseClient, workspaceId)
      : [];
    if (hasPhysicalGoods) {
      const discountPreview = calculateOrderTotals(normalized, validatedCoupon, 0, 0, currency);
      const quote = quoteStoreShipping({
        methods: storeMethods,
        lines: toShippingLines(
          // Disponibilidade da linha já resolvida no servidor (produto + escolhas + loja)
          normalized.map((n) => ({ productId: n.product_id, quantity: n.quantity, availabilityMode: n.fulfilment ?? "in_stock" })),
          products as any[],
        ),
        country: typeof shippingCountry === "string" ? shippingCountry : null,
        postalCode: typeof shippingPostalCode === "string" ? shippingPostalCode.slice(0, 16) : null,
        subtotalForFreeShipping: discountPreview.subtotal - discountPreview.discount_amount,
      });
      const chosen = quote.options.find((o) => o.id === String(shippingMethodId));
      if (!chosen) {
        const msg = quote.issues.length > 0
          ? describeShippingIssue(quote.issues[0])
          : "Método de envio indisponível para este carrinho e destino";
        return new Response(JSON.stringify({ error: msg }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const clientCost = parseFloat(shippingCost);
      if (Number.isFinite(clientCost) && Math.abs(clientCost - chosen.price) > 0.009) {
        logStep("Shipping cost mismatch — using server value", { clientCost, serverCost: chosen.price });
      }
      parsedShippingCost = chosen.price;
      shippingWeightKg = quote.totalWeightKg;
      resolvedShippingMethodName = chosen.name;
      resolvedShippingCountry = quote.country;
      resolvedShippingPostalCode = quote.postalCode ?? null;
      resolvedServiceType = chosen.serviceType;
      if (chosen.serviceType === "transport") {
        resolvedShippingAddress = shippingAddressFromInput(
          shippingAddressInput,
          String(customerName ?? ""),
          // O código postal da morada é sempre o mesmo que calculou os portes.
          (typeof shippingPostalCode === "string" ? shippingPostalCode : null) ?? quote.postalCode ?? null,
          quote.country,
        );
      }
    }

    // ── Montagem opcional escolhida pelo cliente ──
    // Preço da ficha do produto ou da categoria (loja deste workspace), recalculado aqui.
    // Produto sem preço («Montagem sob orçamento») ou sem método de montagem: recusa, nunca cobra 0 €.
    let assemblyLines: AssemblyChargeLine[] = [];
    if (Array.isArray(assemblyProductIds) && assemblyProductIds.length > 0) {
      const offers = quoteStoreAssembly({
        methods: storeMethods,
        lines: normalized.map((n) => {
          const p = products.find((pr: any) => pr.id === n.product_id) as any;
          return {
            productId: n.product_id,
            name: n.name,
            quantity: n.quantity,
            metadata: p?.metadata,
            availabilityMode: n.fulfilment ?? "in_stock",
            productType: p?.product_type ?? null,
            categoryId: p?.category_id ?? null,
          };
        }),
        categoryParents: await loadCategoryParents(supabaseClient, workspaceId),
      });
      const priced = priceSelectedAssembly(offers, assemblyProductIds);
      if (priced.ok === false) {
        return new Response(JSON.stringify({ error: priced.error }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      assemblyLines = priced.lines;
    }

    // ── FASE C: Gift card validation (no immediate debit) ──
    let giftCardReserved = 0;
    let giftCardId: string | null = null;
    let giftCardBalance = 0;

    if (giftCardCode) {
      const { data: gc, error: gcError } = await supabaseClient
        .from("store_gift_cards")
        .select("id, current_balance, status, expires_at")
        .eq("code", giftCardCode.toUpperCase().trim())
        .eq("workspace_id", workspaceId)
        .eq("status", "active")
        .maybeSingle();

      if (gcError || !gc) throw new Error("Gift Card inválido ou não encontrado");
      if (gc.expires_at && new Date(gc.expires_at) < new Date())
        throw new Error("Gift Card expirado");
      if (gc.current_balance <= 0) throw new Error("Gift Card sem saldo");

      giftCardId = gc.id;
      giftCardBalance = gc.current_balance;
    }

    // ── Calculate totals using pricing engine ──
    // First pass without gift card to know the amount available for GC
    const preGcBreakdown = calculateOrderTotals(
      normalized,
      validatedCoupon,
      parsedShippingCost,
      0, // no GC yet
      currency,
      assemblyLines,
    );

    // Determine gift card reservation amount
    if (giftCardId && giftCardBalance > 0) {
      giftCardReserved = Math.min(giftCardBalance, preGcBreakdown.total_payable);
      giftCardReserved = Math.round(giftCardReserved * 100) / 100;
    }

    // Final breakdown with gift card
    const breakdown: PricingBreakdown = calculateOrderTotals(
      normalized,
      validatedCoupon,
      parsedShippingCost,
      giftCardReserved,
      currency,
      assemblyLines,
    );

    logStep("Final pricing", {
      subtotal: breakdown.subtotal,
      discount: breakdown.discount_amount,
      shipping: breakdown.shipping_amount,
      gcReserved: breakdown.gift_card_reserved,
      totalPayable: breakdown.total_payable,
    });

    // ── Determine checkout mode ──
    const hasRecurringProduct = products.some(
      (p: any) =>
        isRecurringBilling(p.billing_type) ||
        checkoutMode === "subscription",
    );
    const sessionMode = hasRecurringProduct ? "subscription" : "payment";
    if (paymentProvider === "ifthenpay" && hasRecurringProduct) {
      return new Response(JSON.stringify({ error: "Subscrições só podem ser pagas com cartão" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (paymentProvider === "ifthenpay" && !(breakdown.total_payable > 0)) {
      return new Response(JSON.stringify({ error: "Valor da encomenda inválido" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (paymentMethod === "revolut_pay" && !revolutPayAvailable({ currency, recurring: hasRecurringProduct })) {
      return new Response(JSON.stringify({ error: "O Revolut Pay não está disponível para esta encomenda" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    // Klarna: mesmos limites que a loja mostra (valor, país, só particulares), decididos aqui antes de criar a encomenda.
    if (paymentMethod === "klarna") {
      const problem = klarnaProblem({
        total: breakdown.total_payable,
        currency,
        country: resolvedShippingCountry,
        recurring: hasRecurringProduct,
        taxId: customerTaxId,
        company: customerCompany,
      });
      if (problem) {
        return new Response(JSON.stringify({ error: `${problem}. Escolha outro método de pagamento.` }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }
    if (sessionMode === "subscription" && assemblyLines.length > 0) {
      return new Response(JSON.stringify({ error: "A montagem não pode ser adicionada a uma subscrição. Contacte a loja." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── Optional auth ──
    let userId: string | null = null;
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data: userData } = await supabaseClient.auth.getUser(token);
      userId = userData?.user?.id || null;
    }

    // ── CRM contact ──
    const contactId =
      providedContactId ||
      (await upsertContact(supabaseClient, workspaceId, customerName, customerEmail, customerPhone || null));

    // ── FASE C: Gift card covers full amount → immediate consume ──
    if (giftCardId && breakdown.total_payable <= 0) {
      logStep("Gift card covers full amount, skipping Stripe");

      // Debit gift card immediately (no Stripe involved)
      const { data: gc } = await supabaseClient
        .from("store_gift_cards")
        .select("current_balance")
        .eq("id", giftCardId)
        .single();

      const newBalance = gc!.current_balance - giftCardReserved;
      await supabaseClient
        .from("store_gift_cards")
        .update({
          current_balance: newBalance,
          status: newBalance <= 0 ? "depleted" : "active",
        })
        .eq("id", giftCardId);

      await supabaseClient.from("store_gift_card_transactions").insert({
        gift_card_id: giftCardId,
        workspace_id: workspaceId,
        amount: giftCardReserved,
        balance_before: gc!.current_balance,
        balance_after: newBalance,
        description: `Pagamento completo via Gift Card`,
      });

      // Create paid order
      const { data: order, error: orderError } = await supabaseClient
        .from("store_orders")
        .insert({
          workspace_id: workspaceId,
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone || null,
          user_id: userId,
          contact_id: contactId,
          items: breakdown.items_normalized,
          subtotal: breakdown.subtotal,
          discount_amount: breakdown.discount_amount,
          shipping_cost: breakdown.shipping_amount,
          shipping_method_id: hasPhysicalGoods ? shippingMethodId : null,
          shipping_method_name: resolvedShippingMethodName,
          shipping_weight: shippingWeightKg,
          total: breakdown.subtotal - breakdown.discount_amount + breakdown.shipping_amount + (breakdown.assembly_amount ?? 0),
          currency: breakdown.currency,
          status: "paid",
          paid_at: new Date().toISOString(),
          coupon_id: breakdown.coupon_id,
          coupon_code: breakdown.coupon_code,
          gift_card_id: giftCardId,
          gift_card_reserved_amount: giftCardReserved,
          pricing_breakdown: breakdown as any,
          source: "store",
          abandoned_cart_id: abandonedCartId || null,
        })
        .select("id, total, currency, paid_at, customer_email, customer_phone, items")
        .single();

      if (orderError) logStep("Order insert error", { message: orderError.message });
      if (order) {
        await saveOrderMetaSignals(supabaseClient, { orderId: order.id, workspaceId, input: metaSignals, userAgent: req.headers.get("user-agent") });
        await sendStorePurchaseToMeta(supabaseClient, workspaceId, order);
      }

      // Create consumed reservation record for audit
      if (order) {
        await supabaseClient.from("store_gift_card_reservations").insert({
          workspace_id: workspaceId,
          gift_card_id: giftCardId,
          store_order_id: order.id,
          amount_reserved: giftCardReserved,
          status: "consumed",
          consumed_at: new Date().toISOString(),
        });
      }

      // Increment coupon used_count if applicable
      if (validatedCoupon) {
        await supabaseClient
          .from("store_coupons")
          .update({ used_count: validatedCoupon.used_count + 1 })
          .eq("id", validatedCoupon.id);

        await supabaseClient.from("store_coupon_usage").insert({
          coupon_id: validatedCoupon.id,
          customer_email: customerEmail,
          order_id: order?.id,
          workspace_id: workspaceId,
        });
      }

      return new Response(JSON.stringify({ success: true, paidWithGiftCard: true, orderId: order.id }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // ── FASE C: Gift card partial → create RESERVATION (no debit yet) ──
    let reservationId: string | null = null;

    if (giftCardId && giftCardReserved > 0) {
      logStep("[STORE-GIFTCARD] Creating reservation", {
        giftCardId,
        amount: giftCardReserved,
      });

      const { data: reservation, error: resError } = await supabaseClient
        .from("store_gift_card_reservations")
        .insert({
          workspace_id: workspaceId,
          gift_card_id: giftCardId,
          amount_reserved: giftCardReserved,
          status: "reserved",
          expires_at: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), // 2h
        })
        .select("id")
        .single();

      if (resError) {
        logStep("[STORE-GIFTCARD] Reservation insert error", { message: resError.message });
        throw new Error("Erro ao reservar Gift Card");
      }

      reservationId = reservation.id;
      logStep("[STORE-GIFTCARD] Reservation created", { reservationId });
    }

    // ── Build Stripe line items ──
    let lineItems: any[];

    if (giftCardReserved > 0) {
      // When GC partial, create single line item for remaining amount
      lineItems = [
        {
          price_data: {
            currency: currency.toLowerCase(),
            product_data: { name: `Encomenda (restante após Gift Card)` },
            unit_amount: Math.round(breakdown.total_payable * 100),
          },
          quantity: 1,
        },
      ];
    } else {
      // Standard line items from products
      lineItems = normalized.map((item) => {
        const product = products.find((p: any) => p.id === item.product_id)!;
        const images = product.images as string[] | null;
        const primaryIdx = product.primary_image_index ?? 0;
        const imageUrl = images?.[primaryIdx] || images?.[0];

        const priceData: Record<string, unknown> = {
          currency: currency.toLowerCase(),
          product_data: {
            name: product.name,
            // As escolhas do cliente aparecem na página de pagamento e no recibo da Stripe
            description: formatStoreOptions(item.options) || product.short_description || undefined,
            ...(imageUrl ? { images: [imageUrl] } : {}),
            metadata: {
              product_id: product.id,
              sku: product.sku || "",
              ...(item.options?.length ? { options: formatStoreOptions(item.options).slice(0, 450) } : {}),
            },
          },
          // Preço da linha calculado no servidor (preço do produto c/ IVA + acréscimos das escolhas)
          unit_amount: Math.round(item.unit_price * 100),
        };

        if (sessionMode === "subscription") {
          const billingFreq = (product.billing_frequency as string) || "monthly";
          const intervalMap: Record<string, string> = {
            daily: "day", weekly: "week", monthly: "month", quarterly: "month",
            semiannual: "month", yearly: "year", annual: "year",
          };
          const intervalCountMap: Record<string, number> = { quarterly: 3, semiannual: 6 };
          priceData.recurring = {
            interval: intervalMap[billingFreq] || "month",
            ...(intervalCountMap[billingFreq] ? { interval_count: intervalCountMap[billingFreq] } : {}),
          };
        }

        return { price_data: priceData, quantity: item.quantity };
      });

      // Discount as negative line item (if applicable and no GC)
      if (breakdown.discount_amount > 0) {
        // Use Stripe coupon/discount via line items — subtract from total
        // We create a single line item for the discounted total instead
        const totalBeforeShipping = breakdown.subtotal - breakdown.discount_amount;
        lineItems = [
          {
            price_data: {
              currency: currency.toLowerCase(),
              product_data: {
                name: lineItems.length === 1
                  ? normalized[0].name
                  : `Encomenda (${normalized.length} produtos)`,
              },
              unit_amount: Math.round(totalBeforeShipping * 100),
            },
            quantity: 1,
          },
        ];
      }

      // Add shipping line item (payment mode only)
      if (parsedShippingCost > 0 && sessionMode === "payment") {
        lineItems.push({
          price_data: {
            currency: currency.toLowerCase(),
            product_data: { name: `Envio — ${resolvedShippingMethodName || "Standard"}` },
            unit_amount: Math.round(parsedShippingCost * 100),
          },
          quantity: 1,
        });
      }

      // Montagem: uma linha à parte por produto (valor calculado no servidor)
      if (sessionMode === "payment") {
        for (const a of assemblyLines) {
          lineItems.push({
            price_data: {
              currency: currency.toLowerCase(),
              product_data: { name: `Montagem — ${a.name}`, metadata: { product_id: a.product_id, service: "assembly" } },
              unit_amount: Math.round(a.unit_price * 100),
            },
            quantity: a.quantity,
          });
        }
      }
    }

    const origin = req.headers.get("origin") || "https://fastcrm.lovable.app";

    // ── Create store_order (pending) ──
    const { data: order, error: orderError } = await supabaseClient
      .from("store_orders")
      .insert({
        workspace_id: workspaceId,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone || null,
        ...(customerBilling ? { billing_address: customerBilling } : {}),
        ...(resolvedShippingAddress ? { shipping_address: resolvedShippingAddress } : {}),
        user_id: userId,
        contact_id: contactId,
        items: breakdown.items_normalized,
        subtotal: breakdown.subtotal,
        discount_amount: breakdown.discount_amount,
        shipping_cost: breakdown.shipping_amount,
        shipping_method_id: hasPhysicalGoods ? shippingMethodId : null,
        shipping_method_name: resolvedShippingMethodName,
        shipping_weight: shippingWeightKg,
        total: breakdown.total_payable,
        currency: breakdown.currency,
        status: paymentProvider === "stripe" ? "pending" : "awaiting_payment",
        payment_method: paymentMethod,
        payment_provider: paymentProvider,
        ...(paymentProvider === "ifthenpay" ? { payment_status_token: crypto.randomUUID() } : {}),
        coupon_id: breakdown.coupon_id,
        coupon_code: breakdown.coupon_code,
        gift_card_id: giftCardId,
        gift_card_reserved_amount: giftCardReserved,
        pricing_breakdown: breakdown as any,
        source: "store",
        abandoned_cart_id: abandonedCartId || null,
      })
      .select("id")
      .single();

    // Sem encomenda registada não há pagamento: o cliente pagava e a loja nunca sabia da compra.
    if (orderError || !order?.id) {
      logStep("Order insert error", { message: orderError?.message ?? "no row returned" });
      if (reservationId) {
        await supabaseClient
          .from("store_gift_card_reservations")
          .update({ status: "released", released_at: new Date().toISOString() })
          .eq("id", reservationId);
      }
      throw new Error("Não foi possível registar a encomenda. Não foi cobrado nada. Tente novamente ou contacte a loja.");
    }

    const orderId: string = order.id;
    await saveOrderMetaSignals(supabaseClient, { orderId, workspaceId, input: metaSignals, userAgent: req.headers.get("user-agent") });

    // ── MARKETPLACE ORDER SPLIT ──
    // Check if any items come from C2C sellers (via c2c_listings)
    if (orderId) {
      try {
        const productIds = normalized.map((n) => n.product_id);
        // Check if any products are c2c listings
        const { data: sellerListings } = await supabaseClient
          .from("c2c_listings")
          .select("id, seller_id, price")
          .in("id", productIds)
          .eq("workspace_id", workspaceId);

        if (sellerListings && sellerListings.length > 0) {
          // Get default commission rate from store settings
          const { data: storeConfig } = await supabaseClient
            .from("store_settings")
            .select("c2c_default_commission_rate")
            .eq("workspace_id", workspaceId)
            .maybeSingle();

          const defaultRate = storeConfig?.c2c_default_commission_rate ?? 10;

          // Group by seller
          const sellerGroups = new Map<string, { listings: typeof sellerListings; grossTotal: number }>();
          for (const listing of sellerListings) {
            const item = normalized.find((n) => n.product_id === listing.id);
            const qty = item?.quantity || 1;
            const gross = Number(listing.price) * qty;
            const existing = sellerGroups.get(listing.seller_id) || { listings: [], grossTotal: 0 };
            existing.listings.push(listing);
            existing.grossTotal += gross;
            sellerGroups.set(listing.seller_id, existing);
          }

          // Get seller-specific commission rates
          const sellerIds = [...sellerGroups.keys()];
          const { data: sellers } = await supabaseClient
            .from("c2c_sellers")
            .select("id, commission_rate")
            .in("id", sellerIds);

          const sellerRates = new Map<string, number>();
          for (const s of sellers || []) {
            sellerRates.set(s.id, s.commission_rate ?? defaultRate);
          }

          // Create marketplace_orders per seller
          for (const [sellerId, group] of sellerGroups) {
            const rate = sellerRates.get(sellerId) ?? defaultRate;
            const gross = group.grossTotal;
            const commission = Math.round(gross * rate) / 100;
            const net = gross - commission;

            await supabaseClient.from("marketplace_orders").insert({
              workspace_id: workspaceId,
              store_order_id: orderId,
              seller_id: sellerId,
              listing_id: group.listings[0]?.id || null,
              gross_amount: gross,
              commission_rate: rate,
              commission_amount: commission,
              net_amount: net,
              currency: currency,
              status: "pending",
            });

            logStep("Created marketplace_order", { sellerId, gross, commission, net });

            // Emit kernel event (non-blocking)
            const kernelUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/kernel-ingest-event`;
            fetch(kernelUrl, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
              },
              body: JSON.stringify({
                workspace_id: workspaceId,
                type: "MARKETPLACE.ORDER_CREATED",
                entity_kind: "marketplace_order",
                entity_id: orderId,
                actor_type: "system",
                source_module: "marketplace",
                payload: { seller_id: sellerId, gross, commission, net },
                schema_version: 1,
                occurred_at: new Date().toISOString(),
              }),
            }).catch(() => {});
          }
        }
      } catch (mkErr) {
        logStep("Marketplace order split error (non-blocking)", { error: String(mkErr) });
      }
    }

    // Link reservation to order
    if (reservationId && orderId) {
      await supabaseClient
        .from("store_gift_card_reservations")
        .update({ store_order_id: orderId })
        .eq("id", reservationId);
    }

    // ── IFTHENPAY: referência Multibanco ou pedido MB WAY com o valor calculado aqui ──
    if (paymentProvider === "ifthenpay") {
      if (!orderId) throw new Error("Não foi possível registar a encomenda");
      const method = paymentMethod as IfthenpayStoreMethod;
      const { data: orderRow } = await supabaseClient
        .from("store_orders")
        .select("order_number, payment_status_token")
        .eq("id", orderId)
        .single();
      const ifthenpayOrderId = makeIfthenpayOrderId();
      const amount = breakdown.total_payable;
      const result = await requestIfthenpayPayment(fetch as any, method, ifthenpaySettings!, {
        orderId: ifthenpayOrderId,
        amount,
        description: `Encomenda ${orderRow?.order_number || orderId}`,
        phone: customerPhone,
        email: customerEmail,
      });
      if (!result.ok) {
        // A encomenda fica registada como falhada (nunca como paga) e o cliente pode tentar de novo.
        await supabaseClient.from("store_orders")
          .update({ status: "failed", updated_at: new Date().toISOString() })
          .eq("id", orderId).eq("workspace_id", workspaceId).eq("status", "awaiting_payment");
        logStep("Ifthenpay request failed", { orderId, method, error: result.error });
        const clientMsg = method === "mbway" && /telem/i.test(result.error || "")
          ? result.error
          : "Não foi possível criar o pagamento. Tente novamente ou escolha outro método.";
        return new Response(JSON.stringify({ error: clientMsg }), {
          status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const expiresAt = paymentExpiry(method, new Date(), {
        expiryDays: ifthenpaySettings?.expiry_days,
        providerExpiry: result.providerExpiry,
      }).toISOString();
      const { data: payment, error: payErr } = await supabaseClient
        .from("ifthenpay_payments")
        .insert({
          workspace_id: workspaceId,
          reference_type: "order",
          reference_id: orderId,
          method,
          amount,
          currency: breakdown.currency,
          ifthenpay_order_id: ifthenpayOrderId,
          status: "pending",
          mb_expiry_date: method === "multibanco" ? expiresAt : null,
          ...result.row,
          metadata: { ...((result.row?.metadata as object) || {}), source: "store_checkout", expires_at: expiresAt },
        })
        .select("method, status, amount, currency, mb_entidade, mb_referencia, mbway_phone")
        .single();
      if (payErr) throw new Error(`Erro a guardar o pagamento: ${payErr.message}`);
      await supabaseClient.from("store_orders")
        .update({ payment_expires_at: expiresAt })
        .eq("id", orderId).eq("workspace_id", workspaceId);
      logStep("Ifthenpay payment created", { orderId, method });

      const paymentView = publicPaymentView({ ...payment, expires_at: expiresAt });

      // Dados de pagamento por email ao cliente (uma vez, ao criar o pagamento; nunca bloqueia o checkout).
      // Valores vindos do pagamento guardado acima, não do browser.
      try {
        const email = buildIfthenpayPaymentEmail({
          orderNumber: String(orderRow?.order_number || orderId),
          customerName,
          storeName: storePaymentSettings?.store_name ?? null,
          payment: paymentView,
        });
        if (email && customerEmail && Deno.env.get("RESEND_API_KEY")) {
          const replyTo = storePaymentSettings?.notification_email;
          const sent = await new Resend(Deno.env.get("RESEND_API_KEY")).emails.send({
            from: await resolveStoreEmailSender(supabaseClient, workspaceId, storePaymentSettings?.store_name),
            to: [customerEmail],
            ...(replyTo ? { reply_to: replyTo } : {}),
            subject: email.subject,
            html: email.html,
            text: email.text,
          });
          logStep(sent.error ? "Payment details email failed (non-blocking)" : "Payment details email sent", {
            orderId, method, ...(sent.error ? { status: sent.error.statusCode ?? null } : {}),
          });
        }
      } catch (emailError) {
        logStep("Payment details email error (non-blocking)", { orderId, message: (emailError as Error).message });
      }

      return new Response(JSON.stringify({
        ifthenpay: true,
        orderId,
        orderNumber: orderRow?.order_number || orderId,
        statusToken: orderRow?.payment_status_token || null,
        payment: paymentView,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // ── BANK TRANSFER: skip Stripe, return order info ──
    if (paymentMethod === "bank_transfer") {
      logStep("Bank transfer order created", { orderId });

      // Fetch order number
      let orderNumber = "";
      if (orderId) {
        const { data: orderData } = await supabaseClient
          .from("store_orders")
          .select("order_number")
          .eq("id", orderId)
          .single();
        orderNumber = orderData?.order_number || orderId;
      }

      return new Response(JSON.stringify({
        bankTransfer: true,
        orderId,
        orderNumber,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    // ── Create Stripe Checkout Session ──
    const stripe = await getStripe();
    let customerId: string | undefined;
    if (resolvedShippingAddress) {
      // Morada já pedida na loja: cliente Stripe novo com essa morada, para o Stripe
      // não a voltar a pedir. Nunca se altera um cliente existente encontrado pelo
      // email (quem compra não está autenticado).
      const addr = {
        line1: resolvedShippingAddress.line1,
        line2: resolvedShippingAddress.line2 ?? undefined,
        city: resolvedShippingAddress.city,
        postal_code: resolvedShippingAddress.postal_code,
        country: resolvedShippingAddress.country,
      };
      const created = await stripe.customers.create({
        email: customerEmail,
        name: customerBilling?.company || customerName || undefined,
        phone: customerPhone || undefined,
        address: addr,
        shipping: { name: resolvedShippingAddress.name || customerName, phone: customerPhone || undefined, address: addr },
        metadata: { workspace_id: workspaceId, source: "store", store_order_id: orderId || "" },
      });
      customerId = created.id;
      logStep("Stripe customer created with store address", { customerId });
    } else {
      const customers = await stripe.customers.list({ email: customerEmail, limit: 1 });
      customerId = customers.data[0]?.id;
      if (customerId) logStep("Found existing Stripe customer", { customerId });
    }

    const sessionConfig: Record<string, unknown> = {
      customer: customerId,
      customer_email: customerId ? undefined : customerEmail,
      line_items: lineItems,
      mode: sessionMode,
      success_url: (successUrl || `${origin}/store/${workspaceId}/success`) + `?order_id=${orderId || ""}`,
      cancel_url: cancelUrl || `${origin}/store/${workspaceId}/cancel`,
      metadata: {
        workspace_id: workspaceId,
        user_id: userId || "",
        customer_name: customerName,
        customer_phone: customerPhone || "",
        customer_email: customerEmail,
        customer_tax_id: customerBilling?.tax_id || "",
        shipping_postal_code: resolvedShippingPostalCode || "",
        source: "store",
        store_order_id: orderId || "",
        gift_card_id: giftCardId || "",
        gift_card_reservation_id: reservationId || "",
        gift_card_deduction: giftCardReserved.toString(),
        coupon_id: validatedCoupon?.id || "",
        coupon_code: validatedCoupon?.code || "",
        abandoned_cart_id: abandonedCartId || "",
      },
    };

    // Configure payment method types based on selected payment method
    if (sessionMode === "payment") {
      // O preço dos portes depende do país escolhido no checkout: a morada
      // pedida pelo Stripe fica limitada a esse país.
      // Morada pedida na loja → o Stripe não a pede outra vez. Recolha na loja → sem morada.
      // Sem morada completa (versão antiga da página), o Stripe continua a pedi-la.
      if (!resolvedShippingAddress && resolvedServiceType !== "pickup" && hasPhysicalGoods) {
        sessionConfig.shipping_address_collection = {
          allowed_countries: resolvedShippingCountry
            ? [resolvedShippingCountry]
            : ["PT", "ES", "FR", "DE", "IT", "GB", "US", "BR"],
        };
      }

      if (paymentMethod === "mbway") {
        sessionConfig.payment_method_types = ["mb_way"];
      } else if (paymentMethod === "multibanco") {
        sessionConfig.payment_method_types = ["multibanco"];
      } else if (paymentMethod === "klarna") {
        sessionConfig.payment_method_types = ["klarna"];
      } else if (paymentMethod === "revolut_pay") {
        sessionConfig.payment_method_types = ["revolut_pay"];
      } else {
        sessionConfig.payment_method_types = ["card"];
      }
    }

    if (sessionMode === "subscription") {
      sessionConfig.subscription_data = {
        metadata: {
          workspace_id: workspaceId,
          user_id: userId || "",
          source: "store",
        },
      };
    }

    // A conta Stripe pode servir vários sites: a marca da loja vai só nesta sessão.
    const session = await createBrandedCheckoutSession(
      (config, options) => stripe.checkout.sessions.create(config as any, options as any),
      sessionConfig,
      storeCheckoutBranding(storePaymentSettings),
      (message) => logStep("Store branding rejected by Stripe, using account branding", { message }),
    );

    logStep("Checkout session created", { sessionId: session.id, url: session.url, paymentMethod });

    // Update order and reservation with stripe_session_id
    // A store-webhook encontra a encomenda por esta sessão: sem a ligação, não se abre o pagamento.
    const { error: linkError } = await supabaseClient
      .from("store_orders")
      .update({ stripe_session_id: session.id })
      .eq("id", orderId);
    if (linkError) {
      logStep("Order session link error", { orderId, message: linkError.message });
      throw new Error("Não foi possível preparar o pagamento. Não foi cobrado nada. Tente novamente ou contacte a loja.");
    }
    if (reservationId) {
      await supabaseClient
        .from("store_gift_card_reservations")
        .update({ stripe_session_id: session.id })
        .eq("id", reservationId);
    }

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
