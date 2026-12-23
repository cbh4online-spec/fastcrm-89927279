// Trata um aviso do Stripe já validado. O aviso só diz QUE algo mudou: o estado é sempre lido de novo no
// Stripe por `syncContract`, por isso avisos repetidos ou fora de ordem dão o mesmo resultado.
// Regra fixa: não cancela subscrições nem escreve a clientes. Só regista e avisa o responsável no FastCRM.
import { invoiceSubscriptionId, type SyncContractResult } from "./stripeRenewalSync.ts";

const DUPLICATE = "23505";

/** Avisos tratados. O resto é aceite e ignorado. */
export const RENEWAL_EVENTS = [
  "checkout.session.completed",
  "invoice.paid", "invoice.payment_succeeded", "invoice.payment_failed", "invoice.marked_uncollectible", "invoice.voided",
  "customer.subscription.updated", "customer.subscription.deleted", "customer.subscription.paused", "customer.subscription.resumed",
];

export interface WebhookDeps {
  db: any;
  syncContract: (c: { id: string; workspace_id: string }) => Promise<SyncContractResult>;
}

export type WebhookOutcome = "duplicate" | "ignored" | "processed";

export async function handleRenewalEvent(event: any, { db, syncContract }: WebhookDeps): Promise<WebhookOutcome> {
  if (!RENEWAL_EVENTS.includes(event.type)) return "ignored";

  // Um aviso já concluído não volta a correr; um que falhou a meio é repetido.
  const { error: insErr } = await db.from("renewal_webhook_events").insert({ stripe_event_id: event.id, event_type: event.type });
  if (insErr) {
    if (insErr.code !== DUPLICATE) throw new Error(`Registo do aviso: ${insErr.message}`);
    const { data: seen, error } = await db.from("renewal_webhook_events").select("processed_at").eq("stripe_event_id", event.id).maybeSingle();
    if (error) throw new Error(`Registo do aviso: ${error.message}`);
    if (seen?.processed_at) return "duplicate";
  }

  try {
    const handled = await apply(event, { db, syncContract });
    const { error } = await db.from("renewal_webhook_events")
      .update({ processed_at: new Date().toISOString(), last_error: null }).eq("stripe_event_id", event.id);
    if (error) throw new Error(`Registo do aviso: ${error.message}`);
    return handled ? "processed" : "ignored";
  } catch (e: any) {
    await db.from("renewal_webhook_events").update({ last_error: String(e?.message ?? e).slice(0, 500) }).eq("stripe_event_id", event.id);
    throw e;
  }
}

async function apply(event: any, { db, syncContract }: WebhookDeps): Promise<boolean> {
  const object = event.data.object;

  if (event.type === "checkout.session.completed") {
    const contractId = object.metadata?.contract_id;
    const workspaceId = object.metadata?.workspace_id;
    const subscriptionId = typeof object.subscription === "string" ? object.subscription : object.subscription?.id;
    if (!contractId || !workspaceId || !subscriptionId) return false;

    // O contrato tem de pertencer mesmo ao workspace indicado no link de pagamento.
    const { data: contract, error } = await db.from("renewal_contracts").select("id, workspace_id")
      .eq("id", contractId).eq("workspace_id", workspaceId).maybeSingle();
    if (error) throw new Error(`Contrato: ${error.message}`);
    if (!contract) return false;

    const customerId = typeof object.customer === "string" ? object.customer : object.customer?.id;
    const link = await db.from("renewal_contracts")
      .update({ stripe_subscription_id: subscriptionId, stripe_customer_id: customerId ?? null, billing_type: "stripe" })
      .eq("id", contract.id).eq("workspace_id", workspaceId);
    if (link.error) throw new Error(`Ligação da subscrição: ${link.error.message}`);

    if (object.payment_status !== "unpaid") {
      const paid = await db.from("renewal_payment_links").update({ status: "paid" })
        .eq("stripe_session_id", object.id).eq("contract_id", contract.id);
      if (paid.error) throw new Error(`Link de pagamento: ${paid.error.message}`);
    }
    const created = await db.from("renewal_payment_events").insert({
      workspace_id: workspaceId, contract_id: contract.id, stripe_event_id: event.id, event_type: "subscription_created",
      amount: (object.amount_total || 0) / 100, currency: object.currency?.toUpperCase() || "EUR",
      stripe_subscription_id: subscriptionId, metadata: { session_id: object.id, customer_id: customerId ?? null },
    });
    if (created.error && created.error.code !== DUPLICATE) throw new Error(`Movimento: ${created.error.message}`);
    await syncContract(contract);
    return true;
  }

  const isInvoice = event.type.startsWith("invoice.");
  const subscriptionId = isInvoice ? invoiceSubscriptionId(object) : object.id;
  if (!subscriptionId) return false;

  const { data: contracts, error } = await db.from("renewal_contracts")
    .select("id, workspace_id, owner_user_id, company_id, contact_id").eq("stripe_subscription_id", subscriptionId);
  if (error) throw new Error(`Contrato: ${error.message}`);
  if (!contracts?.length) return false;

  for (const contract of contracts) {
    const result = await syncContract(contract);
    if (!isInvoice) continue;
    if (result.new_payment_ids.includes(object.id)) await notifyOwner(db, contract, object, true);
    else if (result.new_failure_ids.includes(object.id)) await notifyOwner(db, contract, object, false);
  }
  return true;
}

/** Aviso dentro do FastCRM ao responsável do contrato. Uma falha aqui não repete o aviso do Stripe. */
async function notifyOwner(db: any, contract: any, invoice: any, paid: boolean) {
  if (!contract.owner_user_id) return;
  try {
    const { data: party } = contract.company_id
      ? await db.from("companies").select("name").eq("id", contract.company_id).maybeSingle()
      : contract.contact_id
        ? await db.from("contacts").select("name").eq("id", contract.contact_id).maybeSingle()
        : { data: null };
    const amount = new Intl.NumberFormat("pt-PT", { style: "currency", currency: invoice.currency?.toUpperCase() || "EUR" })
      .format(((paid ? invoice.amount_paid : invoice.amount_remaining ?? invoice.amount_due) || 0) / 100);
    const { error } = await db.from("notifications").insert({
      workspace_id: contract.workspace_id, user_id: contract.owner_user_id, type: "renewal",
      title: `${paid ? "Pagamento recebido" : "Pagamento falhado"}: ${party?.name || "Renovação"}`,
      message: `Fatura Stripe ${invoice.number || invoice.id}, ${amount}`,
      link: `/dashboard/renewals/${contract.id}`,
    });
    if (error) console.warn("[RENEWAL-WEBHOOK] notification", error.message);
  } catch (e: any) {
    console.warn("[RENEWAL-WEBHOOK] notification", e?.message);
  }
}
