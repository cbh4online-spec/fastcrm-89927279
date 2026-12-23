import { useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface ProductSuggestion {
  categories: string[];
  priceRange: { min: number; max: number };
  suggestedPrice: number;
  description: string;
  productType?: string | undefined;
  billingType?: string | undefined;
  matchedCategoryName?: string | undefined;
}

interface ProductSpecifications {
  brand?: string | undefined;
  resolution?: string | undefined;
  sensor?: string | undefined;
  lens?: string | undefined;
  nightVision?: string | undefined;
  audio?: string | undefined;
  connectivity?: string | undefined;
  storage?: string | undefined;
  protection?: string | undefined;
  wdr?: string | undefined;
  compression?: string | undefined;
  temperature?: string | undefined;
  compatibility?: string | undefined;
  power?: string | undefined;
  [key: string]: string | undefined;
}

interface SKUSearchResult {
  found: boolean;
  // Technical version
  technicalName?: string | undefined;
  technicalDescription?: string | undefined;
  // Commercial version (Amazon-style)
  commercialName?: string | undefined;
  commercialDescription?: string | undefined;
  // Legacy fields for backward compatibility
  name?: string | undefined;
  description?: string | undefined;
  // Price info
  priceRange?: { min: number; max: number } | undefined;
  suggestedPrice?: number | undefined;
  // Other info
  category?: string | undefined;
  imageUrl?: string | undefined;
  images?: string[] | undefined;
  source?: string | undefined;
  sources?: string[] | undefined;
  specifications?: ProductSpecifications | undefined;
}

interface DescriptionResult {
  shortDescription: string;
  fullDescription: string;
}

interface PriceAnalysisResult {
  priceRange: { min: number; max: number };
  suggestedPrice: number;
  pricingStrategy: "economy" | "standard" | "premium";
  rationale: string;
}

export function useProductAIAssistant() {
  const suggestFromName = useMutation({
    mutationFn: async ({
      productName,
      category,
      productType,
      existingCategories,
    }: {
      productName: string;
      category?: string | undefined;
      productType?: string | undefined;
      existingCategories?: string[] | undefined;
    }): Promise<ProductSuggestion> => {
      const { data, error } = await supabase.functions.invoke("ai-product-assistant", {
        body: {
          mode: "suggest",
          productName,
          category,
          productType,
          existingCategories,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || "Failed to get suggestions");
      return data.data;
    },
  });

  const searchBySKU = useMutation({
    mutationFn: async (sku: string): Promise<SKUSearchResult> => {
      const { data, error } = await supabase.functions.invoke("ai-product-assistant", {
        body: {
          mode: "sku-search",
          sku,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || "Failed to search SKU");
      return data.data;
    },
  });

  const generateDescription = useMutation({
    mutationFn: async ({
      productName,
      category,
      productType,
    }: {
      productName: string;
      category?: string | undefined;
      productType?: string | undefined;
    }): Promise<DescriptionResult> => {
      const { data, error } = await supabase.functions.invoke("ai-product-assistant", {
        body: {
          mode: "generate-description",
          productName,
          category,
          productType,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || "Failed to generate description");
      return data.data;
    },
  });

  const analyzePrice = useMutation({
    mutationFn: async ({
      productName,
      category,
      productType,
    }: {
      productName: string;
      category?: string | undefined;
      productType?: string | undefined;
    }): Promise<PriceAnalysisResult> => {
      const { data, error } = await supabase.functions.invoke("ai-product-assistant", {
        body: {
          mode: "price-analysis",
          productName,
          category,
          productType,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || "Failed to analyze price");
      return data.data;
    },
  });

  const generateProductImage = useMutation({
    mutationFn: async ({
      productName,
      category,
      description,
    }: {
      productName: string;
      category?: string | undefined;
      description?: string | undefined;
    }): Promise<{ imageBase64: string }> => {
      const { data, error } = await supabase.functions.invoke("ai-product-assistant", {
        body: {
          mode: "generate-product-image",
          productName,
          category,
          description,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || "Failed to generate image");
      return data.data;
    },
  });

  const suggestRelations = useMutation({
    mutationFn: async ({
      productId,
      workspaceId,
    }: {
      productId: string;
      workspaceId: string;
    }): Promise<{ added: number; relations: Array<{ targetId: string; targetName: string; type: string; reason: string; label: string }> }> => {
      const { data, error } = await supabase.functions.invoke("ai-product-assistant", {
        body: {
          mode: "suggest-relations",
          productId,
          workspaceId,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || "Failed to suggest relations");
      return data.data;
    },
  });

  const analyzeImage = useMutation({
    mutationFn: async (imageBase64: string): Promise<SKUSearchResult> => {
      const { data, error } = await supabase.functions.invoke("ai-product-assistant", {
        body: {
          mode: "image-to-product",
          imageBase64,
        },
      });

      if (error) throw error;
      if (!data.success) throw new Error(data.error || "Failed to analyze image");
      return data.data;
    },
  });

  return {
    suggestFromName,
    searchBySKU,
    generateDescription,
    analyzePrice,
    generateProductImage,
    suggestRelations,
    analyzeImage,
    isLoading:
      suggestFromName.isPending ||
      searchBySKU.isPending ||
      generateDescription.isPending ||
      analyzePrice.isPending ||
      generateProductImage.isPending ||
      suggestRelations.isPending ||
      analyzeImage.isPending,
  };
}
