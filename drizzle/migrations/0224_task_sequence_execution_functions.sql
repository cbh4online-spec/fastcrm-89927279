CREATE OR REPLACE FUNCTION public.compute_sequence_due_at(p_base_date date,p_delay_days integer,p_due_time time,p_timezone text DEFAULT 'Europe/Lisbon') RETURNS timestamptz LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT ((p_base_date+p_delay_days)+coalesce(p_due_time,'09:00'::time)) AT TIME ZONE p_timezone $$;
CREATE OR REPLACE FUNCTION public.apply_send_window(p_ts timestamptz,p_workspace_id uuid) RETURNS timestamptz LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE z text:='Europe/Lisbon'; ws time:='08:00'; we time:='22:00'; days smallint[]:=ARRAY[1,2,3,4,5,6,7]::smallint[]; lt timestamp; d date; i integer;
BEGIN
 IF p_ts IS NULL THEN RETURN NULL; END IF;
 SELECT timezone,window_start,window_end,active_weekdays INTO z,ws,we,days FROM public.workspace_send_windows WHERE workspace_id=p_workspace_id;
 IF NOT FOUND THEN z:='Europe/Lisbon'; ws:='08:00'; we:='22:00'; days:=ARRAY[1,2,3,4,5,6,7]::smallint[]; END IF;
 lt:=p_ts AT TIME ZONE z; d:=lt::date;
 IF extract(isodow FROM d)::smallint=ANY(days) AND lt::time>=ws AND lt::time<we THEN RETURN p_ts; END IF;
 IF extract(isodow FROM d)::smallint=ANY(days) AND lt::time<ws THEN RETURN (d+ws) AT TIME ZONE z; END IF;
 FOR i IN 1..7 LOOP IF extract(isodow FROM d+i)::smallint=ANY(days) THEN RETURN ((d+i)+ws) AT TIME ZONE z; END IF; END LOOP;
 RAISE EXCEPTION 'Send window has no active day';
END $$;
CREATE OR REPLACE FUNCTION public.sequence_render_message(p_text text,p_name text,p_due timestamptz) RETURNS text LANGUAGE sql IMMUTABLE SET search_path=public AS $$
 SELECT replace(replace(replace(p_text,'{{primeiro_nome}}',split_part(btrim(coalesce(p_name,'')),' ',1)),'{{nome}}',coalesce(p_name,'')),'{{horario_proposto}}',coalesce(to_char(p_due AT TIME ZONE 'Europe/Lisbon','DD/MM/YYYY HH24:MI'),''))
$$;
CREATE OR REPLACE FUNCTION public.sequence_task_log_insert() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.task_sequence_steps%ROWTYPE; e public.task_sequence_enrollments%ROWTYPE; nm text; scheduled timestamptz;
BEGIN
 IF NEW.sequence_enrollment_id IS NULL THEN RETURN NEW; END IF;
 SELECT * INTO e FROM public.task_sequence_enrollments WHERE id=NEW.sequence_enrollment_id AND workspace_id=NEW.workspace_id AND sequence_id=NEW.sequence_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Task enrollment mismatch'; END IF;
 SELECT * INTO s FROM public.task_sequence_steps WHERE id=NEW.sequence_step_id AND workspace_id=NEW.workspace_id AND sequence_id=NEW.sequence_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Task step mismatch'; END IF;
 SELECT name INTO nm FROM public.leads WHERE id=e.lead_id AND workspace_id=e.workspace_id;
 IF e.contact_id IS NOT NULL THEN SELECT name INTO nm FROM public.contacts WHERE id=e.contact_id AND workspace_id=e.workspace_id; END IF;
 IF e.company_id IS NOT NULL THEN SELECT name INTO nm FROM public.companies WHERE id=e.company_id AND workspace_id=e.workspace_id; END IF;
 IF e.opportunity_id IS NOT NULL THEN SELECT title INTO nm FROM public.opportunities WHERE id=e.opportunity_id AND workspace_id=e.workspace_id; END IF;
 scheduled:=CASE WHEN s.send_mode='automatic' THEN public.apply_send_window(NEW.due_at,NEW.workspace_id) ELSE NEW.due_at END;
 INSERT INTO public.sequence_message_log(workspace_id,enrollment_id,sequence_id,step_id,step_position,task_id,lead_id,contact_id,channel,send_mode,status,scheduled_at,rendered_subject,rendered_body)
 VALUES(NEW.workspace_id,e.id,s.sequence_id,s.id,s.position,NEW.id,e.lead_id,e.contact_id,s.channel::public.sequence_channel,s.send_mode,CASE WHEN s.send_mode='manual' THEN 'task_created'::public.sequence_message_status ELSE 'scheduled'::public.sequence_message_status END,scheduled,public.sequence_render_message(s.message_subject,nm,NEW.due_at),public.sequence_render_message(s.message_body,nm,NEW.due_at))
 ON CONFLICT(enrollment_id,step_position) DO NOTHING;
 UPDATE public.task_sequence_enrollments SET current_step_position=s.position,next_run_at=scheduled WHERE id=e.id;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.sequence_enrollment_create_task() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.task_sequence_steps%ROWTYPE; nm text; assigned uuid; rt text; rid uuid;
BEGIN
 SELECT * INTO s FROM public.task_sequence_steps WHERE sequence_id=NEW.sequence_id AND workspace_id=NEW.workspace_id ORDER BY position LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION 'Sequence has no steps'; END IF;
 IF NEW.lead_id IS NOT NULL THEN rt:='lead';rid:=NEW.lead_id;SELECT name,coalesce(assigned_to,NEW.created_by) INTO nm,assigned FROM public.leads WHERE id=rid AND workspace_id=NEW.workspace_id;
 ELSIF NEW.contact_id IS NOT NULL THEN rt:='contact';rid:=NEW.contact_id;SELECT name INTO nm FROM public.contacts WHERE id=rid AND workspace_id=NEW.workspace_id;assigned:=NEW.created_by;
 ELSIF NEW.company_id IS NOT NULL THEN rt:='company';rid:=NEW.company_id;SELECT name INTO nm FROM public.companies WHERE id=rid AND workspace_id=NEW.workspace_id;assigned:=NEW.created_by;
 ELSE rt:='opportunity';rid:=NEW.opportunity_id;SELECT title INTO nm FROM public.opportunities WHERE id=rid AND workspace_id=NEW.workspace_id;assigned:=NEW.created_by; END IF;
 INSERT INTO public.tasks(workspace_id,related_type,related_id,title,description,due_at,priority,status,assigned_to,created_by,sequence_id,sequence_step_id,sequence_enrollment_id)
 VALUES(NEW.workspace_id,rt,rid,btrim(regexp_replace(s.title_template,'\{\{\s*nome\s*\}\}',replace(coalesce(nm,''),E'\\',E'\\\\'),'g')),s.description_template,coalesce(NEW.next_run_at,public.compute_sequence_due_at((NEW.started_at AT TIME ZONE 'Europe/Lisbon')::date,s.delay_days,s.due_time)),s.priority,'pending',assigned,NEW.created_by,NEW.sequence_id,s.id,NEW.id);
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.task_sequence_enroll(p_workspace_id uuid,p_sequence_id uuid,p_related_type text,p_related_ids uuid[],p_first_due_at timestamptz) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_first public.task_sequence_steps%ROWTYPE; v_ids uuid[]; v_enrollments uuid[]; v_due timestamptz; v_day date; v_result jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT(public.is_workspace_member(auth.uid(),p_workspace_id) OR public.is_super_admin(auth.uid())) THEN RAISE EXCEPTION 'Workspace access denied' USING ERRCODE='42501'; END IF;
 IF p_related_type IS NULL OR p_related_type NOT IN ('lead','contact','company','opportunity') THEN RAISE EXCEPTION 'Invalid related type'; END IF;
 SELECT coalesce(array_agg(id ORDER BY id),ARRAY[]::uuid[]) INTO v_ids FROM (SELECT DISTINCT id FROM unnest(p_related_ids) u(id) WHERE id IS NOT NULL) d;
 IF cardinality(v_ids)>200 THEN RAISE EXCEPTION 'Maximum 200 distinct records'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_workspace_id::text||':'||p_sequence_id::text,0));
 PERFORM 1 FROM public.task_sequences WHERE id=p_sequence_id AND workspace_id=p_workspace_id AND is_active AND archived_at IS NULL FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Sequence unavailable'; END IF;
 SELECT * INTO v_first FROM public.task_sequence_steps WHERE sequence_id=p_sequence_id AND workspace_id=p_workspace_id ORDER BY position LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION 'Sequence has no steps'; END IF;
 v_day:=(now() AT TIME ZONE 'Europe/Lisbon')::date;
 v_due:=public.compute_sequence_due_at(v_day,v_first.delay_days,v_first.due_time);
 IF v_due<now() THEN v_due:=public.compute_sequence_due_at(v_day+1,v_first.delay_days,v_first.due_time); END IF;
 -- User-confirmed: an explicit instant still overrides the step time.
 v_due:=coalesce(p_first_due_at,v_due);
 WITH ids AS(SELECT id FROM unnest(v_ids) u(id)), records AS(
 SELECT l.id,ARRAY[l.phone,l.preferred_contact_phone] AS phones FROM public.leads l JOIN ids ON ids.id=l.id WHERE p_related_type='lead' AND l.workspace_id=p_workspace_id AND l.archived_at IS NULL AND NOT l.is_blocked AND l.status NOT IN('completed','merged') AND (public.is_workspace_manager_or_admin(p_workspace_id,auth.uid()) OR l.assigned_to=auth.uid())
 UNION ALL SELECT c.id,ARRAY[c.phone,c.whatsapp_number] FROM public.contacts c JOIN ids ON ids.id=c.id WHERE p_related_type='contact' AND c.workspace_id=p_workspace_id AND c.archived_at IS NULL AND NOT c.is_blocked AND public.is_workspace_manager_or_admin(p_workspace_id,auth.uid())
 UNION ALL SELECT c.id,ARRAY[c.phone] FROM public.companies c JOIN ids ON ids.id=c.id WHERE p_related_type='company' AND c.workspace_id=p_workspace_id AND c.archived_at IS NULL AND NOT c.is_blocked AND public.is_workspace_manager_or_admin(p_workspace_id,auth.uid())
 UNION ALL SELECT o.id,ARRAY[]::text[] FROM public.opportunities o JOIN ids ON ids.id=o.id WHERE p_related_type='opportunity' AND o.workspace_id=p_workspace_id AND o.status='open' AND public.is_workspace_manager_or_admin(p_workspace_id,auth.uid())
 ), eligible AS(
 SELECT r.* FROM records r WHERE NOT EXISTS(SELECT 1 FROM public.tasks t WHERE t.workspace_id=p_workspace_id AND t.sequence_id=p_sequence_id AND t.related_type=p_related_type AND t.related_id=r.id AND t.status='pending' AND t.sequence_stopped_at IS NULL)
 AND NOT EXISTS(SELECT 1 FROM public.task_sequence_enrollments e WHERE e.sequence_id=p_sequence_id AND e.workspace_id=p_workspace_id AND e.status IN('active','paused') AND CASE p_related_type WHEN 'lead' THEN e.lead_id WHEN 'contact' THEN e.contact_id WHEN 'company' THEN e.company_id ELSE e.opportunity_id END=r.id)
 AND(v_first.channel<>'whatsapp' OR NOT EXISTS(SELECT 1 FROM public.whatsapp_optouts o WHERE o.workspace_id=p_workspace_id AND EXISTS(SELECT 1 FROM unnest(r.phones) p(phone) WHERE nullif(btrim(p.phone),'') IS NOT NULL AND public.prospecting_phone_variants(o.phone)&&public.prospecting_phone_variants(p.phone))))
 ), inserted AS(
 INSERT INTO public.task_sequence_enrollments(workspace_id,sequence_id,lead_id,contact_id,company_id,opportunity_id,current_step_position,next_run_at,started_at,created_by)
 SELECT p_workspace_id,p_sequence_id,CASE WHEN p_related_type='lead' THEN r.id END,CASE WHEN p_related_type='contact' THEN r.id END,CASE WHEN p_related_type='company' THEN r.id END,CASE WHEN p_related_type='opportunity' THEN r.id END,v_first.position,v_due,coalesce(p_first_due_at,now()),auth.uid() FROM eligible r RETURNING id
 ) SELECT coalesce(array_agg(id),ARRAY[]::uuid[]) INTO v_enrollments FROM inserted;
 SELECT jsonb_build_object('created',cardinality(v_enrollments),'skipped',cardinality(v_ids)-cardinality(v_enrollments),'created_task_ids',coalesce((SELECT jsonb_agg(t.id ORDER BY t.id) FROM public.tasks t WHERE t.sequence_enrollment_id=ANY(v_enrollments)),'[]'::jsonb),'skipped_related_ids',coalesce((SELECT jsonb_agg(x.id ORDER BY x.id) FROM unnest(v_ids) x(id) WHERE NOT EXISTS(SELECT 1 FROM public.tasks t WHERE t.sequence_enrollment_id=ANY(v_enrollments) AND t.related_id=x.id)),'[]'::jsonb)) INTO v_result;
 RETURN v_result;
END $$;
CREATE OR REPLACE FUNCTION public.tasks_chain_next_step() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_current public.task_sequence_steps%ROWTYPE; v_next public.task_sequence_steps%ROWTYPE; e public.task_sequence_enrollments%ROWTYPE; v_name text:='';v_phones text[]:=ARRAY[]::text[];v_due timestamptz;v_day date;
BEGIN
 BEGIN
 IF NEW.sequence_stopped_at IS NOT NULL THEN RETURN NEW; END IF;
 IF NEW.sequence_enrollment_id IS NOT NULL THEN
 SELECT * INTO e FROM public.task_sequence_enrollments WHERE id=NEW.sequence_enrollment_id AND workspace_id=NEW.workspace_id AND sequence_id=NEW.sequence_id FOR UPDATE;
 IF NOT FOUND OR e.status<>'active' THEN RETURN NEW; END IF;
 -- A reopened earlier task must not move enrollment progress backwards.
 IF EXISTS(SELECT 1 FROM public.tasks WHERE chained_from_task_id=NEW.id) THEN RETURN NEW; END IF;
 END IF;
 SELECT s.* INTO v_current FROM public.task_sequence_steps s JOIN public.task_sequences q ON q.id=s.sequence_id WHERE s.id=NEW.sequence_step_id AND s.sequence_id=NEW.sequence_id AND s.workspace_id=NEW.workspace_id AND q.workspace_id=NEW.workspace_id AND q.is_active AND q.archived_at IS NULL;
 IF NOT FOUND THEN IF e.id IS NOT NULL THEN UPDATE public.task_sequence_enrollments SET status='paused',paused_at=now(),next_run_at=NULL WHERE id=e.id; END IF; RETURN NEW; END IF;
 SELECT * INTO v_next FROM public.task_sequence_steps WHERE sequence_id=v_current.sequence_id AND workspace_id=NEW.workspace_id AND position>v_current.position ORDER BY position LIMIT 1;
 IF NOT FOUND THEN IF e.id IS NOT NULL THEN UPDATE public.task_sequence_enrollments SET status='completed',completed_at=now(),next_run_at=NULL WHERE id=e.id; END IF; RETURN NEW; END IF;
 CASE NEW.related_type
 WHEN 'lead' THEN SELECT name,ARRAY[phone,preferred_contact_phone] INTO v_name,v_phones FROM public.leads WHERE id=NEW.related_id AND workspace_id=NEW.workspace_id AND archived_at IS NULL AND NOT is_blocked AND status NOT IN('completed','merged');
 WHEN 'contact' THEN SELECT name,ARRAY[phone,whatsapp_number] INTO v_name,v_phones FROM public.contacts WHERE id=NEW.related_id AND workspace_id=NEW.workspace_id AND archived_at IS NULL AND NOT is_blocked;
 WHEN 'company' THEN SELECT name,ARRAY[phone] INTO v_name,v_phones FROM public.companies WHERE id=NEW.related_id AND workspace_id=NEW.workspace_id AND archived_at IS NULL AND NOT is_blocked;
 WHEN 'opportunity' THEN SELECT title INTO v_name FROM public.opportunities WHERE id=NEW.related_id AND workspace_id=NEW.workspace_id AND status='open';
 ELSE RETURN NEW; END CASE;
 IF NOT FOUND THEN IF e.id IS NOT NULL THEN UPDATE public.task_sequence_enrollments SET status='paused',paused_at=now(),next_run_at=NULL WHERE id=e.id; END IF; RETURN NEW; END IF;
 IF v_next.channel='whatsapp' AND EXISTS(SELECT 1 FROM public.whatsapp_optouts o WHERE o.workspace_id=NEW.workspace_id AND EXISTS(SELECT 1 FROM unnest(v_phones) p(phone) WHERE nullif(btrim(p.phone),'') IS NOT NULL AND public.prospecting_phone_variants(o.phone)&&public.prospecting_phone_variants(p.phone))) THEN
 IF e.id IS NOT NULL THEN UPDATE public.task_sequence_enrollments SET status='paused',paused_at=now(),next_run_at=NULL WHERE id=e.id; END IF; RETURN NEW; END IF;
 v_day:=(coalesce(e.started_at,now()) AT TIME ZONE 'Europe/Lisbon')::date;
 v_due:=public.compute_sequence_due_at(v_day,v_next.delay_days,v_next.due_time);
 -- Preserve the legacy completion-relative rule only for old, unlinked tasks.
 IF e.id IS NULL AND v_due<now() THEN v_due:=public.compute_sequence_due_at(v_day+1,v_next.delay_days,v_next.due_time); END IF;
 INSERT INTO public.tasks(workspace_id,related_type,related_id,title,description,due_at,priority,status,assigned_to,created_by,sequence_id,sequence_step_id,chained_from_task_id,sequence_enrollment_id)
 VALUES(NEW.workspace_id,NEW.related_type,NEW.related_id,btrim(regexp_replace(v_next.title_template,'\{\{\s*nome\s*\}\}',replace(coalesce(v_name,''),E'\\',E'\\\\'),'g')),v_next.description_template,v_due,v_next.priority,'pending',NEW.assigned_to,coalesce(auth.uid(),NEW.created_by),NEW.sequence_id,v_next.id,NEW.id,e.id)
 ON CONFLICT(chained_from_task_id) WHERE chained_from_task_id IS NOT NULL DO NOTHING;
 EXCEPTION WHEN OTHERS THEN
 IF NEW.sequence_enrollment_id IS NOT NULL THEN
 BEGIN UPDATE public.task_sequence_enrollments SET status='failed',stop_reason='send_error',stopped_at=now(),next_run_at=NULL WHERE id=NEW.sequence_enrollment_id; EXCEPTION WHEN OTHERS THEN NULL; END;
 END IF;
 RAISE WARNING 'tasks_chain_next_step failed (SQLSTATE %)',SQLSTATE;
 END;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.task_sequence_stop(p_workspace_id uuid,p_related_type text,p_related_id uuid,p_sequence_id uuid) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_count integer;
BEGIN
 IF auth.uid() IS NULL OR NOT(public.is_workspace_member(auth.uid(),p_workspace_id) OR public.is_super_admin(auth.uid())) THEN RAISE EXCEPTION 'Workspace access denied' USING ERRCODE='42501'; END IF;
 IF NOT public.is_workspace_manager_or_admin(p_workspace_id,auth.uid()) AND NOT(p_related_type='lead' AND EXISTS(SELECT 1 FROM public.leads WHERE id=p_related_id AND workspace_id=p_workspace_id AND assigned_to=auth.uid())) THEN RAISE EXCEPTION 'Lead responsibility or management required' USING ERRCODE='42501'; END IF;
 UPDATE public.tasks SET sequence_stopped_at=now() WHERE workspace_id=p_workspace_id AND related_type=p_related_type AND related_id=p_related_id AND(p_sequence_id IS NULL OR sequence_id=p_sequence_id) AND sequence_id IS NOT NULL AND status='pending' AND sequence_stopped_at IS NULL;
 GET DIAGNOSTICS v_count=ROW_COUNT;
 UPDATE public.task_sequence_enrollments SET status='stopped',stop_reason='manual',stopped_at=now(),next_run_at=NULL WHERE workspace_id=p_workspace_id AND(p_sequence_id IS NULL OR sequence_id=p_sequence_id) AND status IN('active','paused') AND CASE p_related_type WHEN 'lead' THEN lead_id WHEN 'contact' THEN contact_id WHEN 'company' THEN company_id WHEN 'opportunity' THEN opportunity_id END=p_related_id;
 RETURN v_count;
END $$;
REVOKE ALL ON FUNCTION public.compute_sequence_due_at(date,integer,time,text),public.apply_send_window(timestamptz,uuid),public.sequence_render_message(text,text,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.compute_sequence_due_at(date,integer,time,text),public.sequence_render_message(text,text,timestamptz) TO authenticated,service_role;
-- Send-window reads are server-only; no workspace configuration oracle for clients.
GRANT EXECUTE ON FUNCTION public.apply_send_window(timestamptz,uuid) TO service_role;
REVOKE ALL ON FUNCTION public.sequence_task_log_insert(),public.sequence_enrollment_create_task(),public.tasks_chain_next_step() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.task_sequence_enroll(uuid,uuid,text,uuid[],timestamptz),public.task_sequence_stop(uuid,text,uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.task_sequence_enroll(uuid,uuid,text,uuid[],timestamptz),public.task_sequence_stop(uuid,text,uuid,uuid) TO authenticated,service_role;
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.task_sequence_enrollments'::regclass AND tgname='sequence_enrollment_create_task') THEN CREATE TRIGGER sequence_enrollment_create_task AFTER INSERT ON public.task_sequence_enrollments FOR EACH ROW EXECUTE FUNCTION public.sequence_enrollment_create_task(); END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.tasks'::regclass AND tgname='sequence_task_log_insert') THEN CREATE TRIGGER sequence_task_log_insert AFTER INSERT ON public.tasks FOR EACH ROW WHEN(NEW.sequence_enrollment_id IS NOT NULL) EXECUTE FUNCTION public.sequence_task_log_insert(); END IF;
END $$;
-- DOWN: see the parallel supabase/sequence-reversals/0224_task_sequence_execution_functions.down.sql.
-- It restores the three previous RPC/trigger definitions verbatim, then removes only the two new triggers and five new functions. No task deadlines are changed.