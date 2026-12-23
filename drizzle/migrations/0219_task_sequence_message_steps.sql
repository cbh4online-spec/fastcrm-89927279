DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typnamespace='public'::regnamespace AND typname='sequence_channel') THEN CREATE TYPE public.sequence_channel AS ENUM ('email','whatsapp','call','task','other'); END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typnamespace='public'::regnamespace AND typname='sequence_send_mode') THEN CREATE TYPE public.sequence_send_mode AS ENUM ('manual','automatic'); END IF;
END $$;
ALTER TABLE public.task_sequence_steps
 ADD COLUMN IF NOT EXISTS message_subject text,
 ADD COLUMN IF NOT EXISTS message_body text,
 ADD COLUMN IF NOT EXISTS send_mode public.sequence_send_mode NOT NULL DEFAULT 'manual',
 ADD COLUMN IF NOT EXISTS whatsapp_template_name text,
 ADD COLUMN IF NOT EXISTS whatsapp_template_language text;
-- Keep the existing text column and every previously valid channel.
ALTER TABLE public.task_sequence_steps DROP CONSTRAINT IF EXISTS task_sequence_steps_channel_check;
ALTER TABLE public.task_sequence_steps ADD CONSTRAINT task_sequence_steps_channel_check CHECK (channel IN ('whatsapp','email','call','other','task')) NOT VALID;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.task_sequence_steps'::regclass AND conname='task_sequence_steps_auto_whatsapp_check') THEN
 ALTER TABLE public.task_sequence_steps ADD CONSTRAINT task_sequence_steps_auto_whatsapp_check CHECK (channel<>'whatsapp' OR send_mode<>'automatic' OR (nullif(btrim(whatsapp_template_name),'') IS NOT NULL AND nullif(btrim(whatsapp_template_language),'') IS NOT NULL)) NOT VALID; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.task_sequence_steps'::regclass AND conname='task_sequence_steps_auto_email_check') THEN
 ALTER TABLE public.task_sequence_steps ADD CONSTRAINT task_sequence_steps_auto_email_check CHECK (channel<>'email' OR send_mode<>'automatic' OR (nullif(btrim(message_subject),'') IS NOT NULL AND nullif(btrim(message_body),'') IS NOT NULL)) NOT VALID; END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.task_sequence_steps'::regclass AND conname='task_sequence_steps_manual_only_check') THEN
 ALTER TABLE public.task_sequence_steps ADD CONSTRAINT task_sequence_steps_manual_only_check CHECK (channel NOT IN ('call','task','other') OR send_mode='manual') NOT VALID; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.task_sequence_steps WHERE channel NOT IN ('whatsapp','email','call','other','task')) THEN ALTER TABLE public.task_sequence_steps VALIDATE CONSTRAINT task_sequence_steps_channel_check; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.task_sequence_steps WHERE channel='whatsapp' AND send_mode='automatic' AND (nullif(btrim(whatsapp_template_name),'') IS NULL OR nullif(btrim(whatsapp_template_language),'') IS NULL)) THEN ALTER TABLE public.task_sequence_steps VALIDATE CONSTRAINT task_sequence_steps_auto_whatsapp_check; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.task_sequence_steps WHERE channel='email' AND send_mode='automatic' AND (nullif(btrim(message_subject),'') IS NULL OR nullif(btrim(message_body),'') IS NULL)) THEN ALTER TABLE public.task_sequence_steps VALIDATE CONSTRAINT task_sequence_steps_auto_email_check; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.task_sequence_steps WHERE channel IN ('call','task','other') AND send_mode<>'manual') THEN ALTER TABLE public.task_sequence_steps VALIDATE CONSTRAINT task_sequence_steps_manual_only_check; END IF;
END $$;
-- Existing (sequence_id,position) unique constraint is DEFERRABLE; do not replace it.
/* DOWN (only after later blocks are reversed, and no new-channel rows remain):
ALTER TABLE public.task_sequence_steps DROP CONSTRAINT IF EXISTS task_sequence_steps_auto_whatsapp_check, DROP CONSTRAINT IF EXISTS task_sequence_steps_auto_email_check, DROP CONSTRAINT IF EXISTS task_sequence_steps_manual_only_check;
ALTER TABLE public.task_sequence_steps DROP CONSTRAINT IF EXISTS task_sequence_steps_channel_check;
ALTER TABLE public.task_sequence_steps ADD CONSTRAINT task_sequence_steps_channel_check CHECK (channel IN ('whatsapp','email','call','other'));
ALTER TABLE public.task_sequence_steps DROP COLUMN IF EXISTS message_subject, DROP COLUMN IF EXISTS message_body, DROP COLUMN IF EXISTS send_mode, DROP COLUMN IF EXISTS whatsapp_template_name, DROP COLUMN IF EXISTS whatsapp_template_language;
DROP TYPE IF EXISTS public.sequence_send_mode;
DROP TYPE IF EXISTS public.sequence_channel;
*/