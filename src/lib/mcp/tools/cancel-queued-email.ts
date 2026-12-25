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
  name: "cancel_queued_email",
  title: "Cancelar email por validar",
  description:
    "Cancela um email da lista «Emails para validar» que ainda não foi enviado. Um email já enviado ou a ser enviado não pode ser cancelado. Nada é apagado: o registo fica como cancelado.",
  inputSchema: {
    workspace_id: z
      .string()
      .uuid()
      .describe("ID do workspace (ver list_workspaces)."),
    queued_email_id: z
      .string()
      .uuid()
      .describe("ID do email (ver list_queued_emails)."),
  },
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  handler: async ({ workspace_id, queued_email_id }, ctx) => {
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
      const table = () => (supabase as any).from(EMAIL_REVIEW_TABLE);
      const { data, error } = await table()
        .update({
          status: "cancelled",
          last_error: "Cancelado pelo utilizador através do conector.",
        })
        .eq("id", queued_email_id)
        .eq("workspace_id", workspace_id)
        .in("status", ["pending", "failed"])
        .select("id");
      if (error) return errorResult("Não foi possível cancelar o email.");
      if (!data?.length) {
        const current = await table()
          .select("status")
          .eq("id", queued_email_id)
          .eq("workspace_id", workspace_id)
          .maybeSingle();
        if (current.data?.status === "cancelled") {
          ok = true;
          return jsonResult({ cancelled: true, already_cancelled: true });
        }
        return errorResult(
          "Este email já não pode ser cancelado: já foi enviado, está a ser enviado ou não existe neste workspace.",
        );
      }
      ok = true;
      return jsonResult({ cancelled: true, already_cancelled: false });
    } catch {
      return errorResult("Não foi possível cancelar o email.");
    } finally {
      await auditCall(
        supabase,
        ctx,
        "cancel_queued_email",
        auditWorkspace,
        startedAt,
        ok,
      );
    }
  },
});
