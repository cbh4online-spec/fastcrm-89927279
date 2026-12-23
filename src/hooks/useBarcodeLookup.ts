import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface BarcodeLookupResult {
  found: boolean;
  product_id?: string | undefined;
  name?: string | undefined;
  sku?: string | undefined;
  barcode?: string | undefined;
  images?: string[] | undefined;
  stock_on_hand?: number | undefined;
  base_price?: number | undefined;
  status?: string | undefined;
  category?: string | undefined;
}

export interface ExternalLookupResult {
  found: boolean;
  name?: string | undefined;
  brand?: string | undefined;
  image_url?: string | undefined;
  category?: string | undefined;
}

export function useBarcodeLookup(workspaceId?: string) {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<BarcodeLookupResult | null>(null);

  const lookup = useCallback(
    async (barcode: string): Promise<BarcodeLookupResult> => {
      if (!workspaceId || !barcode) {
        return { found: false };
      }
      setIsLoading(true);
      try {
        const { data, error } = await supabase.functions.invoke(
          "barcode-lookup",
          { body: { workspace_id: workspaceId, barcode: barcode.trim() } }
        );
        if (error) throw error;
        const r = data as BarcodeLookupResult;
        setResult(r);
        return r;
      } catch (err) {
        console.warn('[PRODUCTS] BARCODE_LOOKUP_FAILED', (err as Error).message);
        const fallback: BarcodeLookupResult = { found: false };
        setResult(fallback);
        return fallback;
      } finally {
        setIsLoading(false);
      }
    },
    [workspaceId]
  );

  const externalLookup = useCallback(
    async (barcode: string): Promise<ExternalLookupResult> => {
      try {
        const { data, error } = await supabase.functions.invoke(
          "barcode-external-lookup",
          { body: { barcode: barcode.trim() } }
        );
        if (error) throw error;
        return data as ExternalLookupResult;
      } catch (err) {
        console.warn('[PRODUCTS] BARCODE_EXTERNAL_FAILED', (err as Error).message);
        return { found: false };
      }
    },
    []
  );

  const reset = useCallback(() => {
    setResult(null);
    setIsLoading(false);
  }, []);

  return { lookup, externalLookup, isLoading, result, reset };
}
