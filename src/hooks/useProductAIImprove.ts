import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";

interface AIImproveGoals {
  tone?: string | undefined;
  language?: string | undefined;
  seo?: boolean | undefined;
  max_length?: {
    short_description?: number | undefined;
    seo_snippet?: number | undefined;
  } | undefined;
}

interface AIImproveGenerate {
  short_description?: boolean | undefined;
  long_description?: boolean | undefined;
  bullets?: boolean | undefined;
  tags?: boolean | undefined;
  seo_snippet?: boolean | undefined;
}

interface AIImproveInputsOverride {
  key_features?: string[] | undefined;
  materials?: string | null | undefined;
  dimensions?: string | null | undefined;
  target_audience?: string | null | undefined;
}

interface AIImproveOptions {
  write_back?: boolean | undefined;
  create_embeddings?: boolean | undefined;
  channel?: string | undefined;
}

interface AIImproveRequest {
  productId: string;
  goals?: AIImproveGoals | undefined;
  generate?: AIImproveGenerate | undefined;
  inputsOverride?: AIImproveInputsOverride | undefined;
  options?: AIImproveOptions | undefined;
}

interface AIImproveGenerated {
  short_description?: string | undefined;
  long_description?: string | undefined;
  bullets?: string[] | undefined;
  tags?: string[] | undefined;
  seo_snippet?: string | undefined;
}

interface AIImproveResult {
  product_id: string;
  generated: AIImproveGenerated;
  updated_fields: string[];
  embeddings: { requested: boolean; status: string };
  audit: { log_id: string | null; event: string };
}

export function useProductAIImprove() {
  const { currentWorkspace } = useWorkspace();

  const improve = useMutation({
    mutationFn: async (request: AIImproveRequest): Promise<AIImproveResult> => {
      if (!currentWorkspace?.id) throw new Error("Workspace não encontrado");

      const { data, error } = await supabase.functions.invoke("product-ai-improve", {
        body: {
          product_id: request.productId,
          goals: request.goals || {},
          generate: request.generate || { short_description: true, long_description: true, tags: true },
          inputs_override: request.inputsOverride || {},
          options: request.options || { write_back: true, create_embeddings: false },
        },
        headers: {
          "X-Workspace-Id": currentWorkspace.id,
        },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error?.message || "Failed to improve product");
      return data.data;
    },
  });

  return {
    improve,
    isPending: improve.isPending,
    isError: improve.isError,
    error: improve.error,
  };
}

export type { AIImproveRequest, AIImproveResult, AIImproveGenerated };
