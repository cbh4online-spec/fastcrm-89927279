import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import {
  supabaseForUser,
  unauthenticated,
  errorResult,
  jsonResult,
} from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import { EMAIL_REVIEW_TABLE } from "../../email/reviewQueue";

export default defineTool({
  name: "list_queued_emails",
  title: "Listar emails para validar",
  description:
    "Lista os emails da lista «Emails para validar» do workspace (por validar, enviados, falhados ou cancelados), dos mais recentes para os mais antigos, sem o texto do email. Só leitura.",
  inputSchema: {
    workspace_id: z
      .string()
      .uuid()
      .describe("ID do workspace (ver list_workspaces)."),
    status: z
      .enum(["pending", "sending", "sent", "failed", "cancelled"])
      .optional()
      .describe("Estado. Predefinição: pending (por validar)."),
    limit: z
      .number()
      .int()
      .min(1)
      .max(100)
      .default(30)
      .describe("Número máximo de resultados."),
  },
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  handler: async ({ workspace_id, status, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    let ok = false;
    let auditWorkspace: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, workspace_id, ctx.getUserId()!)))
        return errorResult("Sem acesso a este workspace.");
      auditWorkspace = workspace_id;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any)
        .from(EMAIL_REVIEW_TABLE)
        .select(
          "id, lead_id, contact_id, task_id, subject, status, sent_at, last_error, created_at",
        )
        .eq("workspace_id", workspace_id)
        .eq("status", status ?? "pending")
        .order("created_at", { ascending: false })
        .limit(limit ?? 30);
      if (error)
        return errorResult(
          "Não foi possível ler a lista de emails para validar.",
        );
      ok = true;
      return jsonResult({ count: data?.length ?? 0, emails: data ?? [] });
    } catch {
      return errorResult(
        "Não foi possível ler a lista de emails para validar.",
      );
    } finally {
      await auditCall(
        supabase,
        ctx,
        "list_queued_emails",
        auditWorkspace,
        startedAt,
        ok,
      );
    }
  },
});
