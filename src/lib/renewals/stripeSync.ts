import type { QueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Resultado de um contrato na sincronização com o Stripe (ver _shared/stripeRenewalSync.ts). */
export interface SyncContractRow {
  contract_id: string;
  ok: boolean;
  error?: string | undefined;
  cancelled?: boolean | undefined;
  cancel_scheduled_at?: string | null | undefined;
  next_renewal_date?: string | null | undefined;
  open_invoice?:
    { amount: number; currency: string; attempts: number } | null | undefined;
  price_mismatch?: { stripe: number; crm: number } | null | undefined;
  payments_added?: number | undefined;
  invoices_added?: number | undefined;
  auto_linked?: boolean | undefined;
  warnings?: string[] | undefined;
}

export interface SyncStripeResult {
  synced: number;
  failed: number;
  /** Contratos atualizados em que ficou algo por gravar (movimentos, faturas ou ficha). */
  incomplete?: number | undefined;
  /** Faltou tempo: ficaram `pending` contratos para a próxima sincronização. */
  partial?: boolean | undefined;
  pending?: number | undefined;
  auto_linked: number;
  not_linked?: { reason: string }[] | undefined;
  /** Novos subscritores do Stripe que passaram a ter contrato no FastCRM. */
  imported?: number | undefined;
  import_skipped?: { reason: string }[] | undefined;
  import_pending?: number | undefined;
  import_state?: string | undefined;
  contacts_created?: number | undefined;
  companies_created?: number | undefined;
  results: SyncContractRow[];
}

export interface SyncMessage {
  tone: "success" | "warning" | "error";
  title: string;
  description?: string | undefined;
}

export async function syncStripeRenewals(
  workspaceId: string,
  target: {
    contractIds?: string[];
    contractId?: string;
    stripeSubscriptionId?: string;
  } = {},
): Promise<SyncStripeResult> {
  const { data, error } = await supabase.functions.invoke(
    "sync-stripe-renewals",
    {
      body: {
        workspace_id: workspaceId,
        ...(target.contractIds?.length
          ? { contract_ids: target.contractIds }
          : {}),
        ...(target.contractId ? { contract_id: target.contractId } : {}),
        ...(target.stripeSubscriptionId
          ? { stripe_subscription_id: target.stripeSubscriptionId }
          : {}),
      },
    },
  );
  if (error) {
    let msg = error.message;
    try {
      const b = await (error as { context?: Response }).context?.json();
      if (b?.error)
        msg = typeof b.error === "string" ? b.error : JSON.stringify(b.error);
    } catch {
      /* corpo ilegível */
    }
    throw new Error(msg);
  }
  if (!data?.success) throw new Error(data?.error || "Falha na sincronização");
  return data as SyncStripeResult;
}

/** Tudo o que uma sincronização ou confirmação pode ter mudado no ecrã. */
export function invalidateRenewals(qc: QueryClient) {
  for (const key of [
    "renewal-contract",
    "renewal-contracts",
    "renewal-items",
    "renewal-alerts",
    "renewal-events",
    "renewal-payment-events",
    "renewal-payment-links",
    "renewal-invoices",
    "invoices",
  ]) {
    void qc.invalidateQueries({ queryKey: [key] });
  }
}

const NOT_LINKED_LABEL: Record<string, string> = {
  sem_email: "sem email",
  sem_cliente_stripe: "sem cliente no Stripe",
  varias_subscricoes: "várias subscrições possíveis",
  sem_subscricao_ativa: "sem subscrição ativa",
  sem_chave_propria: "sem chave Stripe deste workspace",
  sem_tempo: "por procurar",
  erro: "com erro",
};
const IMPORT_SKIPPED_LABEL: Record<string, string> = {
  sem_email: "sem email no Stripe",
  contrato_por_ligar: "já com contrato por ligar",
  cliente_removido: "cliente removido no Stripe",
  erro: "com erro",
};

function byReason(list: { reason: string }[], labels: Record<string, string>) {
  const counts: Record<string, number> = {};
  for (const n of list) counts[n.reason] = (counts[n.reason] || 0) + 1;
  return Object.entries(counts)
    .map(([r, c]) => `${c} ${labels[r] ?? r}`)
    .join(", ");
}

function importParts(d: SyncStripeResult): string[] {
  const parts: string[] = [];
  if (d.imported) {
    const created = [
      d.contacts_created
        ? `${d.contacts_created} ${d.contacts_created === 1 ? "contacto novo" : "contactos novos"}`
        : "",
      d.companies_created
        ? `${d.companies_created} ${d.companies_created === 1 ? "empresa nova" : "empresas novas"}`
        : "",
    ]
      .filter(Boolean)
      .join(", ");
    parts.push(
      `${d.imported} ${d.imported === 1 ? "novo subscritor importado" : "novos subscritores importados"}${created ? ` (${created})` : ""}`,
    );
  }
  if (d.import_pending)
    parts.push(`${d.import_pending} por importar: sincronize de novo`);
  if (d.import_skipped?.length)
    parts.push(
      `${d.import_skipped.length} não importados (${byReason(d.import_skipped, IMPORT_SKIPPED_LABEL)})`,
    );
  if (d.import_state === "sem_chave_propria")
    parts.push(
      "novos subscritores não procurados: falta a chave Stripe deste workspace",
    );
  if (d.import_state === "erro")
    parts.push("não foi possível procurar novos subscritores no Stripe");
  return parts;
}

/** Mensagem da sincronização geral. Só diz "concluída" quando ficou tudo gravado. */
export function describeSync(d: SyncStripeResult): SyncMessage {
  const sum = (k: "payments_added" | "invoices_added") =>
    d.results.reduce((s, r) => s + (r[k] || 0), 0);
  const unpaid = d.results.filter((r) => r.open_invoice).length;
  const mismatch = d.results.filter((r) => r.price_mismatch).length;
  const parts = [
    `${d.synced} sincronizados`,
    d.failed && `${d.failed} com erro`,
    d.incomplete && `${d.incomplete} com dados por gravar`,
    d.pending && `${d.pending} por sincronizar: sincronize de novo`,
    unpaid && `${unpaid} com fatura por pagar`,
    mismatch && `${mismatch} com preço diferente do Stripe`,
    d.auto_linked && `${d.auto_linked} ligados ao Stripe`,
    `${sum("payments_added")} pagamentos e ${sum("invoices_added")} faturas novas`,
    ...importParts(d),
    d.not_linked?.length &&
      `${d.not_linked.length} por ligar (${byReason(d.not_linked, NOT_LINKED_LABEL)})`,
  ].filter(Boolean);
  const complete =
    !d.failed && !d.incomplete && !d.partial && d.import_state !== "erro";
  const nothing = !d.synced && d.failed > 0;
  return {
    tone: nothing ? "error" : complete ? "success" : "warning",
    title: nothing
      ? "Não foi possível sincronizar"
      : complete
        ? "Sincronização concluída"
        : "Sincronização incompleta",
    description: [...parts, nothing && d.results.find((r) => r.error)?.error]
      .filter(Boolean)
      .join(" · "),
  };
}

const day = (ymd: string) => ymd.split("T")[0]!.split("-").reverse().join("/");

/** Mensagem da sincronização de um só contrato. */
export function describeContractSync(d: SyncStripeResult): SyncMessage {
  const r = d.results[0];
  if (!r) {
    return d.not_linked?.some((n) => n.reason === "sem_chave_propria")
      ? {
          tone: "warning",
          title: "Contrato sem subscrição ligada",
          description:
            "Este workspace não tem chave Stripe própria. Indique o código (sub_...) no separador Faturação.",
        }
      : {
          tone: "warning",
          title: "Subscrição não encontrada",
          description:
            "Não há uma subscrição única no Stripe com o email deste cliente. Indique o código (sub_...) no separador Faturação.",
        };
  }
  if (!r.ok)
    return {
      tone: "error",
      title: "Não foi possível sincronizar",
      description: r.error,
    };
  const extra =
    [
      r.auto_linked && "Subscrição encontrada e ligada",
      !!r.payments_added && `${r.payments_added} pagamento(s) recuperado(s)`,
      r.price_mismatch &&
        `preço diferente: ${r.price_mismatch.stripe} no Stripe e ${r.price_mismatch.crm} no contrato`,
      r.warnings?.length && `por gravar: ${r.warnings.join("; ")}`,
    ]
      .filter(Boolean)
      .join(" · ") || undefined;
  if (r.cancelled)
    return {
      tone: "warning",
      title: "Subscrição cancelada no Stripe",
      description: extra,
    };
  if (r.open_invoice) {
    const value = new Intl.NumberFormat("pt-PT", {
      style: "currency",
      currency: r.open_invoice.currency,
    }).format(r.open_invoice.amount);
    return {
      tone: "warning",
      title: `Fatura por pagar no Stripe: ${value}`,
      description: extra,
    };
  }
  if (r.cancel_scheduled_at)
    return {
      tone: "warning",
      title: `Cancelamento marcado no Stripe para ${day(r.cancel_scheduled_at)}`,
      description: extra,
    };
  return {
    tone: r.warnings?.length ? "warning" : "success",
    title: r.next_renewal_date
      ? `Sincronizado: renova a ${day(r.next_renewal_date)}`
      : "Sincronizado",
    description: extra,
  };
}
