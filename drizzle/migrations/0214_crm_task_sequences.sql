CREATE TABLE IF NOT EXISTS public.task_sequences (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
 name text NOT NULL, description text, is_active boolean NOT NULL DEFAULT true,
 archived_at timestamptz, created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.task_sequences TO authenticated;
GRANT ALL ON public.task_sequences TO service_role;
ALTER TABLE public.task_sequences ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS task_sequences_workspace_active_idx ON public.task_sequences(workspace_id) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS task_sequences_created_by_idx ON public.task_sequences(created_by);
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='task_sequences' AND policyname='Members read task sequences') THEN
 CREATE POLICY "Members read task sequences" ON public.task_sequences FOR SELECT TO authenticated USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));
 CREATE POLICY "Managers create task sequences" ON public.task_sequences FOR INSERT TO authenticated WITH CHECK (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())));
 CREATE POLICY "Managers update task sequences" ON public.task_sequences FOR UPDATE TO authenticated USING (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid()))) WITH CHECK (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())));
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.task_sequences'::regclass AND tgname='update_task_sequences_updated_at') THEN
 CREATE TRIGGER update_task_sequences_updated_at BEFORE UPDATE ON public.task_sequences FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
 END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.task_sequence_steps (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 sequence_id uuid NOT NULL REFERENCES public.task_sequences(id) ON DELETE CASCADE,
 workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
 position integer NOT NULL CHECK (position >= 1), title_template text NOT NULL, description_template text,
 channel text NOT NULL CHECK (channel IN ('whatsapp','email','call','other')),
 delay_days integer NOT NULL DEFAULT 0 CHECK (delay_days >= 0),
 due_time time NOT NULL DEFAULT '18:00' CHECK (due_time BETWEEN '08:00' AND '22:00'),
 priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT task_sequence_steps_sequence_position_key UNIQUE (sequence_id, position) DEFERRABLE INITIALLY DEFERRED
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.task_sequence_steps TO authenticated;
GRANT ALL ON public.task_sequence_steps TO service_role;
ALTER TABLE public.task_sequence_steps ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS task_sequence_steps_workspace_idx ON public.task_sequence_steps(workspace_id);
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='task_sequence_steps' AND policyname='Members read task sequence steps') THEN
 CREATE POLICY "Members read task sequence steps" ON public.task_sequence_steps FOR SELECT TO authenticated USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));
 CREATE POLICY "Managers create task sequence steps" ON public.task_sequence_steps FOR INSERT TO authenticated WITH CHECK (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())));
 CREATE POLICY "Managers update task sequence steps" ON public.task_sequence_steps FOR UPDATE TO authenticated USING (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid()))) WITH CHECK (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())));
 CREATE POLICY "Managers delete task sequence steps" ON public.task_sequence_steps FOR DELETE TO authenticated USING (public.is_workspace_manager_or_admin(workspace_id, (SELECT auth.uid())));
 END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.task_sequence_steps'::regclass AND tgname='update_task_sequence_steps_updated_at') THEN
 CREATE TRIGGER update_task_sequence_steps_updated_at BEFORE UPDATE ON public.task_sequence_steps FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
 END IF;
END $$;
CREATE OR REPLACE FUNCTION public.task_sequence_steps_workspace_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_workspace uuid;
BEGIN
 SELECT workspace_id INTO v_workspace FROM public.task_sequences WHERE id=NEW.sequence_id;
 IF v_workspace IS NULL THEN RAISE EXCEPTION 'Sequence not found'; END IF;
 IF NEW.workspace_id IS NOT NULL AND NEW.workspace_id <> v_workspace THEN RAISE EXCEPTION 'Sequence workspace mismatch'; END IF;
 NEW.workspace_id := v_workspace;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.task_sequence_steps_workspace_guard() FROM PUBLIC, anon, authenticated;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.task_sequence_steps'::regclass AND tgname='task_sequence_steps_workspace_guard') THEN
 CREATE TRIGGER task_sequence_steps_workspace_guard BEFORE INSERT OR UPDATE ON public.task_sequence_steps FOR EACH ROW EXECUTE FUNCTION public.task_sequence_steps_workspace_guard();
 END IF;
END $$;

ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS sequence_id uuid REFERENCES public.task_sequences(id) ON DELETE SET NULL;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS sequence_step_id uuid REFERENCES public.task_sequence_steps(id) ON DELETE SET NULL;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS chained_from_task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS sequence_stopped_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS tasks_chained_from_task_unique_idx ON public.tasks(chained_from_task_id) WHERE chained_from_task_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS tasks_sequence_entity_idx ON public.tasks(workspace_id, sequence_id, related_type, related_id) WHERE sequence_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS tasks_sequence_step_idx ON public.tasks(sequence_step_id) WHERE sequence_step_id IS NOT NULL;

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
REVOKE ALL ON FUNCTION public.tasks_chain_next_step() FROM PUBLIC, anon, authenticated;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.tasks'::regclass AND tgname='tasks_chain_next_step') THEN
 CREATE TRIGGER tasks_chain_next_step AFTER UPDATE OF status ON public.tasks FOR EACH ROW
 WHEN (NEW.sequence_step_id IS NOT NULL AND NEW.status::text IN ('done','completed') AND OLD.status::text NOT IN ('done','completed'))
 EXECUTE FUNCTION public.tasks_chain_next_step();
 END IF;
END $$;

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

CREATE OR REPLACE FUNCTION public.task_sequence_stop(p_workspace_id uuid,p_related_type text,p_related_id uuid,p_sequence_id uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_count integer;
BEGIN
 IF auth.uid() IS NULL OR NOT (public.is_workspace_member(auth.uid(),p_workspace_id) OR public.is_super_admin(auth.uid())) THEN RAISE EXCEPTION 'Workspace access denied' USING ERRCODE='42501'; END IF;
 UPDATE public.tasks SET sequence_stopped_at=now() WHERE workspace_id=p_workspace_id AND related_type=p_related_type AND related_id=p_related_id AND (p_sequence_id IS NULL OR sequence_id=p_sequence_id) AND sequence_id IS NOT NULL AND status='pending' AND sequence_stopped_at IS NULL;
 GET DIAGNOSTICS v_count=ROW_COUNT;
 RETURN v_count;
END $$;

CREATE OR REPLACE FUNCTION public.task_sequence_reorder_steps(p_workspace_id uuid,p_sequence_id uuid,p_step_ids uuid[]) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_count integer; v_distinct integer;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_workspace_manager_or_admin(p_workspace_id,auth.uid()) THEN RAISE EXCEPTION 'Management permission required' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM public.task_sequences WHERE id=p_sequence_id AND workspace_id=p_workspace_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Sequence not found in workspace'; END IF;
 SELECT count(*) INTO v_count FROM public.task_sequence_steps WHERE sequence_id=p_sequence_id AND workspace_id=p_workspace_id;
 SELECT count(DISTINCT id) INTO v_distinct FROM unnest(p_step_ids) u(id);
 IF p_step_ids IS NULL OR cardinality(p_step_ids)<>v_count OR v_distinct<>v_count OR EXISTS (
  SELECT 1 FROM unnest(p_step_ids) u(id) WHERE NOT EXISTS (SELECT 1 FROM public.task_sequence_steps s WHERE s.id=u.id AND s.sequence_id=p_sequence_id AND s.workspace_id=p_workspace_id)
 ) THEN RAISE EXCEPTION 'Step ids must be the exact sequence step set without duplicates'; END IF;
 SET CONSTRAINTS task_sequence_steps_sequence_position_key DEFERRED;
 UPDATE public.task_sequence_steps s SET position=u.position::integer FROM unnest(p_step_ids) WITH ORDINALITY AS u(id,position) WHERE s.id=u.id AND s.sequence_id=p_sequence_id AND s.workspace_id=p_workspace_id;
 RETURN v_count;
END $$;
REVOKE ALL ON FUNCTION public.task_sequence_enroll(uuid,uuid,text,uuid[],timestamptz) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.task_sequence_stop(uuid,text,uuid,uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.task_sequence_reorder_steps(uuid,uuid,uuid[]) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.task_sequence_enroll(uuid,uuid,text,uuid[],timestamptz) TO authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.task_sequence_stop(uuid,text,uuid,uuid) TO authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.task_sequence_reorder_steps(uuid,uuid,uuid[]) TO authenticated,service_role;

INSERT INTO public.task_sequences(workspace_id,name,description,is_active)
SELECT '430c7917-8398-4c71-9c2d-d39389ad04e5','Pharliss — primeiro contacto','Cadência de primeiro contacto em quatro passos.',true
WHERE EXISTS (SELECT 1 FROM public.workspaces WHERE id='430c7917-8398-4c71-9c2d-d39389ad04e5')
 AND NOT EXISTS (SELECT 1 FROM public.task_sequences WHERE workspace_id='430c7917-8398-4c71-9c2d-d39389ad04e5' AND name='Pharliss — primeiro contacto');
INSERT INTO public.task_sequence_steps(sequence_id,workspace_id,position,channel,delay_days,due_time,priority,title_template)
SELECT q.id,q.workspace_id,v.position,v.channel,v.delay_days,'18:00'::time,'medium',v.title_template
FROM public.task_sequences q CROSS JOIN (VALUES
 (1,'whatsapp',0,'WhatsApp de primeiro contacto — {{nome}}'),
 (2,'whatsapp',3,'Segundo toque por WhatsApp — {{nome}}'),
 (3,'call',4,'Chamada telefónica — {{nome}}'),
 (4,'whatsapp',7,'Última mensagem e fecho — {{nome}}')
) v(position,channel,delay_days,title_template)
WHERE q.workspace_id='430c7917-8398-4c71-9c2d-d39389ad04e5' AND q.name='Pharliss — primeiro contacto'
 AND NOT EXISTS (SELECT 1 FROM public.task_sequence_steps s WHERE s.sequence_id=q.id AND s.position=v.position);
