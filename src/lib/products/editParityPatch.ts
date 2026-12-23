/**
 * «Completar fichas» com o mesmo resultado da edição de um produto.
 * As regras vivem em supabase/functions/_shared/ai-commerce/buttonParity.ts,
 * partilhadas com o processamento em massa no servidor.
 */
export {
  buildEditParityPatch,
  nameIsSku,
  needsCodeSearch,
  type CodeSearchResult,
  type ProductSnapshot,
  type TechnicalSuggestion,
} from "../../../supabase/functions/_shared/ai-commerce/buttonParity.ts";
