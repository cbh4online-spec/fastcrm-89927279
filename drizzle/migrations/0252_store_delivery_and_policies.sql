-- 0252 — Entrega e informação legal configuráveis por loja.
--
-- 1) Métodos de entrega por tipo de serviço e por produtos a que se aplicam.
--
-- shipping_methods ganha:
--   service_type  'transport' (transporte até à morada, zonas + escalões de peso, como até aqui)
--                 'pickup'    (recolha pelo cliente: sem destino nem peso, preço = base_price)
--                 'assembly'  (montagem: serviço opcional escolhido no checkout, nunca uma entrega)
--   applies_to    {"availability_modes": [...], "product_types": [...], "category_ids": [...]}
--                 lista vazia/ausente = todos; o método só é oferecido quando todas as linhas o cumprem.
--   assembly_pricing  só montagem: {"by_category": {"<product_categories.id>": preço c/ IVA}}.
--                 O preço por produto fica em products.metadata.store_assembly.price.
--                 Sem preço = «Montagem sob orçamento» (nunca cobrado como 0 €).
--
-- Não altera nenhum método existente: todos ficam 'transport' e '{}' (= comportamento atual).
-- Não cria métodos, preços, prazos nem zonas. As políticas RLS da tabela mantêm-se (por workspace).
-- O código lê sem estas colunas enquanto a migração não for aplicada. Idempotente.

ALTER TABLE public.shipping_methods
  ADD COLUMN IF NOT EXISTS service_type text NOT NULL DEFAULT 'transport',
  ADD COLUMN IF NOT EXISTS applies_to jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS assembly_pricing jsonb NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shipping_methods_service_type_check') THEN
    ALTER TABLE public.shipping_methods
      ADD CONSTRAINT shipping_methods_service_type_check
      CHECK (service_type IN ('transport', 'pickup', 'assembly'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shipping_methods_applies_to_object') THEN
    ALTER TABLE public.shipping_methods
      ADD CONSTRAINT shipping_methods_applies_to_object
      CHECK (jsonb_typeof(applies_to) = 'object');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'shipping_methods_assembly_pricing_object') THEN
    ALTER TABLE public.shipping_methods
      ADD CONSTRAINT shipping_methods_assembly_pricing_object
      CHECK (jsonb_typeof(assembly_pricing) = 'object');
  END IF;
END $$;

COMMENT ON COLUMN public.shipping_methods.service_type IS
  'transport | pickup | assembly. Montagem é serviço opcional, nunca forma de entrega (0252).';
COMMENT ON COLUMN public.shipping_methods.applies_to IS
  'Regras de aplicação: availability_modes, product_types, category_ids (vazio = todos) (0252).';
COMMENT ON COLUMN public.shipping_methods.assembly_pricing IS
  'Montagem: preços por categoria {"by_category": {id: preço}}; sem preço = sob orçamento (0252).';

-- 2) Informação legal e condições da loja (devoluções, garantia comercial, condições de entrega e
--    montagem, contacto, entidade RAL), num campo próprio de store_settings (uma linha por workspace).
--    Não fica em product_page_config porque esse campo é regravado inteiro pelas definições da ficha.
--    Vazio por omissão: nenhum texto legal é criado; a loja mostra «por indicar» até a loja preencher.
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS store_policies jsonb NOT NULL DEFAULT '{}'::jsonb;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'store_settings_store_policies_object') THEN
    ALTER TABLE public.store_settings
      ADD CONSTRAINT store_settings_store_policies_object CHECK (jsonb_typeof(store_policies) = 'object');
  END IF;
END $$;

COMMENT ON COLUMN public.store_settings.store_policies IS
  'Condições e informação legal da loja (0252): returns, warranty, delivery_terms, assembly_terms, contact, ral.';

-- Leitura pública só deste campo, da loja pedida (a view public_store_settings não é alterada).
-- A escrita continua a ser feita pelas políticas de store_settings (membros do workspace, 0248).
CREATE OR REPLACE FUNCTION public.get_public_store_policies(p_workspace_id uuid)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE((SELECT s.store_policies FROM public.store_settings s WHERE s.workspace_id = p_workspace_id), '{}'::jsonb);
$$;

REVOKE ALL ON FUNCTION public.get_public_store_policies(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_store_policies(uuid) TO anon, authenticated;
