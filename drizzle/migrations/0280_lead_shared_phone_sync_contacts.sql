-- 1. Telefone partilhado: marca, motivo e autoria
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS shared_phone boolean NOT NULL DEFAULT false;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS shared_phone_reason text;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS shared_phone_confirmed_by uuid;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS shared_phone_confirmed_at timestamptz;
COMMENT ON COLUMN public.leads.shared_phone IS 'Lead criada à mão com um telefone já usado por outra lead ativa (outra pessoa com o mesmo telefone). Só lead_create_shared_phone a põe a true; nunca é fundida automaticamente.';
COMMENT ON COLUMN public.leads.shared_phone_reason IS 'Motivo escrito por quem criou a lead com telefone partilhado.';

CREATE INDEX IF NOT EXISTS contacts_ws_norm_phone_idx ON public.contacts (workspace_id, public.sj_norm_phone(phone)) WHERE phone IS NOT NULL;
CREATE INDEX IF NOT EXISTS contacts_ws_norm_whatsapp_idx ON public.contacts (workspace_id, public.sj_norm_phone(whatsapp_number)) WHERE whatsapp_number IS NOT NULL;

-- 2. Regra ao criar leads: exceção só para a lead que lead_create_shared_phone está a criar
CREATE OR REPLACE FUNCTION public.leads_phone_dedupe()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  d text := pg_trigger_depth()::text;
  v_np text;
  v_id uuid;
  v_name text;
  v_shared_ok boolean := NEW.id IS NOT NULL
    AND COALESCE(current_setting('fastcrm.shared_phone_lead_id', true), '') = NEW.id::text;
BEGIN
  PERFORM set_config('fastcrm.lead_dedupe_seen_' || d,
    (COALESCE(NULLIF(current_setting('fastcrm.lead_dedupe_seen_' || d, true), ''), '0')::int + 1)::text, true);

  -- A marca de telefone partilhado só vale quando vem da criação manual confirmada.
  IF NOT v_shared_ok THEN
    NEW.shared_phone := false;
    NEW.shared_phone_reason := NULL;
    NEW.shared_phone_confirmed_by := NULL;
    NEW.shared_phone_confirmed_at := NULL;
  END IF;

  IF NEW.phone IS NULL OR NEW.archived_at IS NOT NULL THEN RETURN NEW; END IF;
  IF v_shared_ok THEN RETURN NEW; END IF;
  IF COALESCE(current_setting('fastcrm.allow_duplicate_phone', true), '') = 'on' THEN RETURN NEW; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.lead_dedupe_settings s WHERE s.workspace_id = NEW.workspace_id AND s.phone_dedupe_enabled) THEN
    RETURN NEW;
  END IF;

  v_np := public.sj_norm_phone(NEW.phone);
  IF v_np IS NULL THEN RETURN NEW; END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('lead_phone:' || NEW.workspace_id::text || ':' || v_np, 0));

  SELECT l.id, l.name INTO v_id, v_name FROM public.leads l
   WHERE l.workspace_id = NEW.workspace_id AND l.archived_at IS NULL AND l.phone IS NOT NULL
     AND public.sj_norm_phone(l.phone) = v_np
   ORDER BY l.created_at LIMIT 1;
  IF v_id IS NULL THEN RETURN NEW; END IF;

  -- Mesma linha (upsert) ou regra única já existente (email, GHL): mantém o comportamento anterior.
  IF v_id = NEW.id
     OR EXISTS (SELECT 1 FROM public.leads x WHERE x.id = NEW.id)
     OR (NULLIF(NEW.email, '') IS NOT NULL AND EXISTS (SELECT 1 FROM public.leads x WHERE x.workspace_id = NEW.workspace_id AND x.email = NEW.email))
     OR (NEW.ghl_contact_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.leads x WHERE x.workspace_id = NEW.workspace_id AND x.ghl_contact_id = NEW.ghl_contact_id)) THEN
    RETURN NEW;
  END IF;

  PERFORM set_config('fastcrm.lead_dedupe_dups_' || d,
    (COALESCE(NULLIF(current_setting('fastcrm.lead_dedupe_dups_' || d, true), ''), '0')::int + 1)::text, true);
  PERFORM set_config('fastcrm.lead_dedupe_last_' || d, v_id::text || '|' || COALESCE(v_name, ''), true);

  INSERT INTO public.lead_duplicate_skips (workspace_id, existing_lead_id, norm_phone, attempted)
  VALUES (NEW.workspace_id, v_id, v_np,
          jsonb_build_object('name', NEW.name, 'email', NEW.email, 'phone', NEW.phone, 'source', NEW.source));
  RETURN NULL;
END;
$function$;

-- A marca não se altera à mão depois de criada.
CREATE OR REPLACE FUNCTION public.leads_shared_phone_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL THEN
    NEW.shared_phone := OLD.shared_phone;
    NEW.shared_phone_reason := OLD.shared_phone_reason;
    NEW.shared_phone_confirmed_by := OLD.shared_phone_confirmed_by;
    NEW.shared_phone_confirmed_at := OLD.shared_phone_confirmed_at;
  END IF;
  RETURN NEW;
END;
$function$;
DROP TRIGGER IF EXISTS leads_shared_phone_guard ON public.leads;
CREATE TRIGGER leads_shared_phone_guard
  BEFORE UPDATE OF shared_phone, shared_phone_reason, shared_phone_confirmed_by, shared_phone_confirmed_at ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.leads_shared_phone_guard();

-- 3. «Criar mesmo assim»: só criação manual por um utilizador com sessão, com motivo
CREATE OR REPLACE FUNCTION public.lead_create_shared_phone(p_lead jsonb, p_reason text)
RETURNS public.leads
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_ws uuid := NULLIF(p_lead->>'workspace_id', '')::uuid;
  v_reason text := btrim(regexp_replace(COALESCE(p_reason, ''), '\s+', ' ', 'g'));
  r public.leads;
  v_np text;
  v_existing uuid;
  v_existing_name text;
  v_id uuid := gen_random_uuid();
  v_row public.leads;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Esta opção só existe na criação manual feita por um utilizador.' USING ERRCODE = '42501';
  END IF;
  IF v_ws IS NULL OR NOT (public.is_workspace_member(v_uid, v_ws) OR public.is_super_admin(v_uid)) THEN
    RAISE EXCEPTION 'Sem acesso a este espaço de trabalho.' USING ERRCODE = '42501';
  END IF;
  IF length(v_reason) < 5 OR length(v_reason) > 500 THEN
    RAISE EXCEPTION 'Escreva o motivo (5 a 500 caracteres).' USING ERRCODE = '22023';
  END IF;

  r := jsonb_populate_record(NULL::public.leads, p_lead);
  IF NULLIF(btrim(COALESCE(r.name, '')), '') IS NULL OR length(r.name) > 200 THEN
    RAISE EXCEPTION 'Nome é obrigatório.' USING ERRCODE = '22023';
  END IF;
  v_np := public.sj_norm_phone(r.phone);
  IF v_np IS NULL THEN
    RAISE EXCEPTION 'Telefone inválido.' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('lead_phone:' || v_ws::text || ':' || v_np, 0));
  SELECT l.id, l.name INTO v_existing, v_existing_name FROM public.leads l
   WHERE l.workspace_id = v_ws AND l.archived_at IS NULL AND l.phone IS NOT NULL
     AND public.sj_norm_phone(l.phone) = v_np
   ORDER BY l.created_at LIMIT 1;
  IF v_existing IS NULL THEN
    RAISE EXCEPTION 'Este telefone já não está repetido. Crie a lead normalmente.' USING ERRCODE = 'P0001';
  END IF;

  PERFORM set_config('fastcrm.shared_phone_lead_id', v_id::text, true);
  INSERT INTO public.leads (
    id, workspace_id, created_by, lead_type, name, email, phone, source, status, tags, notes,
    linkedin_url, facebook_url, instagram_url, twitter_url, company_name, tax_id, website, industry,
    number_of_employees, annual_revenue, contact_person, contact_person_role,
    address, address_number, address_floor, city, postal_code, country,
    cae_codes, cae_description, legal_nature, capital_social, founding_date, region, county, parish, fax,
    about, activity_description, racius_url,
    shared_phone, shared_phone_reason, shared_phone_confirmed_by, shared_phone_confirmed_at
  ) VALUES (
    v_id, v_ws, v_uid, COALESCE(NULLIF(r.lead_type, ''), 'person'), btrim(r.name), NULLIF(btrim(COALESCE(r.email, '')), ''), r.phone,
    NULLIF(r.source, ''), COALESCE(NULLIF(r.status, ''), 'new'), COALESCE(r.tags, '{}'), NULLIF(r.notes, ''),
    r.linkedin_url, r.facebook_url, r.instagram_url, r.twitter_url, r.company_name, r.tax_id, r.website, r.industry,
    r.number_of_employees, r.annual_revenue, r.contact_person, r.contact_person_role,
    r.address, r.address_number, r.address_floor, r.city, r.postal_code, r.country,
    r.cae_codes, r.cae_description, r.legal_nature, r.capital_social, r.founding_date, r.region, r.county, r.parish, r.fax,
    r.about, r.activity_description, r.racius_url,
    true, v_reason, v_uid, now()
  );
  PERFORM set_config('fastcrm.shared_phone_lead_id', '', true);

  INSERT INTO public.entity_notes (workspace_id, entity_type, entity_id, content, note_type, created_by)
  VALUES (v_ws, 'lead', v_id,
          format('Lead criada com um telefone já usado pela lead «%s» (outra pessoa com o mesmo telefone). Motivo: %s',
                 COALESCE(NULLIF(v_existing_name, ''), 'sem nome'), v_reason),
          'text', v_uid);
  INSERT INTO public.activity_logs (workspace_id, user_id, table_name, record_id, action, new_data, module)
  VALUES (v_ws, v_uid, 'leads', v_id, 'shared_phone_create',
          jsonb_build_object('reason', v_reason, 'existing_lead_id', v_existing, 'norm_phone', v_np), 'crm-leads');

  SELECT * INTO v_row FROM public.leads WHERE id = v_id;
  RETURN v_row;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.lead_create_shared_phone(jsonb, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lead_create_shared_phone(jsonb, text) TO authenticated;

-- 4. Fusões: um grupo com telefone partilhado confirmado nunca é «seguro»
CREATE OR REPLACE FUNCTION public.lead_dedupe_classify(p_workspace uuid)
 RETURNS TABLE(norm_phone text, lead_id uuid, lead_count integer, group_class text, review_reason text, is_principal boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH a AS (
    SELECT l.id, l.name, l.created_at, l.first_contacted_at, l.contact_paused, l.contact_pause_hard, l.is_blocked, l.shared_phone,
           NULLIF(regexp_replace(COALESCE(l.tax_id, ''), '\D', '', 'g'), '') AS nif,
           public.sj_norm_phone(l.phone) AS np
      FROM public.leads l
     WHERE l.workspace_id = p_workspace AND l.archived_at IS NULL AND l.phone IS NOT NULL
  ), d AS (
    SELECT a.* FROM a WHERE a.np IN (SELECT np FROM a WHERE np IS NOT NULL GROUP BY np HAVING count(*) > 1)
  ), m AS (
    SELECT d.*,
           public.lead_dedupe_name_norm(d.name) AS nn,
           public.lead_dedupe_name_generic(d.name) AS generic,
           EXISTS (SELECT 1 FROM public.opportunities o WHERE o.lead_id = d.id) AS has_opp,
           EXISTS (SELECT 1 FROM public.task_sequence_enrollments e WHERE e.lead_id = d.id AND e.status IN ('active', 'paused')) AS has_enr,
           EXISTS (SELECT 1 FROM public.tasks t WHERE t.related_type = 'lead' AND t.related_id = d.id AND t.status = 'pending') AS has_pending,
           EXISTS (SELECT 1 FROM public.conversations c WHERE c.lead_id = d.id) AS has_conv
      FROM d
  ), r AS (
    SELECT m.*, row_number() OVER (PARTITION BY m.np
             ORDER BY m.has_opp DESC, m.has_enr DESC, m.has_pending DESC, m.has_conv DESC,
                      m.first_contacted_at DESC NULLS LAST, m.created_at ASC, m.id) AS rn
      FROM m
  ), g AS (
    SELECT r.np, count(*)::int AS n,
           COALESCE(array_agg(DISTINCT r.nn) FILTER (WHERE NOT r.generic), '{}') AS names,
           COALESCE(bool_or(r.nn ~ '(^| )(lda|limitada|unipessoal|sa|s a)( |$)') FILTER (WHERE NOT r.generic), false) AS has_legal,
           count(DISTINCT r.nif) FILTER (WHERE r.nif IS NOT NULL AND r.nif NOT IN ('999999990', '999999999', '000000000')) > 1 AS nif_diff,
           (count(DISTINCT COALESCE(r.contact_paused, false)) > 1
             OR count(DISTINCT COALESCE(r.contact_pause_hard, false)) > 1
             OR count(DISTINCT COALESCE(r.is_blocked, false)) > 1) AS pause_diff,
           bool_or(COALESCE(r.shared_phone, false)) AS shared,
           (array_agg(r.id) FILTER (WHERE r.rn = 1))[1] AS principal
      FROM r GROUP BY r.np
  ), c AS (
    SELECT g.*,
           CASE
             WHEN g.shared THEN 'telefone_partilhado'
             WHEN NOT public.lead_dedupe_names_safe(g.names) THEN 'nomes_diferentes'
             WHEN g.has_legal AND cardinality(g.names) > 1 THEN 'nomes_diferentes'
             WHEN g.nif_diff THEN 'nif_diferente'
             WHEN g.pause_diff THEN 'pausa_ou_bloqueio_so_numa_lead'
             WHEN EXISTS (
               SELECT 1 FROM r r2 JOIN public.task_sequence_enrollments e2 ON e2.lead_id = r2.id AND e2.status IN ('active', 'paused')
                WHERE r2.np = g.np AND r2.rn > 1
             ) THEN 'inscricao_ativa_noutra_lead'
           END AS reason
      FROM g
  )
  SELECT r.np, r.id, c.n, CASE WHEN c.reason IS NULL THEN 'safe' ELSE 'review' END, c.reason, (r.rn = 1)
    FROM r JOIN c ON c.np = r.np
$function$;

-- 5. Sincronização entre workspaces: lead de destino pelo telefone em qualquer formato
CREATE OR REPLACE FUNCTION public.crm_sync_lead_resolve(p_buyer uuid, p_src public.leads)
RETURNS uuid
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_tgt uuid;
  v_email text := NULLIF(lower(btrim(COALESCE(p_src.email, ''))), '');
  v_np text := public.sj_norm_phone(p_src.phone);
BEGIN
  IF EXISTS (SELECT 1 FROM public.lead_dedupe_settings s WHERE s.workspace_id = p_buyer AND s.phone_dedupe_enabled) THEN
    IF v_email IS NOT NULL THEN
      SELECT t.id INTO v_tgt FROM public.leads t
       WHERE t.workspace_id = p_buyer AND t.archived_at IS NULL AND t.email IS NOT NULL AND lower(btrim(t.email)) = v_email
       ORDER BY t.created_at LIMIT 1;
    END IF;
    -- Telefone partilhado por várias leads ativas: prefere a do mesmo nome.
    IF v_tgt IS NULL AND v_np IS NOT NULL THEN
      SELECT t.id INTO v_tgt FROM public.leads t
       WHERE t.workspace_id = p_buyer AND t.archived_at IS NULL AND t.phone IS NOT NULL AND public.sj_norm_phone(t.phone) = v_np
       ORDER BY (public.lead_dedupe_name_norm(t.name) = public.lead_dedupe_name_norm(p_src.name)) DESC NULLS LAST, t.created_at
       LIMIT 1;
    END IF;
    -- Lead arquivada por fusão: segue até à principal.
    IF v_tgt IS NULL THEN
      SELECT f.id INTO v_tgt FROM public.lead_find_existing(p_buyer, p_src.email, p_src.phone) f LIMIT 1;
    END IF;
  END IF;
  IF v_tgt IS NULL THEN
    SELECT t.id INTO v_tgt FROM public.leads t WHERE t.workspace_id = p_buyer
      AND ((NULLIF(p_src.email,'') IS NOT NULL AND lower(t.email) = lower(p_src.email)) OR (NULLIF(p_src.phone,'') IS NOT NULL AND t.phone = p_src.phone))
      ORDER BY t.created_at LIMIT 1;
  END IF;
  RETURN v_tgt;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.crm_sync_lead_resolve(uuid, public.leads) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.crm_sync_lead_resolve(uuid, public.leads) TO service_role;

-- Liga à lead existente (só preenche campos vazios) ou cria a cópia quando não existe nenhuma.
CREATE OR REPLACE FUNCTION public.crm_sync_lead_apply(p_buyer uuid, p_label text, p_src public.leads, p_tgt uuid)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_tgt uuid := p_tgt;
BEGIN
  IF v_tgt IS NULL THEN
    v_tgt := public.crm_sync_lead_resolve(p_buyer, p_src);
  END IF;
  IF v_tgt IS NULL THEN
    INSERT INTO public.leads (workspace_id, name, email, phone, company_name, tax_id, notes, status, lead_type, source, tags)
    VALUES (p_buyer, p_src.name, p_src.email, p_src.phone, p_src.company_name, p_src.tax_id, p_src.notes, p_src.status, p_src.lead_type, p_label, ARRAY[p_label])
    RETURNING id INTO v_tgt;
  ELSE
    UPDATE public.leads SET
      name = COALESCE(NULLIF(name,''), p_src.name), email = COALESCE(NULLIF(email,''), p_src.email), phone = COALESCE(NULLIF(phone,''), p_src.phone),
      company_name = COALESCE(NULLIF(company_name,''), p_src.company_name), tax_id = COALESCE(NULLIF(tax_id,''), p_src.tax_id),
      tags = CASE WHEN p_label = ANY(COALESCE(tags,'{}')) THEN tags ELSE array_append(COALESCE(tags,'{}'), p_label) END
    WHERE id = v_tgt;
  END IF;
  RETURN v_tgt;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.crm_sync_lead_apply(uuid, text, public.leads, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.crm_sync_lead_apply(uuid, text, public.leads, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.crm_sync_to_linked_workspace()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE l record; tgt uuid; et text; src_label text; comp_tgt uuid; nif text;
BEGIN
  IF pg_trigger_depth() > 1 THEN RETURN NEW; END IF;
  IF TG_TABLE_NAME = 'leads' AND current_setting('fastcrm.merge_skip_crm_sync_workspace', true) = NEW.workspace_id::text THEN RETURN NEW; END IF;
  et := CASE TG_TABLE_NAME WHEN 'companies' THEN 'company' WHEN 'contacts' THEN 'contact' ELSE 'lead' END;
  FOR l IN SELECT * FROM public.workspace_supply_links WHERE supplier_workspace_id = NEW.workspace_id AND active AND sync_crm LOOP
    src_label := l.origin_label;
    SELECT target_id INTO tgt FROM public.workspace_record_links WHERE link_id = l.id AND entity_type = et AND source_id = NEW.id;

    IF et = 'company' THEN
      nif := NULLIF(btrim(NEW.tax_id),'');
      IF nif IN ('999999990','999999999','000000000') THEN nif := NULL; END IF;
      IF tgt IS NULL AND nif IS NOT NULL THEN
        SELECT id INTO tgt FROM public.companies WHERE workspace_id = l.buyer_workspace_id AND tax_id = nif ORDER BY created_at LIMIT 1;
      END IF;
      IF tgt IS NULL THEN
        INSERT INTO public.companies (workspace_id, name, tax_id, email, phone, notes, address, city, postal_code, country, website, source, tags, created_by)
        VALUES (l.buyer_workspace_id, NEW.name, NEW.tax_id, NEW.email, NEW.phone, NEW.notes, NEW.address, NEW.city, NEW.postal_code, NEW.country, NEW.website, src_label, ARRAY[src_label], NEW.created_by)
        RETURNING id INTO tgt;
      ELSE
        UPDATE public.companies SET
          name = COALESCE(NULLIF(name,''), NEW.name), email = COALESCE(NULLIF(email,''), NEW.email), phone = COALESCE(NULLIF(phone,''), NEW.phone),
          tax_id = COALESCE(NULLIF(tax_id,''), NEW.tax_id), address = COALESCE(NULLIF(address,''), NEW.address), city = COALESCE(NULLIF(city,''), NEW.city),
          postal_code = COALESCE(NULLIF(postal_code,''), NEW.postal_code), country = COALESCE(NULLIF(country,''), NEW.country), website = COALESCE(NULLIF(website,''), NEW.website),
          tags = CASE WHEN src_label = ANY(COALESCE(tags,'{}')) THEN tags ELSE array_append(COALESCE(tags,'{}'), src_label) END
        WHERE id = tgt;
      END IF;

    ELSIF et = 'contact' THEN
      IF tgt IS NULL THEN
        SELECT id INTO tgt FROM public.contacts WHERE workspace_id = l.buyer_workspace_id AND archived_at IS NULL
          AND ((NULLIF(NEW.email,'') IS NOT NULL AND lower(email) = lower(NEW.email)) OR (NULLIF(NEW.phone,'') IS NOT NULL AND phone = NEW.phone))
          ORDER BY created_at LIMIT 1;
      END IF;
      IF NEW.company_id IS NOT NULL THEN
        SELECT target_id INTO comp_tgt FROM public.workspace_record_links WHERE link_id = l.id AND entity_type = 'company' AND source_id = NEW.company_id;
      END IF;
      IF tgt IS NULL THEN
        INSERT INTO public.contacts (workspace_id, name, first_name, last_name, email, phone, notes, company_id, tax_id, address, city, postal_code, country, job_title, birth_date, source, tags, created_by)
        VALUES (l.buyer_workspace_id, NEW.name, NEW.first_name, NEW.last_name, NEW.email, NEW.phone, NEW.notes, comp_tgt, NEW.tax_id, NEW.address, NEW.city, NEW.postal_code, NEW.country, NEW.job_title, NEW.birth_date, src_label, ARRAY[src_label], NEW.created_by)
        RETURNING id INTO tgt;
      ELSE
        UPDATE public.contacts SET
          name = COALESCE(NULLIF(name,''), NEW.name), email = COALESCE(NULLIF(email,''), NEW.email), phone = COALESCE(NULLIF(phone,''), NEW.phone),
          company_id = COALESCE(company_id, comp_tgt), tax_id = COALESCE(NULLIF(tax_id,''), NEW.tax_id),
          address = COALESCE(NULLIF(address,''), NEW.address), city = COALESCE(NULLIF(city,''), NEW.city), postal_code = COALESCE(NULLIF(postal_code,''), NEW.postal_code),
          country = COALESCE(NULLIF(country,''), NEW.country), job_title = COALESCE(NULLIF(job_title,''), NEW.job_title), birth_date = COALESCE(birth_date, NEW.birth_date),
          tags = CASE WHEN src_label = ANY(COALESCE(tags,'{}')) THEN tags ELSE array_append(COALESCE(tags,'{}'), src_label) END
        WHERE id = tgt;
      END IF;

    ELSE
      tgt := public.crm_sync_lead_apply(l.buyer_workspace_id, src_label, NEW, tgt);
    END IF;

    INSERT INTO public.workspace_record_links (link_id, entity_type, source_id, target_id)
    VALUES (l.id, et, NEW.id, tgt) ON CONFLICT (link_id, entity_type, source_id) DO NOTHING;
    tgt := NULL; comp_tgt := NULL;
  END LOOP;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'crm_sync_to_linked_workspace % falhou: %', TG_TABLE_NAME, SQLSTATE;
  RETURN NEW;
END $function$;

-- Volta a processar as leads de origem que ficaram sem ligação (cópias recusadas).
CREATE OR REPLACE FUNCTION public.crm_sync_reprocess_unlinked_leads(p_buyer uuid, p_dry_run boolean DEFAULT true)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  l record; s public.leads; v_tgt uuid;
  v_pending int := 0; v_linked int := 0; v_created int := 0; v_failed int := 0;
  v_errors jsonb := '[]'::jsonb;
BEGIN
  PERFORM public._lead_merge_require_privileged();
  FOR l IN SELECT * FROM public.workspace_supply_links WHERE buyer_workspace_id = p_buyer AND active AND sync_crm LOOP
    FOR s IN SELECT x.* FROM public.leads x
              WHERE x.workspace_id = l.supplier_workspace_id
                AND NOT EXISTS (SELECT 1 FROM public.workspace_record_links r
                                 WHERE r.link_id = l.id AND r.entity_type = 'lead' AND r.source_id = x.id)
              ORDER BY x.created_at LOOP
      v_pending := v_pending + 1;
      v_tgt := public.crm_sync_lead_resolve(l.buyer_workspace_id, s);
      IF p_dry_run THEN
        IF v_tgt IS NULL THEN v_created := v_created + 1; ELSE v_linked := v_linked + 1; END IF;
        CONTINUE;
      END IF;
      BEGIN
        IF v_tgt IS NULL THEN v_created := v_created + 1; ELSE v_linked := v_linked + 1; END IF;
        v_tgt := public.crm_sync_lead_apply(l.buyer_workspace_id, l.origin_label, s, v_tgt);
        INSERT INTO public.workspace_record_links (link_id, entity_type, source_id, target_id)
        VALUES (l.id, 'lead', s.id, v_tgt) ON CONFLICT (link_id, entity_type, source_id) DO NOTHING;
      EXCEPTION WHEN OTHERS THEN
        v_failed := v_failed + 1;
        IF jsonb_array_length(v_errors) < 20 THEN
          v_errors := v_errors || jsonb_build_object('source_lead_id', s.id, 'sqlstate', SQLSTATE);
        END IF;
      END;
    END LOOP;
  END LOOP;
  RETURN jsonb_build_object('dry_run', p_dry_run, 'pending', v_pending,
    'linked_to_existing', v_linked, 'created_new', v_created, 'failed', v_failed, 'errors', v_errors);
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.crm_sync_reprocess_unlinked_leads(uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.crm_sync_reprocess_unlinked_leads(uuid, boolean) TO service_role;

-- 6. Contacto existente pelo telefone em qualquer formato (WhatsApp)
CREATE OR REPLACE FUNCTION public.contact_find_by_phone(p_workspace uuid, p_phone text)
RETURNS TABLE(id uuid, name text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_np text := public.sj_norm_phone(p_phone);
BEGIN
  IF v_np IS NULL THEN RETURN; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.lead_dedupe_settings s WHERE s.workspace_id = p_workspace AND s.phone_dedupe_enabled) THEN
    RETURN;
  END IF;
  RETURN QUERY
    SELECT c.id, c.name FROM public.contacts c
     WHERE c.workspace_id = p_workspace AND c.archived_at IS NULL AND c.deleted_at IS NULL
       AND ((c.phone IS NOT NULL AND public.sj_norm_phone(c.phone) = v_np)
         OR (c.whatsapp_number IS NOT NULL AND public.sj_norm_phone(c.whatsapp_number) = v_np))
     ORDER BY c.created_at LIMIT 1;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.contact_find_by_phone(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.contact_find_by_phone(uuid, text) TO service_role;