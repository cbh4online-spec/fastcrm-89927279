-- Página "Para empresas" da loja pública (pedido de orçamento B2B).
-- Configuração por loja, lida e validada só pela edge function store-business-quote
-- (service role), por isso não é exposta na view public_store_settings.
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS business_page jsonb;

COMMENT ON COLUMN public.store_settings.business_page IS
  'Página /store/:slug/empresas: { enabled, title, subtitle, audiences[], reasons[], steps[], space_types[], needs[], cta_label, success_message }. Lida pela edge function store-business-quote.';

-- Pedidos de orçamento da página «Para empresas» são pedidos de contacto (inbound):
-- recebem a linha de consentimento, a distribuição automática e o aviso de lead nova.
CREATE OR REPLACE FUNCTION public.lead_is_inbound_request(p_source text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT lower(COALESCE(p_source, '')) IN ('meta_lead_ads', 'form', 'landing', 'funnel', 'public_booking', 'lead facebook', 'pagina_empresas');
$$;
