-- Aviso claro de lead nova + origem da lead (formação, campanha, anúncio, formulário).
--
-- 1. Colunas de origem e «vista» na lead; nomes da campanha/conjunto/anúncio/formulário na meta_leads.
-- 2. lead_course_label(): formação a partir do nome da campanha («ENSI | Iniciação Jan 2027 | Leads | …»
--    → «Iniciação Jan 2027»); sem campanha, a partir do nome do formulário.
-- 3. apply_lead_origin(): chamada pelas funções Meta (service_role) depois de gravar a lead.
-- 4. Aviso no sino para leads de pedido de contacto que não vêm da Meta (as da Meta já avisam,
--    agora com a formação e o anúncio).
-- 5. mark_lead_seen(): a etiqueta «Nova» sai quando alguém abre a lead.
-- 6. Alerta de lead parada: 15 minutos sem contacto → aviso ao responsável (ou a toda a equipa).
-- 7. Leads já existentes: formulário e formação a partir dos dados guardados.

-- ─── 1. Colunas ──────────────────────────────────────────────────────────────

ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS origin_course text;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS origin_campaign text;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS origin_adset text;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS origin_ad text;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS origin_form text;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS origin_platform text;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS seen_at timestamptz;
-- false por omissão: as leads existentes não passam a «Novas» (sem reescrever a tabela).
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS awaiting_open boolean NOT NULL DEFAULT false;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS stale_alerted_at timestamptz;

ALTER TABLE public.meta_leads ADD COLUMN IF NOT EXISTS campaign_name text;
ALTER TABLE public.meta_leads ADD COLUMN IF NOT EXISTS adset_name text;
ALTER TABLE public.meta_leads ADD COLUMN IF NOT EXISTS ad_name text;
ALTER TABLE public.meta_leads ADD COLUMN IF NOT EXISTS form_name text;

CREATE INDEX IF NOT EXISTS idx_leads_awaiting_open
  ON public.leads (workspace_id, created_at DESC)
  WHERE awaiting_open;

-- Pedidos de contacto entram como «Nova» (por abrir).
CREATE OR REPLACE FUNCTION public.lead_is_arrival_source(p_source text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT public.lead_is_inbound_request(p_source)
      OR lower(COALESCE(p_source, '')) IN ('landing page', 'ebook', 'website', 'site', 'store_checkout');
$$;

CREATE OR REPLACE FUNCTION public.leads_mark_awaiting_open()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF public.lead_is_arrival_source(NEW.source) THEN
    NEW.awaiting_open := true;
    NEW.seen_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS leads_mark_awaiting_open ON public.leads;
CREATE TRIGGER leads_mark_awaiting_open
  BEFORE INSERT ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.leads_mark_awaiting_open();

-- ─── 2. Formação a partir do nome da campanha ou do formulário ───────────────

CREATE OR REPLACE FUNCTION public.lead_course_label(p_campaign text, p_form text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE
  v_name text;
  v_parts text[];
BEGIN
  FOREACH v_name IN ARRAY ARRAY[p_campaign, p_form] LOOP
    v_name := NULLIF(btrim(COALESCE(v_name, '')), '');
    CONTINUE WHEN v_name IS NULL;
    v_parts := ARRAY(SELECT btrim(p) FROM unnest(string_to_array(v_name, '|')) p WHERE btrim(p) <> '');
    -- «Marca | Formação | …» → segundo bloco; sem separadores → o nome inteiro
    IF cardinality(v_parts) >= 2 THEN
      RETURN left(v_parts[2], 120);
    END IF;
    RETURN left(v_name, 120);
  END LOOP;
  RETURN NULL;
END;
$$;

-- ─── 3. Gravar a origem (funções Meta, service_role) ─────────────────────────

CREATE OR REPLACE FUNCTION public.apply_lead_origin(
  p_lead_id uuid,
  p_meta_lead_id uuid,
  p_campaign text,
  p_adset text,
  p_ad text,
  p_form text,
  p_platform text,
  p_mark_new boolean DEFAULT true
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_campaign text := NULLIF(left(btrim(COALESCE(p_campaign, '')), 300), '');
  v_adset text := NULLIF(left(btrim(COALESCE(p_adset, '')), 300), '');
  v_ad text := NULLIF(left(btrim(COALESCE(p_ad, '')), 300), '');
  v_form text := NULLIF(left(btrim(COALESCE(p_form, '')), 300), '');
  v_platform text := CASE lower(btrim(COALESCE(p_platform, '')))
    WHEN 'fb' THEN 'Facebook' WHEN 'facebook' THEN 'Facebook'
    WHEN 'ig' THEN 'Instagram' WHEN 'instagram' THEN 'Instagram'
    WHEN 'msg' THEN 'Messenger' WHEN 'messenger' THEN 'Messenger'
    WHEN 'wa' THEN 'WhatsApp' WHEN 'an' THEN 'Audience Network'
    ELSE NULL END;
  v_course text;
BEGIN
  v_course := public.lead_course_label(v_campaign, v_form);

  IF p_meta_lead_id IS NOT NULL THEN
    UPDATE public.meta_leads
       SET campaign_name = COALESCE(v_campaign, campaign_name),
           adset_name = COALESCE(v_adset, adset_name),
           ad_name = COALESCE(v_ad, ad_name),
           form_name = COALESCE(v_form, form_name),
           platform = CASE WHEN lower(v_platform) IN ('facebook', 'instagram') THEN lower(v_platform) ELSE platform END
     WHERE id = p_meta_lead_id;
  END IF;

  IF p_lead_id IS NOT NULL THEN
    -- Uma lead que já existia e volta a pedir contacto fica com a origem mais recente.
    UPDATE public.leads
       SET origin_course = COALESCE(v_course, origin_course),
           origin_campaign = COALESCE(v_campaign, origin_campaign),
           origin_adset = COALESCE(v_adset, origin_adset),
           origin_ad = COALESCE(v_ad, origin_ad),
           origin_form = COALESCE(v_form, origin_form),
           origin_platform = COALESCE(v_platform, origin_platform),
           awaiting_open = COALESCE(p_mark_new, true),  -- importações de leads antigas: não ficam «Novas»
           seen_at = CASE WHEN p_mark_new THEN NULL ELSE seen_at END,
           tags = CASE
             WHEN v_course IS NULL OR v_course = ANY(COALESCE(tags, '{}')) THEN tags
             ELSE array_append(COALESCE(tags, '{}'), v_course) END
     WHERE id = p_lead_id;
  END IF;

  RETURN jsonb_build_object('course', v_course, 'campaign', v_campaign, 'ad', v_ad, 'form', v_form, 'platform', v_platform);
END;
$$;

REVOKE ALL ON FUNCTION public.apply_lead_origin(uuid, uuid, text, text, text, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_lead_origin(uuid, uuid, text, text, text, text, text, boolean) TO service_role;

-- ─── 4. Aviso no sino para leads que não vêm da Meta ─────────────────────────

CREATE OR REPLACE FUNCTION public.leads_arrival_notify()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_label text;
BEGIN
  -- A Meta avisa nas próprias funções (com formação e anúncio); aqui ficam as restantes.
  IF lower(COALESCE(NEW.source, '')) IN ('meta_lead_ads', 'lead facebook') THEN RETURN NEW; END IF;
  IF NOT public.lead_is_arrival_source(NEW.source) THEN RETURN NEW; END IF;

  BEGIN
    v_label := CASE lower(NEW.source)
      WHEN 'form' THEN 'formulário do site'
      WHEN 'landing' THEN 'landing page'
      WHEN 'landing page' THEN 'landing page'
      WHEN 'funnel' THEN 'funil'
      WHEN 'public_booking' THEN 'agendamento online'
      WHEN 'ebook' THEN 'ebook'
      WHEN 'store_checkout' THEN 'loja online'
      ELSE NEW.source END;
    INSERT INTO public.admin_notifications (workspace_id, type, title, message, metadata)
    VALUES (NEW.workspace_id, 'lead',
      'Nova lead: ' || COALESCE(NULLIF(btrim(NEW.name), ''), NEW.email, NEW.phone, 'sem nome'),
      'Pediu contacto através de ' || v_label
        || COALESCE(' · ' || NULLIF(btrim(COALESCE(NEW.origin_course, '')), ''), '') || '.',
      jsonb_build_object('lead_id', NEW.id, 'source', NEW.source, 'course', NEW.origin_course));
  EXCEPTION WHEN OTHERS THEN NULL; -- a lead entra sempre
  END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS leads_arrival_notify ON public.leads;
CREATE TRIGGER leads_arrival_notify
  AFTER INSERT ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.leads_arrival_notify();

-- ─── 5. Lead aberta → deixa de ser «Nova» ────────────────────────────────────

CREATE OR REPLACE FUNCTION public.mark_lead_seen(p_lead_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_workspace uuid;
BEGIN
  SELECT workspace_id INTO v_workspace FROM public.leads WHERE id = p_lead_id AND awaiting_open;
  IF v_workspace IS NULL OR NOT public.is_workspace_member(auth.uid(), v_workspace) THEN RETURN; END IF;
  UPDATE public.leads SET awaiting_open = false, seen_at = now() WHERE id = p_lead_id AND awaiting_open;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_lead_seen(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_lead_seen(uuid) TO authenticated;

-- Contador do menu: leads de pedido de contacto ainda por abrir (últimos 30 dias).
CREATE OR REPLACE FUNCTION public.unseen_inbound_leads_count(p_workspace_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE WHEN NOT public.is_workspace_member(auth.uid(), p_workspace_id) THEN 0 ELSE (
    SELECT count(*)::int FROM public.leads l
     WHERE l.workspace_id = p_workspace_id
       AND l.awaiting_open
       AND l.archived_at IS NULL
       AND l.created_at > now() - interval '30 days'
  ) END;
$$;

REVOKE ALL ON FUNCTION public.unseen_inbound_leads_count(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.unseen_inbound_leads_count(uuid) TO authenticated;

-- ─── 6. Alerta de lead parada (15 minutos sem contacto) ──────────────────────

CREATE OR REPLACE FUNCTION public.notify_stale_inbound_leads()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r record;
  v_count integer := 0;
BEGIN
  FOR r IN
    SELECT l.id, l.workspace_id, l.assigned_to, l.name, l.email, l.phone, l.origin_course
      FROM public.leads l
     WHERE l.created_at BETWEEN now() - interval '24 hours' AND now() - interval '15 minutes'
       AND l.first_contacted_at IS NULL
       AND l.stale_alerted_at IS NULL
       AND l.archived_at IS NULL
       AND COALESCE(l.status::text, 'new') = 'new'
       AND public.lead_is_arrival_source(l.source)
     ORDER BY l.created_at
     LIMIT 500
     FOR UPDATE SKIP LOCKED
  LOOP
    BEGIN
      INSERT INTO public.admin_notifications (workspace_id, user_id, type, title, message, metadata)
      VALUES (r.workspace_id, r.assigned_to, 'lead_stale',
        'Lead à espera há mais de 15 minutos: ' || COALESCE(NULLIF(btrim(r.name), ''), r.email, r.phone, 'sem nome'),
        'Ainda ninguém contactou esta lead' || COALESCE(' (' || r.origin_course || ')', '') || '. Quanto mais cedo, maior a probabilidade de fechar.',
        jsonb_build_object('lead_id', r.id, 'link', '/dashboard/leads/' || r.id));
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
    UPDATE public.leads SET stale_alerted_at = now() WHERE id = r.id;
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.notify_stale_inbound_leads() FROM PUBLIC, anon, authenticated;

-- Leads das últimas 24 h que já existiam antes desta migração não disparam o alerta.
UPDATE public.leads SET stale_alerted_at = now()
 WHERE stale_alerted_at IS NULL AND created_at > now() - interval '24 hours';

SELECT cron.schedule('notify-stale-inbound-leads', '*/5 * * * *', $$SELECT public.notify_stale_inbound_leads()$$);

-- ─── 7. Leads já existentes: formulário e formação ──────────────────────────

-- Formulários genéricos (nome guardado em meta_lead_forms)
UPDATE public.meta_leads ml
   SET form_name = f.form_name
  FROM public.meta_lead_forms f
 WHERE f.form_id = ml.form_id AND ml.form_name IS NULL AND f.form_name IS NOT NULL;

-- Formulário ENSI com fluxo próprio
UPDATE public.meta_leads
   SET form_name = 'ENSI | Iniciação Porto e Lisboa | Janeiro 2027 | Nov 2026'
 WHERE form_id = '29967420322844561' AND form_name IS NULL;

UPDATE public.leads l
   SET origin_form = ml.form_name,
       origin_course = public.lead_course_label(NULL, ml.form_name),
       origin_platform = CASE lower(COALESCE(ml.platform, ''))
         WHEN 'facebook' THEN 'Facebook' WHEN 'fb' THEN 'Facebook'
         WHEN 'instagram' THEN 'Instagram' WHEN 'ig' THEN 'Instagram' ELSE l.origin_platform END
  FROM public.meta_leads ml
 WHERE ml.lead_id = l.id AND ml.form_name IS NOT NULL AND l.origin_form IS NULL;
