import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface PublicBusinessPage {
  title: string;
  subtitle: string;
  audiences: { title: string; text: string }[];
  reasons: string[];
  steps: string[];
  space_types: string[];
  needs: string[];
  cta_label: string;
  success_message: string;
}

export interface StoreBusinessPageResult {
  enabled: boolean;
  store_name?: string | null | undefined;
  page?: PublicBusinessPage | undefined;
}

/** Configuração pública da página «Para empresas» (validada na edge function). Falha em silêncio. */
export function useStoreBusinessPage(storeSlug?: string) {
  return useQuery({
    queryKey: ["store-business-page", storeSlug],
    enabled: !!storeSlug,
    staleTime: 10 * 60 * 1000,
    retry: false,
    queryFn: async (): Promise<StoreBusinessPageResult> => {
      const { data, error } = await supabase.functions.invoke("store-business-quote", {
        body: { action: "config", store: storeSlug },
      });
      if (error || !data) return { enabled: false };
      return data as StoreBusinessPageResult;
    },
  });
}
