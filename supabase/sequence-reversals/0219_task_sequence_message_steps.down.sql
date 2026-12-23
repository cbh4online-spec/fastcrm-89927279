-- Manual reversal only; never applied automatically. Archive new data first.
ALTER TABLE public.task_sequence_steps DROP CONSTRAINT IF EXISTS task_sequence_steps_auto_whatsapp_check, DROP CONSTRAINT IF EXISTS task_sequence_steps_auto_email_check, DROP CONSTRAINT IF EXISTS task_sequence_steps_manual_only_check;
ALTER TABLE public.task_sequence_steps DROP CONSTRAINT IF EXISTS task_sequence_steps_channel_check;
ALTER TABLE public.task_sequence_steps ADD CONSTRAINT task_sequence_steps_channel_check CHECK (channel IN ('whatsapp','email','call','other'));
ALTER TABLE public.task_sequence_steps DROP COLUMN IF EXISTS message_subject, DROP COLUMN IF EXISTS message_body, DROP COLUMN IF EXISTS send_mode, DROP COLUMN IF EXISTS whatsapp_template_name, DROP COLUMN IF EXISTS whatsapp_template_language;
DROP TYPE IF EXISTS public.sequence_send_mode;
DROP TYPE IF EXISTS public.sequence_channel;
