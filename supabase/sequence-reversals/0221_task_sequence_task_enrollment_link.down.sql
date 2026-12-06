-- Manual reversal only; never applied automatically. Archive new data first.
DROP INDEX IF EXISTS public.tasks_sequence_enrollment_idx;
ALTER TABLE public.tasks DROP COLUMN IF EXISTS sequence_enrollment_id;
-- The existing sequence_id and sequence_step_id columns are not removed.
