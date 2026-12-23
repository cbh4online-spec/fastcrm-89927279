/**
 * Enriquecimento em massa com o motor AI Commerce.
 *
 * Processa produtos em série (com pausa entre pedidos para respeitar os limites
 * de cadência da IA), guarda o conteúdo estruturado em `products` e na camada
 * `product_ai_commerce`, e recalcula o estado de prontidão.
 *
 * Aplica o resultado da IA exatamente como o botão «Preencher com IA (AI Commerce)»
 * da edição de um produto: o título comercial passa a ser o nome, a descrição
 * curta e o conteúdo estruturado são os da IA, e a categoria só é aceite quando
 * corresponde a uma única categoria existente (nunca cria categorias novas).
 * Marca, fabricante, modelo, garantia e especificações só entram em campos vazios.
 *
 * Antes, quando falta o nome real ou as especificações, faz a pesquisa pelo código
 * para a IA partir de dados reais do artigo (essa pesquisa não grava categoria).
 *
 * Nunca escreve preços, stock ou GTIN; o MPN só recebe o SKU quando está vazio.
 */
import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { getPublicBaseUrl } from "@/utils/getPublicDomain";
import type { AICommerceSuggestion } from "@/components/products/AICommerceAssistantPanel";
import { buildEditParityPatch, needsCodeSearch, type CodeSearchResult, type ProductSnapshot } from "@/lib/products/editParityPatch";
import { buildButtonParityUpdate, type CategoryRef } from "@/lib/products/aiCommerceButtonParity";

export interface BulkEnrichTarget {
  id: string;
  name: string;
  sku?: string | null | undefined;
}

export type BulkEnrichItemStatus = "pending" | "running" | "done" | "skipped" | "error";

export interface BulkEnrichItem extends BulkEnrichTarget {
  status: BulkEnrichItemStatus;
  message?: string | undefined;
  fieldsFilled?: number | undefined;
}

export interface BulkEnrichOptions {
  /** true = reescreve campos já preenchidos; false = só preenche vazios. */
  overwrite: boolean;
  /** Ativa a camada AI Commerce nos produtos processados. */
  enableAICommerce: boolean;
  /** Mapa id → data da última validação AI Commerce. */
  alreadyEnriched?: Record<string, string> | undefined;
  /** true = reprocessa também os já enriquecidos. */
  forceReenrich?: boolean | undefined;
}

const DELAY_MS = 300;
/** Produtos tratados em simultâneo. */
const CONCURRENCY = 5;

const ERROR_MESSAGES: Record<string, string> = {
  rate_limited: "Limite de pedidos atingido",
  no_credits: "Sem créditos de IA",
  ai_not_configured: "IA não configurada",
  invalid_product: "Dados insuficientes",
  not_found: "Produto não encontrado",
  unauthorized: "Sem permissão",
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function useBulkAICommerceEnrich() {
  const qc = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const cancelRef = useRef(false);

  const [items, setItems] = useState<BulkEnrichItem[]>([]);
  const [running, setRunning] = useState(false);

  const patchItem = useCallback((id: string, patch: Partial<BulkEnrichItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }, []);

  const cancel = useCallback(() => {
    cancelRef.current = true;
  }, []);

  const reset = useCallback(() => {
    cancelRef.current = false;
    setItems([]);
    setRunning(false);
  }, []);

  const start = useCallback(
    async (targets: BulkEnrichTarget[], options: BulkEnrichOptions) => {
      if (!currentWorkspace?.id || targets.length === 0 || running) return;

      cancelRef.current = false;
      setRunning(true);
      setItems(targets.map((t) => ({ ...t, status: "pending" as BulkEnrichItemStatus })));

      const baseUrl = getPublicBaseUrl();

      // Categorias existentes: como no botão, a sugestão só é aceite se corresponder a uma delas.
      const { data: categoryRows } = await supabase
        .from("product_categories")
        .select("id, name")
        .eq("workspace_id", currentWorkspace.id);
      const categories = (categoryRows ?? []) as CategoryRef[];

      // Vários produtos em paralelo: cada um demora dezenas de segundos (pesquisa + IA),
      // por isso tratar um de cada vez tornava os lotes grandes impraticáveis.
      const processTarget = async (target: BulkEnrichTarget) => {

        // Proteção: não voltar a gastar IA em produtos já enriquecidos, salvo reescrita forçada.
        const doneAt = options.alreadyEnriched?.[target.id];
        if (doneAt && !options.forceReenrich) {
          patchItem(target.id, {
            status: "skipped",
            message: `Já efetuado em ${new Date(doneAt).toLocaleDateString("pt-PT")}`,
          });
          return;
        }

        patchItem(target.id, { status: "running" });

        try {
          // 1.º passo, igual ao da edição: «Pesquisar ficha e fotos na internet pelo código».
          // Fica gravado antes do «Preencher com IA», que assim parte de dados reais do artigo.
          let codeFields = 0;
          const { data: before } = await supabase
            .from("products")
            .select("name, sku, short_description, category, specifications")
            .eq("id", target.id)
            .maybeSingle();
          const snapshot = (before ?? null) as unknown as ProductSnapshot | null;
          if (snapshot && needsCodeSearch(snapshot)) {
            try {
              const { data: found } = await supabase.functions.invoke("ai-product-assistant", {
                body: { mode: "sku-search", sku: String(snapshot.sku).trim(), workspaceId: currentWorkspace.id },
              });
              const result = (found as { success?: boolean | undefined; data?: CodeSearchResult | undefined } | null);
              if (result?.success && result.data) {
                const codePatch = buildEditParityPatch(snapshot, result.data, null);
                // A categoria vem do «Preencher com IA», só de entre as existentes.
                delete codePatch["category"];
                if (Object.keys(codePatch).length > 0) {
                  const { error: codeError } = await supabase.from("products").update(codePatch as never).eq("id", target.id);
                  if (!codeError) codeFields = Object.keys(codePatch).length;
                }
              }
            } catch (_e) {
              // A pesquisa pelo código é opcional: sem resultado, segue para o preenchimento.
            }
          }

          const { data, error: fnError } = await supabase.functions.invoke("ai-commerce-autofill", {
            body: { productId: target.id, baseUrl },
          });

          const code = (data as { error?: string | undefined } | null)?.error;
          const suggestion = (data as { suggestion?: AICommerceSuggestion | undefined } | null)?.suggestion;

          if (fnError || code || !suggestion) {
            patchItem(target.id, {
              status: "error",
              message: (code && ERROR_MESSAGES[code]) || fnError?.message || "Falha ao gerar conteúdo",
            });
            return;
          }

          // Estado atual do produto — necessário para respeitar campos manuais.
          const { data: current, error: readError } = await supabase
            .from("products")
            .select(
              "id, workspace_id, name, sku, category, short_description, commercial_description, target_audience, problem_solved, seo_title, seo_description, main_benefits, features, use_cases, schema_type, brand, manufacturer, model, warranty_months, warranty_type, specifications, mpn",
            )
            .eq("id", target.id)
            .maybeSingle();

          if (readError || !current) {
            patchItem(target.id, { status: "error", message: "Produto indisponível" });
            return;
          }

          const row = current as unknown as Record<string, unknown>;

          // Mesmo resultado que o botão «Preencher com IA (AI Commerce)» seguido de Guardar.
          const update = buildButtonParityUpdate(row as ProductSnapshot, suggestion, categories);

          if (Object.keys(update).length > 0) {
            const { error: updateError } = await supabase
              .from("products")
              .update(update as never)
              .eq("id", target.id);
            if (updateError) {
              patchItem(target.id, { status: "error", message: updateError.message });
              return;
            }
          }

          const { error: aiError } = await supabase.from("product_ai_commerce").upsert(
            {
              workspace_id: (row["workspace_id"] as string) ?? currentWorkspace.id,
              product_id: target.id,
              ...(options.enableAICommerce ? { ai_commerce_enabled: true } : {}),
              ai_title: suggestion.ai_title || null,
              ai_category: suggestion.ai_category || null,
              ai_short_description: suggestion.ai_short_description || null,
              ai_long_description: suggestion.ai_long_description || null,
              ai_target_audience: suggestion.ai_target_audience || null,
              ai_problem_solved: suggestion.ai_problem_solved || null,
              ai_use_cases: suggestion.ai_use_cases,
              ai_key_features: suggestion.ai_key_features,
              ai_keywords: suggestion.ai_keywords,
              ai_recommendation_context: suggestion.ai_recommendation_context || null,
              ai_exclusions: suggestion.ai_exclusions || null,
              ai_faq: suggestion.ai_faq,
              ai_last_validation: new Date().toISOString(),
            } as never,
            { onConflict: "product_id" },
          );

          if (aiError) {
            patchItem(target.id, { status: "error", message: aiError.message });
            return;
          }

          patchItem(target.id, { status: "done", fieldsFilled: Object.keys(update).length + codeFields });
        } catch (e) {
          patchItem(target.id, {
            status: "error",
            message: e instanceof Error ? e.message : "Erro inesperado",
          });
        }

      };

      let cursor = 0;
      const worker = async () => {
        while (!cancelRef.current) {
          const index = cursor;
          cursor += 1;
          if (index >= targets.length) return;
          await processTarget(targets[index]!);
          await sleep(DELAY_MS);
        }
      };
      await Promise.all(Array.from({ length: Math.min(CONCURRENCY, targets.length) }, () => worker()));

      if (cancelRef.current) {
        setItems((prev) =>
          prev.map((it) => (it.status === "pending" ? { ...it, status: "skipped", message: "Cancelado" } : it)),
        );
      }

      setRunning(false);
      qc.invalidateQueries({ queryKey: ["ai-commerce-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["store-admin-products"] });
    },
    [currentWorkspace?.id, patchItem, qc, running],
  );

  const total = items.length;
  const processed = items.filter((i) => i.status !== "pending" && i.status !== "running").length;
  const succeeded = items.filter((i) => i.status === "done").length;
  const failed = items.filter((i) => i.status === "error").length;

  return {
    items,
    running,
    total,
    processed,
    succeeded,
    failed,
    progress: total === 0 ? 0 : Math.round((processed / total) * 100),
    start,
    cancel,
    reset,
  };
}
