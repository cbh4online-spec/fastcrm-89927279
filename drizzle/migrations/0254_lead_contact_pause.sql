ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS contact_paused boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS contact_paused_reason text,
  ADD COLUMN IF NOT EXISTS contact_paused_at timestamptz,
  ADD COLUMN IF NOT EXISTS contact_paused_by uuid,
  ADD COLUMN IF NOT EXISTS contact_pause_lifted_at timestamptz,
  ADD COLUMN IF NOT EXISTS contact_pause_hard boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS leads_contact_paused_idx ON public.leads (workspace_id) WHERE contact_paused;

CREATE OR REPLACE FUNCTION public.contact_pause_tag_key(p text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT regexp_replace(btrim(translate(lower(coalesce(p,'')), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc')), '\s+', ' ', 'g');
$$;

CREATE OR REPLACE FUNCTION public.contact_pause_kind_from_tags(p_tags text[])
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN EXISTS (SELECT 1 FROM unnest(coalesce(p_tags,'{}')) t WHERE public.contact_pause_tag_key(t) = 'nao contactar') THEN 'hard'
    WHEN EXISTS (SELECT 1 FROM unnest(coalesce(p_tags,'{}')) t WHERE public.contact_pause_tag_key(t) IN ('nao tem interesse','sem interesse')) THEN 'soft'
    ELSE NULL END;
$$;

CREATE OR REPLACE FUNCTION public._lead_contact_pause_apply(p_lead uuid, p_reason text, p_hard boolean, p_actor uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l public.leads%ROWTYPE; v_seq int := 0; v_msg int := 0;
BEGIN
  SELECT * INTO l FROM public.leads WHERE id = p_lead FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'reason', 'not_found'); END IF;

  UPDATE public.leads SET
    contact_paused = true,
    contact_paused_reason = CASE WHEN l.contact_paused AND NOT p_hard THEN l.contact_paused_reason ELSE p_reason END,
    contact_paused_at = CASE WHEN l.contact_paused AND NOT p_hard THEN l.contact_paused_at ELSE now() END,
    contact_paused_by = CASE WHEN l.contact_paused AND NOT p_hard THEN l.contact_paused_by ELSE p_actor END,
    contact_pause_hard = l.contact_pause_hard OR p_hard
  WHERE id = p_lead;

  UPDATE public.tasks SET sequence_stopped_at = now()
   WHERE workspace_id = l.workspace_id AND related_type = 'lead' AND related_id = p_lead
     AND sequence_id IS NOT NULL AND sequence_stopped_at IS NULL AND status = 'pending';
  -- stop_reason é um enum sem valor próprio; o motivo real fica em activity_logs.
  UPDATE public.task_sequence_enrollments
     SET status = 'stopped', stop_reason = 'manual', stopped_at = now(), next_run_at = NULL
   WHERE workspace_id = l.workspace_id AND lead_id = p_lead AND status = 'active';
  GET DIAGNOSTICS v_seq = ROW_COUNT;

  UPDATE public.whatsapp_scheduled_messages m
     SET status = 'cancelled', last_error = 'Cancelada: pausa de contacto na lead.',
         metadata = coalesce(m.metadata,'{}'::jsonb) || jsonb_build_object('cancel_reason','contact_pause','cancelled_at', now())
   WHERE m.workspace_id = l.workspace_id AND m.status = 'pending'
     AND (m.lead_id = p_lead OR EXISTS (
           SELECT 1 FROM unnest(ARRAY[l.phone, l.preferred_contact_phone]) p(phone)
            WHERE nullif(btrim(p.phone),'') IS NOT NULL AND nullif(btrim(m.to_phone),'') IS NOT NULL
              AND public.prospecting_phone_variants(p.phone) && public.prospecting_phone_variants(m.to_phone)));
  GET DIAGNOSTICS v_msg = ROW_COUNT;

  INSERT INTO public.activity_logs (workspace_id, user_id, table_name, record_id, action, new_data, module)
  VALUES (l.workspace_id, p_actor, 'leads', p_lead, 'contact_pause_on',
          jsonb_build_object('reason', p_reason, 'hard', p_hard, 'sequences_stopped', v_seq, 'messages_cancelled', v_msg), 'leads');
  RETURN jsonb_build_object('ok', true, 'sequences_stopped', v_seq, 'messages_cancelled', v_msg);
END $$;
REVOKE EXECUTE ON FUNCTION public._lead_contact_pause_apply(uuid, text, boolean, uuid) FROM public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.lead_apply_contact_pause(p_lead_id uuid, p_reason text DEFAULT 'not_interested')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_ws uuid; uid uuid := auth.uid();
BEGIN
  SELECT workspace_id INTO v_ws FROM public.leads WHERE id = p_lead_id;
  IF uid IS NULL OR v_ws IS NULL OR NOT (public.is_workspace_member(uid, v_ws) OR public.is_super_admin(uid)) THEN
    RAISE EXCEPTION 'Workspace access denied' USING ERRCODE = '42501';
  END IF;
  IF p_reason NOT IN ('not_interested','tag_not_interested','tag_do_not_contact') THEN
    RAISE EXCEPTION 'Invalid reason' USING ERRCODE = '22023';
  END IF;
  RETURN public._lead_contact_pause_apply(p_lead_id, p_reason, p_reason = 'tag_do_not_contact', uid);
END $$;
REVOKE EXECUTE ON FUNCTION public.lead_apply_contact_pause(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.lead_apply_contact_pause(uuid, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.leads_contact_pause_from_tags()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_new text := public.contact_pause_kind_from_tags(NEW.tags);
        v_old text := CASE WHEN TG_OP = 'UPDATE' THEN public.contact_pause_kind_from_tags(OLD.tags) END;
BEGIN
  IF v_new = 'hard' AND v_old IS DISTINCT FROM 'hard' THEN
    PERFORM public._lead_contact_pause_apply(NEW.id, 'tag_do_not_contact', true, auth.uid());
  ELSIF v_new = 'soft' AND v_old IS NULL THEN
    PERFORM public._lead_contact_pause_apply(NEW.id, 'tag_not_interested', false, auth.uid());
  END IF;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'leads_contact_pause_from_tags: %', SQLERRM;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS leads_contact_pause_tags ON public.leads;
CREATE TRIGGER leads_contact_pause_tags AFTER INSERT OR UPDATE OF tags ON public.leads
  FOR EACH ROW EXECUTE FUNCTION public.leads_contact_pause_from_tags();

CREATE OR REPLACE FUNCTION public.lead_contact_blocked(p_workspace uuid, p_lead uuid, p_phone text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.leads l
     WHERE l.workspace_id = p_workspace AND l.contact_paused
       AND (l.id = p_lead OR (length(regexp_replace(coalesce(p_phone,''),'\D','','g')) >= 9 AND EXISTS (
             SELECT 1 FROM unnest(ARRAY[l.phone, l.preferred_contact_phone]) p(phone)
              WHERE nullif(btrim(p.phone),'') IS NOT NULL
                AND right(regexp_replace(p.phone,'\D','','g'),9) = right(regexp_replace(p_phone,'\D','','g'),9)))));
$$;
REVOKE EXECUTE ON FUNCTION public.lead_contact_blocked(uuid, uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.lead_contact_blocked(uuid, uuid, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.whatsapp_scheduled_contact_pause_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'pending' AND public.lead_contact_blocked(NEW.workspace_id, NEW.lead_id, NEW.to_phone) THEN
    NEW.status := 'cancelled';
    NEW.last_error := 'Cancelada: pausa de contacto na lead.';
    NEW.metadata := coalesce(NEW.metadata,'{}'::jsonb) || jsonb_build_object('cancel_reason','contact_pause','cancelled_at', now());
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS whatsapp_scheduled_contact_pause ON public.whatsapp_scheduled_messages;
CREATE TRIGGER whatsapp_scheduled_contact_pause BEFORE INSERT OR UPDATE ON public.whatsapp_scheduled_messages
  FOR EACH ROW EXECUTE FUNCTION public.whatsapp_scheduled_contact_pause_guard();

CREATE OR REPLACE FUNCTION public.messages_lift_contact_pause()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c record; r record;
BEGIN
  IF NEW.direction IS DISTINCT FROM 'inbound' THEN RETURN NULL; END IF;
  SELECT id, workspace_id, lead_id, channel, external_thread_id INTO c FROM public.conversations WHERE id = NEW.conversation_id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  FOR r IN
    SELECT l.id, l.workspace_id FROM public.leads l
     WHERE l.workspace_id = c.workspace_id AND l.contact_paused AND NOT l.contact_pause_hard
       AND (l.id = c.lead_id OR (c.channel = 'whatsapp'
            AND length(regexp_replace(coalesce(c.external_thread_id,''),'\D','','g')) >= 9
            AND EXISTS (SELECT 1 FROM unnest(ARRAY[l.phone, l.preferred_contact_phone]) p(phone)
                         WHERE nullif(btrim(p.phone),'') IS NOT NULL
                           AND right(regexp_replace(p.phone,'\D','','g'),9) = right(regexp_replace(c.external_thread_id,'\D','','g'),9))))
  LOOP
    UPDATE public.leads SET contact_paused = false, contact_pause_lifted_at = now() WHERE id = r.id;
    INSERT INTO public.activity_logs (workspace_id, user_id, table_name, record_id, action, new_data, module)
    VALUES (r.workspace_id, NULL, 'leads', r.id, 'contact_pause_off', jsonb_build_object('message_id', NEW.id, 'reason', 'inbound_message'), 'leads');
  END LOOP;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'messages_lift_contact_pause: %', SQLERRM;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS messages_lift_contact_pause ON public.messages;
CREATE TRIGGER messages_lift_contact_pause AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.messages_lift_contact_pause();

DO $$
DECLARE d text; n text;
BEGIN
  d := pg_get_functiondef('public.sequence_auto_claim_next(uuid)'::regprocedure);
  n := replace(d, $q$(x.archived_at IS NULL AND NOT x.is_blocked AND x.status NOT IN ('completed', 'merged'))$q$,
                  $q$(x.archived_at IS NULL AND NOT x.is_blocked AND NOT coalesce(x.contact_paused, false) AND x.status NOT IN ('completed', 'merged'))$q$);
  IF n = d THEN RAISE EXCEPTION 'sequence_auto_claim_next: eligibility clause not found'; END IF;
  EXECUTE n;
END $$;

DO $$
DECLARE r record; k text;
BEGIN
  FOR r IN SELECT id, tags FROM public.leads WHERE public.contact_pause_kind_from_tags(tags) IS NOT NULL LOOP
    k := public.contact_pause_kind_from_tags(r.tags);
    PERFORM public._lead_contact_pause_apply(r.id, CASE WHEN k='hard' THEN 'tag_do_not_contact' ELSE 'tag_not_interested' END, k='hard', NULL);
  END LOOP;
END $$;