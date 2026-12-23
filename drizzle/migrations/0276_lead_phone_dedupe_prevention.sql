-- 1. Lead principal de uma fusão + pesquisa por telefone normalizado
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS merged_into_lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL;
COMMENT ON COLUMN public.leads.merged_into_lead_id IS 'Lead principal para onde esta lead (arquivada com archive_reason = merged_duplicate) foi fundida.';
CREATE INDEX IF NOT EXISTS leads_merged_into_lead_id_idx ON public.leads (merged_into_lead_id) WHERE merged_into_lead_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS leads_ws_norm_phone_idx ON public.leads (workspace_id, public.sj_norm_phone(phone)) WHERE phone IS NOT NULL;

-- 2. Em que workspaces a regra está ligada
CREATE TABLE public.lead_dedupe_settings (
  workspace_id uuid PRIMARY KEY REFERENCES public.workspaces(id) ON DELETE CASCADE,
  phone_dedupe_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.lead_dedupe_settings TO authenticated;
GRANT ALL ON public.lead_dedupe_settings TO service_role;
ALTER TABLE public.lead_dedupe_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read lead dedupe settings" ON public.lead_dedupe_settings FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin((SELECT auth.uid()))));

INSERT INTO public.lead_dedupe_settings (workspace_id) VALUES ('430c7917-8398-4c71-9c2d-d39389ad04e5');

-- 3. Linhas ignoradas por telefone repetido (importações em massa)
CREATE TABLE public.lead_duplicate_skips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  existing_lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
  norm_phone text NOT NULL,
  attempted jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lead_duplicate_skips_ws_created_idx ON public.lead_duplicate_skips (workspace_id, created_at DESC);
CREATE INDEX lead_duplicate_skips_existing_lead_idx ON public.lead_duplicate_skips (existing_lead_id);
GRANT SELECT ON public.lead_duplicate_skips TO authenticated;
GRANT ALL ON public.lead_duplicate_skips TO service_role;
ALTER TABLE public.lead_duplicate_skips ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read lead duplicate skips" ON public.lead_duplicate_skips FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin((SELECT auth.uid()))));

-- 4. Pesquisa de lead existente (email, telefone normalizado, leads fundidas -> principal)
CREATE OR REPLACE FUNCTION public.lead_find_existing(p_workspace uuid, p_email text, p_phone text)
RETURNS TABLE(id uuid, name text, matched_by text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_email text := NULLIF(lower(btrim(COALESCE(p_email, ''))), '');
  v_np text := public.sj_norm_phone(p_phone);
  v_id uuid;
  v_name text;
BEGIN
  IF v_email IS NOT NULL THEN
    SELECT l.id, l.name INTO v_id, v_name FROM public.leads l
     WHERE l.workspace_id = p_workspace AND l.archived_at IS NULL AND l.email IS NOT NULL AND lower(btrim(l.email)) = v_email
     ORDER BY l.created_at LIMIT 1;
    IF v_id IS NOT NULL THEN RETURN QUERY SELECT v_id, v_name, 'email'::text; RETURN; END IF;
  END IF;

  IF v_np IS NOT NULL THEN
    SELECT l.id, l.name INTO v_id, v_name FROM public.leads l
     WHERE l.workspace_id = p_workspace AND l.archived_at IS NULL AND l.phone IS NOT NULL AND public.sj_norm_phone(l.phone) = v_np
     ORDER BY l.created_at LIMIT 1;
    IF v_id IS NOT NULL THEN RETURN QUERY SELECT v_id, v_name, 'phone'::text; RETURN; END IF;
  END IF;

  -- Lead arquivada por fusão: devolve a principal.
  SELECT p.id, p.name INTO v_id, v_name
    FROM public.leads l JOIN public.leads p ON p.id = l.merged_into_lead_id AND p.archived_at IS NULL
   WHERE l.workspace_id = p_workspace AND l.merged_into_lead_id IS NOT NULL
     AND ((v_email IS NOT NULL AND l.email IS NOT NULL AND lower(btrim(l.email)) = v_email)
       OR (v_np IS NOT NULL AND l.phone IS NOT NULL AND public.sj_norm_phone(l.phone) = v_np))
   ORDER BY l.archived_at DESC LIMIT 1;
  IF v_id IS NOT NULL THEN RETURN QUERY SELECT v_id, v_name, 'merged'::text; END IF;
  RETURN;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.lead_find_existing(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lead_find_existing(uuid, text, text) TO service_role;

-- 5. Regra ao criar leads
CREATE OR REPLACE FUNCTION public.leads_phone_dedupe_reset()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE d text := pg_trigger_depth()::text;
BEGIN
  PERFORM set_config('fastcrm.lead_dedupe_seen_' || d, '0', true);
  PERFORM set_config('fastcrm.lead_dedupe_dups_' || d, '0', true);
  PERFORM set_config('fastcrm.lead_dedupe_last_' || d, '', true);
  RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.leads_phone_dedupe()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  d text := pg_trigger_depth()::text;
  v_np text;
  v_id uuid;
  v_name text;
BEGIN
  PERFORM set_config('fastcrm.lead_dedupe_seen_' || d,
    (COALESCE(NULLIF(current_setting('fastcrm.lead_dedupe_seen_' || d, true), ''), '0')::int + 1)::text, true);

  IF NEW.phone IS NULL OR NEW.archived_at IS NOT NULL THEN RETURN NEW; END IF;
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

CREATE OR REPLACE FUNCTION public.leads_phone_dedupe_finish()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE
  d text := pg_trigger_depth()::text;
  v_seen int := COALESCE(NULLIF(current_setting('fastcrm.lead_dedupe_seen_' || d, true), ''), '0')::int;
  v_dups int := COALESCE(NULLIF(current_setting('fastcrm.lead_dedupe_dups_' || d, true), ''), '0')::int;
  v_last text := COALESCE(current_setting('fastcrm.lead_dedupe_last_' || d, true), '');
BEGIN
  -- Criação isolada: recusa com mensagem clara. Importação com várias linhas: a linha fica registada e as outras entram.
  IF v_seen = 1 AND v_dups = 1 THEN
    RAISE EXCEPTION 'Já existe uma lead ativa com este telefone: %', COALESCE(NULLIF(substr(v_last, 38), ''), 'sem nome')
      USING ERRCODE = '23505',
            DETAIL = 'existing_lead_id=' || left(v_last, 36),
            HINT = 'Abra a lead existente em vez de criar outra.',
            CONSTRAINT = 'leads_phone_active_unique';
  END IF;
  RETURN NULL;
END;
$function$;

CREATE TRIGGER a_leads_phone_dedupe_reset BEFORE INSERT ON public.leads
  FOR EACH STATEMENT EXECUTE FUNCTION public.leads_phone_dedupe_reset();
CREATE TRIGGER a_leads_phone_dedupe BEFORE INSERT ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.leads_phone_dedupe();
CREATE TRIGGER z_leads_phone_dedupe_finish AFTER INSERT ON public.leads
  FOR EACH STATEMENT EXECUTE FUNCTION public.leads_phone_dedupe_finish();