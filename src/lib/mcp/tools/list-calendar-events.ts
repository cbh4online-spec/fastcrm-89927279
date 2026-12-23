import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import {
  supabaseForUser,
  unauthenticated,
  errorResult,
  jsonResult,
} from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import { FREE_EVENT_STATUSES } from "../appointments";

export default defineTool({
  name: "list_calendar_events",
  title: "Ver agenda",
  description:
    "Lista os agendamentos e eventos do calendário do workspace num intervalo de datas (título, início, fim, estado e registo associado), para ver horas livres antes de propor ou marcar uma reunião. " +
    "Mostra só o que está guardado no FastCRM; compromissos que existam apenas no Google Calendar podem não aparecer. Apenas leitura.",
  inputSchema: {
    workspace_id: z
      .string()
      .uuid()
      .describe("ID do workspace (ver list_workspaces)."),
    from: z
      .string()
      .trim()
      .max(40)
      .describe("Início do intervalo (ISO 8601 com fuso)."),
    to: z
      .string()
      .trim()
      .max(40)
      .describe(
        "Fim do intervalo (ISO 8601 com fuso), até 31 dias depois do início.",
      ),
    only_mine: z
      .boolean()
      .default(true)
      .describe(
        "true = só os eventos do utilizador e os eventos sem responsável (cópias do Google Calendar).",
      ),
  },
  annotations: {
    readOnlyHint: true,
    idempotentHint: true,
    openWorldHint: false,
  },
  handler: async ({ workspace_id, from, to, only_mine }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWorkspace: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, workspace_id, ctx.getUserId()!)))
        return errorResult("Sem acesso a este workspace.");
      auditWorkspace = workspace_id;
      const start = new Date(from).getTime();
      const end = new Date(to).getTime();
      if (Number.isNaN(start) || Number.isNaN(end) || end <= start)
        return errorResult(
          "Intervalo inválido: indique from e to em ISO 8601, com to depois de from.",
        );
      if (end - start > 31 * 24 * 60 * 60_000)
        return errorResult("O intervalo não pode passar de 31 dias.");
      let q = supabase
        .from("calendar_events")
        .select(
          "id, title, start_time, end_time, status, appointment_type, lead_id, contact_id, assigned_to",
        )
        .eq("workspace_id", workspace_id)
        .lt("start_time", new Date(end).toISOString())
        .gt("end_time", new Date(start).toISOString())
        .not("status", "in", `(${FREE_EVENT_STATUSES.join(",")})`)
        .order("start_time", { ascending: true })
        .limit(200);
      // «Só meus» inclui os eventos sem responsável: cópias do Google Calendar e bloqueios de agenda.
      if (only_mine)
        q = q.or(`assigned_to.eq.${ctx.getUserId()},assigned_to.is.null`);
      const { data, error } = await q;
      if (error) return errorResult("Não foi possível ler a agenda.");
      ok = true;
      return jsonResult({ count: data?.length ?? 0, events: data ?? [] });
    } catch {
      return errorResult("Não foi possível ler a agenda.");
    } finally {
      await auditCall(
        supabase,
        ctx,
        "list_calendar_events",
        auditWorkspace,
        startedAt,
        ok,
      );
    }
  },
});
