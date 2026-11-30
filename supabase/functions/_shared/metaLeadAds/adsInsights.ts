// Leitura do investimento por campanha (Marketing API) e conversão para linhas diárias.
// Puro e testável: sem Supabase; a função meta-ads-sync trata da gravação.

export type InsightRow = {
  campaign_id?: unknown;
  campaign_name?: unknown;
  date_start?: unknown;
  spend?: unknown;
  impressions?: unknown;
  inline_link_clicks?: unknown;
  actions?: unknown;
};

export type DailySpend = {
  day: string;
  campaignId: string;
  campaignName: string | null;
  spend: number;
  leads: number;
  impressions: number;
  clicks: number;
};

const LEAD_ACTIONS = new Set(["lead", "onsite_conversion.lead_grouped", "leadgen_grouped", "offsite_conversion.fb_pixel_lead"]);

const num = (value: unknown): number => {
  const parsed = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(parsed) ? parsed : 0;
};

/** Leads de uma linha de insights: usa a maior das ações de lead (a Meta repete o mesmo lead em várias). */
export function leadsFromActions(actions: unknown): number {
  if (!Array.isArray(actions)) return 0;
  let best = 0;
  for (const action of actions) {
    const type = (action as { action_type?: unknown })?.action_type;
    if (typeof type === "string" && LEAD_ACTIONS.has(type)) best = Math.max(best, Math.round(num((action as { value?: unknown }).value)));
  }
  return best;
}

export function parseInsightRows(rows: unknown): DailySpend[] {
  if (!Array.isArray(rows)) return [];
  const out: DailySpend[] = [];
  for (const raw of rows as InsightRow[]) {
    const campaignId = typeof raw?.campaign_id === "string" && /^\d{1,64}$/.test(raw.campaign_id) ? raw.campaign_id : null;
    const day = typeof raw?.date_start === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date_start) ? raw.date_start : null;
    if (!campaignId || !day) continue;
    const name = typeof raw.campaign_name === "string" ? raw.campaign_name.replace(/\u0000/g, "").trim().slice(0, 300) || null : null;
    out.push({
      day,
      campaignId,
      campaignName: name,
      spend: Math.round(num(raw.spend) * 100) / 100,
      leads: leadsFromActions(raw.actions),
      impressions: Math.round(num(raw.impressions)),
      clicks: Math.round(num(raw.inline_link_clicks)),
    });
  }
  return out;
}

/** Normaliza «act_123» ou «123» para os dígitos; null se inválido. */
export function adAccountDigits(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const digits = value.startsWith("act_") ? value.slice(4) : value;
  return /^\d{1,64}$/.test(digits) ? digits : null;
}

/** Datas (AAAA-MM-DD) dos últimos `days` dias, até hoje, no fuso de Lisboa. */
export function lisbonRange(days: number, now = new Date()): { since: string; until: string } {
  const fmt = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  const until = fmt(now);
  const since = fmt(new Date(now.getTime() - (days - 1) * 86_400_000));
  return { since, until };
}
