-- Investimento automático da Meta: contas de anúncios por organização e gasto diário por campanha.
--
-- 1. meta_ad_accounts: conta de anúncios ligada a UMA organização; o token só existe no servidor
--    (sem acesso do browser; o estado sai pela função meta-ads-sync).
-- 2. ad_spend_daily: gasto, leads, impressões e cliques por campanha e dia (gravado por meta-ads-sync).
--    O rótulo (formação) segue a mesma regra das leads: 2.º bloco do nome da campanha.
-- 3. ads_results passa a somar o investimento automático (dias do período) ao manual (outros gastos).
-- 4. Agendamento: sincronização de hora a hora (últimos 7 dias, idempotente).

-- ─── 0. Regra da formação mais robusta ──────────────────────────────────────
-- «Marca | Formação | …» → o primeiro bloco depois da marca que seja um nome (≥4 caracteres com
-- letras, não «Leads»/país). Ex.: «myMIA | PT | A Leads Free | …» → «A Leads Free»;
-- «Iniciação - Formulário 01 | 13/08» → «Iniciação - Formulário 01».
CREATE OR REPLACE FUNCTION public.lead_course_label(p_campaign text, p_form text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  v_name text;
  v_parts text[];
  v_part text;
  i integer;
BEGIN
  FOREACH v_name IN ARRAY ARRAY[p_campaign, p_form] LOOP
    v_name := NULLIF(btrim(COALESCE(v_name, '')), '');
    CONTINUE WHEN v_name IS NULL;
    v_parts := ARRAY(SELECT btrim(p) FROM unnest(string_to_array(v_name, '|')) p WHERE btrim(p) <> '');
    IF cardinality(v_parts) >= 3 THEN
      FOR i IN 2..cardinality(v_parts) LOOP
        v_part := v_parts[i];
        IF length(v_part) >= 4 AND v_part ~ '[[:alpha:]]{3}'
           AND lower(v_part) NOT IN ('leads', 'portugal', 'espanha', 'brasil', 'formulário', 'formulario', 'registo', 'whatsapp') THEN
          RETURN left(v_part, 120);
        END IF;
      END LOOP;
      RETURN left(v_parts[2], 120);
    ELSIF cardinality(v_parts) = 2 THEN
      IF length(v_parts[1]) >= 4 AND v_parts[1] ~ '[[:alpha:]]{3}' THEN RETURN left(v_parts[1], 120); END IF;
      RETURN left(v_parts[2], 120);
    END IF;
    RETURN left(v_name, 120);
  END LOOP;
  RETURN NULL;
END;
$$;

-- Leads com origem já gravada: recalcula a formação com a regra nova.
UPDATE public.leads
   SET origin_course = public.lead_course_label(origin_campaign, origin_form)
 WHERE (origin_campaign IS NOT NULL OR origin_form IS NOT NULL)
   AND origin_course IS DISTINCT FROM public.lead_course_label(origin_campaign, origin_form);

-- ─── 1. Contas de anúncios ───────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.meta_ad_accounts (
  ad_account_id text PRIMARY KEY CHECK (ad_account_id ~ '^[0-9]{1,64}$'),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name text,
  currency text,
  access_token text,
  token_expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  last_synced_at timestamptz,
  last_error text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_meta_ad_accounts_ws ON public.meta_ad_accounts (workspace_id) WHERE is_active;

ALTER TABLE public.meta_ad_accounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.meta_ad_accounts FROM anon, authenticated;
GRANT ALL ON public.meta_ad_accounts TO service_role;
-- Sem políticas para authenticated: o token nunca chega ao browser.

-- ─── 2. Gasto diário por campanha ────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.ad_spend_daily (
  ad_account_id text NOT NULL,
  campaign_id text NOT NULL CHECK (campaign_id ~ '^[0-9]{1,64}$'),
  day date NOT NULL,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  campaign_name text,
  label text,
  spend numeric(12,2) NOT NULL DEFAULT 0,
  leads integer NOT NULL DEFAULT 0,
  impressions bigint NOT NULL DEFAULT 0,
  clicks bigint NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (ad_account_id, campaign_id, day)
);

CREATE INDEX IF NOT EXISTS idx_ad_spend_daily_ws_day ON public.ad_spend_daily (workspace_id, day);

ALTER TABLE public.ad_spend_daily ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.ad_spend_daily TO authenticated;
GRANT ALL ON public.ad_spend_daily TO service_role;

DROP POLICY IF EXISTS "ad spend daily read by members" ON public.ad_spend_daily;
CREATE POLICY "ad spend daily read by members" ON public.ad_spend_daily FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));

CREATE OR REPLACE FUNCTION public.ad_spend_daily_label()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.label := COALESCE(public.lead_course_label(NEW.campaign_name, NULL), 'Campanha ' || NEW.campaign_id);
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS ad_spend_daily_label ON public.ad_spend_daily;
CREATE TRIGGER ad_spend_daily_label BEFORE INSERT OR UPDATE OF campaign_name ON public.ad_spend_daily
  FOR EACH ROW EXECUTE FUNCTION public.ad_spend_daily_label();

-- Estado das contas para a página (sem token).
CREATE OR REPLACE FUNCTION public.meta_ad_accounts_status(p_workspace_id uuid)
RETURNS TABLE (ad_account_id text, name text, currency text, last_synced_at timestamptz, last_error text, token_expires_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.ad_account_id, a.name, a.currency, a.last_synced_at, a.last_error, a.token_expires_at
    FROM public.meta_ad_accounts a
   WHERE a.workspace_id = p_workspace_id AND a.is_active
     AND (p_workspace_id IN (SELECT public.get_user_workspace_ids()) OR public.is_super_admin(auth.uid()))
   ORDER BY a.created_at;
$$;

REVOKE ALL ON FUNCTION public.meta_ad_accounts_status(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.meta_ad_accounts_status(uuid) TO authenticated;

-- ─── 3. Resultados: investimento automático + manual ─────────────────────────

CREATE OR REPLACE FUNCTION public.ads_results(p_workspace_id uuid, p_from date, p_to date)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_from date := COALESCE(p_from, date_trunc('month', (now() AT TIME ZONE 'Europe/Lisbon'))::date);
  v_to date := COALESCE(p_to, (now() AT TIME ZONE 'Europe/Lisbon')::date);
  v_res jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT (
    p_workspace_id IN (SELECT public.get_user_workspace_ids()) OR public.is_super_admin(auth.uid())
  ) THEN RAISE EXCEPTION 'Sem acesso a este workspace' USING ERRCODE = '42501'; END IF;
  IF v_to < v_from OR v_to - v_from > 400 THEN RAISE EXCEPTION 'Período inválido'; END IF;

  WITH ld AS (
    SELECT l.id, l.status, l.archived_at, l.created_at, l.first_contacted_at, l.awaiting_open,
           public.lead_ads_label(l.origin_course, l.origin_campaign, l.origin_form) AS label
      FROM public.leads l
     WHERE l.workspace_id = p_workspace_id
       AND (l.origin_course IS NOT NULL OR l.origin_campaign IS NOT NULL OR l.origin_form IS NOT NULL)
       AND l.created_at >= (v_from::timestamp AT TIME ZONE 'Europe/Lisbon')
       AND l.created_at < ((v_to + 1)::timestamp AT TIME ZONE 'Europe/Lisbon')
  ), temp AS (
    SELECT s.entity_id, s.state FROM public.r360_scores s
     WHERE s.entity_type = 'lead' AND s.workspace_id = p_workspace_id AND s.entity_id IN (SELECT id FROM ld)
  ), op AS (
    SELECT o.lead_id,
           bool_or(o.status::text = 'won') AS won,
           bool_or(o.status::text NOT IN ('won', 'lost')) AS open
      FROM public.opportunities o
     WHERE o.workspace_id = p_workspace_id AND o.lead_id IN (SELECT id FROM ld)
     GROUP BY o.lead_id
  ), inv AS (
    SELECT i.lead_id,
           sum(CASE WHEN i.document_type = 'credit_note' THEN -1 ELSE 1 END * (COALESCE(i.total, 0) - COALESCE(i.tax_amount, 0))) AS net
      FROM public.invoices i
     WHERE i.workspace_id = p_workspace_id AND i.lead_id IN (SELECT id FROM ld)
       AND i.document_type IN ('invoice', 'debit_note', 'credit_note')
       AND COALESCE(i.status::text, '') NOT IN ('cancelled', 'draft')
     GROUP BY i.lead_id
  ), by_label AS (
    SELECT ld.label,
           count(*) AS leads,
           count(*) FILTER (WHERE ld.first_contacted_at IS NOT NULL) AS contacted,
           count(*) FILTER (WHERE ld.first_contacted_at IS NULL AND ld.archived_at IS NULL
                             AND ld.created_at < now() - interval '24 hours') AS waiting_24h,
           count(*) FILTER (WHERE ld.awaiting_open) AS unopened,
           round((percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM (ld.first_contacted_at - ld.created_at)) / 60.0)
                 FILTER (WHERE ld.first_contacted_at IS NOT NULL))::numeric, 0) AS median_response_min,
           count(*) FILTER (WHERE t.state = 'saudavel') AS hot,
           count(*) FILTER (WHERE t.state = 'atencao') AS warm,
           count(*) FILTER (WHERE t.state = 'risco') AS cold,
           count(*) FILTER (WHERE op.open) AS negotiating,
           count(*) FILTER (WHERE op.won) AS won,
           count(*) FILTER (WHERE ld.status::text = 'lost' OR (ld.archived_at IS NOT NULL AND NOT COALESCE(op.won, false))) AS lost,
           COALESCE(round(sum(inv.net), 2), 0) AS revenue
      FROM ld
      LEFT JOIN temp t ON t.entity_id = ld.id
      LEFT JOIN op ON op.lead_id = ld.id
      LEFT JOIN inv ON inv.lead_id = ld.id
     GROUP BY ld.label
  ), manual AS (
    SELECT lower(e.label) AS key, min(e.label) AS label, sum(e.amount) AS spend
      FROM public.ad_spend_entries e
     WHERE e.workspace_id = p_workspace_id
       AND e.month >= date_trunc('month', v_from)::date
       AND e.month <= date_trunc('month', v_to)::date
     GROUP BY lower(e.label)
  ), auto AS (
    SELECT lower(d.label) AS key, min(d.label) AS label, sum(d.spend) AS spend, sum(d.leads) AS meta_leads
      FROM public.ad_spend_daily d
     WHERE d.workspace_id = p_workspace_id AND d.day BETWEEN v_from AND v_to AND d.label IS NOT NULL
     GROUP BY lower(d.label)
  ), keys AS (
    SELECT lower(label) AS key, label FROM by_label
    UNION SELECT key, label FROM manual
    UNION SELECT key, label FROM auto
  ), joined AS (
    SELECT DISTINCT ON (k.key)
           COALESCE(b.label, a.label, m.label) AS label,
           COALESCE(a.spend, 0) AS spend_auto,
           COALESCE(m.spend, 0) AS spend_manual,
           COALESCE(a.spend, 0) + COALESCE(m.spend, 0) AS spend,
           COALESCE(a.meta_leads, 0) AS meta_leads,
           COALESCE(b.leads, 0) AS leads, COALESCE(b.contacted, 0) AS contacted,
           COALESCE(b.waiting_24h, 0) AS waiting_24h, COALESCE(b.unopened, 0) AS unopened,
           b.median_response_min,
           COALESCE(b.hot, 0) AS hot, COALESCE(b.warm, 0) AS warm, COALESCE(b.cold, 0) AS cold,
           COALESCE(b.negotiating, 0) AS negotiating, COALESCE(b.won, 0) AS won, COALESCE(b.lost, 0) AS lost,
           COALESCE(b.revenue, 0) AS revenue
      FROM keys k
      LEFT JOIN by_label b ON lower(b.label) = k.key
      LEFT JOIN manual m ON m.key = k.key
      LEFT JOIN auto a ON a.key = k.key
     ORDER BY k.key
  )
  SELECT jsonb_build_object(
    'from', v_from, 'to', v_to,
    'rows', COALESCE(jsonb_agg(jsonb_build_object(
      'label', j.label, 'spend', j.spend, 'spend_auto', j.spend_auto, 'spend_manual', j.spend_manual, 'meta_leads', j.meta_leads,
      'leads', j.leads, 'contacted', j.contacted,
      'waiting_24h', j.waiting_24h, 'unopened', j.unopened, 'median_response_min', j.median_response_min,
      'hot', j.hot, 'warm', j.warm, 'cold', j.cold,
      'negotiating', j.negotiating, 'won', j.won, 'lost', j.lost, 'revenue', j.revenue,
      'cost_per_lead', CASE WHEN j.leads > 0 AND j.spend > 0 THEN round(j.spend / j.leads, 2) END,
      'cost_per_sale', CASE WHEN j.won > 0 AND j.spend > 0 THEN round(j.spend / j.won, 2) END,
      'roas', CASE WHEN j.spend > 0 THEN round(j.revenue / j.spend, 2) END
    ) ORDER BY j.spend DESC, j.leads DESC), '[]'::jsonb)
  ) INTO v_res
  FROM joined j;

  RETURN v_res;
END;
$$;

REVOKE ALL ON FUNCTION public.ads_results(uuid, date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ads_results(uuid, date, date) TO authenticated;

-- ─── 4. Agendamento ──────────────────────────────────────────────────────────

INSERT INTO public._cron_config (key, value)
VALUES ('meta_ads_sync_cron_secret', gen_random_uuid()::text)
ON CONFLICT (key) DO NOTHING;

SELECT cron.unschedule('meta-ads-sync')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'meta-ads-sync');

SELECT cron.schedule(
  'meta-ads-sync',
  '23 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://eumnfkccyvlyoyjchiwe.supabase.co/functions/v1/meta-ads-sync',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (SELECT value FROM public._cron_config WHERE key = 'meta_ads_sync_cron_secret')
    ),
    body := jsonb_build_object('action', 'sync', 'days', 7)
  );
  $$
);
