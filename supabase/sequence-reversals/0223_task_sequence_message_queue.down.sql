-- Manual reversal only; never applied automatically. Archive new data first.
DROP TABLE IF EXISTS public.sequence_message_log;
DROP TYPE IF EXISTS public.message_provider;
DROP TYPE IF EXISTS public.sequence_message_status;
