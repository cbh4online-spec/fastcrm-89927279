// Anúncios: tipos, períodos e totais da página «Anúncios: investimento e resultados».
// Os números por linha vêm prontos do servidor (ads_results); aqui só se somam totais e se formata.

export type AdsResultRow = {
  label: string;
  /** Total = automático (Meta) + manual (outros gastos). */
  spend: number;
  spend_auto: number;
  spend_manual: number;
  /** Leads que a própria Meta conta (para comparar com as que entraram no CRM). */
  meta_leads: number;
  leads: number;
  contacted: number;
  waiting_24h: number;
  unopened: number;
  median_response_min: number | null;
  hot: number;
  warm: number;
  cold: number;
  negotiating: number;
  won: number;
  lost: number;
  revenue: number;
  cost_per_lead: number | null;
  cost_per_sale: number | null;
  roas: number | null;
};

export type AdsPeriod = "this_month" | "last_month" | "last_90" | "this_year";

export const ADS_PERIOD_LABELS: Record<AdsPeriod, string> = {
  this_month: "Este mês",
  last_month: "Mês passado",
  last_90: "Últimos 90 dias",
  this_year: "Este ano",
};

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Datas (calendário de Lisboa, dia local do browser) de cada período. */
export function adsPeriodRange(period: AdsPeriod, today = new Date()): { from: string; to: string } {
  const y = today.getFullYear();
  const m = today.getMonth();
  switch (period) {
    case "last_month":
      return { from: iso(new Date(y, m - 1, 1)), to: iso(new Date(y, m, 0)) };
    case "last_90":
      return { from: iso(new Date(y, m, today.getDate() - 89)), to: iso(today) };
    case "this_year":
      return { from: iso(new Date(y, 0, 1)), to: iso(today) };
    default:
      return { from: iso(new Date(y, m, 1)), to: iso(today) };
  }
}

/** Primeiro dia do mês (AAAA-MM-01) — a chave do investimento mensal. */
export function monthKey(date = new Date()): string {
  return iso(new Date(date.getFullYear(), date.getMonth(), 1));
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(y!, m! - 1 + delta, 1));
}

export function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(y!, m! - 1, 1).toLocaleDateString("pt-PT", { month: "long", year: "numeric" });
}

const toNumber = (value: unknown): number => (typeof value === "number" ? value : Number(value ?? 0) || 0);

/** Normaliza as linhas do RPC (números podem chegar como texto). */
export function parseAdsRows(value: unknown): AdsResultRow[] {
  const rows = (value as { rows?: unknown } | null)?.rows;
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((row): row is Record<string, unknown> => !!row && typeof row === "object" && typeof (row as { label?: unknown }).label === "string")
    .map((row) => ({
      label: row["label"] as string,
      spend: toNumber(row["spend"]),
      spend_auto: toNumber(row["spend_auto"]),
      spend_manual: toNumber(row["spend_manual"]),
      meta_leads: toNumber(row["meta_leads"]),
      leads: toNumber(row["leads"]),
      contacted: toNumber(row["contacted"]),
      waiting_24h: toNumber(row["waiting_24h"]),
      unopened: toNumber(row["unopened"]),
      median_response_min: row["median_response_min"] == null ? null : toNumber(row["median_response_min"]),
      hot: toNumber(row["hot"]),
      warm: toNumber(row["warm"]),
      cold: toNumber(row["cold"]),
      negotiating: toNumber(row["negotiating"]),
      won: toNumber(row["won"]),
      lost: toNumber(row["lost"]),
      revenue: toNumber(row["revenue"]),
      cost_per_lead: row["cost_per_lead"] == null ? null : toNumber(row["cost_per_lead"]),
      cost_per_sale: row["cost_per_sale"] == null ? null : toNumber(row["cost_per_sale"]),
      roas: row["roas"] == null ? null : toNumber(row["roas"]),
    }));
}

export type AdsTotals = {
  spend: number; leads: number; contacted: number; waiting24h: number; won: number; revenue: number;
  costPerLead: number | null; costPerSale: number | null; roas: number | null;
};

export function adsTotals(rows: AdsResultRow[]): AdsTotals {
  const sum = (key: keyof AdsResultRow) => rows.reduce((acc, row) => acc + (typeof row[key] === "number" ? (row[key] as number) : 0), 0);
  const spend = Math.round(sum("spend") * 100) / 100;
  const leads = sum("leads");
  const won = sum("won");
  const revenue = Math.round(sum("revenue") * 100) / 100;
  return {
    spend, leads, contacted: sum("contacted"), waiting24h: sum("waiting_24h"), won, revenue,
    costPerLead: spend > 0 && leads > 0 ? Math.round((spend / leads) * 100) / 100 : null,
    costPerSale: spend > 0 && won > 0 ? Math.round((spend / won) * 100) / 100 : null,
    roas: spend > 0 ? Math.round((revenue / spend) * 100) / 100 : null,
  };
}

const eur = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR", maximumFractionDigits: 2 });

export function formatEur(value: number | null | undefined): string {
  return value == null ? "—" : eur.format(value);
}

export function formatPct(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "—";
}

/** Valor escrito pelo utilizador («1.234,50», «300», «300 €») → número ou null se inválido. */
export function parseEurInput(text: string): number | null {
  const cleaned = text.replace(/[€\s]/g, "");
  if (!cleaned) return null;
  const normalized = cleaned.includes(",") ? cleaned.replace(/\./g, "").replace(",", ".") : cleaned;
  const value = Number(normalized);
  return Number.isFinite(value) && value >= 0 && value < 10_000_000 ? Math.round(value * 100) / 100 : null;
}
