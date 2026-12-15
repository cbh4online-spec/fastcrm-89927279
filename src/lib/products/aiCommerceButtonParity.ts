/**
 * Alterações com o mesmo resultado que o botão «Preencher com IA (AI Commerce)»
 * seguido de Guardar. As regras vivem em
 * supabase/functions/_shared/ai-commerce/buttonParity.ts, partilhadas com o
 * processamento em massa no servidor (ai-commerce-bulk-worker).
 */
export {
  buildButtonParityUpdate,
  type ButtonParitySuggestion,
  type CategoryRef,
} from "../../../supabase/functions/_shared/ai-commerce/buttonParity.ts";
