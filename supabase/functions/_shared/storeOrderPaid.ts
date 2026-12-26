/**
 * Efeitos de uma encomenda da loja paga (stock, entregáveis, emails, automações, eventos).
 * Partilhado por store-webhook (Stripe) e ifthenpay-callback. Só pode ser chamado por quem
 * ganhou a transição atómica para «paid» (exatamente 1 linha), para nunca correr duas vezes.
 */
import { decrementVariantStock } from "./storeVariants.ts";
import { resolveStoreEmailSender } from "./storeEmailSender.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendStorePurchaseToMeta } from "./storeMetaCapi.ts";
import { Resend } from "./resendGateway.ts";
import { formatStoreOptions } from "./storeProductOptions.ts";
import { orderLineLeadTimeText } from "./storeAvailability.ts";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const logStep = (step: string, details?: unknown) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : "";
  console.log(`[STORE-ORDER-PAID] ${step}${detailsStr}`);
};

// Process digital deliverables after payment
async function processDeliverables(
  supabaseClient: SupabaseClient<any, any, any, any, any>,
  order: Record<string, unknown>,
  workspaceId: string
) {
  const orderItems = order.items as Array<{ product_id: string; quantity: number }>;
  const productIds = orderItems.map(i => i.product_id);

  // Fetch deliverables for all products in the order
  const { data: deliverables } = await supabaseClient
    .from("product_deliverables")
    .select("*")
    .in("product_id", productIds)
    .eq("workspace_id", workspaceId)
    .eq("is_active", true)
    .order("sort_order");

  if (!deliverables || deliverables.length === 0) {
    logStep("No deliverables to process");
    return;
  }

  logStep("Processing deliverables", { count: deliverables.length });

  for (const deliverable of deliverables) {
    const config = deliverable.config as Record<string, unknown>;
    let status = "delivered";
    let deliveryData: Record<string, unknown> = {};
    let errorMessage: string | null = null;

    try {
      switch (deliverable.deliverable_type) {
        case "file": {
          // Generate a signed URL for the file
          const storagePath = config.storage_path as string;
          if (storagePath) {
            const { data: signedUrl } = await supabaseClient.storage
              .from("product-deliverables")
              .createSignedUrl(storagePath, 7 * 24 * 60 * 60); // 7 days
            deliveryData = { download_url: signedUrl?.signedUrl, file_name: config.file_name, expires_in: "7 days" };
          }
          break;
        }
        case "portal_access": {
          // Activate entitlements for the contact
          const entitlementIds = config.entitlement_ids as string[] || [];
          const contactId = order.contact_id as string;
          if (contactId && entitlementIds.length > 0) {
            // Find client user for this contact
            const { data: clientUser } = await supabaseClient
              .from("client_users")
              .select("id")
              .eq("contact_id", contactId)
              .eq("workspace_id", workspaceId)
              .maybeSingle();

            if (clientUser) {
              for (const entId of entitlementIds) {
                await supabaseClient.from("client_entitlements").upsert({
                  client_user_id: clientUser.id,
                  workspace_id: workspaceId,
                  entitlement_type: "product_access",
                  entitlement_key: entId,
                  is_active: true,
                  granted_by: "store_purchase",
                  metadata: { order_id: order.id, product_id: deliverable.product_id },
                }, { onConflict: "client_user_id,entitlement_key" });
              }
              deliveryData = { entitlements_activated: entitlementIds, client_user_id: clientUser.id };
            } else {
              deliveryData = { note: "No client user found for contact, entitlements queued" };
            }
          }
          break;
        }
        case "course_enrollment": {
          // Enroll contact in SJ course
          const courseId = config.course_id as string;
          const cohortId = config.cohort_id as string | null;
          const contactId = order.contact_id as string;
          if (courseId && contactId) {
            // Find SJ profile for this contact
            const { data: sjProfile } = await supabaseClient
              .from("sj_profiles")
              .select("id")
              .eq("contact_id", contactId)
              .eq("workspace_id", workspaceId)
              .maybeSingle();

            if (sjProfile) {
              const { data: enrollment, error: enrollErr } = await supabaseClient
                .from("sj_enrollments")
                .insert({
                  profile_id: sjProfile.id,
                  course_id: courseId,
                  cohort_id: cohortId || null,
                  workspace_id: workspaceId,
                  status: "active",
                  source: "store_purchase",
                })
                .select("id")
                .single();
              if (enrollErr) throw enrollErr;
              deliveryData = { enrollment_id: enrollment?.id, course_id: courseId };
            } else {
              deliveryData = { note: "No SJ profile found for contact" };
              status = "pending";
            }
          }
          break;
        }
        case "license_key": {
          // Generate a license key
          const prefix = (config.prefix as string) || "LIC";
          const key = `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
          deliveryData = { license_key: key, max_activations: config.max_activations || 1 };
          break;
        }
      }
    } catch (err) {
      status = "failed";
      errorMessage = (err as Error).message;
      logStep("Deliverable processing failed", { deliverableId: deliverable.id, error: errorMessage });
    }

    // Record delivery
    await supabaseClient.from("order_deliveries").insert({
      order_id: order.id,
      deliverable_id: deliverable.id,
      workspace_id: workspaceId,
      status,
      delivered_at: status === "delivered" ? new Date().toISOString() : null,
      delivery_data: deliveryData,
      error_message: errorMessage,
    });

    logStep("Deliverable recorded", { deliverableId: deliverable.id, type: deliverable.deliverable_type, status });
  }
}


// Efeitos de pagamento confirmado (stock, entregáveis, emails, automações).
// Só corre depois da transição atómica pending → paid ter afetado exatamente 1 linha.
export async function runPaidSideEffects(
  supabaseClient: SupabaseClient<any, any, any, any, any>,
  supabaseUrl: string,
  supabaseKey: string,
  workspaceId: string,
  order: any,
  payment: { provider: "stripe" | "ifthenpay"; reference: string | null },
) {
          // === Kernel Events ===
          const isFirstPurchase = await (async () => {
            if (!order?.contact_id) return false;
            const { count } = await supabaseClient
              .from('store_orders')
              .select('id', { count: 'exact', head: true })
              .eq('contact_id', order.contact_id)
              .eq('workspace_id', workspaceId)
              .in('status', ['paid', 'processing', 'shipped', 'delivered'])
              .neq('id', order.id);
            return count === 0;
          })();

          const emitKernel = async (type: string, payload: Record<string, unknown>) => {
            try {
              await fetch(`${supabaseUrl}/functions/v1/kernel-ingest-event`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${supabaseKey}` },
                body: JSON.stringify({
                  workspace_id: workspaceId,
                  type,
                  entity_kind: 'store_order',
                  entity_id: order.id,
                  actor_type: 'system',
                  source_module: 'store-ecommerce',
                  schema_version: 1,
                  occurred_at: new Date().toISOString(),
                  payload,
                }),
              });
            } catch (e) {
              logStep(`Kernel emit ${type} failed (non-blocking)`, { error: (e as Error).message });
            }
          };

          await Promise.all([
            emitKernel('CHECKOUT.COMPLETED', {
              order_id: order.id,
              total: order.total,
              items_count: (order.items as any[])?.length || 0,
              is_first_purchase: isFirstPurchase,
            }),
            emitKernel('PAYMENT.CONFIRMED', {
              order_id: order.id,
              payment_provider: payment.provider,
              payment_intent_id: payment.provider === "stripe" ? payment.reference : null,
              payment_reference: payment.reference,
              total: order.total,
            }),
          ]);

          // Baixa de stock atómica (sem perder decrementos em pagamentos concorrentes)
          if (order?.items) {
            const orderItems = order.items as Array<{ product_id: string; variant_id?: string; quantity: number; fulfilment?: string }>;
            for (const item of orderItems) {
              if (!UUID_RE.test(item.product_id || "")) continue;
              // «Por encomenda»: não há unidades físicas a retirar do stock
              if (item.fulfilment === "made_to_order") continue;
              const { error: stockErr } = await supabaseClient.rpc("decrement_store_product_stock", {
                p_workspace_id: workspaceId,
                p_product_id: item.product_id,
                p_quantity: Math.floor(Number(item.quantity) || 0),
              });
              if (stockErr) logStep("Stock decrement failed", { productId: item.product_id, message: stockErr.message });
              if (item.variant_id && UUID_RE.test(item.variant_id)) {
                const { error: variantErr } = await decrementVariantStock(
                  supabaseClient,
                  workspaceId,
                  item.variant_id,
                  Math.floor(Number(item.quantity) || 0),
                );
                if (variantErr) logStep("Variant stock decrement failed", { variantId: item.variant_id, message: variantErr });
              }
            }
            logStep("Stock step finished");
          }

          // Process digital deliverables
          if (order?.items && order?.id) {
            try {
              await processDeliverables(supabaseClient, order, workspaceId);
            } catch (deliveryError) {
              logStep("Delivery processing error (non-blocking)", { message: (deliveryError as Error).message });
            }
          }
          try {
            const resendKey = Deno.env.get("RESEND_API_KEY");
            if (resendKey && order) {
              const resend = new Resend(resendKey);

              const items = (order.items as Array<{ name: string; quantity: number; unit_price: number; options?: Array<{ label: string; value: string }>; fulfilment?: string; lead_time?: string; lead_time_missing?: boolean }>) || [];
              const escapeHtml = (v: string) =>
                v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
              const itemsHtml = items.map(i =>
                `<tr><td style="padding:8px;border-bottom:1px solid #eee">${i.name}${i.options?.length ? `<br><span style="font-size:12px;color:#666">${escapeHtml(formatStoreOptions(i.options))}</span>` : ""}${orderLineLeadTimeText(i) ? `<br><span style="font-size:12px;color:#92400e">${escapeHtml(orderLineLeadTimeText(i))}</span>` : ""}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:center">${i.quantity}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right">€${(i.unit_price * i.quantity).toFixed(2)}</td></tr>`
              ).join("");

              const { data: storeSettings } = await supabaseClient
                .from("store_settings")
                .select("notification_email, store_name")
                .eq("workspace_id", workspaceId)
                .maybeSingle();
              const from = await resolveStoreEmailSender(supabaseClient, workspaceId, storeSettings?.store_name);
              const replyTo = storeSettings?.notification_email || undefined;
              const billing = (order.billing_address && typeof order.billing_address === "object" ? order.billing_address : {}) as Record<string, unknown>;
              const ship = (order.shipping_address && typeof order.shipping_address === "object" ? order.shipping_address : {}) as Record<string, unknown>;
              const shipText = ["name", "line1", "line2", "postal_code", "city", "country"]
                .map((k) => (typeof ship[k] === "string" ? (ship[k] as string).trim() : ""))
                .filter(Boolean)
                .join(", ");

              // Customer confirmation email
              const customerMail = await resend.emails.send({
                from,
                ...(replyTo ? { reply_to: replyTo } : {}),
                to: [order.customer_email],
                subject: `Confirmação de encomenda${order.order_number ? ` #${order.order_number}` : ""}`,
                html: `
                  <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
                    <h1 style="color:#333">Obrigado pela sua compra!</h1>
                    <p>Olá ${escapeHtml(String(order.customer_name || ""))},</p>
                    <p>A sua encomenda foi confirmada com sucesso.</p>
                    <table style="width:100%;border-collapse:collapse;margin:20px 0">
                      <thead><tr style="background:#f5f5f5"><th style="padding:8px;text-align:left">Produto</th><th style="padding:8px;text-align:center">Qtd</th><th style="padding:8px;text-align:right">Total</th></tr></thead>
                      <tbody>${itemsHtml}</tbody>
                      <tfoot>${Number(order.shipping_cost) > 0 ? `<tr><td colspan="2" style="padding:8px">Portes</td><td style="padding:8px;text-align:right">€${Number(order.shipping_cost).toFixed(2)}</td></tr>` : ""}<tr><td colspan="2" style="padding:12px 8px;font-weight:bold">Total (IVA incluído)</td><td style="padding:12px 8px;text-align:right;font-weight:bold">€${order.total?.toFixed(2)}</td></tr></tfoot>
                    </table>
                    <p style="color:#666;font-size:14px">Receberá mais informações quando a sua encomenda for enviada.</p>
                  </div>
                `,
              });
              // O Resend devolve a recusa em vez de lançar erro: sem isto o registo dizia «sent» num envio recusado.
              logStep(customerMail.error ? "Customer confirmation email refused" : "Customer confirmation email sent",
                customerMail.error ? { status: customerMail.error.statusCode ?? null } : undefined);

              // Admin notification
              if (storeSettings?.notification_email) {
                const nif = typeof billing.tax_id === "string" ? billing.tax_id : "";
                const company = typeof billing.company === "string" ? billing.company : "";
                const adminMail = await resend.emails.send({
                  from,
                  to: [storeSettings.notification_email],
                  subject: `Nova encomenda${order.order_number ? ` #${order.order_number}` : ""} — €${order.total?.toFixed(2)}`,
                  html: `
                    <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
                      <h1 style="color:#333">Nova Encomenda Recebida!</h1>
                      <p><strong>Cliente:</strong> ${escapeHtml(String(order.customer_name || ""))} (${escapeHtml(String(order.customer_email || ""))})${order.customer_phone ? ` · ${escapeHtml(String(order.customer_phone))}` : ""}</p>
                      ${nif ? `<p><strong>Fatura com NIF:</strong> ${escapeHtml(nif)}${company ? ` — ${escapeHtml(company)}` : ""}</p>` : `<p><strong>Fatura:</strong> consumidor final (sem NIF)</p>`}
                      ${shipText ? `<p><strong>Morada de envio:</strong> ${escapeHtml(shipText)}</p>` : ""}
                      ${ship.postal_code_mismatch ? `<p style="color:#b45309"><strong>Atenção:</strong> os portes foram calculados para o código postal ${escapeHtml(String(ship.quoted_postal_code || ""))}, mas a morada de envio tem outro código postal. Confirme os portes antes de enviar.</p>` : ""}
                      ${order.shipping_method_name ? `<p><strong>Envio:</strong> ${escapeHtml(String(order.shipping_method_name))} (€${Number(order.shipping_cost || 0).toFixed(2)})</p>` : ""}
                      <p><strong>Total:</strong> €${order.total?.toFixed(2)}</p>
                      <p><strong>Itens:</strong> ${items.length}</p>
                      <table style="width:100%;border-collapse:collapse;margin:20px 0">
                        <thead><tr style="background:#f5f5f5"><th style="padding:8px;text-align:left">Produto</th><th style="padding:8px;text-align:center">Qtd</th><th style="padding:8px;text-align:right">Total</th></tr></thead>
                        <tbody>${itemsHtml}</tbody>
                      </table>
                    </div>
                  `,
                });
                logStep(adminMail.error ? "Admin notification email refused" : "Admin notification email sent",
                  adminMail.error ? { status: adminMail.error.statusCode ?? null } : undefined);
              }
            }
          } catch (emailError) {
            logStep("Email sending error (non-blocking)", { message: (emailError as Error).message });
          }

          // ============================
          // Store Automation Triggers
          // ============================
          try {
            // Check if this is a first purchase or repurchase
            const contactId = order?.contact_id;
            let eventType = 'purchase_completed';

            if (contactId) {
              const { count: previousOrders } = await supabaseClient
                .from('store_orders')
                .select('id', { count: 'exact', head: true })
                .eq('contact_id', contactId)
                .eq('workspace_id', workspaceId)
                .in('status', ['paid', 'processing', 'shipped', 'delivered'])
                .neq('id', order.id);

              if (previousOrders === 0) {
                eventType = 'first_purchase';
                // Also log as first_purchase event
                await supabaseClient.from('store_automation_events').insert({
                  workspace_id: workspaceId,
                  event_type: 'first_purchase',
                  order_id: order.id,
                  contact_id: contactId,
                  event_data: {
                    order_number: order.order_number,
                    total: order.total,
                    items: order.items,
                    customer_email: order.customer_email,
                    customer_name: order.customer_name,
                  },
                });
              } else {
                eventType = 'repurchase';
                // Log repurchase event
                await supabaseClient.from('store_automation_events').insert({
                  workspace_id: workspaceId,
                  event_type: 'repurchase',
                  order_id: order.id,
                  contact_id: contactId,
                  event_data: {
                    order_number: order.order_number,
                    total: order.total,
                    items: order.items,
                    previous_orders: previousOrders,
                    customer_email: order.customer_email,
                  },
                });
              }
            }

            // Always log the general purchase_completed event
            await supabaseClient.from('store_automation_events').insert({
              workspace_id: workspaceId,
              event_type: 'purchase_completed',
              order_id: order.id,
              contact_id: contactId || null,
              event_data: {
                order_number: order.order_number,
                total: order.total,
                items: order.items,
                customer_email: order.customer_email,
                customer_name: order.customer_name,
                is_first_purchase: eventType === 'first_purchase',
                is_repurchase: eventType === 'repurchase',
              },
            });

            // Mark any abandoned cart as recovered (by session or email)
            if (order.customer_email) {
              await supabaseClient
                .from('store_abandoned_carts')
                .update({ recovery_status: 'recovered', recovered_order_id: order.id, updated_at: new Date().toISOString() })
                .eq('workspace_id', workspaceId)
                .eq('customer_email', order.customer_email)
                .in('recovery_status', ['abandoned', 'contacted']);
            }
            if (order.contact_id) {
              await supabaseClient
                .from('store_abandoned_carts')
                .update({ recovery_status: 'recovered', recovered_order_id: order.id, updated_at: new Date().toISOString() })
                .eq('workspace_id', workspaceId)
                .eq('contact_id', order.contact_id)
                .in('recovery_status', ['abandoned', 'contacted']);
            }

            logStep('Store automation events logged', { eventType });
          } catch (automationError) {
            logStep('Store automation event error (non-blocking)', { message: (automationError as Error).message });
          }

          // Compra na API de conversões da Meta (só com pixel, token e consentimento; nunca bloqueia)
          logStep("Meta purchase", { outcome: await sendStorePurchaseToMeta(supabaseClient, workspaceId, order) });
}

