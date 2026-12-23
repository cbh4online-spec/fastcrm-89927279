/**
 * Vendas de um produto calculadas a partir das linhas de fatura.
 *
 * Regras alinhadas com o resto da faturação (ixDashboardMetrics / useWorkspaceFinancials):
 * - só documentos emitidos: sent, partially_paid, paid, overdue (sem rascunhos nem anulados);
 * - só faturas (FT) e faturas-recibo (FR): proformas, notas de crédito e de débito ficam de fora;
 * - o período conta pela data de emissão (issue_date), no calendário de Lisboa;
 * - valores sem IVA (net_total da linha, ou quantidade × preço unitário − desconto).
 */
import { countsAsBilledRevenue } from "@/hooks/useWorkspaceFinancials";

export const PRODUCT_SALE_INVOICE_STATUSES = ["sent", "partially_paid", "paid", "overdue"] as const;

export type ProductSalesPeriod = "30d" | "90d" | "1y";

export interface ProductSaleLine {
  invoice_id: string;
  quantity: number | null;
  unit_price: number | null;
  discount_percent?: number | null | undefined;
  net_total?: number | null | undefined;
  invoice: {
    status: string | null;
    document_type?: string | null | undefined;
    issue_date: string | null;
  } | null;
}

export interface ProductSalesBucket {
  /** Nº de faturas distintas com o produto. */
  sales: number;
  /** Unidades vendidas. */
  units: number;
  /** Receita sem IVA. */
  revenue: number;
  /** Receita ÷ nº de faturas (0 quando não há vendas). */
  avgTicket: number;
}

export interface ProductInvoiceSales {
  periods: Record<ProductSalesPeriod, ProductSalesBucket>;
  total: ProductSalesBucket;
  lastSaleDate: string | null;
}

const PERIOD_DAYS: Record<ProductSalesPeriod, number> = { "30d": 30, "90d": 90, "1y": 365 };

/** "YYYY-MM-DD" de hoje no calendário de Lisboa. */
export function lisbonToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Lisbon",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Data (YYYY-MM-DD) que fica `days` dias antes de `today` (inclusive no período). */
export function periodStart(today: string, days: number): string {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - (days - 1));
  return d.toISOString().slice(0, 10);
}

export function isProductSaleLine(line: ProductSaleLine): boolean {
  const inv = line.invoice;
  if (!inv || !inv.issue_date || !inv.status) return false;
  if (!(PRODUCT_SALE_INVOICE_STATUSES as readonly string[]).includes(inv.status)) return false;
  return countsAsBilledRevenue(inv.document_type);
}

export function lineNetValue(line: ProductSaleLine): number {
  const net = Number(line.net_total ?? 0);
  if (net > 0) return net;
  const qty = Number(line.quantity ?? 1) || 1;
  const unit = Number(line.unit_price ?? 0);
  const disc = Number(line.discount_percent ?? 0);
  return qty * unit * (1 - disc / 100);
}

function bucket(lines: ProductSaleLine[]): ProductSalesBucket {
  const invoices = new Set<string>();
  let units = 0;
  let revenue = 0;
  for (const l of lines) {
    invoices.add(l.invoice_id);
    units += Number(l.quantity ?? 1) || 1;
    revenue += lineNetValue(l);
  }
  revenue = Math.round(revenue * 100) / 100;
  const sales = invoices.size;
  return { sales, units, revenue, avgTicket: sales ? Math.round((revenue / sales) * 100) / 100 : 0 };
}

export function computeProductInvoiceSales(
  lines: ProductSaleLine[],
  now: Date = new Date(),
): ProductInvoiceSales {
  const valid = lines.filter(isProductSaleLine);
  const today = lisbonToday(now);
  const inPeriod = (days: number) => {
    const start = periodStart(today, days);
    return valid.filter((l) => {
      const d = l.invoice!.issue_date!.slice(0, 10);
      return d >= start && d <= today;
    });
  };
  const lastSaleDate = valid.reduce<string | null>((max, l) => {
    const d = l.invoice!.issue_date!.slice(0, 10);
    return !max || d > max ? d : max;
  }, null);
  return {
    periods: {
      "30d": bucket(inPeriod(PERIOD_DAYS["30d"])),
      "90d": bucket(inPeriod(PERIOD_DAYS["90d"])),
      "1y": bucket(inPeriod(PERIOD_DAYS["1y"])),
    },
    total: bucket(valid),
    lastSaleDate,
  };
}
