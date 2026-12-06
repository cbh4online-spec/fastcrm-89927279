-- Manual reversal only; never applied automatically. Archive new data first.
DROP TABLE IF EXISTS public.workspace_send_windows;
DROP FUNCTION IF EXISTS public.sequence_send_window_validate();
