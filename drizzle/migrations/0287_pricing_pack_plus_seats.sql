-- Modelo de preços dez 2026: pack por empresa + base por utilizador.
-- Preço mensal = utilizadores × preço por utilizador + pack.
--
--            | anual (por mês) | mensal
-- Start      | 19 €/util + 39 € | 24 €/util + 49 €
-- Grow       | 19 €/util + 99 € | 24 €/util + 125 €
-- Pro        | 29 €/util + 199 €| 36 €/util + 249 €
--
-- annual_price / seat_price_annual guardam o total do ano (12 meses).
-- Os IDs de preço do Stripe são limpos para que nenhum checkout use os preços
-- antigos: até um super admin correr billing-sync-plan-to-stripe para cada plano,
-- o checkout responde "ainda não está sincronizado com Stripe".
-- Subscrições já existentes não mudam.

ALTER TABLE public.billing_plans
  ADD COLUMN IF NOT EXISTS seat_price_monthly numeric,
  ADD COLUMN IF NOT EXISTS seat_price_annual numeric,
  ADD COLUMN IF NOT EXISTS stripe_seat_price_id_monthly text,
  ADD COLUMN IF NOT EXISTS stripe_seat_price_id_annual text;

COMMENT ON COLUMN public.billing_plans.seat_price_monthly IS 'Preço por utilizador por mês, faturação mensal (EUR). NULL = plano sem preço por utilizador.';
COMMENT ON COLUMN public.billing_plans.seat_price_annual IS 'Preço por utilizador por ano, faturação anual (EUR).';

UPDATE public.billing_plans AS bp
SET name = v.name,
    monthly_price = v.monthly_price,
    annual_price = v.annual_price,
    seat_price_monthly = v.seat_monthly,
    seat_price_annual = v.seat_annual,
    trial_period_days = 14,
    stripe_price_id_monthly = NULL,
    stripe_price_id_annual = NULL,
    stripe_seat_price_id_monthly = NULL,
    stripe_seat_price_id_annual = NULL,
    stripe_synced_at = NULL,
    updated_at = now()
FROM (VALUES
  ('starter', 'Start', 49::numeric, 468::numeric, 24::numeric, 228::numeric),
  ('growth',  'Grow',  125::numeric, 1188::numeric, 24::numeric, 228::numeric),
  ('pro',     'Pro',   249::numeric, 2388::numeric, 36::numeric, 348::numeric)
) AS v(code, name, monthly_price, annual_price, seat_monthly, seat_annual)
WHERE bp.code = v.code;
