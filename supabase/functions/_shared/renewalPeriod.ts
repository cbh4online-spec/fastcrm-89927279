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

const taxOf = (netCents: number, rate: number) => Math.round((netCents * rate) / 100);

/**
 * Linhas de fatura para preços que já incluem IVA. O total da fatura é recalculado na base de dados
 * (líquido + IVA - desconto), por isso o líquido é escolhido para dar exatamente a soma dos preços.
 * Nos poucos valores sem líquido exato, sobra 1 cêntimo, que sai como desconto de arredondamento.
 */
export function linesWithVatIncluded(items: { qty?: unknown; unit_price?: unknown }[], rate = 23) {
  const lines = items.map((i) => {
    const quantity = Number(i.qty) || 1;
    const gross = Math.round(quantity * (Number(i.unit_price) || 0) * 100);
    return { quantity, gross, net: Math.round(gross / (1 + rate / 100)) };
  });
  const gross = lines.reduce((s, l) => s + l.gross, 0);
  let net = Math.floor(gross / (1 + rate / 100)) - 1;
  while (net + taxOf(net, rate) < gross) net++;
  // O acerto dos cêntimos fica na linha de maior valor
  const biggest = lines.reduce<(typeof lines)[number] | undefined>((a, b) => (a && a.gross >= b.gross ? a : b), undefined);
  if (biggest) biggest.net += net - lines.reduce((s, l) => s + l.net, 0);
  const tax = taxOf(net, rate);
  return {
    lines: lines.map((l) => ({
      quantity: l.quantity,
      unit_price: Math.round(l.net / l.quantity) / 100,
      tax_rate: rate,
      total: l.net / 100,
    })),
    subtotal: net / 100,
    tax: tax / 100,
    discount: (net + tax - gross) / 100,
    total: gross / 100,
  };
}
