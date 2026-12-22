// Sincroniza UM contrato de renovação com o Stripe. Usado pela sincronização pedida no ecrã, pela diária e
// pelos avisos do Stripe (webhook), para as três vias darem sempre o mesmo resultado.
// Só lê do Stripe: nunca cancela, cobra ou altera uma subscrição, e nunca envia emails a clientes.
// `db` e `stripe` são recebidos por parâmetro (sem Deno nem rede), para poder ser testado com o vitest.
import { mapStripeSubscription } from "./stripeRenewalStatus.ts";
import { resolveStripeCustomer } from "./stripeCustomerResolver.ts";
import { buildContractFromSubscription, mapStripeInterval } from "./stripeSubscriptionImport.ts";

export type RiskLevel = "low" | "medium" | "high";

const DEFAULT_ALERT_SETTINGS = { thresholds: [30, 15, 7, 1], notify_user: true, notify_client: false };
const DUPLICATE = "23505";
const VALUE_TOLERANCE = 0.01;

const toDay = (s?: number | null) => (s ? new Date(s * 1000).toISOString().split("T")[0]! : null);
const cents = (n: number | null | undefined) => Math.round(n ?? 0) / 100;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Chave Stripe do workspace; sem chave própria usa-se a da plataforma. */
export async function resolveStripeKey(db: any, workspaceId: string, platformKey: string | undefined) {
  const { data } = await db.from("workspace_stripe_config")
    .select("stripe_secret_key_encrypted").eq("workspace_id", workspaceId).eq("is_active", true).maybeSingle();
  const own = data?.stripe_secret_key_encrypted as string | undefined;
  return { key: own || platformKey || null, own: !!own };
}

/** Subscrição de uma fatura: a versão atual da API usa `parent`, a antiga o campo `subscription`. */
export function invoiceSubscriptionId(invoice: any): string | null {
  const s = invoice?.parent?.subscription_details?.subscription ?? invoice?.subscription;
  return (typeof s === "string" ? s : s?.id) || null;
}

/** Faturas do Stripe por pagar. As incobráveis só contam enquanto não houver um pagamento posterior. */
export function unpaidInvoices(invoices: any[]): any[] {
  const lastPaid = Math.max(0, ...invoices.filter((i) => i.status === "paid").map((i) => i.created || 0));
  return invoices
    .filter((i) => (i.amount_remaining ?? i.amount_due ?? 1) > 0)
    .filter((i) => i.status === "open" || (i.status === "uncollectible" && (i.created || 0) > lastPaid));
}

/**
 * Risco vindo do Stripe. `undefined` = não alterar.
 * Alto: cancelamento marcado, fatura incobrável, subscrição por pagar ou 2 ou mais tentativas falhadas.
 */
export function stripeRisk(sub: any, unpaid: any[]): { risk?: RiskLevel; failedAttempts: number } {
  const mapped = mapStripeSubscription(sub);
  const failedAttempts = Math.max(0, ...unpaid.map((i) => i.attempt_count || 0));
  if (mapped.cancelled) return { failedAttempts: 0 };
  if (mapped.cancelScheduledAt || sub.status === "unpaid" || failedAttempts >= 2 || unpaid.some((i) => i.status === "uncollectible")) {
    return { risk: "high", failedAttempts };
  }
  if (failedAttempts === 1 || sub.status === "past_due") return { risk: "medium", failedAttempts };
  if (!unpaid.length && (sub.status === "active" || sub.status === "trialing")) return { risk: "low", failedAttempts: 0 };
  return { failedAttempts };
}

/**
 * Linha da fatura a partir dos valores do Stripe. O total da fatura no FastCRM é recalculado a partir das
 * linhas (valor sem IVA + taxa), por isso a taxa escolhida tem de devolver o mesmo IVA ao cêntimo.
 */
export function invoiceAmounts(inv: any): { net: number; tax: number; total: number; taxRate: number } {
  const total = Math.round(inv.total ?? inv.amount_paid ?? 0);
  const taxCents = Array.isArray(inv.total_taxes) && inv.total_taxes.length
    ? inv.total_taxes.reduce((s: number, t: any) => s + (t.amount || 0), 0)
    : inv.tax ?? 0;
  const net = Math.round(inv.total_excluding_tax ?? total - taxCents);
  const tax = total - net;
  if (tax <= 0 || net <= 0) return { net: total / 100, tax: 0, total: total / 100, taxRate: 0 };
  const exact = (tax / net) * 100;
  const rate = [23, 13, 6, Math.round(exact), Math.round(exact * 100) / 100, exact]
    .find((r) => Math.round((net * r) / 100) === tax) ?? exact;
  return { net: net / 100, tax: tax / 100, total: total / 100, taxRate: rate };
}

/** Diferenças entre o que está no contrato e no Stripe. São só avisos: os preços nunca são alterados sozinhos. */
export function compareWithStripe(sub: any, contract: { renewal_interval?: string | null }, items: any[]) {
  const lines = sub.items?.data ?? [];
  const interval = lines[0]?.price?.recurring;
  const stripeInterval = interval ? mapStripeInterval(interval.interval, interval.interval_count) : null;
  const stripeValue = round2(lines.reduce((s: number, l: any) => s + cents(l.price?.unit_amount) * (l.quantity || 1), 0));
  const crmValue = round2(items
    .filter((i) => ["active", "pending_renewal", "overdue"].includes(i.status) && i.renewal_interval === contract.renewal_interval)
    .reduce((s, i) => s + Number(i.unit_price || 0) * Number(i.qty || 1), 0));
  return {
    price_mismatch: items.length && Math.abs(stripeValue - crmValue) > VALUE_TOLERANCE ? { stripe: stripeValue, crm: crmValue } : null,
    interval_mismatch: stripeInterval && contract.renewal_interval && stripeInterval !== contract.renewal_interval
      ? { stripe: stripeInterval, crm: contract.renewal_interval } : null,
  };
}

export interface SyncContractInput {
  db: any;
  stripe: any;
  workspaceId: string;
  contractId: string;
  /** Quem pediu a sincronização; vazio nas execuções automáticas. */
  actorId?: string | null;
}

export interface SyncContractResult {
  contract_id: string;
  ok: true;
  stripe_status: string;
  contract_status: string;
  cancelled: boolean;
  cancel_scheduled_at: string | null;
  next_renewal_date: string | null;
  /** Período pago: subscrição ativa e sem faturas por pagar. */
  paid: boolean;
  open_invoice: Record<string, unknown> | null;
  price_mismatch: { stripe: number; crm: number } | null;
  interval_mismatch: { stripe: string; crm: string } | null;
  items_created: number;
  payments_added: number;
  failures_added: number;
  /** Faturas Stripe com movimento registado agora, para avisar uma única vez. */
  new_payment_ids: string[];
  new_failure_ids: string[];
  invoices_added: number;
  /** O que ficou por gravar. O estado do contrato está atualizado, mas a sincronização não está completa. */
  warnings: string[];
}

/** Autor das faturas nas execuções automáticas: responsável do contrato e, na falta dele, o proprietário. */
async function resolveAuthor(db: any, workspaceId: string, ownerId: string | null): Promise<string | null> {
  if (ownerId) return ownerId;
  const { data } = await db.from("workspace_members").select("user_id")
    .eq("workspace_id", workspaceId).eq("role", "owner").limit(1).maybeSingle();
  return data?.user_id ?? null;
}

export async function syncStripeContract({ db, stripe, workspaceId, contractId, actorId = null }: SyncContractInput): Promise<SyncContractResult> {
  const must = <T>(r: { data: T; error: any }, what: string): T => {
    if (r.error) throw new Error(`${what}: ${r.error.message}`);
    return r.data;
  };
  const contract: any = must(await db.from("renewal_contracts")
    .select("id, status, renewal_interval, stripe_subscription_id, contact_id, company_id, owner_user_id, alert_settings")
    .eq("id", contractId).eq("workspace_id", workspaceId).maybeSingle(), "Não foi possível ler o contrato");
  if (!contract?.stripe_subscription_id) throw new Error("Contrato sem subscrição Stripe");

  const sub = await stripe.subscriptions.retrieve(contract.stripe_subscription_id);
  const invoices: any[] = (await stripe.invoices.list({ subscription: sub.id, limit: 100 })).data;
  const warnings: string[] = [];

  // --- Estado do contrato (primeiro, para ficar certo mesmo que o histórico falhe a meio) ---
  const mapped = mapStripeSubscription(sub);
  const unpaid = unpaidInvoices(invoices);
  const paid = !unpaid.length && (sub.status === "active" || sub.status === "trialing");
  const periodEnd = sub.items?.data?.[0]?.current_period_end ?? sub.current_period_end;
  const next = mapped.keepNextRenewal ? toDay(periodEnd) : null;
  const { risk, failedAttempts } = stripeRisk(sub, unpaid);

  let items: any[] = must(await db.from("renewal_items")
    .select("id, name, product_id, qty, unit_price, renewal_interval, status").eq("contract_id", contract.id), "Não foi possível ler os itens") ?? [];
  let itemsCreated = 0;
  if (!items.length && !mapped.cancelled) {
    const names: Record<string, string> = {};
    for (const line of sub.items?.data ?? []) {
      const pid = typeof line.price?.product === "string" ? line.price.product : null;
      if (pid && !(pid in names)) names[pid] = (await stripe.products.retrieve(pid).catch(() => null))?.name || "";
    }
    const rows = buildContractFromSubscription(sub, names).items
      .map((it) => ({ ...it, contract_id: contract.id, workspace_id: workspaceId }));
    if (rows.length) {
      const r = await db.from("renewal_items").insert(rows).select("id, name, product_id, qty, unit_price, renewal_interval, status");
      if (r.error) warnings.push(`Itens não criados: ${r.error.message}`);
      else { items = r.data ?? rows; itemsCreated = rows.length; }
    }
  }

  const open = unpaid[0];
  const openInvoice = open ? {
    id: open.id, number: open.number ?? null, amount: cents(open.amount_remaining ?? open.amount_due),
    currency: open.currency?.toUpperCase() || "EUR", status: open.status, attempts: open.attempt_count || 0,
    created: toDay(open.created), due_date: toDay(open.due_date), url: open.hosted_invoice_url ?? null, count: unpaid.length,
  } : null;
  const diff = compareWithStripe(sub, contract, items);
  const cancelAt = mapped.cancelScheduledAt === "period_end" && periodEnd ? new Date(periodEnd * 1000).toISOString() : mapped.cancelScheduledAt;

  const alertSettings: { stripe_cancel_at?: string; [key: string]: unknown } = { ...DEFAULT_ALERT_SETTINGS, ...(contract.alert_settings || {}) };
  if (cancelAt) alertSettings.stripe_cancel_at = cancelAt; else delete alertSettings.stripe_cancel_at;

  must(await db.from("renewal_contracts").update({
    billing_type: "stripe",
    stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer?.id,
    ...(mapped.status ? { status: mapped.status } : {}),
    ...(risk ? { risk_level: risk } : {}),
    dunning_attempts: failedAttempts,
    alert_settings: alertSettings,
    stripe_state: {
      status: sub.status, last_sync_at: new Date().toISOString(), cancel_at: cancelAt,
      ended_at: sub.ended_at ? new Date(sub.ended_at * 1000).toISOString() : null,
      open_invoice: openInvoice, ...diff,
    },
  }).eq("id", contract.id).eq("workspace_id", workspaceId), "Não foi possível atualizar o contrato");
  must(await db.rpc("renewal_apply_period", { p_contract_id: contract.id, p_next_renewal_date: next, p_paid: paid }),
    "Não foi possível atualizar a data de renovação");

  if (mapped.cancelled && contract.status !== "cancelled") {
    const { error } = await db.from("renewal_events").insert({
      contract_id: contract.id, workspace_id: workspaceId, event_type: "cancelled",
      payload_json: { source: "stripe_sync", stripe_subscription_id: sub.id, canceled_at: sub.canceled_at ?? sub.ended_at ?? null },
    });
    if (error) warnings.push(`Histórico: ${error.message}`);
  }

  // --- Fichas do CRM (sem duplicar) ---
  try {
    const cu = await stripe.customers.retrieve(typeof sub.customer === "string" ? sub.customer : sub.customer?.id, { expand: ["tax_ids"] });
    if (cu && !cu.deleted) {
      const party = await resolveStripeCustomer(db, {
        workspaceId, contract, createdBy: actorId,
        customer: { name: cu.name, email: cu.email, phone: cu.phone, tax_id: cu.tax_ids?.data?.[0]?.value },
      });
      contract.contact_id = party.contactId;
      contract.company_id = party.companyId;
    }
  } catch (e: any) {
    warnings.push(`Ficha do cliente: ${e?.message}`);
  }

  // --- Movimentos e faturas ---
  const known: any[] = must(await db.from("renewal_payment_events")
    .select("id, event_type, stripe_invoice_id, created_at, metadata").eq("contract_id", contract.id), "Não foi possível ler os movimentos") ?? [];
  const authorId = actorId ?? await resolveAuthor(db, workspaceId, contract.owner_user_id);
  const newPayments: string[] = [];
  const newFailures: string[] = [];
  let invoicesAdded = 0;

  const record = async (inv: any, type: "payment_succeeded" | "payment_failed", amount: number, at: string, metadata: Record<string, unknown>) => {
    const exists = known.find((k) => k.stripe_invoice_id === inv.id && k.event_type === type);
    if (exists) {
      const merged = { ...(exists.metadata || {}), ...metadata };
      const sameDate = new Date(exists.created_at).getTime() === new Date(at).getTime();
      const changed = Object.entries(metadata).some(([k, v]) => (exists.metadata || {})[k] !== v);
      if (sameDate && !changed) return false;
      const { error } = await db.from("renewal_payment_events").update({ created_at: at, metadata: merged }).eq("id", exists.id);
      if (error) warnings.push(`Movimento ${inv.number || inv.id}: ${error.message}`);
      return false;
    }
    const { error } = await db.from("renewal_payment_events").insert({
      workspace_id: workspaceId, contract_id: contract.id, stripe_event_id: `invoice-${inv.id}-${type}`, event_type: type,
      amount, currency: inv.currency?.toUpperCase() || "EUR", created_at: at,
      stripe_invoice_id: inv.id, stripe_subscription_id: sub.id, metadata: { source: "stripe_sync", ...metadata },
    });
    if (error && error.code !== DUPLICATE) warnings.push(`Movimento ${inv.number || inv.id}: ${error.message}`);
    return !error;
  };

  for (const inv of invoices) {
    const meta = { invoice_number: inv.number ?? null, hosted_invoice_url: inv.hosted_invoice_url ?? null, invoice_pdf: inv.invoice_pdf ?? null };
    if (unpaid.includes(inv) && inv.attempt_count > 0) {
      const at = new Date((inv.status_transitions?.finalized_at || inv.created) * 1000).toISOString();
      if (await record(inv, "payment_failed", cents(inv.amount_remaining ?? inv.amount_due), at, { ...meta, attempt_count: inv.attempt_count })) newFailures.push(inv.id);
      continue;
    }
    // Faturas a zero (períodos de teste) não são pagamentos.
    if (inv.status !== "paid" || !(inv.total ?? inv.amount_paid)) continue;

    const paidAt = new Date((inv.status_transitions?.paid_at || inv.created) * 1000).toISOString();
    if (await record(inv, "payment_succeeded", cents(inv.amount_paid), paidAt, { ...meta, paid_at: paidAt })) newPayments.push(inv.id);
    try {
      if (await reflectInvoice(inv, paidAt)) invoicesAdded++;
    } catch (e: any) {
      warnings.push(`Fatura ${inv.number || inv.id}: ${e?.message}`);
    }
  }

  /** Cria ou liga a fatura paga no FastCRM. As que já estão pagas não são alteradas. */
  async function reflectInvoice(inv: any, paidAt: string): Promise<boolean> {
    const { net, tax, total, taxRate } = invoiceAmounts(inv);
    const day = paidAt.split("T")[0]!;
    const links = { external_url: inv.hosted_invoice_url || null, pdf_url: inv.invoice_pdf || null };

    let local: any = must(await db.from("invoices").select("id, status")
      .eq("workspace_id", workspaceId).eq("external_provider", "stripe").eq("external_id", inv.id).limit(1).maybeSingle(), "leitura");
    if (!local) {
      // Fatura já criada no FastCRM para o mesmo contrato, com o mesmo valor e até 5 dias de diferença
      const near = (d: number) => new Date(new Date(paidAt).getTime() + d * 86_400_000).toISOString().split("T")[0];
      local = must(await db.from("invoices").select("id, status")
        .eq("workspace_id", workspaceId).eq("renewal_contract_id", contract.id).is("external_id", null)
        .eq("total", total).gte("issue_date", near(-5)).lte("issue_date", near(5)).neq("status", "cancelled").limit(1).maybeSingle(), "leitura");
      if (local) must(await db.from("invoices").update({ external_provider: "stripe", external_id: inv.id }).eq("id", local.id), "ligação");
    }
    if (local) {
      if (local.status !== "paid" && local.status !== "cancelled") {
        must(await db.from("invoices").update({ paid_at: paidAt, amount_paid: total, status: "paid", ...links }).eq("id", local.id), "pagamento");
      }
    } else {
      if (!authorId) throw new Error("o workspace não tem um proprietário para autor da fatura");
      const created = await db.from("invoices").insert({
        workspace_id: workspaceId, invoice_number: inv.number || `STRIPE-${inv.id.slice(-8)}`, document_type: "invoice",
        client_name: inv.customer_name || inv.customer_email || "Cliente Stripe", client_email: inv.customer_email || null,
        company_id: contract.company_id, contact_id: contract.contact_id, renewal_contract_id: contract.id, created_by: authorId,
        issue_date: day, due_date: day, paid_at: paidAt, status: "paid",
        subtotal: net, tax_amount: tax, total, amount_paid: total, currency: inv.currency?.toUpperCase() || "EUR",
        ...links, external_provider: "stripe", external_id: inv.id, notes: `Pagamento Stripe sincronizado. Invoice: ${inv.id}`,
      }).select("id").maybeSingle();
      if (created.error?.code === DUPLICATE) {
        // Outra execução acabou de a criar, ou o número já pertence a uma fatura diferente.
        const { data: same } = await db.from("invoices").select("id")
          .eq("workspace_id", workspaceId).eq("external_provider", "stripe").eq("external_id", inv.id).limit(1).maybeSingle();
        if (same) return false;
        throw new Error("já existe outra fatura com este número");
      }
      must(created, "criação");
      local = created.data;
      must(await insertLine(local.id), "linha");
      return true;
    }
    const { count } = await db.from("invoice_items").select("id", { count: "exact", head: true }).eq("invoice_id", local.id);
    if (count === 0) must(await insertLine(local.id), "linha");
    return false;

    function insertLine(invoiceId: string) {
      return db.from("invoice_items").insert({
        invoice_id: invoiceId, product_id: items[0]?.product_id ?? null,
        description: items.map((x) => x.name).filter(Boolean).join(" + ") || inv.lines?.data?.[0]?.description || "Subscrição Stripe",
        quantity: 1, unit_price: net, discount_percent: 0, tax_rate: taxRate, total: net, position: 1,
      });
    }
  }

  return {
    contract_id: contract.id, ok: true, stripe_status: sub.status, contract_status: mapped.status ?? contract.status,
    cancelled: mapped.cancelled, cancel_scheduled_at: cancelAt, next_renewal_date: next, paid, open_invoice: openInvoice, ...diff,
    items_created: itemsCreated, payments_added: newPayments.length, failures_added: newFailures.length,
    new_payment_ids: newPayments, new_failure_ids: newFailures, invoices_added: invoicesAdded, warnings,
  };
}
