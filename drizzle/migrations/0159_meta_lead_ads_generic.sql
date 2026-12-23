-- Meta Lead Ads genérico: qualquer workspace liga as suas Páginas e os formulários
-- (anúncios de leads) entram como leads no CRM. Generaliza o fluxo ENSI (0146–0150),
-- que continua a tratar o seu próprio formulário sem alterações.

CREATE TABLE IF NOT EXISTS public.meta_lead_pages (
  page_id text PRIMARY KEY CHECK (page_id ~ '^[0-9]{1,64}$'),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  page_name text,
  -- Token de Página: só service_role lê esta tabela (sem políticas para utilizadores).
  page_access_token text,
  token_expires_at timestamptz,
  accept_all_forms boolean NOT NULL DEFAULT true,
  default_tags text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  subscribed_at timestamptz,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS meta_lead_pages_workspace_idx ON public.meta_lead_pages (workspace_id);

CREATE TABLE IF NOT EXISTS public.meta_lead_forms (
  form_id text PRIMARY KEY CHECK (form_id ~ '^[0-9]{1,64}$'),
  page_id text NOT NULL REFERENCES public.meta_lead_pages(page_id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  form_name text,
  form_status text,
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  enabled boolean NOT NULL DEFAULT true,
  tags text[] NOT NULL DEFAULT '{}',
  leads_count integer NOT NULL DEFAULT 0,
  last_lead_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS meta_lead_forms_workspace_idx ON public.meta_lead_forms (workspace_id, page_id);

CREATE TABLE IF NOT EXISTS public.meta_lead_ads_receipts (
  lead_id_external text PRIMARY KEY CHECK (lead_id_external ~ '^[0-9]{1,64}$'),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  page_id text NOT NULL,
  form_id text NOT NULL,
  meta_lead_id uuid NOT NULL UNIQUE REFERENCES public.meta_leads(id) ON DELETE CASCADE,
  lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
  disposition text NOT NULL CHECK (disposition IN ('created', 'reused', 'ambiguous')),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.meta_lead_pages, public.meta_lead_forms, public.meta_lead_ads_receipts TO service_role;
REVOKE ALL ON public.meta_lead_pages, public.meta_lead_forms, public.meta_lead_ads_receipts FROM PUBLIC, anon, authenticated;
ALTER TABLE public.meta_lead_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meta_lead_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meta_lead_ads_receipts ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.meta_lead_ads_ingest(
  p_workspace_id uuid, p_page_id text, p_form_id text, p_lead_id_external text,
  p_campaign_id text, p_adset_id text, p_ad_id text,
  p_raw_payload jsonb, p_normalized_payload jsonb,
  p_notes text, p_tags text[], p_received_at timestamptz
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public, pg_temp AS $$
DECLARE
  v_owner uuid; v_full_name text; v_email text; v_phone text; v_phone_digits text;
  v_matches uuid[]; v_lead uuid; v_meta_lead uuid; v_disposition text; v_lock_key text;
  v_notes text; v_tags text[]; v_form_enabled boolean;
  v_receipt public.meta_lead_ads_receipts%ROWTYPE;
BEGIN
  IF p_workspace_id IS NULL OR p_page_id IS NULL OR p_form_id IS NULL OR p_lead_id_external IS NULL THEN
    RAISE EXCEPTION 'MLA_MISSING_REQUIRED_ID'; END IF;
  IF p_page_id !~ '^[0-9]{1,64}$' OR p_form_id !~ '^[0-9]{1,64}$' OR p_lead_id_external !~ '^[0-9]{1,64}$' THEN
    RAISE EXCEPTION 'MLA_INVALID_TARGET'; END IF;
  -- O formulário ENSI tem o seu próprio fluxo; nunca entra por aqui (evita duplicados).
  IF p_form_id = '29967420322844561' THEN RAISE EXCEPTION 'MLA_INVALID_TARGET'; END IF;
  IF jsonb_typeof(p_raw_payload) IS DISTINCT FROM 'object' OR jsonb_typeof(p_normalized_payload) IS DISTINCT FROM 'object'
     OR length(p_raw_payload::text) > 100000 OR length(p_normalized_payload::text) > 20000 THEN
    RAISE EXCEPTION 'MLA_INVALID_PAYLOAD'; END IF;
  IF (p_campaign_id IS NOT NULL AND p_campaign_id !~ '^[0-9]{1,64}$') OR (p_adset_id IS NOT NULL AND p_adset_id !~ '^[0-9]{1,64}$')
     OR (p_ad_id IS NOT NULL AND p_ad_id !~ '^[0-9]{1,64}$') THEN
    RAISE EXCEPTION 'MLA_INVALID_ATTRIBUTION'; END IF;

  -- A Página tem de estar ligada e ativa neste workspace, e o formulário ativo.
  PERFORM 1 FROM public.meta_lead_pages p
  WHERE p.page_id = p_page_id AND p.workspace_id = p_workspace_id AND p.is_active;
  IF NOT FOUND THEN RAISE EXCEPTION 'MLA_INVALID_PAGE'; END IF;
  SELECT f.enabled INTO v_form_enabled FROM public.meta_lead_forms f
  WHERE f.form_id = p_form_id AND f.page_id = p_page_id AND f.workspace_id = p_workspace_id;
  IF v_form_enabled IS DISTINCT FROM true THEN RAISE EXCEPTION 'MLA_INVALID_FORM'; END IF;

  v_full_name := nullif(left(btrim(coalesce(p_normalized_payload->>'full_name', '')), 200), '');
  v_email := nullif(lower(left(btrim(coalesce(p_normalized_payload->>'email', '')), 320)), '');
  v_phone := nullif(left(btrim(coalesce(p_normalized_payload->>'phone_number', '')), 40), '');
  v_phone_digits := nullif(regexp_replace(coalesce(v_phone, ''), '\D', '', 'g'), '');
  IF v_email IS NOT NULL AND v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN v_email := NULL; END IF;
  IF v_phone_digits IS NOT NULL AND (length(v_phone_digits) < 7 OR length(v_phone_digits) > 15) THEN
    v_phone := NULL; v_phone_digits := NULL; END IF;
  IF v_email IS NULL AND v_phone_digits IS NULL THEN RAISE EXCEPTION 'MLA_NO_CONTACT_DATA'; END IF;

  SELECT wm.user_id INTO v_owner FROM public.workspace_members wm
  WHERE wm.workspace_id = p_workspace_id AND wm.role = 'owner' ORDER BY wm.created_at, wm.user_id LIMIT 1;
  IF v_owner IS NULL THEN RAISE EXCEPTION 'MLA_WORKSPACE_OWNER_MISSING'; END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('meta-lead-ads:' || p_lead_id_external, 0));
  SELECT * INTO v_receipt FROM public.meta_lead_ads_receipts WHERE lead_id_external = p_lead_id_external;
  IF FOUND THEN
    IF v_receipt.workspace_id <> p_workspace_id OR v_receipt.page_id <> p_page_id OR v_receipt.form_id <> p_form_id THEN
      RAISE EXCEPTION 'MLA_IDEMPOTENCY_CONFLICT'; END IF;
    RETURN jsonb_build_object('status','duplicate','meta_lead_id',v_receipt.meta_lead_id,'lead_id',v_receipt.lead_id,'disposition',v_receipt.disposition);
  END IF;

  -- Ordem estável entre leads distintos que partilham email ou telefone.
  FOR v_lock_key IN SELECT DISTINCT k FROM (VALUES
      (CASE WHEN v_email IS NOT NULL THEN 'email:' || v_email END),
      (CASE WHEN v_phone_digits IS NOT NULL THEN 'phone:' || v_phone_digits END)) t(k)
    WHERE k IS NOT NULL ORDER BY k
  LOOP
    PERFORM pg_advisory_xact_lock(hashtextextended('meta-lead-ads-lead:' || p_workspace_id::text || ':' || v_lock_key, 0));
  END LOOP;

  v_notes := left(coalesce(nullif(btrim(p_notes), ''), 'Lead de anúncio Meta'), 8000);
  SELECT coalesce(array_agg(DISTINCT left(btrim(t), 60)), '{}') INTO v_tags
  FROM unnest(ARRAY['Meta Lead Ads'] || coalesce(p_tags[1:10], '{}')) t WHERE btrim(coalesce(t, '')) <> '';

  SELECT array_agg(l.id ORDER BY l.archived_at NULLS FIRST, l.created_at) INTO v_matches FROM public.leads l
  WHERE l.workspace_id = p_workspace_id AND (
    (v_email IS NOT NULL AND lower(btrim(coalesce(l.email,''))) = v_email)
    OR (v_phone_digits IS NOT NULL AND regexp_replace(coalesce(l.phone,''), '\D', '', 'g') = v_phone_digits));

  IF coalesce(cardinality(v_matches),0) >= 1 THEN
    v_lead := v_matches[1];
    v_disposition := CASE WHEN cardinality(v_matches) > 1 THEN 'ambiguous' ELSE 'reused' END;
    UPDATE public.leads SET
      notes = concat_ws(E'\n\n---\n', nullif(notes,''), v_notes),
      tags = (SELECT coalesce(array_agg(DISTINCT t), '{}') FROM unnest(coalesce(tags, '{}') || v_tags) t),
      updated_at = now()
    WHERE id = v_lead;
  ELSE
    INSERT INTO public.leads (workspace_id, created_by, name, email, phone, source, status, tags, notes, lead_type)
    VALUES (p_workspace_id, v_owner, coalesce(v_full_name, v_email, v_phone), v_email, v_phone,
      'meta_lead_ads', 'new', v_tags, v_notes, 'person')
    RETURNING id INTO v_lead;
    v_disposition := 'created';
  END IF;

  INSERT INTO public.meta_leads (workspace_id, page_id, form_id, lead_id_external, campaign_id, adset_id, ad_id, platform,
    raw_payload_json, normalized_payload_json, dedupe_key, processing_status, lead_id, error_message, received_at, processed_at)
  VALUES (p_workspace_id, p_page_id, p_form_id, p_lead_id_external, p_campaign_id, p_adset_id, p_ad_id, 'facebook',
    p_raw_payload, p_normalized_payload, nullif(concat_ws('|', v_email, v_phone_digits), ''), 'processed', v_lead,
    CASE WHEN v_disposition = 'ambiguous' THEN 'ambiguous_lead_match' END, coalesce(p_received_at, now()), now())
  RETURNING id INTO v_meta_lead;

  INSERT INTO public.meta_lead_ads_receipts (lead_id_external, workspace_id, page_id, form_id, meta_lead_id, lead_id, disposition)
  VALUES (p_lead_id_external, p_workspace_id, p_page_id, p_form_id, v_meta_lead, v_lead, v_disposition);

  UPDATE public.meta_lead_forms SET leads_count = leads_count + 1,
    last_lead_at = greatest(coalesce(last_lead_at, '-infinity'::timestamptz), coalesce(p_received_at, now())), updated_at = now()
  WHERE form_id = p_form_id;

  RETURN jsonb_build_object('status','accepted','meta_lead_id',v_meta_lead,'lead_id',v_lead,'disposition',v_disposition);
END;
$$;

REVOKE ALL ON FUNCTION public.meta_lead_ads_ingest(uuid, text, text, text, text, text, text, jsonb, jsonb, text, text[], timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.meta_lead_ads_ingest(uuid, text, text, text, text, text, text, jsonb, jsonb, text, text[], timestamptz) TO service_role;
