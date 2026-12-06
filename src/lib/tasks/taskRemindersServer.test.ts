import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// A regra «tarefa com hora» do servidor tem de ser a mesma de taskDue.ts.
const sql = readFileSync("supabase/migrations/20261206161000_task_reminders_server.sql", "utf8");

describe("avisos de tarefas no servidor", () => {
  it("«com hora» = segundos a zero e não meia-noite de Lisboa", () => {
    expect(sql).toContain("extract(second FROM p_due_at) = 0");
    expect(sql).toContain("(p_due_at AT TIME ZONE 'Europe/Lisbon')::time <> time '00:00'");
  });
  it("respeita as preferências e não repete avisos", () => {
    expect(sql).toContain("p.channel_in_app = false");
    expect(sql).toContain("p.channel_email = false");
    expect(sql).toContain("ON CONFLICT (user_id, workspace_id, kind, ref) DO NOTHING");
  });
  it("o resumo só sai às 08 de Lisboa", () => {
    const fn = readFileSync("supabase/functions/task-reminders-digest/index.ts", "utf8");
    expect(fn).toContain("const DIGEST_HOUR_LISBON = 8;");
    expect(fn).toContain('"task_reminders_digest_cron_secret"');
  });
});
