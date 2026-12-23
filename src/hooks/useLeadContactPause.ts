import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { LeadContactPauseFields } from "@/lib/leads/contactPauseDisplay";

const COLS = "id, contact_paused, contact_paused_reason, contact_paused_at, contact_pause_hard, contact_pause_lifted_at";
export type LeadPauseRow = LeadContactPauseFields & { id: string };

/** Pausa de uma lead. Falha suave: erro → null (nada é mostrado). */
export function useLeadContactPause(leadId: string | null | undefined) {
  return useQuery({
    queryKey: ["lead-contact-pause", leadId],
    enabled: Boolean(leadId),
    staleTime: 30_000,
    queryFn: async (): Promise<LeadPauseRow | null> => {
      const { data, error } = await supabase.from("leads").select(COLS).eq("id", leadId!).maybeSingle();
      if (error) return null;
      return (data as LeadPauseRow) ?? null;
    },
  });
}

/** Leads em pausa entre os ids visíveis (lotes de 100). Devolve um mapa id → campos. */
export function useLeadsContactPause(leadIds: (string | null | undefined)[]) {
  const ids = Array.from(new Set(leadIds.filter((x): x is string => Boolean(x)))).sort();
  return useQuery({
    queryKey: ["lead-contact-pause-batch", ids],
    enabled: ids.length > 0,
    staleTime: 30_000,
    // Ao pedir mais linhas, as pausas já lidas continuam visíveis.
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<Record<string, LeadPauseRow>> => {
      const out: Record<string, LeadPauseRow> = {};
      for (let i = 0; i < ids.length; i += 100) {
        const { data, error } = await supabase.from("leads").select(COLS).in("id", ids.slice(i, i + 100)).eq("contact_paused", true);
        if (error) continue;
        for (const r of (data ?? []) as LeadPauseRow[]) out[r.id] = r;
      }
      return out;
    },
  });
}
