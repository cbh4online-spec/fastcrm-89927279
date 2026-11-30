-- Anúncios: investimento (manual, por mês e por formação/campanha) e resultados das leads.
--
-- 1. ad_spend_entries: quanto se investiu em cada formação/campanha num mês (gestores escrevem).
-- 2. ads_results(): uma linha por formação/campanha com investimento, leads, contacto, tempo de
--    resposta, temperatura do Cliente 360, oportunidades, ganhas e receita (tudo no servidor).
-- 3. ads_results_leads(): as leads de uma formação/campanha com o estado de cada uma.
-- O rótulo da lead é a origem gravada pela 0202: formação → campanha → formulário.

-- ─── 1. Investimento ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.ad_spend_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  month date NOT NULL CHECK (month = date_trunc('month', month)::date),
  label text NOT NULL CHECK (length(btrim(label)) BETWEEN 1 AND 200),
  amount numeric(12,2) NOT NULL CHECK (amount >= 0 AND amount < 10000000),
  notes text CHECK (notes IS NULL OR length(notes) <= 500),
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, month, label)
);

CREATE INDEX IF NOT EXISTS idx_ad_spend_entries_ws_month ON public.ad_spend_entries (workspace_id, month);

ALTER TABLE public.ad_spend_entries ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ad_spend_entries TO authenticated;
GRANT ALL ON public.ad_spend_entries TO service_role;

DROP POLICY IF EXISTS "ad spend read by members" ON public.ad_spend_entries;
CREATE POLICY "ad spend read by members" ON public.ad_spend_entries FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));
DROP POLICY IF EXISTS "ad spend insert by managers" ON public.ad_spend_entries;
CREATE POLICY "ad spend insert by managers" ON public.ad_spend_entries FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_workspace(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid()));
DROP POLICY IF EXISTS "ad spend update by managers" ON public.ad_spend_entries;
CREATE POLICY "ad spend update by managers" ON public.ad_spend_entries FOR UPDATE TO authenticated
  USING (public.can_manage_workspace(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid()))
  WITH CHECK (public.can_manage_workspace(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid()));
DROP POLICY IF EXISTS "ad spend delete by managers" ON public.ad_spend_entries;
CREATE POLICY "ad spend delete by managers" ON public.ad_spend_entries FOR DELETE TO authenticated
  USING (public.can_manage_workspace(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.ad_spend_entries_touch()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.label := btrim(NEW.label);
  NEW.updated_at := now();
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS ad_spend_entries_touch ON public.ad_spend_entries;
CREATE TRIGGER ad_spend_entries_touch BEFORE INSERT OR UPDATE ON public.ad_spend_entries
  FOR EACH ROW EXECUTE FUNCTION public.ad_spend_entries_touch();

-- ─── Rótulo comum a leads e investimento ─────────────────────────────────────

CREATE OR REPLACE FUNCTION public.lead_ads_label(p_course text, p_campaign text, p_form text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT COALESCE(NULLIF(btrim(p_course), ''), NULLIF(btrim(p_campaign), ''), NULLIF(btrim(p_form), ''));
$$;

CREATE INDEX IF NOT EXISTS idx_leads_ads_origin
  ON public.leads (workspace_id, created_at)
  WHERE origin_course IS NOT NULL OR origin_campaign IS NOT NULL OR origin_form IS NOT NULL;

-- ─── 2. Resultados por formação/campanha ─────────────────────────────────────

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
  ), spend AS (
    SELECT e.label, sum(e.amount) AS spend
      FROM public.ad_spend_entries e
     WHERE e.workspace_id = p_workspace_id
       AND e.month >= date_trunc('month', v_from)::date
       AND e.month <= date_trunc('month', v_to)::date
     GROUP BY e.label
  ), joined AS (
    SELECT COALESCE(b.label, s.label) AS label,
           COALESCE(s.spend, 0) AS spend,
           COALESCE(b.leads, 0) AS leads, COALESCE(b.contacted, 0) AS contacted,
           COALESCE(b.waiting_24h, 0) AS waiting_24h, COALESCE(b.unopened, 0) AS unopened,
           b.median_response_min,
           COALESCE(b.hot, 0) AS hot, COALESCE(b.warm, 0) AS warm, COALESCE(b.cold, 0) AS cold,
           COALESCE(b.negotiating, 0) AS negotiating, COALESCE(b.won, 0) AS won, COALESCE(b.lost, 0) AS lost,
           COALESCE(b.revenue, 0) AS revenue
      FROM by_label b
      FULL OUTER JOIN spend s ON lower(s.label) = lower(b.label)
  )
  SELECT jsonb_build_object(
    'from', v_from, 'to', v_to,
    'rows', COALESCE(jsonb_agg(jsonb_build_object(
      'label', j.label, 'spend', j.spend, 'leads', j.leads, 'contacted', j.contacted,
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

-- ─── 3. Leads de uma formação/campanha ───────────────────────────────────────

CREATE OR REPLACE FUNCTION public.ads_results_leads(p_workspace_id uuid, p_label text, p_from date, p_to date)
RETURNS TABLE (
  id uuid, name text, email text, phone text, status text, created_at timestamptz,
  first_contacted_at timestamptz, awaiting_open boolean, archived_at timestamptz,
  temperature text, opportunity text, revenue numeric, origin_ad text, origin_platform text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_from date := COALESCE(p_from, date_trunc('month', (now() AT TIME ZONE 'Europe/Lisbon'))::date);
  v_to date := COALESCE(p_to, (now() AT TIME ZONE 'Europe/Lisbon')::date);
BEGIN
  IF auth.uid() IS NULL OR NOT (
    p_workspace_id IN (SELECT public.get_user_workspace_ids()) OR public.is_super_admin(auth.uid())
  ) THEN RAISE EXCEPTION 'Sem acesso a este workspace' USING ERRCODE = '42501'; END IF;
  IF v_to < v_from OR v_to - v_from > 400 THEN RAISE EXCEPTION 'Período inválido'; END IF;

  RETURN QUERY
  SELECT l.id, l.name, l.email, l.phone, l.status::text, l.created_at, l.first_contacted_at, l.awaiting_open, l.archived_at,
         CASE s.state WHEN 'saudavel' THEN 'quente' WHEN 'atencao' THEN 'morna' WHEN 'risco' THEN 'fria' END,
         (SELECT CASE WHEN bool_or(o.status::text = 'won') THEN 'ganha'
                      WHEN bool_or(o.status::text NOT IN ('won', 'lost')) THEN 'em_negociacao'
                      WHEN bool_or(o.status::text = 'lost') THEN 'perdida' END
            FROM public.opportunities o WHERE o.workspace_id = p_workspace_id AND o.lead_id = l.id),
         (SELECT round(sum(CASE WHEN i.document_type = 'credit_note' THEN -1 ELSE 1 END * (COALESCE(i.total, 0) - COALESCE(i.tax_amount, 0))), 2)
            FROM public.invoices i
           WHERE i.workspace_id = p_workspace_id AND i.lead_id = l.id
             AND i.document_type IN ('invoice', 'debit_note', 'credit_note')
             AND COALESCE(i.status::text, '') NOT IN ('cancelled', 'draft')),
         l.origin_ad, l.origin_platform
    FROM public.leads l
    LEFT JOIN public.r360_scores s ON s.entity_type = 'lead' AND s.entity_id = l.id
   WHERE l.workspace_id = p_workspace_id
     AND lower(public.lead_ads_label(l.origin_course, l.origin_campaign, l.origin_form)) = lower(btrim(p_label))
     AND l.created_at >= (v_from::timestamp AT TIME ZONE 'Europe/Lisbon')
     AND l.created_at < ((v_to + 1)::timestamp AT TIME ZONE 'Europe/Lisbon')
   ORDER BY l.created_at DESC
   LIMIT 500;
END;
$$;

REVOKE ALL ON FUNCTION public.ads_results_leads(uuid, text, date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ads_results_leads(uuid, text, date, date) TO authenticated;
