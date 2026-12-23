DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typnamespace='public'::regnamespace AND typname='sequence_enrollment_status') THEN CREATE TYPE public.sequence_enrollment_status AS ENUM ('active','paused','completed','stopped','failed'); END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typnamespace='public'::regnamespace AND typname='sequence_stop_reason') THEN CREATE TYPE public.sequence_stop_reason AS ENUM ('reply','demo_scheduled','won','lost','manual','bounced','spam_complaint','send_error'); END IF;
END $$;
CREATE TABLE IF NOT EXISTS public.task_sequence_enrollments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 workspace_id uuid NOT NULL REFERENCES public.workspaces(id),
 sequence_id uuid NOT NULL REFERENCES public.task_sequences(id),
 lead_id uuid REFERENCES public.leads(id),
 contact_id uuid REFERENCES public.contacts(id),
 company_id uuid REFERENCES public.companies(id),
 opportunity_id uuid REFERENCES public.opportunities(id),
 status public.sequence_enrollment_status NOT NULL DEFAULT 'active',
 stop_reason public.sequence_stop_reason,
 current_step_position integer NOT NULL DEFAULT 1,
 next_run_at timestamptz,
 started_at timestamptz NOT NULL DEFAULT now(),
 paused_at timestamptz, completed_at timestamptz, stopped_at timestamptz,
 created_by uuid REFERENCES public.profiles(user_id) ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT task_sequence_enrollments_entity_check CHECK (num_nonnulls(lead_id,contact_id,company_id,opportunity_id)=1),
 CONSTRAINT task_sequence_enrollments_stop_reason_check CHECK ((status IN ('stopped','failed'))=(stop_reason IS NOT NULL)),
 CONSTRAINT task_sequence_enrollments_position_check CHECK (current_step_position>=1)
);
GRANT SELECT, INSERT, UPDATE ON public.task_sequence_enrollments TO authenticated;
GRANT ALL ON public.task_sequence_enrollments TO service_role;
ALTER TABLE public.task_sequence_enrollments ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS task_sequence_enrollments_queue_idx ON public.task_sequence_enrollments(workspace_id,status,next_run_at);
CREATE INDEX IF NOT EXISTS task_sequence_enrollments_sequence_idx ON public.task_sequence_enrollments(sequence_id);
CREATE INDEX IF NOT EXISTS task_sequence_enrollments_lead_idx ON public.task_sequence_enrollments(lead_id);
CREATE INDEX IF NOT EXISTS task_sequence_enrollments_contact_idx ON public.task_sequence_enrollments(contact_id);
CREATE INDEX IF NOT EXISTS task_sequence_enrollments_company_idx ON public.task_sequence_enrollments(company_id);
CREATE INDEX IF NOT EXISTS task_sequence_enrollments_opportunity_idx ON public.task_sequence_enrollments(opportunity_id);
CREATE INDEX IF NOT EXISTS task_sequence_enrollments_creator_idx ON public.task_sequence_enrollments(created_by);
DO $$ DECLARE col text; BEGIN
 FOREACH col IN ARRAY ARRAY['lead_id','contact_id','company_id','opportunity_id'] LOOP
 IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='task_sequence_enrollments_active_'||col||'_key') THEN
 IF NOT EXISTS (SELECT 1 FROM public.task_sequence_enrollments WHERE status IN ('active','paused') GROUP BY sequence_id, CASE col WHEN 'lead_id' THEN lead_id WHEN 'contact_id' THEN contact_id WHEN 'company_id' THEN company_id ELSE opportunity_id END HAVING count(*)>1 AND CASE col WHEN 'lead_id' THEN lead_id WHEN 'contact_id' THEN contact_id WHEN 'company_id' THEN company_id ELSE opportunity_id END IS NOT NULL) THEN
 EXECUTE format('CREATE UNIQUE INDEX %I ON public.task_sequence_enrollments(sequence_id,%I) WHERE status IN (''active'',''paused'') AND %I IS NOT NULL','task_sequence_enrollments_active_'||col||'_key',col,col);
 ELSE RAISE WARNING 'Duplicate active enrollments for %: index not created',col; END IF; END IF;
 END LOOP;
 IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.task_sequence_enrollments'::regclass AND tgname='update_task_sequence_enrollments_updated_at') THEN CREATE TRIGGER update_task_sequence_enrollments_updated_at BEFORE UPDATE ON public.task_sequence_enrollments FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column(); END IF;
END $$;
/* DOWN (reverse dependent blocks first; archive new data before removal):
DROP TABLE IF EXISTS public.task_sequence_enrollments;
DROP TYPE IF EXISTS public.sequence_stop_reason;
DROP TYPE IF EXISTS public.sequence_enrollment_status;
No existing tasks, steps, sequences, people or workspace rows are removed by this reversal.
*/