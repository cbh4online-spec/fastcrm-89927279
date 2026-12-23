import { supabase } from "@/integrations/supabase/client";

const productsTable = () => supabase.from("products");

/**
 * Leituras de produtos da loja pública: sempre pela vista `public_store_products`
 * (só produtos publicados, sem custos, margens nem dados de fornecedor), nunca pela
 * tabela `products`. Fica tipada como `products` porque as colunas de uma vista vêm
 * todas marcadas como opcionais; pedir uma coluna interna falha no servidor.
 */
export function publicStoreProducts(): ReturnType<typeof productsTable> {
  return (supabase as any).from("public_store_products");
}
