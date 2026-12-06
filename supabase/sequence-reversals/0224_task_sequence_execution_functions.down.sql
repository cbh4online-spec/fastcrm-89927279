-- Reverse 0225 first. These are the pre-change definitions verified against the live database.
-- No task data or deadlines are recalculated. Reverse later dependents before removing functions.
DROP TRIGGER IF EXISTS sequence_enrollment_create_task ON public.task_sequence_enrollments;
DROP TRIGGER IF EXISTS sequence_task_log_insert ON public.tasks;
CREATE OR REPLACE FUNCTION public.task_sequence_enroll(p_workspace_id uuid,p_sequence_id uuid,p_related_type text,p_related_ids uuid[],p_first_due_at timestamptz) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_first public.task_sequence_steps%ROWTYPE; v_ids uuid[]; v_due timestamptz; v_day date; v_result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT (public.is_workspace_member(auth.uid(),p_workspace_id) OR public.is_super_admin(auth.uid())) THEN RAISE EXCEPTION 'Workspace access denied' USING ERRCODE='42501'; END IF;
 IF p_related_type IS NULL OR p_related_type NOT IN ('lead','contact','company','opportunity') THEN RAISE EXCEPTION 'Invalid related type'; END IF;
 SELECT coalesce(array_agg(id ORDER BY id),ARRAY[]::uuid[]) INTO v_ids FROM (SELECT DISTINCT id FROM unnest(p_related_ids) u(id) WHERE id IS NOT NULL) d;
 IF cardinality(v_ids)>200 THEN RAISE EXCEPTION 'Maximum 200 distinct records'; END IF;
 -- Serialise enrolments of this sequence so concurrent requests cannot create duplicate first tasks.
 PERFORM pg_advisory_xact_lock(hashtextextended(p_workspace_id::text || ':' || p_sequence_id::text,0));
 PERFORM 1 FROM public.task_sequences WHERE id=p_sequence_id AND workspace_id=p_workspace_id AND is_active AND archived_at IS NULL FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Sequence unavailable'; END IF;
 SELECT * INTO v_first FROM public.task_sequence_steps WHERE sequence_id=p_sequence_id AND workspace_id=p_workspace_id ORDER BY position LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION 'Sequence has no steps'; END IF;
 v_day := (now() AT TIME ZONE 'Europe/Lisbon')::date + v_first.delay_days;
 v_due := (v_day + v_first.due_time) AT TIME ZONE 'Europe/Lisbon';
 IF v_due < now() THEN v_due := (v_day + 1 + v_first.due_time) AT TIME ZONE 'Europe/Lisbon'; END IF;
 v_due := coalesce(p_first_due_at,v_due);
 WITH ids AS (SELECT id FROM unnest(v_ids) u(id)),
 records AS (
  SELECT l.id,l.name,coalesce(l.assigned_to,auth.uid()) AS assigned_to,ARRAY[l.phone,l.preferred_contact_phone] AS phones
   FROM public.leads l JOIN ids ON ids.id=l.id WHERE p_related_type='lead' AND l.workspace_id=p_workspace_id AND l.archived_at IS NULL AND NOT l.is_blocked AND l.status NOT IN ('completed','merged')
  UNION ALL
  SELECT c.id,c.name,auth.uid(),ARRAY[c.phone,c.whatsapp_number] FROM public.contacts c JOIN ids ON ids.id=c.id WHERE p_related_type='contact' AND c.workspace_id=p_workspace_id AND c.archived_at IS NULL AND NOT c.is_blocked
  UNION ALL
  SELECT c.id,c.name,auth.uid(),ARRAY[c.phone] FROM public.companies c JOIN ids ON ids.id=c.id WHERE p_related_type='company' AND c.workspace_id=p_workspace_id AND c.archived_at IS NULL AND NOT c.is_blocked
  UNION ALL
  SELECT o.id,o.title,auth.uid(),ARRAY[]::text[] FROM public.opportunities o JOIN ids ON ids.id=o.id WHERE p_related_type='opportunity' AND o.workspace_id=p_workspace_id AND o.status='open'
 ), eligible AS (
  SELECT r.* FROM records r WHERE NOT EXISTS (SELECT 1 FROM public.tasks t WHERE t.workspace_id=p_workspace_id AND t.sequence_id=p_sequence_id AND t.related_type=p_related_type AND t.related_id=r.id AND t.status='pending' AND t.sequence_stopped_at IS NULL)
   AND (v_first.channel<>'whatsapp' OR NOT EXISTS (SELECT 1 FROM public.whatsapp_optouts o WHERE o.workspace_id=p_workspace_id AND EXISTS (SELECT 1 FROM unnest(r.phones) p(phone) WHERE nullif(btrim(p.phone),'') IS NOT NULL AND public.prospecting_phone_variants(o.phone) && public.prospecting_phone_variants(p.phone))))
 ), inserted AS (
  INSERT INTO public.tasks(workspace_id,related_type,related_id,title,description,due_at,priority,status,assigned_to,created_by,sequence_id,sequence_step_id)
  SELECT p_workspace_id,p_related_type,r.id,btrim(regexp_replace(v_first.title_template,'\{\{\s*nome\s*\}\}',replace(coalesce(r.name,''),E'\\',E'\\\\'),'g')),v_first.description_template,v_due,v_first.priority,'pending',r.assigned_to,auth.uid(),p_sequence_id,v_first.id FROM eligible r
  RETURNING id,related_id
 )
 SELECT jsonb_build_object('created',(SELECT count(*) FROM inserted),'skipped',cardinality(v_ids)-(SELECT count(*) FROM inserted),
  'created_task_ids',coalesce((SELECT jsonb_agg(id ORDER BY id) FROM inserted),'[]'::jsonb),
  'skipped_related_ids',coalesce((SELECT jsonb_agg(ids.id ORDER BY ids.id) FROM ids WHERE NOT EXISTS (SELECT 1 FROM inserted i WHERE i.related_id=ids.id)),'[]'::jsonb)) INTO v_result;
 RETURN v_result;
END $$;

CREATE OR REPLACE FUNCTION public.tasks_chain_next_step() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
 v_current public.task_sequence_steps%ROWTYPE;
 v_next public.task_sequence_steps%ROWTYPE;
 v_name text := ''; v_phones text[] := ARRAY[]::text[];
 v_due timestamptz; v_day date;
BEGIN
 BEGIN
  IF NEW.sequence_stopped_at IS NOT NULL THEN RETURN NEW; END IF;
  SELECT s.* INTO v_current FROM public.task_sequence_steps s
   JOIN public.task_sequences q ON q.id=s.sequence_id
   WHERE s.id=NEW.sequence_step_id AND s.sequence_id=NEW.sequence_id
    AND s.workspace_id=NEW.workspace_id AND q.workspace_id=NEW.workspace_id
    AND q.is_active AND q.archived_at IS NULL;
  IF NOT FOUND THEN RETURN NEW; END IF;
  SELECT * INTO v_next FROM public.task_sequence_steps
   WHERE sequence_id=v_current.sequence_id AND workspace_id=NEW.workspace_id AND position>v_current.position
   ORDER BY position LIMIT 1;
  IF NOT FOUND THEN RETURN NEW; END IF;
  CASE NEW.related_type
   WHEN 'lead' THEN
    SELECT name, ARRAY[phone,preferred_contact_phone] INTO v_name,v_phones FROM public.leads
     WHERE id=NEW.related_id AND workspace_id=NEW.workspace_id AND archived_at IS NULL AND NOT is_blocked AND status NOT IN ('completed','merged');
    IF NOT FOUND THEN RETURN NEW; END IF;
   WHEN 'contact' THEN
    SELECT name, ARRAY[phone,whatsapp_number] INTO v_name,v_phones FROM public.contacts
     WHERE id=NEW.related_id AND workspace_id=NEW.workspace_id AND archived_at IS NULL AND NOT is_blocked;
    IF NOT FOUND THEN RETURN NEW; END IF;
   WHEN 'company' THEN
    SELECT name, ARRAY[phone] INTO v_name,v_phones FROM public.companies
     WHERE id=NEW.related_id AND workspace_id=NEW.workspace_id AND archived_at IS NULL AND NOT is_blocked;
    IF NOT FOUND THEN RETURN NEW; END IF;
   WHEN 'opportunity' THEN
    SELECT title INTO v_name FROM public.opportunities WHERE id=NEW.related_id AND workspace_id=NEW.workspace_id AND status='open';
    IF NOT FOUND THEN RETURN NEW; END IF;
   ELSE RETURN NEW;
  END CASE;
  IF v_next.channel='whatsapp' AND EXISTS (
   SELECT 1 FROM public.whatsapp_optouts o WHERE o.workspace_id=NEW.workspace_id
    AND EXISTS (SELECT 1 FROM unnest(v_phones) p(phone) WHERE nullif(btrim(p.phone),'') IS NOT NULL
     AND public.prospecting_phone_variants(o.phone) && public.prospecting_phone_variants(p.phone))
  ) THEN RETURN NEW; END IF;
  v_day := (now() AT TIME ZONE 'Europe/Lisbon')::date + v_next.delay_days;
  v_due := (v_day + v_next.due_time) AT TIME ZONE 'Europe/Lisbon';
  IF v_due < now() THEN v_due := (v_day + 1 + v_next.due_time) AT TIME ZONE 'Europe/Lisbon'; END IF;
  INSERT INTO public.tasks (workspace_id,related_type,related_id,title,description,due_at,priority,status,assigned_to,created_by,sequence_id,sequence_step_id,chained_from_task_id)
  VALUES (NEW.workspace_id,NEW.related_type,NEW.related_id,
   btrim(regexp_replace(v_next.title_template,'\{\{\s*nome\s*\}\}',replace(coalesce(v_name,''),E'\\',E'\\\\'),'g')),
   v_next.description_template,v_due,v_next.priority,'pending',NEW.assigned_to,coalesce(auth.uid(),NEW.created_by),NEW.sequence_id,v_next.id,NEW.id)
  ON CONFLICT (chained_from_task_id) WHERE chained_from_task_id IS NOT NULL DO NOTHING;
 EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'tasks_chain_next_step failed (SQLSTATE %)',SQLSTATE;
 END;
 RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.task_sequence_stop(p_workspace_id uuid,p_related_type text,p_related_id uuid,p_sequence_id uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_count integer;
BEGIN
 IF auth.uid() IS NULL OR NOT (public.is_workspace_member(auth.uid(),p_workspace_id) OR public.is_super_admin(auth.uid())) THEN RAISE EXCEPTION 'Workspace access denied' USING ERRCODE='42501'; END IF;
 UPDATE public.tasks SET sequence_stopped_at=now() WHERE workspace_id=p_workspace_id AND related_type=p_related_type AND related_id=p_related_id AND (p_sequence_id IS NULL OR sequence_id=p_sequence_id) AND sequence_id IS NOT NULL AND status='pending' AND sequence_stopped_at IS NULL;
 GET DIAGNOSTICS v_count=ROW_COUNT;
 RETURN v_count;
END $$;
DROP FUNCTION IF EXISTS public.sequence_enrollment_create_task();
DROP FUNCTION IF EXISTS public.sequence_task_log_insert();
DROP FUNCTION IF EXISTS public.sequence_render_message(text,text,timestamptz);
DROP FUNCTION IF EXISTS public.apply_send_window(timestamptz,uuid);
DROP FUNCTION IF EXISTS public.compute_sequence_due_at(date,integer,time,text);
