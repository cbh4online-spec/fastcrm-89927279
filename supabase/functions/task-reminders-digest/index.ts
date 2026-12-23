// Resumo diário de tarefas por email (08:00 de Lisboa), um por pessoa e workspace.
// Chamado de hora a hora pelo pg_cron (x-cron-secret) ou por uma chamada interna (service role).
// As linhas vêm de task_reminder_digest_rows (SQL: regras de prazo iguais a src/lib/tasks/taskDue.ts,
// respeita «Email» nas preferências, não repete no mesmo dia); o envio usa send-transactional-email.
import { createClient } from "npm:@supabase/supabase-js@2";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";

const DIGEST_HOUR_LISBON = 8;
const APP_URL = "https://fastcrm.metodopare.ai";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function lisbonHour(now: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Lisbon", hour: "2-digit", hourCycle: "h23" }).formatToParts(now);
  return Number(parts.find((p) => p.type === "hour")?.value);
}

Deno.serve(async (req) => {
  const cronAuthFailure = authenticateCronRequest(req);
  const viaManagedCron = cronAuthFailure === null;
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  // Guarda de chamada interna, antes de qualquer leitura.
  const authHeader = req.headers.get("Authorization") ?? "";
  const bearer = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : null;
  const cronSecret = req.headers.get("x-cron-secret");
  const viaServiceRole = Boolean(bearer) && bearer === serviceKey;
  let internal = viaManagedCron || viaServiceRole;
  if (!internal && cronSecret) {
    const { data: cfg } = await admin
      .from("_cron_config")
      .select("value")
      .eq("key", "task_reminders_digest_cron_secret")
      .maybeSingle();
    internal = Boolean(cfg?.value) && cfg!.value === cronSecret;
  }
  if (!internal) {
    if (!bearer && !cronSecret) return json({ error: "unauthorized", reason: "missing_authorization" }, 401);
    return json({ error: "forbidden", reason: "not_internal_caller" }, 403);
  }

  let force = false;
  try {
    const body = await req.json();
    force = viaServiceRole && body?.force === true; // testes manuais, só com service role
  } catch {
    /* sem corpo */
  }

  const now = new Date();
  if (!force && lisbonHour(now) !== DIGEST_HOUR_LISBON) {
    return json({ skipped: "not_digest_hour", lisbon_hour: lisbonHour(now) });
  }

  const { data: rows, error } = await admin.rpc("task_reminder_digest_rows", { p_now: now.toISOString() });
  if (error) {
    console.error("[task-reminders-digest] rows failed:", error.message);
    return json({ error: "rows_failed" }, 500);
  }

  let sent = 0;
  let failed = 0;
  for (const row of (rows ?? []) as Array<{
    user_id: string; workspace_id: string; workspace_name: string; email: string; ymd: string;
    today_count: number; overdue_count: number; top_tasks: unknown;
  }>) {
    const { error: sendError } = await admin.functions.invoke("send-transactional-email", {
      body: {
        templateName: "task-digest",
        recipientEmail: row.email,
        idempotencyKey: `task-digest-${row.user_id}-${row.workspace_id}-${row.ymd}`,
        templateData: {
          workspaceName: row.workspace_name,
          todayCount: row.today_count,
          overdueCount: row.overdue_count,
          tasks: Array.isArray(row.top_tasks) ? row.top_tasks : [],
          tasksUrl: `${APP_URL}/dashboard/tasks?vista=agenda&dia=${row.ymd}`,
          settingsUrl: `${APP_URL}/settings/notifications`,
        },
      },
    });
    if (sendError) {
      failed++;
      console.warn("[task-reminders-digest] send failed:", row.user_id, sendError.message);
      continue; // sem registo: fica para o dia seguinte (o envio só corre às 08:xx)
    }
    const { error: logError } = await admin.from("task_reminder_log").insert({
      user_id: row.user_id, workspace_id: row.workspace_id, kind: "digest", ref: row.ymd,
    });
    if (logError) console.warn("[task-reminders-digest] log failed:", logError.message);
    sent++;
  }

  console.log(`[task-reminders-digest] sent=${sent} failed=${failed}`);
  return json({ sent, failed });
});
