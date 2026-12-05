# src/lib/tasks

- Task-sequence UI: labels, completion notices and the Lisbon first-step instant live only in `src/lib/tasks/taskSequence.ts`; the «next task» notice runs only in `useToggleTaskStatus`/`useUpdateTask` onSuccess (reads the trigger-created successor by `chained_from_task_id`, then `invalidateTaskQueries`), stopping is only `useStopTaskSequence` and starting only the `task_sequence_enroll` call in `StartTaskSequenceDialog` (batches of 200), because the client must never create the successor and every completion path must show one identical message.
