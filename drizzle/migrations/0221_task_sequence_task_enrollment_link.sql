ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS sequence_enrollment_id uuid REFERENCES public.task_sequence_enrollments(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS tasks_sequence_enrollment_idx ON public.tasks(sequence_enrollment_id) WHERE sequence_enrollment_id IS NOT NULL;
/* DOWN (reverse functions and permissions blocks first):
DROP INDEX IF EXISTS public.tasks_sequence_enrollment_idx;
ALTER TABLE public.tasks DROP COLUMN IF EXISTS sequence_enrollment_id;
The existing sequence_id and sequence_step_id columns are not removed.
*/