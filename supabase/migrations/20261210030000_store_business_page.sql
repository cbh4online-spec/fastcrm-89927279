-- Página "Para empresas" da loja pública (pedido de orçamento B2B).
-- Configuração por loja, lida e validada só pela edge function store-business-quote
-- (service role), por isso não é exposta na view public_store_settings.
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS business_page jsonb;

COMMENT ON COLUMN public.store_settings.business_page IS
  'Página /store/:slug/empresas: { enabled, title, subtitle, audiences[], reasons[], steps[], space_types[], needs[], cta_label, success_message }. Lida pela edge function store-business-quote.';
