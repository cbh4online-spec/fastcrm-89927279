-- Cliente 360º: preço aprovado (29/11/2026)
-- START 49 €/mês · GROW 39 €/mês · PRO incluído · 14 dias de teste.
-- pricing.by_plan_level = [nível 0 free/starter, nível 1 basic/growth, nível 2 pro/agency/scale]; 0 = incluído.
-- O checkout (module-checkout) cobra o valor do nível do plano atual; 0 instala como incluído.
UPDATE public.marketplace_modules
SET pricing_model = 'fixed_monthly',
    price_eur = 39,
    min_plan = 'free',
    pricing = jsonb_build_object(
      'type', 'fixed_monthly',
      'base_price', 39,
      'currency', 'EUR',
      'trial_days', 14,
      'by_plan_level', jsonb_build_array(49, 39, 0),
      'plan_note', '49 €/mês no START · 39 €/mês no GROW · incluído no PRO'
    ),
    updated_at = now()
WHERE slug = 'cliente-360';
