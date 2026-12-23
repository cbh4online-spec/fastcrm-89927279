-- Meta Lead Ads: seguimento automático de cada lead recebido, configurável por Página.
--  • tarefa «Responder ao lead» para o responsável (por omissão: ligada, prazo de 1 hora);
--  • aviso quando a pessoa já existe como Contacto (por omissão: ligado);
--  • oportunidade no funil predefinido (por omissão: desligada).
-- Corre na mesma transação da entrada do lead; uma falha aqui nunca impede o lead de entrar.

ALTER TABLE public.meta_lead_pages
  ADD COLUMN IF NOT EXISTS create_task boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS task_due_hours integer NOT NULL DEFAULT 1 CHECK (task_due_hours BETWEEN 1 AND 168),
  ADD COLUMN IF NOT EXISTS check_contacts boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS create_opportunity boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.meta_lead_ads_followup()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public, pg_temp AS $$
DECLARE
  v_page public.meta_lead_pages%ROWTYPE;
  v_lead public.leads%ROWTYPE;
  v_form_name text; v_owner uuid; v_assignee uuid; v_email text; v_phone_digits text;
  v_contact uuid; v_contact_name text; v_title text; v_pipeline uuid; v_stage uuid; v_failed text[] := '{}';
BEGIN
  IF NEW.lead_id IS NULL THEN RETURN NEW; END IF;
  SELECT * INTO v_page FROM public.meta_lead_pages WHERE page_id = NEW.page_id AND workspace_id = NEW.workspace_id;
  IF NOT FOUND THEN RETURN NEW; END IF;
  SELECT * INTO v_lead FROM public.leads WHERE id = NEW.lead_id AND workspace_id = NEW.workspace_id;
  IF NOT FOUND THEN RETURN NEW; END IF;

  SELECT coalesce(nullif(btrim(f.form_name), ''), 'Formulário ' || NEW.form_id) INTO v_form_name
  FROM public.meta_lead_forms f WHERE f.form_id = NEW.form_id;
  v_form_name := coalesce(v_form_name, 'Formulário ' || NEW.form_id);
  SELECT wm.user_id INTO v_owner FROM public.workspace_members wm
  WHERE wm.workspace_id = NEW.workspace_id AND wm.role = 'owner' ORDER BY wm.created_at, wm.user_id LIMIT 1;
  v_assignee := coalesce(v_lead.assigned_to, v_owner);
  v_email := nullif(lower(btrim(coalesce(v_lead.email, ''))), '');
  v_phone_digits := nullif(regexp_replace(coalesce(v_lead.phone, ''), '\D', '', 'g'), '');

  -- 1. A pessoa já é Contacto? Fica assinalado no lead, sem alterar o contacto.
  IF v_page.check_contacts THEN
    BEGIN
      SELECT c.id, c.name INTO v_contact, v_contact_name FROM public.contacts c
      WHERE c.workspace_id = NEW.workspace_id AND c.deleted_at IS NULL AND (
        (v_email IS NOT NULL AND lower(btrim(coalesce(c.email, ''))) = v_email)
        -- Telefones comparam-se pelos últimos 9 dígitos, para «912 345 678» coincidir com «+351912345678».
        OR (length(v_phone_digits) >= 9 AND right(regexp_replace(coalesce(c.phone, ''), '\D', '', 'g'), 9) = right(v_phone_digits, 9)))
      ORDER BY c.created_at LIMIT 1;
      IF v_contact IS NOT NULL THEN
        UPDATE public.meta_leads SET contact_id = v_contact WHERE id = NEW.meta_lead_id;
        UPDATE public.leads SET
          tags = (SELECT coalesce(array_agg(DISTINCT t), '{}') FROM unnest(coalesce(tags, '{}') || ARRAY['Já é contacto']) t),
          notes = CASE WHEN coalesce(notes, '') LIKE '%Já existe como contacto:%' THEN notes
            ELSE concat_ws(E'\n\n', nullif(notes, ''), 'Já existe como contacto: ' || coalesce(v_contact_name, 'sem nome')) END
        WHERE id = NEW.lead_id;
      END IF;
    EXCEPTION WHEN OTHERS THEN v_failed := array_append(v_failed, 'contacto:' || SQLSTATE);
    END;
  END IF;

  -- 2. Tarefa de resposta rápida (uma só pendente por lead e formulário).
  IF v_page.create_task AND v_assignee IS NOT NULL THEN
    BEGIN
      v_title := left('Responder ao lead Meta: ' || coalesce(v_lead.name, v_email, v_lead.phone, 'sem nome'), 200);
      IF NOT EXISTS (SELECT 1 FROM public.tasks t WHERE t.workspace_id = NEW.workspace_id AND t.related_type = 'lead'
          AND t.related_id::text = NEW.lead_id::text AND t.status = 'pending' AND t.title = v_title) THEN
        INSERT INTO public.tasks (workspace_id, title, description, related_type, related_id, assigned_to, created_by, due_at, priority, status)
        VALUES (NEW.workspace_id, v_title,
          left('Preencheu o formulário «' || v_form_name || '» num anúncio Meta. Responder o mais depressa possível.'
            || coalesce(E'\nTelefone: ' || v_lead.phone, '') || coalesce(E'\nEmail: ' || v_email, '')
            || CASE WHEN v_contact IS NOT NULL THEN E'\nJá existe como contacto: ' || coalesce(v_contact_name, 'sem nome') ELSE '' END, 2000),
          'lead', NEW.lead_id, v_assignee, v_owner, now() + make_interval(hours => v_page.task_due_hours), 'high', 'pending');
      END IF;
    EXCEPTION WHEN OTHERS THEN v_failed := array_append(v_failed, 'tarefa:' || SQLSTATE);
    END;
  END IF;

  -- 3. Oportunidade no funil predefinido, se o lead ainda não tiver nenhuma.
  IF v_page.create_opportunity AND v_assignee IS NOT NULL THEN
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM public.opportunities o WHERE o.workspace_id = NEW.workspace_id AND o.lead_id = NEW.lead_id) THEN
        SELECT p.id INTO v_pipeline FROM public.pipelines p WHERE p.workspace_id = NEW.workspace_id
        ORDER BY coalesce(p.is_default, false) DESC, p.created_at LIMIT 1;
        SELECT s.id INTO v_stage FROM public.pipeline_stages s
        WHERE s.pipeline_id = v_pipeline AND s.workspace_id = NEW.workspace_id ORDER BY s.position, s.created_at LIMIT 1;
        IF v_stage IS NOT NULL THEN
          INSERT INTO public.opportunities (workspace_id, title, owner_id, pipeline_id, stage_id, lead_id, contact_id, source)
          VALUES (NEW.workspace_id, left(coalesce(v_lead.name, v_email, 'Lead Meta') || ' — ' || v_form_name, 200),
            v_assignee, v_pipeline, v_stage, NEW.lead_id, v_contact, 'meta_lead_ads');
        ELSE
          v_failed := array_append(v_failed, 'oportunidade:sem_funil');
        END IF;
      END IF;
    EXCEPTION WHEN OTHERS THEN v_failed := array_append(v_failed, 'oportunidade:' || SQLSTATE);
    END;
  END IF;

  IF cardinality(v_failed) > 0 THEN
    UPDATE public.meta_leads SET error_message = left(concat_ws('; ', nullif(error_message, ''), 'seguimento_falhou ' || array_to_string(v_failed, ',')), 500)
    WHERE id = NEW.meta_lead_id;
  END IF;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW; -- o lead entra sempre
END;
$$;
REVOKE ALL ON FUNCTION public.meta_lead_ads_followup() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_meta_lead_ads_followup ON public.meta_lead_ads_receipts;
CREATE TRIGGER trg_meta_lead_ads_followup AFTER INSERT ON public.meta_lead_ads_receipts
  FOR EACH ROW EXECUTE FUNCTION public.meta_lead_ads_followup();
