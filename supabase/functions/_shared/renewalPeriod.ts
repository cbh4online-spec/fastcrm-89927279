// Datas e itens de uma renovação confirmada à mão. Funções puras, testadas com o vitest.
export const INTERVAL_MONTHS: Record<string, number> = { monthly: 1, quarterly: 3, semi_annual: 6, yearly: 12 };

/** Soma meses sem saltar de mês: 31 de janeiro + 1 mês = 28 de fevereiro. */
export function addMonths(ymd: string, months: number): string {
  const [y, m, d] = ymd.split("-").map(Number) as [number, number, number];
  const lastDay = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay))).toISOString().split("T")[0]!;
}

/** Próxima renovação do contrato. `null` quando a periodicidade é personalizada e não foi indicada uma data. */
export function nextPeriodDate(interval: string, current: string, chosen?: string | null): string | null {
  if (chosen) return chosen > current ? chosen : null;
  const months = INTERVAL_MONTHS[interval];
  return months ? addMonths(current, months) : null;
}

export interface PeriodItem {
  id: string;
  renewal_interval: string;
  next_renewal_date: string | null;
}

/**
 * Itens a faturar na renovação de `dueDate` e a data seguinte de cada um. Um item anual num contrato mensal
 * só entra no mês em que vence, e avança um ano.
 */
export function itemsDue<T extends PeriodItem>(items: T[], contractInterval: string, dueDate: string, contractNext: string): { item: T; next: string }[] {
  return items.flatMap((item) => {
    if (item.renewal_interval === contractInterval) return [{ item, next: contractNext }];
    if (!item.next_renewal_date || item.next_renewal_date > dueDate) return [];
    const months = INTERVAL_MONTHS[item.renewal_interval];
    if (!months) return [{ item, next: contractNext }];
    let n = 1;
    while (addMonths(item.next_renewal_date, months * n) <= dueDate) n++;
    return [{ item, next: addMonths(item.next_renewal_date, months * n) }];
  });
}
