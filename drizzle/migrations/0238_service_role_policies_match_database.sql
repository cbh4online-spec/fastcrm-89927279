-- Políticas «Service role ...»: limitar ao papel service_role, como já estão na base de produção.
--
-- Porquê:
--   As migrações supabase/migrations/20260323200935, 20260328125528, 20260330182822,
--   20260330184143 e 20260507170857 criaram estas políticas com USING (true) / WITH CHECK (true)
--   e sem «TO service_role». Sem TO, uma política aplica-se ao papel public (anon e
--   authenticated), e como as políticas permissivas somam-se, a regra por workspace ao lado
--   deixaria de proteger estas tabelas.
--   Na base de produção (verificado em 8 dez 2026, só leitura) as 12 políticas já estão
--   como FOR ALL TO service_role USING (true) WITH CHECK (true). Essa correção foi feita fora
--   das migrações do repositório, por isso uma base nova criada a partir do repositório
--   (ramo, remix, ambiente de teste) nasceria com elas abertas.
--
-- O que faz:
--   Recria as 12 políticas exatamente como estão em produção. É idempotente: em produção o
--   resultado é igual ao estado atual; numa base criada a partir do repositório fecha o acesso
--   de anon e authenticated. As políticas de leitura por workspace («Members can view ...»)
--   não são tocadas. Nenhum dado é lido nem alterado.

DROP POLICY IF EXISTS "Service role full access to document jobs" ON public.document_processing_jobs;
CREATE POLICY "Service role full access to document jobs" ON public.document_processing_jobs
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role manages forecast models" ON public.forecast_models;
CREATE POLICY "Service role manages forecast models" ON public.forecast_models
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role manages forecast runs" ON public.forecast_runs;
CREATE POLICY "Service role manages forecast runs" ON public.forecast_runs
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role manages forecast settings" ON public.forecast_settings;
CREATE POLICY "Service role manages forecast settings" ON public.forecast_settings
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role manages scenarios" ON public.simulation_scenarios;
CREATE POLICY "Service role manages scenarios" ON public.simulation_scenarios
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role inserts hypotheses" ON public.strategic_hypotheses;
CREATE POLICY "Service role inserts hypotheses" ON public.strategic_hypotheses
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role updates hypotheses" ON public.strategic_hypotheses;
CREATE POLICY "Service role updates hypotheses" ON public.strategic_hypotheses
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role inserts strategic snapshots" ON public.strategic_state_snapshots;
CREATE POLICY "Service role inserts strategic snapshots" ON public.strategic_state_snapshots
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role updates strategic snapshots" ON public.strategic_state_snapshots;
CREATE POLICY "Service role updates strategic snapshots" ON public.strategic_state_snapshots
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role inserts recommendations" ON public.strategic_recommendations;
CREATE POLICY "Service role inserts recommendations" ON public.strategic_recommendations
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role can insert payment events" ON public.renewal_payment_events;
CREATE POLICY "Service role can insert payment events" ON public.renewal_payment_events
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role can insert routing audit" ON public.ghl_routing_audit;
CREATE POLICY "Service role can insert routing audit" ON public.ghl_routing_audit
  FOR ALL TO service_role USING (true) WITH CHECK (true);
