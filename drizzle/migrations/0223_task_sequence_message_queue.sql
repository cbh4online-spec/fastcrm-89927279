DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typnamespace='public'::regnamespace AND typname='sequence_message_status') THEN CREATE TYPE public.sequence_message_status AS ENUM ('scheduled','task_created','sent','delivered','opened','clicked','replied','error','failed','bounced','skipped','blocked_test'); END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typnamespace='public'::regnamespace AND typname='message_provider') THEN CREATE TYPE public.message_provider AS ENUM ('resend','whatsapp_cloud','whatsapp_pro','manual'); END IF;
END $$;
CREATE TABLE IF NOT EXISTS public.sequence_message_log (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 workspace_id uuid NOT NULL REFERENCES public.workspaces(id),
 enrollment_id uuid NOT NULL REFERENCES public.task_sequence_enrollments(id) ON DELETE CASCADE,
 sequence_id uuid NOT NULL REFERENCES public.task_sequences(id),
 step_id uuid NOT NULL REFERENCES public.task_sequence_steps(id),
 step_position integer NOT NULL,
 task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
 lead_id uuid REFERENCES public.leads(id), contact_id uuid REFERENCES public.contacts(id),
 channel public.sequence_channel NOT NULL,
 send_mode public.sequence_send_mode NOT NULL,
 status public.sequence_message_status NOT NULL DEFAULT 'scheduled',
 scheduled_at timestamptz NOT NULL,
 sent_at timestamptz, delivered_at timestamptz, opened_at timestamptz,
 clicked_at timestamptz, replied_at timestamptz, failed_at timestamptz,
 provider public.message_provider, provider_message_id text,
 rendered_subject text, rendered_body text, error_message text,
 attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count>=0),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT sequence_message_log_enrollment_step_key UNIQUE (enrollment_id,step_position),
 CONSTRAINT sequence_message_log_provider_id_check CHECK (provider_message_id IS NULL OR provider IS NOT NULL),
 CONSTRAINT sequence_message_log_manual_channel_check CHECK (channel NOT IN ('call','task','other') OR send_mode='manual')
);
GRANT SELECT ON public.sequence_message_log TO authenticated;
GRANT ALL ON public.sequence_message_log TO service_role;
ALTER TABLE public.sequence_message_log ENABLE ROW LEVEL SECURITY;
CREATE UNIQUE INDEX IF NOT EXISTS sequence_message_log_provider_id_key ON public.sequence_message_log(provider,provider_message_id) WHERE provider_message_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS sequence_message_log_queue_idx ON public.sequence_message_log(status,scheduled_at);
CREATE INDEX IF NOT EXISTS sequence_message_log_scheduled_idx ON public.sequence_message_log(scheduled_at) WHERE status='scheduled';
CREATE INDEX IF NOT EXISTS sequence_message_log_workspace_created_idx ON public.sequence_message_log(workspace_id,created_at DESC);
CREATE INDEX IF NOT EXISTS sequence_message_log_enrollment_idx ON public.sequence_message_log(enrollment_id);
CREATE INDEX IF NOT EXISTS sequence_message_log_sequence_idx ON public.sequence_message_log(sequence_id);
CREATE INDEX IF NOT EXISTS sequence_message_log_step_idx ON public.sequence_message_log(step_id);
CREATE INDEX IF NOT EXISTS sequence_message_log_task_idx ON public.sequence_message_log(task_id);
CREATE INDEX IF NOT EXISTS sequence_message_log_lead_idx ON public.sequence_message_log(lead_id);
CREATE INDEX IF NOT EXISTS sequence_message_log_contact_idx ON public.sequence_message_log(contact_id);
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.sequence_message_log'::regclass AND tgname='update_sequence_message_log_updated_at') THEN CREATE TRIGGER update_sequence_message_log_updated_at BEFORE UPDATE ON public.sequence_message_log FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column(); END IF;
END $$;
/* DOWN (reverse dependent function/RLS blocks first; archive new logs before removal):
DROP TABLE IF EXISTS public.sequence_message_log;
DROP TYPE IF EXISTS public.message_provider;
DROP TYPE IF EXISTS public.sequence_message_status;
*/