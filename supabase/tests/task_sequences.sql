-- Run with a privileged SQL session after 0214/0215. All fixture changes are rolled back.
-- Uses an active myMYA Hub lead and existing users; never emits personal data.
BEGIN;
DO $$
#variable_conflict use_variable
DECLARE
 w constant uuid := '430c7917-8398-4c71-9c2d-d39389ad04e5';
 manager_id uuid; outsider_id uuid; other_workspace uuid; lead_id uuid; sequence_id uuid;
 step_ids uuid[]; reversed_ids uuid[]; result jsonb; first_task uuid; next_task uuid;
 fixture_task uuid; fixture_step uuid; expected_assignee uuid; task_count bigint;
 denied boolean; affected integer; scenario text; actual_name text;
BEGIN
 SELECT count(*) INTO task_count FROM public.tasks;
 SELECT m.user_id INTO manager_id FROM public.workspace_members m JOIN public.profiles p ON p.user_id=m.user_id
 WHERE m.workspace_id=w AND public.is_workspace_manager_or_admin(w,m.user_id) LIMIT 1;
 SELECT m.user_id,m.workspace_id INTO outsider_id,other_workspace FROM public.workspace_members m
 JOIN public.profiles p ON p.user_id=m.user_id
 WHERE m.workspace_id<>w AND NOT public.is_workspace_member(m.user_id,w)
 AND NOT public.is_super_admin(m.user_id) LIMIT 1;
 SELECT l.id INTO lead_id FROM public.leads l
 WHERE l.workspace_id=w AND l.archived_at IS NULL AND NOT l.is_blocked
 AND l.status IN ('new','in_progress') AND nullif(btrim(l.phone),'') IS NOT NULL
 AND NOT EXISTS (SELECT 1 FROM public.whatsapp_optouts o WHERE o.workspace_id=w
 AND (public.prospecting_phone_variants(o.phone) && public.prospecting_phone_variants(l.phone)
 OR public.prospecting_phone_variants(o.phone) && public.prospecting_phone_variants(l.preferred_contact_phone))) LIMIT 1;
 SELECT id INTO sequence_id FROM public.task_sequences WHERE workspace_id=w AND name='Pharliss — primeiro contacto';
 SELECT array_agg(id ORDER BY position),array_agg(id ORDER BY position DESC) INTO step_ids,reversed_ids
 FROM public.task_sequence_steps WHERE task_sequence_steps.sequence_id=sequence_id;
 IF manager_id IS NULL OR outsider_id IS NULL OR lead_id IS NULL OR cardinality(step_ids)<>4 THEN
 RAISE EXCEPTION 'Required validation fixtures unavailable'; END IF;
 PERFORM set_config('request.jwt.claim.sub',manager_id::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',manager_id,'role','authenticated')::text,true);

 -- First enrolment, explicit due date and assignment inheritance.
 result := public.task_sequence_enroll(w,sequence_id,'lead',ARRAY[lead_id],now()+interval '1 day');
 IF (result->>'created')::integer<>1 OR (result->>'skipped')::integer<>0 THEN RAISE EXCEPTION 'First enrolment: expected created 1 / skipped 0'; END IF;
 first_task := (result->'created_task_ids'->>0)::uuid;
 SELECT coalesce(assigned_to,manager_id) INTO expected_assignee FROM public.leads WHERE id=lead_id;
 IF NOT EXISTS (SELECT 1 FROM public.tasks WHERE id=first_task AND assigned_to=expected_assignee AND due_at=now()+interval '1 day') THEN RAISE EXCEPTION 'First due date or assignment changed'; END IF;
 result := public.task_sequence_enroll(w,sequence_id,'lead',ARRAY[lead_id,lead_id],NULL);
 IF (result->>'created')::integer<>0 OR (result->>'skipped')::integer<>1 OR result->'skipped_related_ids'<>jsonb_build_array(lead_id) THEN RAISE EXCEPTION 'Repeated enrolment not idempotent'; END IF;

 -- Tracked completion creates step 2 on enrollment-start Lisbon day +3 at 18:00.
 UPDATE public.tasks SET status='done' WHERE id=first_task;
 SELECT id INTO next_task FROM public.tasks WHERE chained_from_task_id=first_task;
 IF (SELECT count(*) FROM public.tasks WHERE chained_from_task_id=first_task)<>1 OR NOT EXISTS (
 SELECT 1 FROM public.tasks WHERE id=next_task AND status='pending' AND sequence_step_id=step_ids[2]
 AND related_id=lead_id AND assigned_to=expected_assignee AND title NOT LIKE '%{{nome}}%'
 AND (due_at AT TIME ZONE 'Europe/Lisbon')::date=(SELECT (started_at AT TIME ZONE 'Europe/Lisbon')::date+3 FROM public.task_sequence_enrollments WHERE id=tasks.sequence_enrollment_id)
 AND (due_at AT TIME ZONE 'Europe/Lisbon')::time='18:00'::time
 ) THEN RAISE EXCEPTION 'Successor values or Lisbon due date incorrect'; END IF;
 -- Reopening an earlier step while its successor is pending is refused (one pending task per sequence and record).
 denied := false;
 BEGIN UPDATE public.tasks SET status='pending' WHERE id=first_task; EXCEPTION WHEN unique_violation THEN denied := true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Reopening with a pending successor must be refused'; END IF;
 IF (SELECT count(*) FROM public.tasks WHERE chained_from_task_id=first_task)<>1 THEN RAISE EXCEPTION 'Reopening duplicated successor'; END IF;
 IF public.task_sequence_stop(w,'lead',lead_id,sequence_id)<>1 THEN RAISE EXCEPTION 'Stop expected one pending task'; END IF;
 -- Stopping cancels the pending task (never deletes) and a cancelled task never chains.
 IF NOT EXISTS (SELECT 1 FROM public.tasks WHERE id=next_task AND status='cancelled') THEN RAISE EXCEPTION 'Stop must cancel the pending task'; END IF;
 IF EXISTS (SELECT 1 FROM public.tasks WHERE chained_from_task_id=next_task) THEN RAISE EXCEPTION 'Cancelled task chained'; END IF;
 UPDATE public.tasks SET status='done' WHERE id=next_task;
 IF EXISTS (SELECT 1 FROM public.tasks WHERE chained_from_task_id=next_task) THEN RAISE EXCEPTION 'Stopped sequence advanced'; END IF;
 IF public.task_sequence_stop(w,'lead',lead_id,sequence_id)<>0 THEN RAISE EXCEPTION 'Stop not idempotent'; END IF;

 -- Distinct-record limit, all-or-nothing.
 SELECT count(*) INTO affected FROM public.tasks;
 denied := false;
 BEGIN
 PERFORM public.task_sequence_enroll(w,sequence_id,'lead',ARRAY(SELECT gen_random_uuid() FROM generate_series(1,201)),NULL);
 EXCEPTION WHEN raise_exception THEN denied := true; END;
 IF NOT denied OR (SELECT count(*) FROM public.tasks)<>affected THEN RAISE EXCEPTION '201-record limit failed'; END IF;
 result := public.task_sequence_enroll(w,sequence_id,'lead',ARRAY[gen_random_uuid()],NULL);
 IF (result->>'created')::integer<>0 OR (result->>'skipped')::integer<>1 THEN RAISE EXCEPTION 'Missing record not skipped'; END IF;
 result := public.task_sequence_enroll(w,sequence_id,'lead',ARRAY[]::uuid[],NULL);
 IF result<>jsonb_build_object('created',0,'skipped',0,'created_task_ids','[]'::jsonb,'skipped_related_ids','[]'::jsonb) THEN RAISE EXCEPTION 'Empty enrolment incorrect'; END IF;

 -- Exact step set and deferred reordering.
 IF public.task_sequence_reorder_steps(w,sequence_id,reversed_ids)<>4 THEN RAISE EXCEPTION 'Reorder expected 4'; END IF;
 IF (SELECT array_agg(id ORDER BY position) FROM public.task_sequence_steps WHERE task_sequence_steps.sequence_id=sequence_id)<>reversed_ids THEN RAISE EXCEPTION 'Reverse order not applied'; END IF;
 FOREACH scenario IN ARRAY ARRAY['missing','duplicate','foreign'] LOOP
 denied := false;
 BEGIN
 PERFORM public.task_sequence_reorder_steps(w,sequence_id,CASE scenario
 WHEN 'missing' THEN step_ids[1:3]
 WHEN 'duplicate' THEN ARRAY[step_ids[1],step_ids[1],step_ids[3],step_ids[4]]
 ELSE ARRAY[step_ids[1],step_ids[2],step_ids[3],gen_random_uuid()] END);
 EXCEPTION WHEN raise_exception THEN denied := true; END;
 IF NOT denied OR (SELECT array_agg(id ORDER BY position) FROM public.task_sequence_steps WHERE task_sequence_steps.sequence_id=sequence_id)<>reversed_ids THEN RAISE EXCEPTION 'Invalid reorder (%) changed order',scenario; END IF;
 END LOOP;
 PERFORM public.task_sequence_reorder_steps(w,sequence_id,step_ids);
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.task_sequence_steps'::regclass AND contype='u' AND condeferrable AND condeferred) THEN RAISE EXCEPTION 'Unique order constraint not deferred'; END IF;

 -- Each stopping rule independently; nested fixture subtransaction always rolls back.
 FOREACH scenario IN ARRAY ARRAY['archived_lead','final_lead','blocked_lead','inactive','archived_sequence','optout','stopped','last','failure'] LOOP
 BEGIN
 INSERT INTO public.tasks(workspace_id,related_type,related_id,title,status,created_by,assigned_to,sequence_id,sequence_step_id)
 VALUES(w,'lead',lead_id,'QA task sequence validation','pending',manager_id,expected_assignee,sequence_id,
 CASE WHEN scenario='last' THEN step_ids[4] ELSE step_ids[1] END) RETURNING id INTO fixture_task;
 CASE scenario
 WHEN 'archived_lead' THEN UPDATE public.leads SET archived_at=now() WHERE id=lead_id;
 WHEN 'final_lead' THEN UPDATE public.leads SET status='completed' WHERE id=lead_id;
 WHEN 'blocked_lead' THEN UPDATE public.leads SET is_blocked=true WHERE id=lead_id;
 WHEN 'inactive' THEN UPDATE public.task_sequences SET is_active=false WHERE id=sequence_id;
 WHEN 'archived_sequence' THEN UPDATE public.task_sequences SET archived_at=now() WHERE id=sequence_id;
 WHEN 'optout' THEN INSERT INTO public.whatsapp_optouts(workspace_id,phone) SELECT w,phone FROM public.leads WHERE id=lead_id;
 WHEN 'stopped' THEN UPDATE public.tasks SET sequence_stopped_at=now() WHERE id=fixture_task;
 WHEN 'failure' THEN UPDATE public.task_sequence_steps SET delay_days=2147483647 WHERE id=step_ids[2];
 ELSE NULL;
 END CASE;
 UPDATE public.tasks SET status='done' WHERE id=fixture_task;
 IF NOT EXISTS (SELECT 1 FROM public.tasks WHERE id=fixture_task AND status='done') OR EXISTS (SELECT 1 FROM public.tasks WHERE chained_from_task_id=fixture_task) THEN RAISE EXCEPTION 'Stop/fail-safe rule failed: %',scenario; END IF;
 IF scenario NOT IN ('last','stopped','failure') THEN
 result := public.task_sequence_enroll(w,sequence_id,'lead',ARRAY[lead_id],NULL);
 IF (result->>'created')::integer<>0 THEN RAISE EXCEPTION 'Ineligible lead enrolled: %',scenario; END IF;
 END IF;
 RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='rollback fixture';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL;
 WHEN raise_exception THEN
 IF scenario IN ('inactive','archived_sequence') AND SQLERRM='Sequence unavailable' THEN NULL; ELSE RAISE; END IF;
 END;
 END LOOP;

 -- Literal replacement, including backslashes and replacement metacharacters.
 BEGIN
 actual_name := E'QA \\1 \\& {{nome}}';
 UPDATE public.leads SET name=actual_name WHERE id=lead_id;
 UPDATE public.task_sequence_steps SET title_template='Mensagem — {{ nome }}' WHERE id=step_ids[1];
 result := public.task_sequence_enroll(w,sequence_id,'lead',ARRAY[lead_id],NULL);
 fixture_task := (result->'created_task_ids'->>0)::uuid;
 IF (result->>'created')::integer<>1 OR (SELECT title FROM public.tasks WHERE id=fixture_task)<>'Mensagem — '||actual_name THEN RAISE EXCEPTION 'Template replacement interpreted name characters'; END IF;
 RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='rollback fixture';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL; END;

 -- Step ownership guard rejects cross-workspace writes and fills omitted workspace.
 denied := false;
 BEGIN
 INSERT INTO public.task_sequence_steps(sequence_id,workspace_id,position,title_template,channel) VALUES(sequence_id,other_workspace,5,'QA','call');
 EXCEPTION WHEN raise_exception THEN denied := true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Cross-workspace step accepted'; END IF;
 INSERT INTO public.task_sequence_steps(sequence_id,position,title_template,channel) VALUES(sequence_id,5,'QA','call') RETURNING id INTO fixture_step;
 IF NOT EXISTS (SELECT 1 FROM public.task_sequence_steps WHERE id=fixture_step AND workspace_id=w) THEN RAISE EXCEPTION 'Step workspace not inherited'; END IF;
 DELETE FROM public.task_sequence_steps WHERE id=fixture_step;

 -- Simulate a viewer membership only inside a rolled-back fixture.
 BEGIN
 INSERT INTO public.workspace_members(workspace_id,user_id,role) VALUES(w,outsider_id,'viewer');
 PERFORM set_config('request.jwt.claim.sub',outsider_id::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',outsider_id,'role','authenticated')::text,true);
 IF public.is_workspace_manager_or_admin(w,outsider_id) THEN RAISE EXCEPTION 'Viewer fixture unexpectedly manager'; END IF;
 SET LOCAL ROLE authenticated;
 IF (SELECT count(*) FROM public.task_sequences WHERE id=sequence_id)<>1 THEN RAISE EXCEPTION 'Member cannot read sequence'; END IF;
 denied := false;
 BEGIN
 INSERT INTO public.task_sequences(workspace_id,name) VALUES(w,'QA denied');
 EXCEPTION WHEN insufficient_privilege THEN denied := true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Viewer inserted sequence'; END IF;
 UPDATE public.task_sequences SET name='QA denied' WHERE id=sequence_id;
 GET DIAGNOSTICS affected=ROW_COUNT;
 IF affected<>0 THEN RAISE EXCEPTION 'Viewer updated sequence'; END IF;
 denied := false;
 BEGIN PERFORM public.task_sequence_reorder_steps(w,sequence_id,reversed_ids);
 EXCEPTION WHEN insufficient_privilege THEN denied := true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Viewer reordered steps'; END IF;
 RESET ROLE;
 RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='rollback fixture';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN NULL; END;

 -- Outsider RLS and RPC denial after the fixture membership has rolled back.
 PERFORM set_config('request.jwt.claim.sub',outsider_id::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',outsider_id,'role','authenticated')::text,true);
 SET LOCAL ROLE authenticated;
 IF EXISTS (SELECT 1 FROM public.task_sequences WHERE workspace_id=w) OR EXISTS (SELECT 1 FROM public.task_sequence_steps WHERE workspace_id=w) THEN RAISE EXCEPTION 'Other workspace data exposed'; END IF;
 denied := false;
 BEGIN PERFORM public.task_sequence_enroll(w,sequence_id,'lead',ARRAY[lead_id],NULL);
 EXCEPTION WHEN insufficient_privilege THEN denied := true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Outsider enrolled record'; END IF;
 denied := false;
 BEGIN PERFORM public.task_sequence_stop(w,'lead',lead_id,sequence_id);
 EXCEPTION WHEN insufficient_privilege THEN denied := true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Outsider stopped sequence'; END IF;
 RESET ROLE;
 IF has_function_privilege('anon','public.task_sequence_enroll(uuid,uuid,text,uuid[],timestamptz)','EXECUTE') OR has_function_privilege('authenticated','public.tasks_chain_next_step()','EXECUTE') THEN RAISE EXCEPTION 'Function grants too broad'; END IF;
 IF (SELECT count(*) FROM public.tasks)<>task_count+2 THEN RAISE EXCEPTION 'Fixture task count not exactly two'; END IF;
END $$;
ROLLBACK;