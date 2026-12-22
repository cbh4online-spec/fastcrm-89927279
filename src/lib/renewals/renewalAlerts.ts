import {
  calendarDaysFromToday,
  relativeDayLabel,
} from "@/lib/dates/lisbonDays";
import type { RenewalContract, RenewalItem } from "@/types/renewal";

export interface RenewalAlert {
  id: string;
  type: "overdue" | "upcoming_7" | "low_pack" | "expiring" | "payment_failed";
  title: string;
  message: string;
  contractId: string;
  companyName: string;
  itemName?: string | undefined;
  daysUntil?: number | undefined;
  percentage?: number | undefined;
}

export type AlertContract = Pick<
  RenewalContract,
  | "id"
  | "status"
  | "next_renewal_date"
  | "dunning_attempts"
  | "stripe_subscription_id"
  | "currency"
> & {
  stripe_state?: RenewalContract["stripe_state"];
  alert_settings?: { stripe_cancel_at?: string | undefined } | null | undefined;
  company?: { name: string } | null | undefined;
  contact?: { name: string } | null | undefined;
};
type AlertItem = Pick<
  RenewalItem,
  | "id"
  | "contract_id"
  | "name"
  | "status"
  | "next_renewal_date"
  | "item_type"
  | "meta_json"
>;

const PRIORITY: Record<RenewalAlert["type"], number> = {
  payment_failed: 0,
  overdue: 1,
  upcoming_7: 2,
  low_pack: 3,
  expiring: 4,
};
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/** Data em que a subscrição termina no Stripe, quando há um cancelamento marcado. */
export function scheduledCancelAt(
  c: Pick<AlertContract, "stripe_state" | "alert_settings">,
): string | null {
  return (
    c.stripe_state?.cancel_at ?? c.alert_settings?.stripe_cancel_at ?? null
  );
}

/**
 * Alertas das renovações: fonte única do separador Alertas, do número "Em atraso" e do filtro
 * "Precisa de atenção", para os três dizerem o mesmo.
 * - Só contratos ativos. Pausados, cancelados e com cancelamento marcado não estão em atraso.
 * - Um alerta de datas por contrato, mesmo com vários itens.
 * - Contratos do Stripe: conta o que o Stripe diz (fatura por pagar), não a data guardada em cada item.
 */
export function buildRenewalAlerts(
  contracts: AlertContract[],
  items: AlertItem[],
  now: Date = new Date(),
): RenewalAlert[] {
  const alerts: RenewalAlert[] = [];
  const byContract = new Map<string, AlertItem[]>();
  for (const item of items) {
    if (!["active", "pending_renewal", "overdue"].includes(item.status))
      continue;
    byContract.set(item.contract_id, [
      ...(byContract.get(item.contract_id) ?? []),
      item,
    ]);
  }

  for (const c of contracts) {
    if (c.status !== "active") continue;
    const own = byContract.get(c.id) ?? [];
    const companyName = c.company?.name || c.contact?.name || "Sem nome";
    const base = { contractId: c.id, companyName };
    const open = c.stripe_state?.open_invoice;

    if (open || c.dunning_attempts > 0) {
      const attempts = open?.attempts ?? c.dunning_attempts;
      const amount = open
        ? new Intl.NumberFormat("pt-PT", {
            style: "currency",
            currency: open.currency || c.currency || "EUR",
          }).format(open.amount)
        : "";
      alerts.push({
        ...base,
        id: `payment-${c.id}`,
        type: "payment_failed",
        percentage: attempts,
        title: `${attempts ? "Pagamento falhado" : "Fatura por pagar"}: ${companyName}`,
        message: [
          amount && `${amount} por pagar no Stripe`,
          attempts &&
            plural(attempts, "tentativa falhada", "tentativas falhadas"),
        ]
          .filter(Boolean)
          .join(" · "),
      });
    } else if (!scheduledCancelAt(c)) {
      const dated = [
        { name: undefined as string | undefined, date: c.next_renewal_date },
        ...(c.stripe_subscription_id
          ? []
          : own.map((i) => ({
              name: i.name as string | undefined,
              date: i.next_renewal_date,
            }))),
      ].flatMap((d) =>
        d.date
          ? [{ name: d.name, days: calendarDaysFromToday(d.date, now) }]
          : [],
      );
      const first = dated.sort((a, b) => a.days - b.days)[0];
      if (first && first.days <= 7) {
        const overdue = first.days < 0;
        const itemName = first.name ?? own[0]?.name;
        alerts.push({
          ...base,
          id: `${overdue ? "overdue" : "upcoming"}-${c.id}`,
          type: overdue ? "overdue" : "upcoming_7",
          itemName,
          daysUntil: first.days,
          title: `${overdue ? "Em atraso" : "Renovação próxima"}: ${companyName}`,
          message: [
            relativeDayLabel(first.days),
            itemName,
            overdue && c.stripe_subscription_id && "sincronize para confirmar",
          ]
            .filter(Boolean)
            .join(" · "),
        });
      }
    }

    for (const item of own) {
      if (item.item_type !== "hours_pack" || !item.meta_json) continue;
      const meta = item.meta_json as {
        hours_included?: number;
        hours_remaining?: number;
        expiry_date?: string;
      };
      const included = Number(meta["hours_included"] || 0);
      const remaining = Number(meta["hours_remaining"] || 0);
      const pct = included > 0 ? Math.round((remaining / included) * 100) : 100;
      if (pct <= 20) {
        alerts.push({
          ...base,
          id: `lowpack-${item.id}`,
          type: "low_pack",
          itemName: item.name,
          percentage: pct,
          title: `Pack baixo: ${item.name}`,
          message: `${remaining.toFixed(1)}h de ${included}h (${pct}%)`,
        });
      }
      const expiry = meta["expiry_date"]
        ? calendarDaysFromToday(meta["expiry_date"], now)
        : null;
      if (expiry !== null && expiry >= 0 && expiry <= 15) {
        alerts.push({
          ...base,
          id: `expiring-${item.id}`,
          type: "expiring",
          itemName: item.name,
          daysUntil: expiry,
          title: `Pack a expirar: ${item.name}`,
          message:
            expiry === 0
              ? "Expira hoje"
              : `Expira em ${plural(expiry, "dia", "dias")}`,
        });
      }
    }
  }
  return alerts.sort(
    (a, b) =>
      PRIORITY[a.type] - PRIORITY[b.type] ||
      (a.daysUntil ?? 0) - (b.daysUntil ?? 0),
  );
}

/** Contratos com dinheiro em falta: data de renovação passada ou pagamento por fazer. */
export function overdueContractIds(alerts: RenewalAlert[]): Set<string> {
  return new Set(
    alerts
      .filter((a) => a.type === "overdue" || a.type === "payment_failed")
      .map((a) => a.contractId),
  );
}
