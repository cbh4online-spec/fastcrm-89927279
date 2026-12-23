-- =====================================================================
-- Motor de produtos: quando o nome do produto é apenas o SKU (valor de
-- recurso da criação por SKU), o motor pode propor o nome real.
--  * `name` entra na lista de campos do motor.
--  * Um nome igual ao SKU conta como vazio, por isso uma proposta
--    verificada é aplicada sozinha; um nome real nunca é substituído
--    sem um gestor aceitar a proposta.
--  * O nome só pode vir de extração com fonte, nunca de texto redigido por IA.
-- =====================================================================


CREATE OR REPLACE FUNCTION public.product_enrichment_value_kind(_scope text, _key text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE _scope
    WHEN 'product' THEN CASE
      WHEN _key IN ('name','short_description','commercial_description','brand','manufacturer','model','mpn',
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

CREATE OR REPLACE FUNCTION public.product_enrichment_product_values(p public.products)
RETURNS jsonb LANGUAGE sql STABLE AS $$
  SELECT jsonb_build_object(
    -- nome igual ao SKU = nome por preencher
    'name', CASE WHEN nullif(btrim(p.sku), '') IS NOT NULL
                  AND lower(btrim(p.name)) = lower(btrim(p.sku)) THEN NULL ELSE p.name END,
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
      name                   = CASE WHEN x.j ? 'name' AND btrim(coalesce(x.j->>'name', '')) <> '' THEN btrim(x.j->>'name') ELSE p.name END,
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
         AND NOT (x.scope = 'product' AND x.key = 'name' AND x.source_kind = 'ai_rewrite')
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
