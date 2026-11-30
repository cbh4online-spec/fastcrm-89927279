import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { LeadOriginFields } from "@/lib/leads/arrival";

export type LeadArrivalInfo = LeadOriginFields & { id: string; awaiting_open: boolean };

const COLUMNS = "id, awaiting_open, origin_course, origin_campaign, origin_adset, origin_ad, origin_form, origin_platform";

// Lidas à parte (e sem falhar): se as colunas ainda não existirem, a ficha e a lista funcionam na mesma.
async function fetchArrival(ids: string[]): Promise<LeadArrivalInfo[]> {
  if (!ids.length) return [];
  const { data, error } = await supabase.from("leads").select(COLUMNS as "*").in("id", ids);
  if (error || !Array.isArray(data)) return [];
  return data as unknown as LeadArrivalInfo[];
}

/** Origem (formação, campanha, anúncio, formulário) e estado «Nova» de uma lead. */
export function useLeadArrival(leadId: string | undefined) {
  return useQuery({
    queryKey: ["lead-arrival", leadId],
    enabled: Boolean(leadId),
    staleTime: 30_000,
    queryFn: async () => (await fetchArrival(leadId ? [leadId] : []))[0] ?? null,
  });
}

/** O mesmo para as leads visíveis numa página da lista (um só pedido). */
export function useLeadsArrival(leadIds: string[]) {
  const key = [...leadIds].sort().join(",");
  return useQuery({
    queryKey: ["leads-arrival", key],
    enabled: leadIds.length > 0,
    staleTime: 30_000,
    queryFn: async () => {
      const rows = await fetchArrival(leadIds.slice(0, 200));
      return new Map(rows.map((row) => [row.id, row]));
    },
  });
}
