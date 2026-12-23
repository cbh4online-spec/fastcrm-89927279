/** Contas de uma sessão de preenchimento em massa (motor de produtos). */
export interface EnrichmentResult {
  product_id: string;
  outcome: "succeeded" | "no_data" | "deferred" | "failed";
  applied?: number | undefined;
  for_review?: number | undefined;
  reason?: string | undefined;
}

export interface EnrichmentTotals {
  processed: number;
  filled: number;
  appliedFields: number;
  forReview: number;
  noSource: number;
  failed: number;
}

export const EMPTY_TOTALS: EnrichmentTotals = { processed: 0, filled: 0, appliedFields: 0, forReview: 0, noSource: 0, failed: 0 };

/** Soma os resultados de uma chamada ao servidor; adiamentos não contam como tratados. */
export function addResults(totals: EnrichmentTotals, results: EnrichmentResult[]): EnrichmentTotals {
  const next = { ...totals };
  for (const r of results ?? []) {
    if (r.outcome === "deferred") continue;
    next.processed += 1;
    if (r.outcome === "succeeded") {
      next.appliedFields += r.applied ?? 0;
      next.forReview += r.for_review ?? 0;
      if ((r.applied ?? 0) > 0) next.filled += 1;
    } else if (r.outcome === "no_data") {
      next.noSource += 1;
    } else {
      next.failed += 1;
    }
  }
  return next;
}

export const PAUSE_REASON_LABELS: Record<string, string> = {
  ai_credits_exhausted: "Os créditos de IA esgotaram-se.",
  ai_plan_not_allowed: "O plano atual não inclui esta operação de IA.",
  firecrawl_credits_exhausted: "Os créditos de pesquisa na web esgotaram-se.",
};
