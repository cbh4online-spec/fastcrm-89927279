CREATE OR REPLACE FUNCTION public.sequence_enrollment_validate() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s public.task_sequence_steps%ROWTYPE; uid uuid:=auth.uid(); manager boolean; responsible boolean:=false; privileged boolean; phones text[]:=ARRAY[]::text[]; entity_ok boolean:=false;
BEGIN
 privileged:=coalesce(auth.role(),'')='service_role' OR (uid IS NULL AND coalesce(current_setting('role',true),'none') NOT IN('authenticated','anon'));
 IF NOT EXISTS(SELECT 1 FROM public.task_sequences WHERE id=NEW.sequence_id AND workspace_id=NEW.workspace_id) THEN RAISE EXCEPTION 'Enrollment sequence workspace mismatch'; END IF;
 IF NEW.lead_id IS NOT NULL THEN SELECT true,assigned_to=uid,ARRAY[phone,preferred_contact_phone] INTO entity_ok,responsible,phones FROM public.leads WHERE id=NEW.lead_id AND workspace_id=NEW.workspace_id;
 ELSIF NEW.contact_id IS NOT NULL THEN SELECT true,false,ARRAY[phone,whatsapp_number] INTO entity_ok,responsible,phones FROM public.contacts WHERE id=NEW.contact_id AND workspace_id=NEW.workspace_id;
 ELSIF NEW.company_id IS NOT NULL THEN SELECT true,false,ARRAY[phone] INTO entity_ok,responsible,phones FROM public.companies WHERE id=NEW.company_id AND workspace_id=NEW.workspace_id;
 ELSIF NEW.opportunity_id IS NOT NULL THEN SELECT true,false,ARRAY[]::text[] INTO entity_ok,responsible,phones FROM public.opportunities WHERE id=NEW.opportunity_id AND workspace_id=NEW.workspace_id; END IF;
 IF NOT coalesce(entity_ok,false) THEN RAISE EXCEPTION 'Enrollment entity workspace mismatch'; END IF;
 manager:=uid IS NOT NULL AND public.is_workspace_manager_or_admin(NEW.workspace_id,uid);
 IF NOT privileged AND NOT(public.is_workspace_member(uid,NEW.workspace_id) OR public.is_super_admin(uid)) THEN RAISE EXCEPTION 'Workspace access denied' USING ERRCODE='42501'; END IF;
 IF TG_OP='INSERT' THEN
 IF NOT privileged AND NOT(manager OR coalesce(responsible,false)) THEN RAISE EXCEPTION 'Lead responsibility or management required' USING ERRCODE='42501'; END IF;
 IF NOT privileged THEN NEW.created_by:=uid; END IF;
 IF NEW.status<>'active' THEN RAISE EXCEPTION 'A new enrollment must be active'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.task_sequences WHERE id=NEW.sequence_id AND is_active AND archived_at IS NULL) THEN RAISE EXCEPTION 'Sequence unavailable'; END IF;
 IF NEW.lead_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.leads WHERE id=NEW.lead_id AND archived_at IS NULL AND NOT is_blocked AND status NOT IN('completed','merged')) THEN RAISE EXCEPTION 'Lead ineligible'; END IF;
 IF NEW.contact_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.contacts WHERE id=NEW.contact_id AND archived_at IS NULL AND NOT is_blocked) THEN RAISE EXCEPTION 'Contact ineligible'; END IF;
 IF NEW.company_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.companies WHERE id=NEW.company_id AND archived_at IS NULL AND NOT is_blocked) THEN RAISE EXCEPTION 'Company ineligible'; END IF;
 IF NEW.opportunity_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.opportunities WHERE id=NEW.opportunity_id AND status='open') THEN RAISE EXCEPTION 'Opportunity ineligible'; END IF;
 SELECT * INTO s FROM public.task_sequence_steps WHERE sequence_id=NEW.sequence_id AND workspace_id=NEW.workspace_id ORDER BY position LIMIT 1;
 IF NOT FOUND THEN RAISE EXCEPTION 'Sequence has no steps'; END IF;
 NEW.current_step_position:=s.position;
 NEW.next_run_at:=coalesce(NEW.next_run_at,public.compute_sequence_due_at((NEW.started_at AT TIME ZONE 'Europe/Lisbon')::date,s.delay_days,s.due_time));
 IF s.channel='whatsapp' AND EXISTS(SELECT 1 FROM public.whatsapp_optouts o WHERE o.workspace_id=NEW.workspace_id AND EXISTS(SELECT 1 FROM unnest(phones) p(phone) WHERE nullif(btrim(p.phone),'') IS NOT NULL AND public.prospecting_phone_variants(o.phone)&&public.prospecting_phone_variants(p.phone))) THEN RAISE EXCEPTION 'WhatsApp opt-out prevents enrollment' USING ERRCODE='42501'; END IF;
 ELSE
 IF row(NEW.id,NEW.workspace_id,NEW.sequence_id,NEW.lead_id,NEW.contact_id,NEW.company_id,NEW.opportunity_id,NEW.created_by,NEW.started_at,NEW.created_at) IS DISTINCT FROM row(OLD.id,OLD.workspace_id,OLD.sequence_id,OLD.lead_id,OLD.contact_id,OLD.company_id,OLD.opportunity_id,OLD.created_by,OLD.started_at,OLD.created_at) THEN RAISE EXCEPTION 'Enrollment identity is immutable'; END IF;
 IF NOT privileged AND NOT manager AND pg_trigger_depth()=1 THEN
 IF NOT coalesce(responsible,false) OR OLD.status NOT IN('active','paused') OR NEW.status NOT IN('paused','stopped') THEN RAISE EXCEPTION 'Responsible user may only pause or stop manually' USING ERRCODE='42501'; END IF;
 IF NEW.status='stopped' AND NEW.stop_reason IS DISTINCT FROM 'manual'::public.sequence_stop_reason THEN RAISE EXCEPTION 'Manual stop reason required' USING ERRCODE='42501'; END IF;
 IF NEW.status='paused' AND NEW.stop_reason IS NOT NULL THEN RAISE EXCEPTION 'Paused enrollment cannot have stop reason'; END IF;
 IF (to_jsonb(NEW)-ARRAY['status','stop_reason','paused_at','stopped_at','next_run_at','updated_at']) IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['status','stop_reason','paused_at','stopped_at','next_run_at','updated_at']) THEN RAISE EXCEPTION 'Responsible user cannot alter enrollment progress' USING ERRCODE='42501'; END IF;
 END IF;
 IF OLD.status IN('completed','stopped','failed') AND NEW.status<>OLD.status THEN RAISE EXCEPTION 'Terminal enrollment cannot be restarted'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.task_sequence_steps WHERE sequence_id=NEW.sequence_id AND workspace_id=NEW.workspace_id AND position=NEW.current_step_position) THEN RAISE EXCEPTION 'Invalid current step'; END IF;
 END IF;
 IF NEW.status='paused' THEN NEW.paused_at:=coalesce(NEW.paused_at,now());NEW.next_run_at:=NULL; END IF;
 IF NEW.status='completed' THEN NEW.completed_at:=coalesce(NEW.completed_at,now());NEW.next_run_at:=NULL; END IF;
 IF NEW.status IN('stopped','failed') THEN NEW.stopped_at:=coalesce(NEW.stopped_at,now());NEW.next_run_at:=NULL; END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.sequence_task_link_validate() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE e public.task_sequence_enrollments%ROWTYPE; uid uuid:=auth.uid();
BEGIN
 IF TG_OP='UPDATE' AND OLD.sequence_enrollment_id IS NOT NULL AND NEW.sequence_enrollment_id IS DISTINCT FROM OLD.sequence_enrollment_id AND EXISTS(SELECT 1 FROM public.task_sequence_enrollments WHERE id=OLD.sequence_enrollment_id) THEN RAISE EXCEPTION 'Tracked task enrollment is immutable'; END IF;
 IF NEW.sequence_enrollment_id IS NULL THEN RETURN NEW; END IF;
 SELECT * INTO e FROM public.task_sequence_enrollments WHERE id=NEW.sequence_enrollment_id AND workspace_id=NEW.workspace_id AND sequence_id=NEW.sequence_id;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM public.task_sequence_steps WHERE id=NEW.sequence_step_id AND workspace_id=NEW.workspace_id AND sequence_id=NEW.sequence_id) THEN RAISE EXCEPTION 'Task sequence workspace mismatch'; END IF;
 IF NEW.related_id IS DISTINCT FROM (CASE NEW.related_type WHEN 'lead' THEN e.lead_id WHEN 'contact' THEN e.contact_id WHEN 'company' THEN e.company_id WHEN 'opportunity' THEN e.opportunity_id END) OR NEW.due_at IS NULL THEN RAISE EXCEPTION 'Tracked task entity or due date mismatch'; END IF;
 IF uid IS NOT NULL AND NOT public.is_workspace_manager_or_admin(NEW.workspace_id,uid) AND NOT EXISTS(SELECT 1 FROM public.leads WHERE id=e.lead_id AND workspace_id=e.workspace_id AND assigned_to=uid) THEN RAISE EXCEPTION 'Tracked task requires responsibility or management' USING ERRCODE='42501'; END IF;
 IF TG_OP='INSERT' AND e.status<>'active' THEN RAISE EXCEPTION 'Enrollment is not active'; END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.sequence_message_log_validate() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE e public.task_sequence_enrollments%ROWTYPE; s public.task_sequence_steps%ROWTYPE;
BEGIN
 SELECT * INTO e FROM public.task_sequence_enrollments WHERE id=NEW.enrollment_id AND workspace_id=NEW.workspace_id AND sequence_id=NEW.sequence_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Message enrollment workspace mismatch'; END IF;
 IF NEW.lead_id IS DISTINCT FROM e.lead_id OR NEW.contact_id IS DISTINCT FROM e.contact_id THEN RAISE EXCEPTION 'Message recipient mismatch'; END IF;
 SELECT * INTO s FROM public.task_sequence_steps WHERE id=NEW.step_id AND workspace_id=NEW.workspace_id AND sequence_id=NEW.sequence_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Message step workspace mismatch'; END IF;
 IF TG_OP='INSERT' AND (NEW.step_position<>s.position OR NEW.channel::text<>s.channel OR NEW.send_mode<>s.send_mode) THEN RAISE EXCEPTION 'Message step snapshot mismatch'; END IF;
 IF NEW.task_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.tasks WHERE id=NEW.task_id AND workspace_id=NEW.workspace_id AND sequence_id=NEW.sequence_id AND sequence_step_id=NEW.step_id AND sequence_enrollment_id=NEW.enrollment_id) THEN RAISE EXCEPTION 'Message task mismatch'; END IF;
 IF TG_OP='UPDATE' AND row(NEW.id,NEW.workspace_id,NEW.enrollment_id,NEW.sequence_id,NEW.step_id,NEW.step_position,NEW.lead_id,NEW.contact_id,NEW.channel,NEW.send_mode) IS DISTINCT FROM row(OLD.id,OLD.workspace_id,OLD.enrollment_id,OLD.sequence_id,OLD.step_id,OLD.step_position,OLD.lead_id,OLD.contact_id,OLD.channel,OLD.send_mode) THEN RAISE EXCEPTION 'Message identity and step snapshot are immutable'; END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.sequence_enrollment_state_effects() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN('paused','stopped','failed','completed') THEN
 UPDATE public.sequence_message_log SET status='skipped',error_message='Enrollment '||NEW.status::text WHERE enrollment_id=NEW.id AND status='scheduled';
 IF NEW.status IN('stopped','failed') THEN UPDATE public.tasks SET sequence_stopped_at=coalesce(sequence_stopped_at,now()) WHERE sequence_enrollment_id=NEW.id AND status='pending'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.mark_manual_message_sent(p_log_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE l public.sequence_message_log%ROWTYPE; uid uuid:=auth.uid();
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE='42501'; END IF;
 SELECT * INTO l FROM public.sequence_message_log WHERE id=p_log_id FOR UPDATE;
 IF NOT FOUND OR NOT(public.is_workspace_member(uid,l.workspace_id) OR public.is_super_admin(uid)) THEN RAISE EXCEPTION 'Message unavailable' USING ERRCODE='42501'; END IF;
 IF NOT public.is_workspace_manager_or_admin(l.workspace_id,uid) AND NOT EXISTS(SELECT 1 FROM public.leads WHERE id=l.lead_id AND workspace_id=l.workspace_id AND assigned_to=uid) THEN RAISE EXCEPTION 'Lead responsibility or management required' USING ERRCODE='42501'; END IF;
 IF l.send_mode<>'manual' OR l.status NOT IN('scheduled','task_created') THEN RAISE EXCEPTION 'Message is not pending manual confirmation'; END IF;
 UPDATE public.sequence_message_log SET status='sent',sent_at=now(),provider='manual' WHERE id=p_log_id;
END $$;
REVOKE ALL ON FUNCTION public.sequence_enrollment_validate(),public.sequence_task_link_validate(),public.sequence_message_log_validate(),public.sequence_enrollment_state_effects() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.mark_manual_message_sent(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.mark_manual_message_sent(uuid) TO authenticated;
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.task_sequence_enrollments'::regclass AND tgname='sequence_enrollment_validate') THEN CREATE TRIGGER sequence_enrollment_validate BEFORE INSERT OR UPDATE ON public.task_sequence_enrollments FOR EACH ROW EXECUTE FUNCTION public.sequence_enrollment_validate(); END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.task_sequence_enrollments'::regclass AND tgname='sequence_enrollment_state_effects') THEN CREATE TRIGGER sequence_enrollment_state_effects AFTER UPDATE OF status ON public.task_sequence_enrollments FOR EACH ROW EXECUTE FUNCTION public.sequence_enrollment_state_effects(); END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.tasks'::regclass AND tgname='sequence_task_link_validate') THEN CREATE TRIGGER sequence_task_link_validate BEFORE INSERT OR UPDATE OF sequence_enrollment_id,sequence_id,sequence_step_id,workspace_id,related_type,related_id,status ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.sequence_task_link_validate(); END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.sequence_message_log'::regclass AND tgname='sequence_message_log_validate') THEN CREATE TRIGGER sequence_message_log_validate BEFORE INSERT OR UPDATE ON public.sequence_message_log FOR EACH ROW EXECUTE FUNCTION public.sequence_message_log_validate(); END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.task_sequence_enrollments'::regclass AND tgname='audit_task_sequence_enrollments') THEN CREATE TRIGGER audit_task_sequence_enrollments AFTER INSERT OR UPDATE OR DELETE ON public.task_sequence_enrollments FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_function(); END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.sequence_message_log'::regclass AND tgname='audit_sequence_message_log') THEN CREATE TRIGGER audit_sequence_message_log AFTER INSERT OR UPDATE OR DELETE ON public.sequence_message_log FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_function(); END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='public.workspace_send_windows'::regclass AND tgname='audit_workspace_send_windows') THEN CREATE TRIGGER audit_workspace_send_windows AFTER INSERT OR UPDATE OR DELETE ON public.workspace_send_windows FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_function(); END IF;
END $$;
ALTER TABLE public.task_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_sequence_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_sequence_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_send_windows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sequence_message_log ENABLE ROW LEVEL SECURITY;
REVOKE INSERT,UPDATE,DELETE ON public.sequence_message_log FROM authenticated,anon;
REVOKE DELETE ON public.task_sequence_enrollments,public.workspace_send_windows FROM authenticated,anon;
DO $$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='task_sequence_enrollments' AND policyname='Members read task sequence enrollments') THEN
 CREATE POLICY "Members read task sequence enrollments" ON public.task_sequence_enrollments FOR SELECT TO authenticated USING(workspace_id IN(SELECT public.get_user_workspace_ids()) OR(SELECT public.is_super_admin(auth.uid())));
 CREATE POLICY "Responsible or managers create task sequence enrollments" ON public.task_sequence_enrollments FOR INSERT TO authenticated WITH CHECK((workspace_id IN(SELECT public.get_user_workspace_ids()) OR(SELECT public.is_super_admin(auth.uid()))) AND(public.is_workspace_manager_or_admin(workspace_id,(SELECT auth.uid())) OR lead_id IN(SELECT id FROM public.leads WHERE assigned_to=(SELECT auth.uid()))));
 CREATE POLICY "Responsible or managers update task sequence enrollments" ON public.task_sequence_enrollments FOR UPDATE TO authenticated USING((workspace_id IN(SELECT public.get_user_workspace_ids()) OR(SELECT public.is_super_admin(auth.uid()))) AND(public.is_workspace_manager_or_admin(workspace_id,(SELECT auth.uid())) OR lead_id IN(SELECT id FROM public.leads WHERE assigned_to=(SELECT auth.uid())))) WITH CHECK((workspace_id IN(SELECT public.get_user_workspace_ids()) OR(SELECT public.is_super_admin(auth.uid()))) AND(public.is_workspace_manager_or_admin(workspace_id,(SELECT auth.uid())) OR lead_id IN(SELECT id FROM public.leads WHERE assigned_to=(SELECT auth.uid())))); END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='workspace_send_windows' AND policyname='Members read workspace send windows') THEN
 CREATE POLICY "Members read workspace send windows" ON public.workspace_send_windows FOR SELECT TO authenticated USING(workspace_id IN(SELECT public.get_user_workspace_ids()) OR(SELECT public.is_super_admin(auth.uid())));
 CREATE POLICY "Admins create workspace send windows" ON public.workspace_send_windows FOR INSERT TO authenticated WITH CHECK(public.is_workspace_admin_or_owner((SELECT auth.uid()),workspace_id));
 CREATE POLICY "Admins update workspace send windows" ON public.workspace_send_windows FOR UPDATE TO authenticated USING(public.is_workspace_admin_or_owner((SELECT auth.uid()),workspace_id)) WITH CHECK(public.is_workspace_admin_or_owner((SELECT auth.uid()),workspace_id)); END IF;
 IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='sequence_message_log' AND policyname='Responsible or managers read sequence message log') THEN
 CREATE POLICY "Responsible or managers read sequence message log" ON public.sequence_message_log FOR SELECT TO authenticated USING((workspace_id IN(SELECT public.get_user_workspace_ids()) OR(SELECT public.is_super_admin(auth.uid()))) AND(public.is_workspace_manager_or_admin(workspace_id,(SELECT auth.uid())) OR lead_id IN(SELECT id FROM public.leads WHERE assigned_to=(SELECT auth.uid())))); END IF;
END $$;
/* DOWN:
DROP POLICY IF EXISTS "Members read task sequence enrollments" ON public.task_sequence_enrollments;
DROP POLICY IF EXISTS "Responsible or managers create task sequence enrollments" ON public.task_sequence_enrollments;
DROP POLICY IF EXISTS "Responsible or managers update task sequence enrollments" ON public.task_sequence_enrollments;
DROP POLICY IF EXISTS "Members read workspace send windows" ON public.workspace_send_windows;
DROP POLICY IF EXISTS "Admins create workspace send windows" ON public.workspace_send_windows;
DROP POLICY IF EXISTS "Admins update workspace send windows" ON public.workspace_send_windows;
DROP POLICY IF EXISTS "Responsible or managers read sequence message log" ON public.sequence_message_log;
DROP TRIGGER IF EXISTS sequence_enrollment_validate ON public.task_sequence_enrollments;
DROP TRIGGER IF EXISTS sequence_enrollment_state_effects ON public.task_sequence_enrollments;
DROP TRIGGER IF EXISTS sequence_task_link_validate ON public.tasks;
DROP TRIGGER IF EXISTS sequence_message_log_validate ON public.sequence_message_log;
DROP TRIGGER IF EXISTS audit_task_sequence_enrollments ON public.task_sequence_enrollments;
DROP TRIGGER IF EXISTS audit_sequence_message_log ON public.sequence_message_log;
DROP TRIGGER IF EXISTS audit_workspace_send_windows ON public.workspace_send_windows;
DROP FUNCTION IF EXISTS public.sequence_enrollment_validate();
DROP FUNCTION IF EXISTS public.sequence_enrollment_state_effects();
DROP FUNCTION IF EXISTS public.sequence_task_link_validate();
DROP FUNCTION IF EXISTS public.sequence_message_log_validate();
DROP FUNCTION IF EXISTS public.mark_manual_message_sent(uuid);
*/