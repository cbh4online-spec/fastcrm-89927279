import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { emitKernelEvent } from "@/lib/kernelEmitter";
import { toast } from "sonner";

export interface EnrichmentField {
  value: string;
  confidence: "high" | "medium" | "low";
  source: string;
}

export interface EnrichmentResult {
  // Basic fields
  industry?: EnrichmentField | undefined;
  size?: EnrichmentField | undefined;
  phone?: EnrichmentField | undefined;
  email?: EnrichmentField | undefined;
  address?: EnrichmentField | undefined;
  description?: EnrichmentField | undefined;
  website?: EnrichmentField | undefined;
  socialLinks?: {
    linkedin?: string | undefined;
    instagram?: string | undefined;
    facebook?: string | undefined;
    twitter?: string | undefined;
    youtube?: string | undefined;
    tiktok?: string | undefined;
    pinterest?: string | undefined;
    whatsapp?: string | undefined;
  } | undefined;
  // Rich context fields for company analysis
  about_us?: EnrichmentField | undefined;
  services?: EnrichmentField | undefined;
  products?: EnrichmentField | undefined;
  clients?: EnrichmentField | undefined;
  team_info?: EnrichmentField | undefined;
  mission_values?: EnrichmentField | undefined;
  differentiators?: EnrichmentField | undefined;
  certifications?: EnrichmentField | undefined;
  target_market?: EnrichmentField | undefined;
  year_founded?: EnrichmentField | undefined;
}

export interface EnrichCompanyInput {
  website?: string | undefined;
  email?: string | undefined;
  companyName?: string | undefined;
}

export function useCompanyEnrichment() {
  return useMutation({
    mutationFn: async (input: EnrichCompanyInput): Promise<EnrichmentResult | null> => {
      const { data, error } = await supabase.functions.invoke("company-enrich", {
        body: input,
      });

      if (error) {
        console.error("[COMPANIES] Enrichment error:", error);
        throw new Error(error.message || "Erro ao enriquecer dados");
      }

      if (!data.success) {
        throw new Error(data.error || "Erro ao enriquecer dados");
      }

      return data.data;
    },
    onSuccess: (result, variables) => {
      const fieldsFound = result ? Object.keys(result) : [];
      const hasSocialLinks = !!(result?.socialLinks);
      console.log(`[COMPANIES] Company enriched: fields=${fieldsFound.join(', ')}, social=${hasSocialLinks}`);
      // Note: workspace_id not available here (no context), emitter deferred to caller
    },
    onError: (error) => {
      console.warn('[COMPANIES] ENRICH_FAILED', error.message);
      toast.error(error.message || "Não foi possível enriquecer os dados");
    },
  });
}

export function useCompanyInsights() {
  return useMutation({
    mutationFn: async (companyId: string) => {
      const { data, error } = await supabase.functions.invoke("company-insights", {
        body: { companyId },
      });

      if (error) {
        console.error("[COMPANIES] Insights error:", error);
        throw new Error(error.message || "Erro ao gerar insights");
      }

      if (!data.success) {
        throw new Error(data.error || "Erro ao gerar insights");
      }

      return data.data;
    },
    onSuccess: (_, companyId) => {
      console.log(`[COMPANIES] Insights generated: company=${companyId}`);
    },
    onError: (error) => {
      console.warn('[COMPANIES] INSIGHTS_FAILED', error.message);
    },
  });
}
