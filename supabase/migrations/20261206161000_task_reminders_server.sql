-- Avisos de tarefas feitos pelo servidor (funcionam com o FastCRM fechado):
--  1) tarefas novas guardam sempre o autor (created_by = auth.uid() por defeito);
--  2) a cada 5 minutos, uma notificação no sino para cada tarefa com hora que vence nos
--     próximos 15 minutos (responsável, ou autor se não houver responsável);
--  3) uma vez por dia (08:00 de Lisboa), um email com as tarefas de hoje e atrasadas,
--     enviado pela função task-reminders-digest (respeita «Email» nas preferências).
-- A regra «tarefa com hora» espelha src/lib/tasks/taskDue.ts: segundos a zero e não meia-noite
-- de Lisboa; o resto é «dia inteiro» (atrasada só no dia seguinte).

ALTER TABLE public.tasks ALTER COLUMN created_by SET DEFAULT auth.uid();

CREATE TABLE IF NOT EXISTS public.task_reminder_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  workspace_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('due_soon', 'digest')),
  ref text NOT NULL, -- id da tarefa (due_soon) ou dia AAAA-MM-DD (digest)
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, workspace_id, kind, ref)
);
ALTER TABLE public.task_reminder_log ENABLE ROW LEVEL SECURITY;
-- Sem políticas: só o servidor (service role / funções SECURITY DEFINER) lê e escreve.
CREATE INDEX IF NOT EXISTS idx_task_reminder_log_created ON public.task_reminder_log (created_at);

CREATE OR REPLACE FUNCTION public.task_due_has_time(p_due_at timestamptz)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT p_due_at IS NOT NULL
     AND extract(second FROM p_due_at) = 0
     AND (p_due_at AT TIME ZONE 'Europe/Lisbon')::time <> time '00:00';
$$;

-- 2) Notificações no sino, 15 minutos antes.
CREATE OR REPLACE FUNCTION public.task_reminders_due_soon()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  WITH due AS (
    SELECT t.id, t.workspace_id, t.title, t.due_at, t.related_type, t.related_id,
           coalesce(t.assigned_to, t.created_by) AS user_id
      FROM public.tasks t
     WHERE t.status = 'pending'
       AND t.due_at > now()
       AND t.due_at <= now() + interval '15 minutes'
       AND public.task_due_has_time(t.due_at)
       AND coalesce(t.assigned_to, t.created_by) IS NOT NULL
  ),
  allowed AS (
    SELECT d.*
      FROM due d
     WHERE NOT EXISTS (
             SELECT 1 FROM public.user_notification_preferences p
              WHERE p.user_id = d.user_id AND p.workspace_id = d.workspace_id AND p.channel_in_app = false)
  ),
  logged AS (
    INSERT INTO public.task_reminder_log (user_id, workspace_id, kind, ref)
    SELECT a.user_id, a.workspace_id, 'due_soon', a.id::text FROM allowed a
    ON CONFLICT (user_id, workspace_id, kind, ref) DO NOTHING
    RETURNING ref
  )
  INSERT INTO public.admin_notifications (workspace_id, user_id, type, title, message, metadata)
  SELECT a.workspace_id, a.user_id, 'task_due',
         'Tarefa às ' || to_char(a.due_at AT TIME ZONE 'Europe/Lisbon', 'HH24:MI'),
         a.title,
         jsonb_build_object(
           'task_id', a.id,
           'link', CASE a.related_type
                     WHEN 'lead' THEN '/dashboard/leads/' || a.related_id
                     WHEN 'contact' THEN '/dashboard/contacts/' || a.related_id
                     WHEN 'company' THEN '/dashboard/companies/' || a.related_id
                     ELSE '/dashboard/tasks'
                   END)
    FROM allowed a
    JOIN logged l ON l.ref = a.id::text;
  GET DIAGNOSTICS v_count = ROW_COUNT;

  -- Histórico do registo: 60 dias chegam para evitar repetições.
  DELETE FROM public.task_reminder_log WHERE created_at < now() - interval '60 days';
  RETURN v_count;
END;
$$;

-- 3) Linhas do resumo diário (uma por pessoa e workspace com tarefas de hoje ou atrasadas).
CREATE OR REPLACE FUNCTION public.task_reminder_digest_rows(p_now timestamptz DEFAULT now())
RETURNS TABLE (
  user_id uuid,
  workspace_id uuid,
  workspace_name text,
  email text,
  ymd text,
  today_count integer,
  overdue_count integer,
  top_tasks jsonb
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH params AS (
    SELECT (p_now AT TIME ZONE 'Europe/Lisbon')::date AS today
  ),
  mine AS (
    SELECT coalesce(t.assigned_to, t.created_by) AS user_id, t.workspace_id, t.title, t.due_at, t.priority,
           (t.due_at AT TIME ZONE 'Europe/Lisbon')::date AS due_day,
           public.task_due_has_time(t.due_at) AS timed
      FROM public.tasks t
     WHERE t.status = 'pending'
       AND t.due_at IS NOT NULL
       AND t.due_at < p_now + interval '2 days'
       AND coalesce(t.assigned_to, t.created_by) IS NOT NULL
  ),
  classified AS (
    SELECT m.*,
           CASE
             WHEN m.timed AND m.due_at < p_now THEN 'overdue'
             WHEN NOT m.timed AND m.due_day < (SELECT today FROM params) THEN 'overdue'
             WHEN m.due_day = (SELECT today FROM params) THEN 'today'
             ELSE NULL
           END AS bucket
      FROM mine m
  )
  SELECT c.user_id,
         c.workspace_id,
         w.name::text,
         u.email::text,
         to_char((SELECT today FROM params), 'YYYY-MM-DD'),
         count(*) FILTER (WHERE c.bucket = 'today')::integer,
         count(*) FILTER (WHERE c.bucket = 'overdue')::integer,
         (SELECT jsonb_agg(jsonb_build_object('title', s.title, 'overdue', s.overdue, 'time', s.time) ORDER BY s.rn)
            FROM (
              SELECT c2.title,
                     c2.bucket = 'overdue' AS overdue,
                     CASE WHEN c2.timed THEN to_char(c2.due_at AT TIME ZONE 'Europe/Lisbon', 'HH24:MI') END AS time,
                     row_number() OVER (
                       ORDER BY c2.due_day,
                                CASE coalesce(c2.priority, 'medium') WHEN 'high' THEN 0 WHEN 'urgent' THEN 0 WHEN 'low' THEN 2 ELSE 1 END,
                                c2.timed, c2.due_at) AS rn
                FROM classified c2
               WHERE c2.user_id = c.user_id AND c2.workspace_id = c.workspace_id AND c2.bucket IS NOT NULL
            ) s
           WHERE s.rn <= 8)
    FROM classified c
    JOIN auth.users u ON u.id = c.user_id
    JOIN public.workspaces w ON w.id = c.workspace_id
   WHERE c.bucket IS NOT NULL
     AND u.email IS NOT NULL
     AND NOT EXISTS (
           SELECT 1 FROM public.user_notification_preferences p
            WHERE p.user_id = c.user_id AND p.workspace_id = c.workspace_id AND p.channel_email = false)
     AND NOT EXISTS (
           SELECT 1 FROM public.task_reminder_log l
            WHERE l.user_id = c.user_id AND l.workspace_id = c.workspace_id AND l.kind = 'digest'
              AND l.ref = to_char((SELECT today FROM params), 'YYYY-MM-DD'))
   GROUP BY c.user_id, c.workspace_id, w.name, u.email;
$$;

REVOKE ALL ON FUNCTION public.task_reminders_due_soon() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.task_reminder_digest_rows(timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.task_reminder_digest_rows(timestamptz) TO service_role;

-- Segredo do agendador para a função do resumo diário.
INSERT INTO public._cron_config (key, value)
VALUES ('task_reminders_digest_cron_secret', gen_random_uuid()::text)
ON CONFLICT (key) DO NOTHING;

SELECT cron.unschedule('task-reminders-due-soon')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'task-reminders-due-soon');
SELECT cron.schedule('task-reminders-due-soon', '*/5 * * * *', $$ SELECT public.task_reminders_due_soon(); $$);

-- De hora a hora; a função só envia às 08:xx de Lisboa (funciona com hora de verão e de inverno).
SELECT cron.unschedule('task-reminders-digest')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'task-reminders-digest');
SELECT cron.schedule(
  'task-reminders-digest',
  '3 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://eumnfkccyvlyoyjchiwe.supabase.co/functions/v1/task-reminders-digest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (SELECT value FROM public._cron_config WHERE key = 'task_reminders_digest_cron_secret')
    ),
    body := jsonb_build_object('trigger', 'cron', 'at', now())
  );
  $$
);
