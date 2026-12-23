-- =====================================================================
-- Motor de produtos: fontes de confiança, origem por campo, fila de
-- enriquecimento, propostas e completude da ficha.
-- Aditivo: não altera colunas nem políticas de tabelas existentes.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Funções utilitárias (puras)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.product_enrichment_url_host(_url text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT regexp_replace(
           lower(substring(btrim(_url) from '^[hH][tT][tT][pP][sS]?://(?:[^/@?#]*@)?([^/:?#]+)')),
           '^www\.', '')
$$;

CREATE OR REPLACE FUNCTION public.product_enrichment_is_empty(_v jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
  SELECT _v IS NULL OR CASE jsonb_typeof(_v)
    WHEN 'null'   THEN true
    WHEN 'string' THEN btrim(_v #>> '{}') = ''
    WHEN 'array'  THEN jsonb_array_length(_v) = 0
    WHEN 'object' THEN _v = '{}'::jsonb
    WHEN 'number' THEN (_v #>> '{}')::numeric = 0
    ELSE false END
$$;

-- Lista branca dos campos que o motor pode propor. NULL = campo não permitido.
-- Nunca inclui nome, SKU, preços, stock, impostos nem estado.
-- Manter alinhada com product_enrichment_product_values / _ai_values e
-- com o UPDATE de _product_enrichment_apply.
CREATE OR REPLACE FUNCTION public.product_enrichment_value_kind(_scope text, _key text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE _scope
    WHEN 'product' THEN CASE
      WHEN _key IN ('short_description','commercial_description','brand','manufacturer','model','mpn',
                    'gtin','barcode','line','origin_country','seo_title','seo_description',
                    'search_keywords','target_audience','problem_solved','volume_unit','demo_video_url') THEN 'text'
      WHEN _key IN ('weight','weight_net','weight_gross','length_cm','width_cm','height_cm',
                    'volume_value','warranty_months') THEN 'number'
      WHEN _key IN ('features','main_benefits','use_cases') THEN 'text_array'
    END
    WHEN 'ai_commerce' THEN CASE
      WHEN _key IN ('ai_title','ai_short_description','ai_long_description','ai_category',
                    'ai_target_audience','ai_problem_solved','ai_recommendation_context','ai_exclusions') THEN 'text'
      WHEN _key IN ('ai_use_cases','ai_key_features','ai_keywords') THEN 'text_array'
      WHEN _key = 'ai_faq' THEN 'json_array'
    END
    WHEN 'spec'     THEN CASE WHEN _key = lower(btrim(_key)) AND length(_key) BETWEEN 1 AND 120 THEN 'text' END
    WHEN 'image'    THEN CASE WHEN _key ~ '^[0-9a-f]{32}$' THEN 'asset' END
    WHEN 'document' THEN CASE WHEN _key ~ '^[0-9a-f]{32}$' THEN 'asset' END
  END
$$;

CREATE OR REPLACE FUNCTION public.product_enrichment_value_ok(_scope text, _key text, _value jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
  SELECT coalesce(CASE public.product_enrichment_value_kind(_scope, _key)
    WHEN 'text'       THEN jsonb_typeof(_value) = 'string' AND btrim(_value #>> '{}') <> ''
    WHEN 'number'     THEN jsonb_typeof(_value) = 'number' AND (_value #>> '{}')::numeric > 0
    WHEN 'text_array' THEN jsonb_typeof(_value) = 'array' AND jsonb_array_length(_value) > 0
                           AND NOT jsonb_path_exists(_value, '$[*] ? (@.type() != "string")')
    WHEN 'json_array' THEN jsonb_typeof(_value) = 'array' AND jsonb_array_length(_value) > 0
    WHEN 'asset'      THEN jsonb_typeof(_value) = 'object' AND coalesce(_value->>'url','') ~* '^https?://'
                           AND md5(_value->>'url') = _key
    ELSE false END, false)
$$;

CREATE OR REPLACE FUNCTION public.product_enrichment_product_values(p public.products)
RETURNS jsonb LANGUAGE sql STABLE AS $$
  SELECT jsonb_build_object(
    'short_description', p.short_description, 'commercial_description', p.commercial_description,
    'brand', p.brand, 'manufacturer', p.manufacturer, 'model', p.model, 'mpn', p.mpn,
    'gtin', p.gtin, 'barcode', p.barcode, 'line', p.line, 'origin_country', p.origin_country,
    'seo_title', p.seo_title, 'seo_description', p.seo_description, 'search_keywords', p.search_keywords,
    'target_audience', p.target_audience, 'problem_solved', p.problem_solved,
    'volume_unit', p.volume_unit, 'demo_video_url', p.demo_video_url,
    'weight', p.weight, 'weight_net', p.weight_net, 'weight_gross', p.weight_gross,
    'length_cm', p.length_cm, 'width_cm', p.width_cm, 'height_cm', p.height_cm,
    'volume_value', p.volume_value, 'warranty_months', p.warranty_months,
    'features', to_jsonb(p.features), 'main_benefits', to_jsonb(p.main_benefits), 'use_cases', to_jsonb(p.use_cases))
$$;

CREATE OR REPLACE FUNCTION public.product_enrichment_ai_values(a public.product_ai_commerce)
RETURNS jsonb LANGUAGE sql STABLE AS $$
  SELECT jsonb_build_object(
    'ai_title', a.ai_title, 'ai_short_description', a.ai_short_description,
    'ai_long_description', a.ai_long_description, 'ai_category', a.ai_category,
    'ai_target_audience', a.ai_target_audience, 'ai_problem_solved', a.ai_problem_solved,
    'ai_recommendation_context', a.ai_recommendation_context, 'ai_exclusions', a.ai_exclusions,
    'ai_use_cases', to_jsonb(a.ai_use_cases), 'ai_key_features', to_jsonb(a.ai_key_features),
    'ai_keywords', to_jsonb(a.ai_keywords), 'ai_faq', a.ai_faq)
$$;

-- ---------------------------------------------------------------------
-- 1. Definições por workspace ("modo fiável")
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_enrichment_settings (
  workspace_id uuid PRIMARY KEY REFERENCES public.workspaces(id) ON DELETE CASCADE,
  trusted_mode boolean NOT NULL DEFAULT true,
  auto_apply_verified boolean NOT NULL DEFAULT true,
  allow_ai_rewrite boolean NOT NULL DEFAULT true,
  daily_product_limit integer NOT NULL DEFAULT 500 CHECK (daily_product_limit BETWEEN 0 AND 20000),
  monthly_budget_usd numeric(10,2) CHECK (monthly_budget_usd IS NULL OR monthly_budget_usd >= 0),
  paused boolean NOT NULL DEFAULT false,
  pause_reason text,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.product_enrichment_settings TO authenticated;
GRANT ALL ON public.product_enrichment_settings TO service_role;
ALTER TABLE public.product_enrichment_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read product enrichment settings" ON public.product_enrichment_settings
  FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));
CREATE POLICY "Managers create product enrichment settings" ON public.product_enrichment_settings
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())));
CREATE POLICY "Managers update product enrichment settings" ON public.product_enrichment_settings
  FOR UPDATE TO authenticated
  USING (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())))
  WITH CHECK (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())));
CREATE TRIGGER update_product_enrichment_settings_updated_at BEFORE UPDATE ON public.product_enrichment_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ---------------------------------------------------------------------
-- 2. Fontes de confiança por workspace (e, opcionalmente, por marca)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_trusted_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  domain text NOT NULL CHECK (domain = lower(domain) AND domain ~ '^([a-z0-9-]+\.)+[a-z]{2,}$' AND domain !~ '^www\.'),
  source_type text NOT NULL CHECK (source_type IN ('manufacturer_site','authorized_distributor','supplier_site')),
  brand text,
  brand_key text GENERATED ALWAYS AS (nullif(lower(btrim(brand)), '')) STORED,
  priority integer NOT NULL DEFAULT 100 CHECK (priority BETWEEN 1 AND 1000),
  is_active boolean NOT NULL DEFAULT true,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS product_trusted_sources_ws_domain_brand_key
  ON public.product_trusted_sources (workspace_id, domain, coalesce(brand_key, ''));
CREATE INDEX IF NOT EXISTS product_trusted_sources_ws_active_idx
  ON public.product_trusted_sources (workspace_id, priority) WHERE is_active;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_trusted_sources TO authenticated;
GRANT ALL ON public.product_trusted_sources TO service_role;
ALTER TABLE public.product_trusted_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read product trusted sources" ON public.product_trusted_sources
  FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));
CREATE POLICY "Managers create product trusted sources" ON public.product_trusted_sources
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())));
CREATE POLICY "Managers update product trusted sources" ON public.product_trusted_sources
  FOR UPDATE TO authenticated
  USING (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())))
  WITH CHECK (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())));
CREATE POLICY "Managers delete product trusted sources" ON public.product_trusted_sources
  FOR DELETE TO authenticated
  USING (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())));
CREATE TRIGGER update_product_trusted_sources_updated_at BEFORE UPDATE ON public.product_trusted_sources
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Melhor fonte de confiança para um URL: marca específica antes de global, depois prioridade.
CREATE OR REPLACE FUNCTION public.product_trusted_source_match(_workspace_id uuid, _brand text, _url text)
RETURNS public.product_trusted_sources LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT ts.* FROM public.product_trusted_sources ts
   WHERE ts.workspace_id = _workspace_id AND ts.is_active
     AND (public.product_enrichment_url_host(_url) = ts.domain
          OR public.product_enrichment_url_host(_url) LIKE '%.' || ts.domain)
     AND (ts.brand_key IS NULL OR ts.brand_key = nullif(lower(btrim(_brand)), ''))
   ORDER BY (ts.brand_key IS NULL), ts.priority, length(ts.domain) DESC, ts.created_at
   LIMIT 1
$$;
REVOKE ALL ON FUNCTION public.product_trusted_source_match(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.product_trusted_source_match(uuid, text, text) TO service_role;

-- ---------------------------------------------------------------------
-- 3. Fila (uma linha por produto) e execuções
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_enrichment_queue (
  product_id uuid PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','done','failed')),
  priority integer NOT NULL DEFAULT 100 CHECK (priority BETWEEN 1 AND 1000),
  attempts integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz,
  last_run_id uuid,
  last_error text,
  cost_usd numeric(12,6) NOT NULL DEFAULT 0,
  requested_fields text[],
  requested_by uuid,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS product_enrichment_queue_claim_idx
  ON public.product_enrichment_queue (workspace_id, priority, created_at) WHERE status IN ('pending','processing');
CREATE INDEX IF NOT EXISTS product_enrichment_queue_ws_status_idx
  ON public.product_enrichment_queue (workspace_id, status);
GRANT SELECT ON public.product_enrichment_queue TO authenticated;
GRANT ALL ON public.product_enrichment_queue TO service_role;
ALTER TABLE public.product_enrichment_queue ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read product enrichment queue" ON public.product_enrichment_queue
  FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));

CREATE TABLE IF NOT EXISTS public.product_enrichment_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running','succeeded','no_data','failed','deferred')),
  attempt integer NOT NULL DEFAULT 1,
  requested_by uuid,
  model text,
  input_tokens integer NOT NULL DEFAULT 0,
  output_tokens integer NOT NULL DEFAULT 0,
  cost_usd numeric(12,6) NOT NULL DEFAULT 0,
  pages_consulted jsonb NOT NULL DEFAULT '[]'::jsonb,
  proposals_count integer NOT NULL DEFAULT 0,
  applied_count integer NOT NULL DEFAULT 0,
  discarded_count integer NOT NULL DEFAULT 0,
  error text,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE INDEX IF NOT EXISTS product_enrichment_runs_product_idx
  ON public.product_enrichment_runs (product_id, started_at DESC);
CREATE INDEX IF NOT EXISTS product_enrichment_runs_ws_started_idx
  ON public.product_enrichment_runs (workspace_id, started_at DESC);
GRANT SELECT ON public.product_enrichment_runs TO authenticated;
GRANT ALL ON public.product_enrichment_runs TO service_role;
ALTER TABLE public.product_enrichment_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read product enrichment runs" ON public.product_enrichment_runs
  FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));

-- ---------------------------------------------------------------------
-- 4. Propostas por campo (resultado de cada execução)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_enrichment_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  run_id uuid NOT NULL REFERENCES public.product_enrichment_runs(id) ON DELETE CASCADE,
  field_scope text NOT NULL CHECK (field_scope IN ('product','ai_commerce','spec','image','document')),
  field_key text NOT NULL,
  field_label text,
  proposed_value jsonb NOT NULL,
  unit text,
  spec_group text,
  previous_value jsonb,
  source_type text NOT NULL CHECK (source_type IN ('manufacturer_site','authorized_distributor','supplier_site',
                                                   'supplier_feed','supplier_table','other_web','ai_rewrite')),
  method text NOT NULL CHECK (method IN ('extracted','drafted_from_facts')),
  source_url text,
  source_domain text,
  source_quote text,
  fetched_at timestamptz,
  trusted_source_id uuid REFERENCES public.product_trusted_sources(id) ON DELETE SET NULL,
  is_verified boolean NOT NULL DEFAULT false,
  derived_from text[] NOT NULL DEFAULT '{}'::text[],
  confidence numeric(4,3) CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1),
  status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed','applied','rejected','superseded')),
  status_reason text,
  decision_note text,
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_enrichment_proposals_field_allowed
    CHECK (public.product_enrichment_value_kind(field_scope, field_key) IS NOT NULL),
  CONSTRAINT product_enrichment_proposals_method_matches_source
    CHECK ((source_type = 'ai_rewrite') = (method = 'drafted_from_facts')),
  CONSTRAINT product_enrichment_proposals_web_has_evidence
    CHECK (source_type NOT IN ('manufacturer_site','authorized_distributor','supplier_site','other_web')
           OR source_url IS NOT NULL),
  CONSTRAINT product_enrichment_proposals_verified_has_evidence
    CHECK (NOT is_verified OR source_type = 'ai_rewrite' OR source_quote IS NOT NULL)
);
-- No máximo uma proposta em aberto por campo do produto.
CREATE UNIQUE INDEX IF NOT EXISTS product_enrichment_proposals_one_open_per_field
  ON public.product_enrichment_proposals (product_id, field_scope, field_key) WHERE status = 'proposed';
CREATE INDEX IF NOT EXISTS product_enrichment_proposals_ws_status_idx
  ON public.product_enrichment_proposals (workspace_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS product_enrichment_proposals_product_idx
  ON public.product_enrichment_proposals (product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS product_enrichment_proposals_run_idx
  ON public.product_enrichment_proposals (run_id);
GRANT SELECT ON public.product_enrichment_proposals TO authenticated;
GRANT ALL ON public.product_enrichment_proposals TO service_role;
ALTER TABLE public.product_enrichment_proposals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read product enrichment proposals" ON public.product_enrichment_proposals
  FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));
CREATE TRIGGER update_product_enrichment_proposals_updated_at BEFORE UPDATE ON public.product_enrichment_proposals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ---------------------------------------------------------------------
-- 5. Origem atual de cada campo (uma linha por produto + campo)
-- ---------------------------------------------------------------------
-- Um campo preenchido SEM linha aqui, ou cuja linha já não coincide com o valor
-- atual (value), é tratado como dado humano/legado e nunca é tocado pela IA.
CREATE TABLE IF NOT EXISTS public.product_field_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  field_scope text NOT NULL CHECK (field_scope IN ('product','ai_commerce','spec','image','document')),
  field_key text NOT NULL,
  value jsonb NOT NULL,
  source_type text NOT NULL CHECK (source_type IN ('user_manual','user_file','supplier_table','supplier_feed',
                                                   'manufacturer_site','authorized_distributor','supplier_site',
                                                   'other_web','ai_rewrite')),
  method text NOT NULL CHECK (method IN ('manual','imported','extracted','drafted_from_facts')),
  source_url text,
  source_quote text,
  fetched_at timestamptz,
  is_verified boolean NOT NULL DEFAULT false,
  trusted_source_id uuid REFERENCES public.product_trusted_sources(id) ON DELETE SET NULL,
  run_id uuid REFERENCES public.product_enrichment_runs(id) ON DELETE SET NULL,
  proposal_id uuid REFERENCES public.product_enrichment_proposals(id) ON DELETE SET NULL,
  source_ref text,
  set_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_field_sources_product_field_key UNIQUE (product_id, field_scope, field_key)
);
CREATE INDEX IF NOT EXISTS product_field_sources_ws_type_idx
  ON public.product_field_sources (workspace_id, source_type);
GRANT SELECT ON public.product_field_sources TO authenticated;
GRANT ALL ON public.product_field_sources TO service_role;
ALTER TABLE public.product_field_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read product field sources" ON public.product_field_sources
  FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));
CREATE TRIGGER update_product_field_sources_updated_at BEFORE UPDATE ON public.product_field_sources
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Valor atual de um campo (para comparar com a origem guardada e com propostas).
CREATE OR REPLACE FUNCTION public.product_enrichment_current_value(_product_id uuid, _scope text, _key text)
RETURNS jsonb LANGUAGE sql STABLE AS $$
  SELECT CASE _scope
    WHEN 'product' THEN (SELECT public.product_enrichment_product_values(p) -> _key
                           FROM public.products p WHERE p.id = _product_id)
    WHEN 'ai_commerce' THEN (SELECT public.product_enrichment_ai_values(a) -> _key
                               FROM public.product_ai_commerce a WHERE a.product_id = _product_id)
    WHEN 'spec' THEN (SELECT to_jsonb(s.spec_value) FROM public.product_spec_attributes s
                       WHERE s.product_id = _product_id AND lower(btrim(s.spec_key)) = _key
                       ORDER BY s.created_at LIMIT 1)
    WHEN 'image' THEN (SELECT jsonb_build_object('url', i.url) FROM public.product_images i
                        WHERE i.product_id = _product_id AND md5(i.url) = _key LIMIT 1)
    WHEN 'document' THEN (SELECT jsonb_build_object('url', d.url) FROM public.product_documents d
                           WHERE d.product_id = _product_id AND md5(d.url) = _key LIMIT 1)
  END
$$;

-- Origem por campo de um produto, com indicação de valor ainda atual (RLS do chamador).
CREATE OR REPLACE FUNCTION public.product_field_provenance(_product_id uuid)
RETURNS TABLE (field_scope text, field_key text, current_value jsonb, source_value jsonb, is_current boolean,
               source_type text, method text, source_url text, source_quote text, fetched_at timestamptz,
               is_verified boolean, run_id uuid, set_by uuid, updated_at timestamptz)
LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT fs.field_scope, fs.field_key, cv.v, fs.value,
         CASE WHEN fs.field_scope IN ('image','document') THEN cv.v IS NOT NULL
              ELSE cv.v IS NOT DISTINCT FROM fs.value END,
         fs.source_type, fs.method, fs.source_url, fs.source_quote, fs.fetched_at,
         fs.is_verified, fs.run_id, fs.set_by, fs.updated_at
    FROM public.product_field_sources fs
    CROSS JOIN LATERAL (SELECT public.product_enrichment_current_value(fs.product_id, fs.field_scope, fs.field_key) AS v) cv
   WHERE fs.product_id = _product_id
   ORDER BY fs.field_scope, fs.field_key
$$;

-- ---------------------------------------------------------------------
-- 6. Completude da ficha (SQL, set-based). Códigos partilhados com o
--    readiness do AI Commerce onde o critério é o mesmo (sku, brand,
--    category, short_description, long_description, features, main_image).
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.product_sheet_completeness(_workspace_id uuid, _product_ids uuid[] DEFAULT NULL)
RETURNS TABLE (product_id uuid, score integer, missing text[])
LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT p.id, s.score, s.missing
    FROM public.products p
    LEFT JOIN public.product_ai_commerce a ON a.product_id = p.id
    LEFT JOIN LATERAL (SELECT count(*) AS n FROM public.product_spec_attributes sa
                        WHERE sa.product_id = p.id AND btrim(sa.spec_value) <> '') sp ON true
    LEFT JOIN LATERAL (SELECT count(*) AS n FROM public.product_images pi
                        WHERE pi.product_id = p.id AND btrim(pi.url) <> '') im ON true
    LEFT JOIN LATERAL (SELECT count(*) AS n FROM public.product_documents pd
                        WHERE pd.product_id = p.id) dc ON true
    CROSS JOIN LATERAL (SELECT greatest(im.n, coalesce(cardinality(p.images), 0)) AS images,
                               sp.n + CASE WHEN jsonb_typeof(p.specifications) = 'object'
                                           THEN (SELECT count(*) FROM jsonb_object_keys(p.specifications)) ELSE 0 END AS specs) n
    CROSS JOIN LATERAL (
      SELECT coalesce(sum(c.w) FILTER (WHERE c.ok), 0)::integer AS score,
             coalesce(array_agg(c.code ORDER BY c.ord) FILTER (WHERE NOT c.ok), '{}'::text[]) AS missing
        FROM (VALUES
          ( 1, 'sku',                5, btrim(coalesce(p.sku, '')) <> ''),
          ( 2, 'brand',              6, btrim(coalesce(p.brand, p.manufacturer, '')) <> ''),
          ( 3, 'model',              5, btrim(coalesce(p.model, '')) <> '' OR btrim(coalesce(p.mpn, '')) <> ''),
          ( 4, 'gtin',               8, btrim(coalesce(p.gtin, '')) <> '' OR btrim(coalesce(p.barcode, '')) <> ''),
          ( 5, 'category',           6, btrim(coalesce(p.category, '')) <> '' OR btrim(coalesce(a.ai_category, '')) <> ''),
          ( 6, 'short_description',  8, length(btrim(coalesce(p.short_description, ''))) >= 40
                                        OR length(btrim(coalesce(a.ai_short_description, ''))) >= 40),
          ( 7, 'long_description',  10, length(btrim(coalesce(p.commercial_description, ''))) >= 200
                                        OR length(btrim(coalesce(a.ai_long_description, ''))) >= 200),
          ( 8, 'features',           6, coalesce(cardinality(p.features), 0) + coalesce(cardinality(p.main_benefits), 0)
                                        + coalesce(cardinality(a.ai_key_features), 0) >= 3),
          ( 9, 'seo_title',          5, btrim(coalesce(p.seo_title, '')) <> ''),
          (10, 'seo_description',    5, btrim(coalesce(p.seo_description, '')) <> ''),
          (11, 'weight',             6, coalesce(p.weight, 0) > 0 OR coalesce(p.weight_net, 0) > 0 OR coalesce(p.weight_gross, 0) > 0),
          (12, 'dimensions',         6, coalesce(p.length_cm, 0) > 0 AND coalesce(p.width_cm, 0) > 0 AND coalesce(p.height_cm, 0) > 0),
          (13, 'specs',             10, n.specs >= 3),
          (14, 'main_image',         8, n.images >= 1),
          (15, 'gallery',            2, n.images >= 3),
          (16, 'documents',          4, dc.n >= 1)
        ) AS c(ord, code, w, ok)
    ) s
   WHERE p.workspace_id = _workspace_id
     AND (_product_ids IS NULL OR p.id = ANY (_product_ids))
$$;

-- ---------------------------------------------------------------------
-- 7. Núcleo: aplicar propostas (interno, set-based)
-- ---------------------------------------------------------------------
-- _manual = false : automático; exige proposta verificada e campo vazio.
-- _manual = true  : decisão de uma pessoa; _overwrite permite substituir valor existente.
CREATE OR REPLACE FUNCTION public._product_enrichment_apply(_proposal_ids uuid[], _actor uuid, _manual boolean, _overwrite boolean)
RETURNS TABLE (proposal_id uuid, outcome text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
  v_eval jsonb;
  v_ok uuid[];
BEGIN
  IF _proposal_ids IS NULL OR cardinality(_proposal_ids) = 0 THEN RETURN; END IF;

  -- Bloqueia os produtos (ordem fixa) para não competir com edições em curso.
  PERFORM 1 FROM public.products p
    WHERE p.id IN (SELECT pr.product_id FROM public.product_enrichment_proposals pr WHERE pr.id = ANY (_proposal_ids))
    ORDER BY p.id FOR UPDATE;
  PERFORM 1 FROM public.product_enrichment_proposals pr WHERE pr.id = ANY (_proposal_ids) ORDER BY pr.id FOR UPDATE;

  WITH pv AS (
    SELECT p.id, p.images,
           public.product_enrichment_product_values(p) AS pj,
           public.product_enrichment_ai_values(a) AS aj
      FROM public.products p
      LEFT JOIN public.product_ai_commerce a ON a.product_id = p.id
     WHERE p.id IN (SELECT pr.product_id FROM public.product_enrichment_proposals pr WHERE pr.id = ANY (_proposal_ids))
  ), ev AS (
    SELECT pr.id, cur.v AS prev,
      CASE
        WHEN pr.status <> 'proposed' THEN 'not_open'
        WHEN NOT _manual AND NOT pr.is_verified THEN 'unverified'
        WHEN pr.field_scope = 'image' THEN CASE
          WHEN EXISTS (SELECT 1 FROM public.product_images i WHERE i.product_id = pr.product_id AND i.url = pr.proposed_value->>'url')
               OR (pr.proposed_value->>'url') = ANY (coalesce(pv.images, '{}'::text[])) THEN 'duplicate'
          WHEN NOT _manual AND (coalesce(cardinality(pv.images), 0) > 0
               OR EXISTS (SELECT 1 FROM public.product_images i WHERE i.product_id = pr.product_id)) THEN 'conflict'
          ELSE 'applied' END
        WHEN pr.field_scope = 'document' THEN CASE
          WHEN EXISTS (SELECT 1 FROM public.product_documents d WHERE d.product_id = pr.product_id AND d.url = pr.proposed_value->>'url') THEN 'duplicate'
          ELSE 'applied' END
        WHEN public.product_enrichment_is_empty(cur.v) OR (_manual AND _overwrite) THEN 'applied'
        ELSE 'conflict'
      END AS outcome
    FROM public.product_enrichment_proposals pr
    JOIN pv ON pv.id = pr.product_id
    CROSS JOIN LATERAL (SELECT CASE pr.field_scope
        WHEN 'product' THEN pv.pj -> pr.field_key
        WHEN 'ai_commerce' THEN pv.aj -> pr.field_key
        WHEN 'spec' THEN (SELECT to_jsonb(s.spec_value) FROM public.product_spec_attributes s
                           WHERE s.product_id = pr.product_id AND lower(btrim(s.spec_key)) = pr.field_key
                           ORDER BY s.created_at LIMIT 1)
      END AS v) cur
    WHERE pr.id = ANY (_proposal_ids)
  )
  SELECT coalesce(jsonb_object_agg(ev.id::text, jsonb_build_object('o', ev.outcome, 'prev', ev.prev)), '{}'::jsonb),
         coalesce(array_agg(ev.id) FILTER (WHERE ev.outcome = 'applied'), '{}'::uuid[])
    INTO v_eval, v_ok
    FROM ev;

  IF cardinality(v_ok) > 0 THEN
    -- 7.1 products (uma atualização por produto)
    UPDATE public.products p SET
      short_description      = CASE WHEN x.j ? 'short_description'      THEN x.j->>'short_description'      ELSE p.short_description END,
      commercial_description = CASE WHEN x.j ? 'commercial_description' THEN x.j->>'commercial_description' ELSE p.commercial_description END,
      brand                  = CASE WHEN x.j ? 'brand'                  THEN x.j->>'brand'                  ELSE p.brand END,
      manufacturer           = CASE WHEN x.j ? 'manufacturer'           THEN x.j->>'manufacturer'           ELSE p.manufacturer END,
      model                  = CASE WHEN x.j ? 'model'                  THEN x.j->>'model'                  ELSE p.model END,
      mpn                    = CASE WHEN x.j ? 'mpn'                    THEN x.j->>'mpn'                    ELSE p.mpn END,
      gtin                   = CASE WHEN x.j ? 'gtin'                   THEN x.j->>'gtin'                   ELSE p.gtin END,
      barcode                = CASE WHEN x.j ? 'barcode'                THEN x.j->>'barcode'                ELSE p.barcode END,
      line                   = CASE WHEN x.j ? 'line'                   THEN x.j->>'line'                   ELSE p.line END,
      origin_country         = CASE WHEN x.j ? 'origin_country'         THEN x.j->>'origin_country'         ELSE p.origin_country END,
      seo_title              = CASE WHEN x.j ? 'seo_title'              THEN x.j->>'seo_title'              ELSE p.seo_title END,
      seo_description        = CASE WHEN x.j ? 'seo_description'        THEN x.j->>'seo_description'        ELSE p.seo_description END,
      search_keywords        = CASE WHEN x.j ? 'search_keywords'        THEN x.j->>'search_keywords'        ELSE p.search_keywords END,
      target_audience        = CASE WHEN x.j ? 'target_audience'        THEN x.j->>'target_audience'        ELSE p.target_audience END,
      problem_solved         = CASE WHEN x.j ? 'problem_solved'         THEN x.j->>'problem_solved'         ELSE p.problem_solved END,
      volume_unit            = CASE WHEN x.j ? 'volume_unit'            THEN x.j->>'volume_unit'            ELSE p.volume_unit END,
      demo_video_url         = CASE WHEN x.j ? 'demo_video_url'         THEN x.j->>'demo_video_url'         ELSE p.demo_video_url END,
      weight                 = CASE WHEN x.j ? 'weight'                 THEN (x.j->>'weight')::numeric          ELSE p.weight END,
      weight_net             = CASE WHEN x.j ? 'weight_net'             THEN (x.j->>'weight_net')::numeric      ELSE p.weight_net END,
      weight_gross           = CASE WHEN x.j ? 'weight_gross'           THEN (x.j->>'weight_gross')::numeric    ELSE p.weight_gross END,
      length_cm              = CASE WHEN x.j ? 'length_cm'              THEN (x.j->>'length_cm')::numeric       ELSE p.length_cm END,
      width_cm               = CASE WHEN x.j ? 'width_cm'               THEN (x.j->>'width_cm')::numeric        ELSE p.width_cm END,
      height_cm              = CASE WHEN x.j ? 'height_cm'              THEN (x.j->>'height_cm')::numeric       ELSE p.height_cm END,
      volume_value           = CASE WHEN x.j ? 'volume_value'           THEN (x.j->>'volume_value')::numeric    ELSE p.volume_value END,
      warranty_months        = CASE WHEN x.j ? 'warranty_months'        THEN round((x.j->>'warranty_months')::numeric) ELSE p.warranty_months END,
      features               = CASE WHEN x.j ? 'features'      THEN ARRAY(SELECT jsonb_array_elements_text(x.j->'features'))      ELSE p.features END,
      main_benefits          = CASE WHEN x.j ? 'main_benefits' THEN ARRAY(SELECT jsonb_array_elements_text(x.j->'main_benefits')) ELSE p.main_benefits END,
      use_cases              = CASE WHEN x.j ? 'use_cases'     THEN ARRAY(SELECT jsonb_array_elements_text(x.j->'use_cases'))     ELSE p.use_cases END,
      updated_at             = now()
    FROM (SELECT pr.product_id, jsonb_object_agg(pr.field_key, pr.proposed_value) AS j
            FROM public.product_enrichment_proposals pr
           WHERE pr.id = ANY (v_ok) AND pr.field_scope = 'product'
           GROUP BY pr.product_id) x
    WHERE p.id = x.product_id;

    -- 7.2 product_ai_commerce (cria a linha 1:1 se faltar; não ativa o AI Commerce)
    INSERT INTO public.product_ai_commerce (workspace_id, product_id)
    SELECT DISTINCT pr.workspace_id, pr.product_id
      FROM public.product_enrichment_proposals pr
     WHERE pr.id = ANY (v_ok) AND pr.field_scope = 'ai_commerce'
    ON CONFLICT (product_id) DO NOTHING;

    UPDATE public.product_ai_commerce a SET
      ai_title                  = CASE WHEN x.j ? 'ai_title'                  THEN x.j->>'ai_title'                  ELSE a.ai_title END,
      ai_short_description      = CASE WHEN x.j ? 'ai_short_description'      THEN x.j->>'ai_short_description'      ELSE a.ai_short_description END,
      ai_long_description       = CASE WHEN x.j ? 'ai_long_description'       THEN x.j->>'ai_long_description'       ELSE a.ai_long_description END,
      ai_category               = CASE WHEN x.j ? 'ai_category'               THEN x.j->>'ai_category'               ELSE a.ai_category END,
      ai_target_audience        = CASE WHEN x.j ? 'ai_target_audience'        THEN x.j->>'ai_target_audience'        ELSE a.ai_target_audience END,
      ai_problem_solved         = CASE WHEN x.j ? 'ai_problem_solved'         THEN x.j->>'ai_problem_solved'         ELSE a.ai_problem_solved END,
      ai_recommendation_context = CASE WHEN x.j ? 'ai_recommendation_context' THEN x.j->>'ai_recommendation_context' ELSE a.ai_recommendation_context END,
      ai_exclusions             = CASE WHEN x.j ? 'ai_exclusions'             THEN x.j->>'ai_exclusions'             ELSE a.ai_exclusions END,
      ai_use_cases              = CASE WHEN x.j ? 'ai_use_cases'    THEN ARRAY(SELECT jsonb_array_elements_text(x.j->'ai_use_cases'))    ELSE a.ai_use_cases END,
      ai_key_features           = CASE WHEN x.j ? 'ai_key_features' THEN ARRAY(SELECT jsonb_array_elements_text(x.j->'ai_key_features')) ELSE a.ai_key_features END,
      ai_keywords               = CASE WHEN x.j ? 'ai_keywords'     THEN ARRAY(SELECT jsonb_array_elements_text(x.j->'ai_keywords'))     ELSE a.ai_keywords END,
      ai_faq                    = CASE WHEN x.j ? 'ai_faq'          THEN x.j->'ai_faq' ELSE a.ai_faq END,
      updated_at                = now()
    FROM (SELECT pr.product_id, jsonb_object_agg(pr.field_key, pr.proposed_value) AS j
            FROM public.product_enrichment_proposals pr
           WHERE pr.id = ANY (v_ok) AND pr.field_scope = 'ai_commerce'
           GROUP BY pr.product_id) x
    WHERE a.product_id = x.product_id;

    -- 7.3 especificações: atualiza a chave existente, senão insere
    UPDATE public.product_spec_attributes s
       SET spec_value = pr.proposed_value #>> '{}', unit = coalesce(pr.unit, s.unit), updated_at = now()
      FROM public.product_enrichment_proposals pr
     WHERE pr.id = ANY (v_ok) AND pr.field_scope = 'spec'
       AND s.product_id = pr.product_id AND lower(btrim(s.spec_key)) = pr.field_key;

    INSERT INTO public.product_spec_attributes (workspace_id, product_id, spec_key, spec_value, unit, spec_group, display_order)
    SELECT pr.workspace_id, pr.product_id, coalesce(nullif(btrim(pr.field_label), ''), pr.field_key),
           pr.proposed_value #>> '{}', pr.unit, coalesce(pr.spec_group, 'Geral'),
           coalesce((SELECT max(s2.display_order) FROM public.product_spec_attributes s2 WHERE s2.product_id = pr.product_id), 0)
             + row_number() OVER (PARTITION BY pr.product_id ORDER BY pr.created_at, pr.id)
      FROM public.product_enrichment_proposals pr
     WHERE pr.id = ANY (v_ok) AND pr.field_scope = 'spec'
       AND NOT EXISTS (SELECT 1 FROM public.product_spec_attributes s
                        WHERE s.product_id = pr.product_id AND lower(btrim(s.spec_key)) = pr.field_key);

    -- 7.4 imagens (url já alojado pelo worker; a origem fica em source_url)
    INSERT INTO public.product_images (workspace_id, product_id, url, alt_text, storage_path, position)
    SELECT pr.workspace_id, pr.product_id, pr.proposed_value->>'url', pr.proposed_value->>'alt_text',
           pr.proposed_value->>'storage_path',
           coalesce((SELECT max(i2.position) + 1 FROM public.product_images i2 WHERE i2.product_id = pr.product_id), 0)
             + row_number() OVER (PARTITION BY pr.product_id ORDER BY pr.created_at, pr.id) - 1
      FROM public.product_enrichment_proposals pr
     WHERE pr.id = ANY (v_ok) AND pr.field_scope = 'image';

    -- 7.5 documentos (sempre internos; a publicação é decisão de uma pessoa)
    INSERT INTO public.product_documents (workspace_id, product_id, type, name, url, mime_type, language, visibility, uploaded_by, notes)
    SELECT pr.workspace_id, pr.product_id,
           CASE WHEN pr.proposed_value->>'type' IN ('datasheet','manual','certificate','video','cad_file') THEN pr.proposed_value->>'type' ELSE 'other' END,
           coalesce(nullif(btrim(pr.proposed_value->>'name'), ''), 'Documento'),
           pr.proposed_value->>'url', pr.proposed_value->>'mime_type',
           coalesce(nullif(pr.proposed_value->>'language', ''), 'pt'), 'internal', _actor,
           'Origem: ' || coalesce(pr.source_url, pr.source_type)
      FROM public.product_enrichment_proposals pr
     WHERE pr.id = ANY (v_ok) AND pr.field_scope = 'document';

    -- 7.6 origem por campo
    INSERT INTO public.product_field_sources AS fs
      (workspace_id, product_id, field_scope, field_key, value, source_type, method, source_url, source_quote,
       fetched_at, is_verified, trusted_source_id, run_id, proposal_id, set_by)
    SELECT pr.workspace_id, pr.product_id, pr.field_scope, pr.field_key, pr.proposed_value, pr.source_type, pr.method,
           pr.source_url, pr.source_quote, pr.fetched_at, pr.is_verified, pr.trusted_source_id, pr.run_id, pr.id, _actor
      FROM public.product_enrichment_proposals pr
     WHERE pr.id = ANY (v_ok)
    ON CONFLICT (product_id, field_scope, field_key) DO UPDATE SET
      value = EXCLUDED.value, source_type = EXCLUDED.source_type, method = EXCLUDED.method,
      source_url = EXCLUDED.source_url, source_quote = EXCLUDED.source_quote, fetched_at = EXCLUDED.fetched_at,
      is_verified = EXCLUDED.is_verified, trusted_source_id = EXCLUDED.trusted_source_id,
      run_id = EXCLUDED.run_id, proposal_id = EXCLUDED.proposal_id, set_by = EXCLUDED.set_by,
      source_ref = NULL, updated_at = now();

    -- 7.7 histórico do produto
    INSERT INTO public.product_changelog (workspace_id, product_id, action, field_name, old_value, new_value, changed_by, notes)
    SELECT pr.workspace_id, pr.product_id, 'enrichment_applied', pr.field_scope || '.' || pr.field_key,
           left(v_eval -> pr.id::text -> 'prev' #>> '{}', 2000), left(pr.proposed_value #>> '{}', 2000), _actor,
           pr.source_type || CASE WHEN pr.is_verified THEN ' (verificado)' ELSE ' (não verificado)' END
             || coalesce(' · ' || pr.source_url, '')
      FROM public.product_enrichment_proposals pr
     WHERE pr.id = ANY (v_ok);
  END IF;

  -- 7.8 estado das propostas
  UPDATE public.product_enrichment_proposals pr SET
    status = CASE e.value->>'o' WHEN 'applied' THEN 'applied' WHEN 'duplicate' THEN 'rejected' ELSE pr.status END,
    status_reason = CASE e.value->>'o'
                      WHEN 'applied' THEN CASE WHEN _manual THEN 'accepted_by_user' ELSE 'auto_empty_field' END
                      WHEN 'duplicate' THEN 'duplicate'
                      WHEN 'conflict' THEN 'field_not_empty'
                      ELSE pr.status_reason END,
    previous_value = CASE WHEN e.value->>'o' = 'applied' THEN e.value->'prev' ELSE pr.previous_value END,
    decided_by = CASE WHEN e.value->>'o' IN ('applied','duplicate') THEN _actor ELSE pr.decided_by END,
    decided_at = CASE WHEN e.value->>'o' IN ('applied','duplicate') THEN now() ELSE pr.decided_at END
  FROM jsonb_each(v_eval) e
  WHERE pr.id = e.key::uuid AND e.value->>'o' <> 'not_open';

  RETURN QUERY SELECT e.key::uuid, e.value->>'o' FROM jsonb_each(v_eval) e;
END $$;
REVOKE ALL ON FUNCTION public._product_enrichment_apply(uuid[], uuid, boolean, boolean) FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------
-- 8. RPC: enfileirar em lote (ids ou filtro), set-based, com limite
-- ---------------------------------------------------------------------
-- _filter (todas as chaves opcionais): brand, category, status, store_published (bool),
--   max_completeness (0-100), missing (código de product_sheet_completeness, ex. "gtin").
CREATE OR REPLACE FUNCTION public.product_enrichment_enqueue(
  _workspace_id uuid, _product_ids uuid[] DEFAULT NULL, _filter jsonb DEFAULT '{}'::jsonb,
  _priority integer DEFAULT 100, _limit integer DEFAULT 500, _force boolean DEFAULT false,
  _fields text[] DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_limit integer := least(greatest(coalesce(_limit, 500), 1), 5000);
  v_matched integer; v_enqueued integer;
  v_needs_score boolean := (_filter ? 'max_completeness') OR (_filter ? 'missing');
BEGIN
  IF v_uid IS NULL OR NOT public.is_workspace_manager_or_admin(_workspace_id, v_uid) THEN
    RAISE EXCEPTION 'not_allowed' USING ERRCODE = '42501';
  END IF;
  IF _product_ids IS NOT NULL AND cardinality(_product_ids) > 5000 THEN
    RAISE EXCEPTION 'too_many_ids';
  END IF;

  WITH cand AS (
    SELECT p.id
      FROM public.products p
     WHERE p.workspace_id = _workspace_id
       AND btrim(coalesce(p.sku, '')) <> ''
       AND (_product_ids IS NULL OR p.id = ANY (_product_ids))
       AND (_product_ids IS NOT NULL OR p.status NOT IN ('archived','discontinued'))
       AND (NOT _filter ? 'brand' OR lower(btrim(coalesce(p.brand, ''))) = lower(btrim(_filter->>'brand')))
       AND (NOT _filter ? 'category' OR p.category = _filter->>'category')
       AND (NOT _filter ? 'status' OR p.status = _filter->>'status')
       AND (NOT _filter ? 'store_published' OR coalesce(p.store_published, false) = (_filter->>'store_published')::boolean)
  ), scored AS (
    SELECT c.id FROM cand c
     WHERE NOT v_needs_score
    UNION ALL
    SELECT c.id FROM cand c
      JOIN public.product_sheet_completeness(_workspace_id, NULL) sc ON sc.product_id = c.id
     WHERE v_needs_score
       AND (NOT _filter ? 'max_completeness' OR sc.score <= (_filter->>'max_completeness')::integer)
       AND (NOT _filter ? 'missing' OR (_filter->>'missing') = ANY (sc.missing))
  ), todo AS (
    SELECT s.id FROM scored s
      LEFT JOIN public.product_enrichment_queue q ON q.product_id = s.id
     WHERE q.product_id IS NULL OR q.status = 'failed' OR (q.status = 'done' AND _force)
     ORDER BY s.id
     LIMIT v_limit
  ), ins AS (
    INSERT INTO public.product_enrichment_queue AS q (product_id, workspace_id, priority, requested_by, requested_fields)
    SELECT t.id, _workspace_id, least(greatest(coalesce(_priority, 100), 1), 1000), v_uid, _fields FROM todo t
    ON CONFLICT (product_id) DO UPDATE SET
      status = 'pending', attempts = 0, next_attempt_at = now(), locked_until = NULL, last_error = NULL,
      completed_at = NULL, priority = EXCLUDED.priority, requested_by = EXCLUDED.requested_by,
      requested_fields = EXCLUDED.requested_fields, updated_at = now()
      WHERE q.status IN ('done','failed')
    RETURNING 1
  )
  SELECT (SELECT count(*) FROM scored), (SELECT count(*) FROM ins) INTO v_matched, v_enqueued;

  RETURN jsonb_build_object('matched', v_matched, 'enqueued', v_enqueued,
                            'skipped', greatest(v_matched - v_enqueued, 0), 'limit', v_limit);
END $$;
REVOKE ALL ON FUNCTION public.product_enrichment_enqueue(uuid, uuid[], jsonb, integer, integer, boolean, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.product_enrichment_enqueue(uuid, uuid[], jsonb, integer, integer, boolean, text[]) TO authenticated;

-- ---------------------------------------------------------------------
-- 9. RPC: reclamar lote (service role), com lease por linha
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.product_enrichment_claim(_limit integer DEFAULT 10, _lease_seconds integer DEFAULT 300)
RETURNS TABLE (product_id uuid, workspace_id uuid, run_id uuid, attempt integer, requested_fields text[],
               trusted_mode boolean, allow_ai_rewrite boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
  v_limit integer := least(greatest(coalesce(_limit, 10), 1), 100);
  v_lease interval := make_interval(secs => least(greatest(coalesce(_lease_seconds, 300), 30), 3600));
  v_ids uuid[];
  v_day_start timestamptz := date_trunc('day', now() AT TIME ZONE 'Europe/Lisbon') AT TIME ZONE 'Europe/Lisbon';
  v_month_start timestamptz := date_trunc('month', now() AT TIME ZONE 'Europe/Lisbon') AT TIME ZONE 'Europe/Lisbon';
BEGIN
  SELECT array_agg(l.product_id) INTO v_ids FROM (
    SELECT q.product_id
      FROM public.product_enrichment_queue q
     WHERE q.product_id IN (
        -- rotação entre workspaces: o 1.º de cada um, depois o 2.º, ...
        SELECT c.product_id
          FROM (SELECT DISTINCT q0.workspace_id FROM public.product_enrichment_queue q0
                 WHERE q0.status IN ('pending','processing')) w
          LEFT JOIN public.product_enrichment_settings st ON st.workspace_id = w.workspace_id
          CROSS JOIN LATERAL (
            SELECT q1.product_id, q1.priority, q1.created_at,
                   row_number() OVER (ORDER BY q1.priority, q1.created_at) AS rn
              FROM public.product_enrichment_queue q1
             WHERE q1.workspace_id = w.workspace_id AND q1.attempts < 5
               AND ((q1.status = 'pending' AND q1.next_attempt_at <= now())
                 OR (q1.status = 'processing' AND q1.locked_until < now()))
             ORDER BY q1.priority, q1.created_at
             LIMIT v_limit) c
         WHERE NOT coalesce(st.paused, false)
           AND (SELECT count(*) FROM public.product_enrichment_runs r
                 WHERE r.workspace_id = w.workspace_id AND r.started_at >= v_day_start)
               < coalesce(st.daily_product_limit, 500)
           AND (st.monthly_budget_usd IS NULL OR
                (SELECT coalesce(sum(r.cost_usd), 0) FROM public.product_enrichment_runs r
                  WHERE r.workspace_id = w.workspace_id AND r.started_at >= v_month_start) < st.monthly_budget_usd)
         ORDER BY c.rn, c.priority, c.created_at
         LIMIT v_limit)
       AND q.attempts < 5
       AND ((q.status = 'pending' AND q.next_attempt_at <= now())
         OR (q.status = 'processing' AND q.locked_until < now()))
     FOR UPDATE OF q SKIP LOCKED) l;

  IF v_ids IS NULL THEN RETURN; END IF;

  -- Execuções cujo lease expirou ficam fechadas como falhadas.
  UPDATE public.product_enrichment_runs r
     SET status = 'failed', error = 'lease_expired', finished_at = now()
    FROM public.product_enrichment_queue q
   WHERE q.product_id = ANY (v_ids) AND q.status = 'processing' AND r.id = q.last_run_id AND r.status = 'running';

  RETURN QUERY
  WITH upd AS (
    UPDATE public.product_enrichment_queue q
       SET status = 'processing', attempts = q.attempts + 1, locked_until = now() + v_lease,
           last_run_id = gen_random_uuid(), updated_at = now()
     WHERE q.product_id = ANY (v_ids)
    RETURNING q.product_id, q.workspace_id, q.last_run_id, q.attempts, q.requested_fields, q.requested_by
  ), ins AS (
    INSERT INTO public.product_enrichment_runs (id, workspace_id, product_id, attempt, requested_by)
    SELECT u.last_run_id, u.workspace_id, u.product_id, u.attempts, u.requested_by FROM upd u
    RETURNING id
  )
  SELECT u.product_id, u.workspace_id, u.last_run_id, u.attempts, u.requested_fields,
         coalesce(st.trusted_mode, true), coalesce(st.allow_ai_rewrite, true)
    FROM upd u
    JOIN ins i ON i.id = u.last_run_id
    LEFT JOIN public.product_enrichment_settings st ON st.workspace_id = u.workspace_id;
END $$;
REVOKE ALL ON FUNCTION public.product_enrichment_claim(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.product_enrichment_claim(integer, integer) TO service_role;

-- ---------------------------------------------------------------------
-- 10. RPC: gravar o resultado de uma execução (service role)
-- ---------------------------------------------------------------------
-- _proposals: [{ "scope","key","value","unit","group","source_kind" (web|supplier_feed|supplier_table|ai_rewrite),
--                "source_url","quote","fetched_at","quote_found" (bool),"derived_from" ["product.brand","spec.potência"],
--                "confidence" }]
-- _usage: { "model","input_tokens","output_tokens","cost_usd","pages":[{"url","status","fetched_at"}] }
CREATE OR REPLACE FUNCTION public._product_enrichment_parse(_proposals jsonb)
RETURNS TABLE (ord integer, scope text, key text, label text, value jsonb, unit text, spec_group text,
               source_kind text, source_url text, quote text, fetched_at timestamptz, quote_found boolean,
               derived_from text[], confidence numeric)
LANGUAGE sql STABLE AS $$
  SELECT t.ord::integer, t.e->>'scope',
         CASE t.e->>'scope'
           WHEN 'spec' THEN lower(btrim(t.e->>'key'))
           WHEN 'image' THEN md5(t.e->'value'->>'url')
           WHEN 'document' THEN md5(t.e->'value'->>'url')
           ELSE t.e->>'key' END,
         CASE WHEN t.e->>'scope' = 'spec' THEN btrim(t.e->>'key') END,
         t.e->'value', nullif(btrim(t.e->>'unit'), ''), nullif(btrim(t.e->>'group'), ''),
         coalesce(t.e->>'source_kind', 'web'), nullif(btrim(t.e->>'source_url'), ''), nullif(btrim(t.e->>'quote'), ''),
         (t.e->>'fetched_at')::timestamptz, coalesce((t.e->>'quote_found')::boolean, false),
         CASE WHEN jsonb_typeof(t.e->'derived_from') = 'array'
              THEN ARRAY(SELECT jsonb_array_elements_text(t.e->'derived_from')) ELSE '{}'::text[] END,
         least(greatest((t.e->>'confidence')::numeric, 0), 1)
    FROM jsonb_array_elements(coalesce(_proposals, '[]'::jsonb)) WITH ORDINALITY AS t(e, ord)
$$;
REVOKE ALL ON FUNCTION public._product_enrichment_parse(jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.product_enrichment_record_result(
  _run_id uuid, _status text, _proposals jsonb DEFAULT '[]'::jsonb, _usage jsonb DEFAULT '{}'::jsonb,
  _error text DEFAULT NULL, _pause_reason text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_run public.product_enrichment_runs%ROWTYPE;
  v_q public.product_enrichment_queue%ROWTYPE;
  v_trusted boolean; v_auto boolean; v_rewrite boolean;
  v_brand text;
  v_received integer := 0; v_stored integer := 0; v_open integer := 0; v_applied integer := 0;
  v_cost numeric := coalesce((_usage->>'cost_usd')::numeric, 0);
BEGIN
  IF _status NOT IN ('succeeded','no_data','failed','deferred') THEN RAISE EXCEPTION 'invalid_status'; END IF;

  SELECT * INTO v_run FROM public.product_enrichment_runs WHERE id = _run_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'run_not_found'; END IF;
  IF v_run.status <> 'running' THEN RETURN jsonb_build_object('ok', false, 'reason', 'run_closed'); END IF;

  SELECT * INTO v_q FROM public.product_enrichment_queue WHERE product_id = v_run.product_id FOR UPDATE;
  IF NOT FOUND OR v_q.last_run_id IS DISTINCT FROM _run_id THEN
    UPDATE public.product_enrichment_runs SET status = 'failed', error = 'lease_lost', finished_at = now() WHERE id = _run_id;
    RETURN jsonb_build_object('ok', false, 'reason', 'lease_lost');
  END IF;

  SELECT coalesce(st.trusted_mode, true), coalesce(st.auto_apply_verified, true), coalesce(st.allow_ai_rewrite, true)
    INTO v_trusted, v_auto, v_rewrite
    FROM (SELECT 1) one LEFT JOIN public.product_enrichment_settings st ON st.workspace_id = v_run.workspace_id;
  SELECT coalesce(nullif(btrim(p.brand), ''), nullif(btrim(p.manufacturer), '')) INTO v_brand
    FROM public.products p WHERE p.id = v_run.product_id;

  IF _status = 'succeeded' AND jsonb_typeof(_proposals) = 'array' AND jsonb_array_length(_proposals) > 0 THEN
    v_received := jsonb_array_length(_proposals);

    -- Propostas em aberto para os mesmos campos passam a "superseded".
    UPDATE public.product_enrichment_proposals pr
       SET status = 'superseded', status_reason = 'newer_run'
      FROM public._product_enrichment_parse(_proposals) n
     WHERE pr.product_id = v_run.product_id AND pr.status = 'proposed'
       AND pr.field_scope = n.scope AND pr.field_key = n.key
       AND public.product_enrichment_value_ok(n.scope, n.key, n.value);

    WITH n AS (
      SELECT x.*, ts.id AS ts_id, ts.source_type AS ts_type, ts.priority AS ts_priority
        FROM public._product_enrichment_parse(_proposals) x
        LEFT JOIN LATERAL public.product_trusted_source_match(v_run.workspace_id, v_brand, x.source_url) ts
               ON x.source_kind = 'web' AND x.source_url IS NOT NULL
       WHERE x.source_kind IN ('web','supplier_feed','supplier_table','ai_rewrite')
         AND public.product_enrichment_value_ok(x.scope, x.key, x.value)
         AND (x.source_kind <> 'web' OR public.product_enrichment_url_host(x.source_url) IS NOT NULL)
    ), c AS (
      SELECT n.*,
             CASE n.source_kind WHEN 'web' THEN coalesce(n.ts_type, 'other_web') ELSE n.source_kind END AS source_type,
             CASE n.source_kind
               WHEN 'web' THEN n.ts_id IS NOT NULL AND n.quote IS NOT NULL AND n.quote_found AND n.fetched_at IS NOT NULL
               WHEN 'ai_rewrite' THEN false            -- decidido no 2.º passo
               ELSE n.quote IS NOT NULL END AS verified,
             public.product_enrichment_current_value(v_run.product_id, n.scope, n.key) AS cur
        FROM n
    ), best AS (
      -- uma proposta por campo: verificada primeiro, depois prioridade da fonte, depois ordem recebida
      SELECT DISTINCT ON (c.scope, c.key) c.*
        FROM c
       WHERE (c.scope IN ('image','document') AND c.cur IS NULL)
          OR (c.scope NOT IN ('image','document') AND c.cur IS DISTINCT FROM c.value)
       ORDER BY c.scope, c.key, c.verified DESC, c.ts_priority NULLS LAST, c.ord
    ), ins AS (
      INSERT INTO public.product_enrichment_proposals
        (workspace_id, product_id, run_id, field_scope, field_key, field_label, proposed_value, unit, spec_group,
         source_type, method, source_url, source_domain, source_quote, fetched_at, trusted_source_id, is_verified,
         derived_from, confidence, status, status_reason)
      SELECT v_run.workspace_id, v_run.product_id, _run_id, b.scope, b.key, b.label, b.value, b.unit, b.spec_group,
             b.source_type, CASE WHEN b.source_type = 'ai_rewrite' THEN 'drafted_from_facts' ELSE 'extracted' END,
             b.source_url, public.product_enrichment_url_host(b.source_url), b.quote, b.fetched_at, b.ts_id, b.verified,
             b.derived_from, b.confidence,
             CASE WHEN (v_trusted AND b.source_type = 'other_web')
                    OR (b.source_type = 'ai_rewrite' AND NOT v_rewrite) THEN 'rejected' ELSE 'proposed' END,
             CASE WHEN v_trusted AND b.source_type = 'other_web' THEN 'untrusted_source'
                  WHEN b.source_type = 'ai_rewrite' AND NOT v_rewrite THEN 'ai_rewrite_disabled' END
        FROM best b
       WHERE NOT EXISTS (   -- não voltar a propor o que uma pessoa já rejeitou
               SELECT 1 FROM public.product_enrichment_proposals old
                WHERE old.product_id = v_run.product_id AND old.field_scope = b.scope AND old.field_key = b.key
                  AND old.status = 'rejected' AND old.status_reason = 'rejected_by_user'
                  AND old.proposed_value = b.value)
      RETURNING 1
    )
    SELECT count(*) INTO v_stored FROM ins;

    -- 2.º passo: texto redigido só é "verificado" se declarar os factos de que parte
    -- e nenhum deles for uma proposta não verificada/rejeitada desta execução.
    UPDATE public.product_enrichment_proposals pr
       SET is_verified = true
     WHERE pr.run_id = _run_id AND pr.source_type = 'ai_rewrite' AND pr.status = 'proposed'
       AND cardinality(pr.derived_from) > 0
       AND NOT EXISTS (SELECT 1 FROM public.product_enrichment_proposals o
                        WHERE o.run_id = _run_id AND o.source_type <> 'ai_rewrite'
                          AND (NOT o.is_verified OR o.status = 'rejected')
                          AND (o.field_scope || '.' || o.field_key) = ANY (pr.derived_from));
    IF v_trusted THEN
      UPDATE public.product_enrichment_proposals pr
         SET status = 'rejected', status_reason = 'unverified_facts'
       WHERE pr.run_id = _run_id AND pr.source_type = 'ai_rewrite' AND pr.status = 'proposed' AND NOT pr.is_verified;
    END IF;

    IF v_auto THEN
      SELECT count(*) INTO v_applied
        FROM public._product_enrichment_apply(
               ARRAY(SELECT pr.id FROM public.product_enrichment_proposals pr
                      WHERE pr.run_id = _run_id AND pr.status = 'proposed' AND pr.is_verified),
               NULL, false, false) r
       WHERE r.outcome = 'applied';
    END IF;

    SELECT count(*) INTO v_open FROM public.product_enrichment_proposals pr
     WHERE pr.run_id = _run_id AND pr.status = 'proposed';
  END IF;

  UPDATE public.product_enrichment_runs SET
    status = _status, finished_at = now(), error = left(_error, 2000),
    model = _usage->>'model',
    input_tokens = coalesce((_usage->>'input_tokens')::integer, 0),
    output_tokens = coalesce((_usage->>'output_tokens')::integer, 0),
    cost_usd = v_cost,
    pages_consulted = CASE WHEN jsonb_typeof(_usage->'pages') = 'array' THEN _usage->'pages' ELSE '[]'::jsonb END,
    proposals_count = v_stored, applied_count = v_applied, discarded_count = greatest(v_received - v_stored, 0)
  WHERE id = _run_id;

  UPDATE public.product_enrichment_queue q SET
    status = CASE WHEN _status IN ('succeeded','no_data') THEN 'done'
                  WHEN _status = 'deferred' THEN 'pending'
                  WHEN q.attempts >= 5 THEN 'failed' ELSE 'pending' END,
    attempts = CASE WHEN _status = 'deferred' THEN greatest(q.attempts - 1, 0) ELSE q.attempts END,
    next_attempt_at = CASE WHEN _status = 'deferred' THEN now() + interval '15 minutes'
                           WHEN _status = 'failed' THEN now() + make_interval(mins => (power(2, q.attempts))::integer)
                           ELSE q.next_attempt_at END,
    locked_until = NULL,
    last_error = CASE WHEN _status IN ('failed','deferred') THEN left(coalesce(_error, _pause_reason), 2000) END,
    cost_usd = q.cost_usd + v_cost,
    completed_at = CASE WHEN _status IN ('succeeded','no_data') THEN now() END,
    updated_at = now()
  WHERE q.product_id = v_run.product_id;

  IF _pause_reason IS NOT NULL THEN
    INSERT INTO public.product_enrichment_settings (workspace_id, paused, pause_reason)
    VALUES (v_run.workspace_id, true, left(_pause_reason, 500))
    ON CONFLICT (workspace_id) DO UPDATE SET paused = true, pause_reason = EXCLUDED.pause_reason, updated_at = now();
  END IF;

  RETURN jsonb_build_object('ok', true, 'received', v_received, 'stored', v_stored,
                            'applied', v_applied, 'for_review', v_open);
END $$;
REVOKE ALL ON FUNCTION public.product_enrichment_record_result(uuid, text, jsonb, jsonb, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.product_enrichment_record_result(uuid, text, jsonb, jsonb, text, text) TO service_role;

-- ---------------------------------------------------------------------
-- 11. RPC: aplicar propostas verificadas (só campos vazios)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.product_enrichment_apply_verified(
  _workspace_id uuid, _product_ids uuid[] DEFAULT NULL, _limit integer DEFAULT 2000)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ids uuid[];
  v_res jsonb;
BEGIN
  -- service_role (sem utilizador) ou gestor/admin do workspace
  IF v_uid IS NOT NULL AND NOT public.is_workspace_manager_or_admin(_workspace_id, v_uid) THEN
    RAISE EXCEPTION 'not_allowed' USING ERRCODE = '42501';
  END IF;

  SELECT array_agg(x.id) INTO v_ids FROM (
    SELECT pr.id FROM public.product_enrichment_proposals pr
     WHERE pr.workspace_id = _workspace_id AND pr.status = 'proposed' AND pr.is_verified
       AND (_product_ids IS NULL OR pr.product_id = ANY (_product_ids))
     ORDER BY pr.created_at
     LIMIT least(greatest(coalesce(_limit, 2000), 1), 10000)) x;

  SELECT jsonb_build_object(
           'applied',   count(*) FILTER (WHERE r.outcome = 'applied'),
           'conflicts', count(*) FILTER (WHERE r.outcome = 'conflict'),
           'duplicates', count(*) FILTER (WHERE r.outcome = 'duplicate'))
    INTO v_res
    FROM public._product_enrichment_apply(coalesce(v_ids, '{}'::uuid[]), v_uid, false, false) r;
  RETURN v_res;
END $$;
REVOKE ALL ON FUNCTION public.product_enrichment_apply_verified(uuid, uuid[], integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.product_enrichment_apply_verified(uuid, uuid[], integer) TO authenticated, service_role;

-- ---------------------------------------------------------------------
-- 12. RPC: aceitar / rejeitar propostas (gestor ou admin)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.product_enrichment_accept(_proposal_ids uuid[], _overwrite boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_res jsonb;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_allowed' USING ERRCODE = '42501'; END IF;
  IF _proposal_ids IS NULL OR cardinality(_proposal_ids) = 0 THEN RETURN jsonb_build_object('applied', 0); END IF;
  IF cardinality(_proposal_ids) > 1000 THEN RAISE EXCEPTION 'too_many_ids'; END IF;
  IF EXISTS (SELECT 1 FROM unnest(_proposal_ids) i(id)
              LEFT JOIN public.product_enrichment_proposals pr ON pr.id = i.id
              WHERE pr.id IS NULL OR NOT public.is_workspace_manager_or_admin(pr.workspace_id, v_uid)) THEN
    RAISE EXCEPTION 'not_allowed' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
           'applied',    count(*) FILTER (WHERE r.outcome = 'applied'),
           'conflicts',  coalesce(jsonb_agg(r.proposal_id) FILTER (WHERE r.outcome = 'conflict'), '[]'::jsonb),
           'duplicates', count(*) FILTER (WHERE r.outcome = 'duplicate'),
           'not_open',   count(*) FILTER (WHERE r.outcome = 'not_open'))
    INTO v_res
    FROM public._product_enrichment_apply(_proposal_ids, v_uid, true, coalesce(_overwrite, false)) r;
  RETURN v_res;
END $$;
REVOKE ALL ON FUNCTION public.product_enrichment_accept(uuid[], boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.product_enrichment_accept(uuid[], boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.product_enrichment_reject(_proposal_ids uuid[], _note text DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_n integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not_allowed' USING ERRCODE = '42501'; END IF;
  IF _proposal_ids IS NULL OR cardinality(_proposal_ids) = 0 THEN RETURN 0; END IF;
  IF cardinality(_proposal_ids) > 1000 THEN RAISE EXCEPTION 'too_many_ids'; END IF;
  IF EXISTS (SELECT 1 FROM unnest(_proposal_ids) i(id)
              LEFT JOIN public.product_enrichment_proposals pr ON pr.id = i.id
              WHERE pr.id IS NULL OR NOT public.is_workspace_manager_or_admin(pr.workspace_id, v_uid)) THEN
    RAISE EXCEPTION 'not_allowed' USING ERRCODE = '42501';
  END IF;

  UPDATE public.product_enrichment_proposals pr
     SET status = 'rejected', status_reason = 'rejected_by_user', decision_note = left(_note, 500),
         decided_by = v_uid, decided_at = now()
   WHERE pr.id = ANY (_proposal_ids) AND pr.status = 'proposed';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END $$;
REVOKE ALL ON FUNCTION public.product_enrichment_reject(uuid[], text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.product_enrichment_reject(uuid[], text) TO authenticated;

-- ---------------------------------------------------------------------
-- 13. RPC: retomar (gestor) e resumo de progresso por workspace (membro)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.product_enrichment_resume(_workspace_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_workspace_manager_or_admin(_workspace_id, auth.uid()) THEN
    RAISE EXCEPTION 'not_allowed' USING ERRCODE = '42501';
  END IF;
  UPDATE public.product_enrichment_settings
     SET paused = false, pause_reason = NULL, updated_by = auth.uid(), updated_at = now()
   WHERE workspace_id = _workspace_id;
END $$;
REVOKE ALL ON FUNCTION public.product_enrichment_resume(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.product_enrichment_resume(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.product_enrichment_summary(_workspace_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_res jsonb;
BEGIN
  IF auth.uid() IS NOT NULL
     AND NOT (_workspace_id IN (SELECT public.get_user_workspace_ids()) OR public.is_super_admin(auth.uid())) THEN
    RAISE EXCEPTION 'not_allowed' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'settings', (SELECT jsonb_build_object(
                    'trusted_mode', coalesce(st.trusted_mode, true),
                    'auto_apply_verified', coalesce(st.auto_apply_verified, true),
                    'paused', coalesce(st.paused, false), 'pause_reason', st.pause_reason,
                    'daily_product_limit', coalesce(st.daily_product_limit, 500),
                    'monthly_budget_usd', st.monthly_budget_usd)
                   FROM (SELECT 1) one
                   LEFT JOIN public.product_enrichment_settings st ON st.workspace_id = _workspace_id),
    'trusted_sources', (SELECT count(*) FROM public.product_trusted_sources ts
                         WHERE ts.workspace_id = _workspace_id AND ts.is_active),
    'queue', (SELECT jsonb_build_object(
                'pending',    count(*) FILTER (WHERE q.status = 'pending'),
                'processing', count(*) FILTER (WHERE q.status = 'processing'),
                'done',       count(*) FILTER (WHERE q.status = 'done'),
                'failed',     count(*) FILTER (WHERE q.status = 'failed'))
                FROM public.product_enrichment_queue q WHERE q.workspace_id = _workspace_id),
    'proposals', (SELECT jsonb_build_object(
                'for_review',          count(*) FILTER (WHERE pr.status = 'proposed'),
                'for_review_verified', count(*) FILTER (WHERE pr.status = 'proposed' AND pr.is_verified),
                'applied',             count(*) FILTER (WHERE pr.status = 'applied'),
                'rejected',            count(*) FILTER (WHERE pr.status = 'rejected'),
                'products_with_review', count(DISTINCT pr.product_id) FILTER (WHERE pr.status = 'proposed'))
                FROM public.product_enrichment_proposals pr WHERE pr.workspace_id = _workspace_id),
    'products', (SELECT jsonb_build_object(
                'total', count(*),
                'avg_completeness', coalesce(round(avg(sc.score)), 0),
                'complete_80', count(*) FILTER (WHERE sc.score >= 80),
                'below_50', count(*) FILTER (WHERE sc.score < 50))
                FROM public.product_sheet_completeness(_workspace_id, NULL) sc
                JOIN public.products p ON p.id = sc.product_id
               WHERE p.status NOT IN ('archived','discontinued')),
    'cost', (SELECT jsonb_build_object(
                'runs_today', count(*) FILTER (WHERE r.started_at >= date_trunc('day', now() AT TIME ZONE 'Europe/Lisbon') AT TIME ZONE 'Europe/Lisbon'),
                'cost_usd_month', coalesce(sum(r.cost_usd) FILTER (WHERE r.started_at >= date_trunc('month', now() AT TIME ZONE 'Europe/Lisbon') AT TIME ZONE 'Europe/Lisbon'), 0),
                'cost_usd_30d', coalesce(sum(r.cost_usd), 0))
                FROM public.product_enrichment_runs r
               WHERE r.workspace_id = _workspace_id AND r.started_at >= now() - interval '31 days')
  ) INTO v_res;
  RETURN v_res;
END $$;
REVOKE ALL ON FUNCTION public.product_enrichment_summary(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.product_enrichment_summary(uuid) TO authenticated, service_role;

-- Funções de leitura com RLS do chamador
REVOKE ALL ON FUNCTION public.product_sheet_completeness(uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.product_sheet_completeness(uuid, uuid[]) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.product_field_provenance(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.product_field_provenance(uuid) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.product_enrichment_current_value(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.product_enrichment_current_value(uuid, text, text) TO authenticated, service_role;

-- ---------------------------------------------------------------------
-- 14. Fonte inicial do workspace Ajax Systems: o distribuidor Visiotech,
--     válido para todas as marcas. Editável em Produtos → Configurações.
-- ---------------------------------------------------------------------
INSERT INTO public.product_trusted_sources (workspace_id, domain, source_type, brand, priority, notes)
SELECT w.id, 'visiotechsecurity.com', 'authorized_distributor', NULL, 10, 'Distribuidor de origem do catálogo'
  FROM public.workspaces w
 WHERE w.id = '1d208cbe-3285-45d0-8d9e-7d2bd6e9b2d6'
   AND NOT EXISTS (
     SELECT 1 FROM public.product_trusted_sources ts
      WHERE ts.workspace_id = w.id AND ts.domain = 'visiotechsecurity.com' AND ts.brand_key IS NULL);
