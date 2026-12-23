-- Manual reversal only; never applied automatically. Archive new data first.
DROP TABLE IF EXISTS public.task_sequence_enrollments;
DROP TYPE IF EXISTS public.sequence_stop_reason;
DROP TYPE IF EXISTS public.sequence_enrollment_status;
-- No existing tasks, steps, sequences, people or workspace rows are removed by this reversal.
