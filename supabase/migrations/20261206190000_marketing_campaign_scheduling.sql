-- Agendamento de campanhas de email (Email Marketing).
--
-- Uma campanha com status = 'scheduled' e scheduled_at no passado é enviada pelo servidor:
-- o pg_cron chama marketing-send-campaign de minuto a minuto, a função reclama as campanhas
-- devidas (marketing_campaigns_claim_due) e envia cada uma. O browser só grava a data.

-- ─── 1. Índice para a procura do agendador ───────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_marketing_campaigns_scheduled_due
  ON public.marketing_campaigns (scheduled_at)
  WHERE status = 'scheduled';

-- ─── 2. Reclamar campanhas devidas ───────────────────────────────────────────
-- Passa a 'sending' na mesma transação. FOR UPDATE SKIP LOCKED: duas execuções em simultâneo
-- nunca ficam com a mesma campanha. Uma campanha que fique em 'sending' NÃO é reclamada de novo:
-- um email de campanha nunca pode sair duas vezes; a recuperação é manual.
CREATE OR REPLACE FUNCTION public.marketing_campaigns_claim_due(p_limit integer DEFAULT 5)
RETURNS SETOF public.marketing_campaigns
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH due AS (
    SELECT c.id
      FROM public.marketing_campaigns c
     WHERE c.status = 'scheduled'
       AND c.scheduled_at IS NOT NULL
       AND c.scheduled_at <= now()
     ORDER BY c.scheduled_at, c.created_at
     LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 5), 20))
       FOR UPDATE SKIP LOCKED
  )
  UPDATE public.marketing_campaigns c
     SET status = 'sending',
         started_at = now(),
         updated_at = now()
    FROM due
   WHERE c.id = due.id
  RETURNING c.*;
$$;

REVOKE ALL ON FUNCTION public.marketing_campaigns_claim_due(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.marketing_campaigns_claim_due(integer) TO service_role;

-- ─── 3. Segredo do agendador interno ─────────────────────────────────────────
INSERT INTO public._cron_config (key, value)
VALUES ('marketing_schedule_cron_secret', gen_random_uuid()::text)
ON CONFLICT (key) DO NOTHING;

-- ─── 4. Tarefa de minuto a minuto ────────────────────────────────────────────
SELECT cron.unschedule('marketing-campaigns-scheduled-minute')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'marketing-campaigns-scheduled-minute');

SELECT cron.schedule(
  'marketing-campaigns-scheduled-minute',
  '* * * * *',
  $$
  SELECT net.http_post(
    url := 'https://eumnfkccyvlyoyjchiwe.supabase.co/functions/v1/marketing-send-campaign',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (SELECT value FROM public._cron_config WHERE key = 'marketing_schedule_cron_secret')
    ),
    body := jsonb_build_object('action', 'run_scheduled')
  );
  $$
);
