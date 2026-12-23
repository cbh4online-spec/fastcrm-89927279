import {
  RENEWAL_INTERVAL_MONTHS,
  type RenewalIntervalType,
  type RenewalItem,
} from "@/types/renewal";

/**
 * Valor dos itens por período do contrato, antes de descontos. A mesma conta da base de dados
 * (renewal_recalculate_contract_value): itens em atraso contam, "personalizado" não é convertido.
 */
export function itemsValuePerPeriod(
  items: Pick<
    RenewalItem,
    "status" | "unit_price" | "qty" | "renewal_interval"
  >[],
  contractInterval: RenewalIntervalType,
): number {
  const total = items
    .filter(
      (i) =>
        i.status === "active" ||
        i.status === "pending_renewal" ||
        i.status === "overdue",
    )
    .reduce((sum, i) => {
      const convertible =
        contractInterval !== "custom" && i.renewal_interval !== "custom";
      const factor = convertible
        ? RENEWAL_INTERVAL_MONTHS[contractInterval] /
          RENEWAL_INTERVAL_MONTHS[i.renewal_interval]
        : 1;
      return sum + Number(i.unit_price) * Number(i.qty) * factor;
    }, 0);
  return Math.round(total * 100) / 100;
}
