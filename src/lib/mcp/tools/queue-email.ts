import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import {
  supabaseForUser,
  unauthenticated,
  errorResult,
  jsonResult,
} from "../supabaseClient";
import { isWorkspaceMember, auditCall } from "../safeRead";
import {
  EMAIL_BODY_MAX,
  EMAIL_REVIEW_SOURCE_MCP,
  EMAIL_REVIEW_TABLE,
  EMAIL_SUBJECT_MAX,
  normalizeEmail,
  validateEmailDraft,
} from "../../email/reviewQueue";

export default defineTool({
  name: "queue_email",
  title: "Pôr email na lista «Emails para validar»",
  description:
    "Guarda um email (assunto e texto simples) para uma lead ou contacto existente na lista «Emails para validar» do FastCRM. " +
    "O conector nunca envia emails: o utilizador abre a lista, revê, pode editar e carrega em «Aprovar e enviar», e o email sai pela caixa de correio ligada ao workspace. " +
    "O destinatário é sempre o email que está na ficha. Texto final, sem campos por preencher. " +
    "Com task_id, essa tarefa é concluída quando o utilizador enviar o email. Repetir o mesmo assunto para o mesmo destinatário não cria um segundo rascunho.",
  inputSchema: {
    workspace_id: z
      .string()
      .uuid()
      .describe("ID do workspace (ver list_workspaces)."),
    lead_id: z
      .string()
      .uuid()
      .optional()
      .describe("ID da lead (ver list_leads)."),
    contact_id: z
      .string()
      .uuid()
      .optional()
      .describe("ID do contacto (alternativa a lead_id)."),
    subject: z
      .string()
      .trim()
      .min(1)
      .max(EMAIL_SUBJECT_MAX)
      .describe("Assunto do email."),
    body: z
      .string()
      .trim()
      .min(1)
      .max(EMAIL_BODY_MAX)
      .describe(
        "Texto final do email, em texto simples, com parágrafos separados por linha em branco.",
      ),
    task_id: z
      .string()
      .uuid()
      .optional()
      .describe(
        "Tarefa pendente deste registo a concluir quando o email for enviado.",
      ),
  },
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const startedAt = Date.now();
    const supabase = supabaseForUser(ctx);
    const userId = ctx.getUserId()!;
    let ok = false;
    let auditWorkspace: string | null = null;
    try {
      if (!(await isWorkspaceMember(supabase, input.workspace_id, userId)))
        return errorResult("Sem acesso a este workspace.");
      auditWorkspace = input.workspace_id;
      if (!!input.lead_id === !!input.contact_id)
        return errorResult("Indique lead_id ou contact_id (só um dos dois).");

      const invalid = validateEmailDraft({
        subject: input.subject,
        body: input.body,
      });
      if (invalid) return errorResult(invalid);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sb = supabase as any;
      const targetTable = input.lead_id ? "leads" : "contacts";
      const targetId = (input.lead_id ?? input.contact_id)!;
      const target = await sb
        .from(targetTable)
        .select("id, name, email")
        .eq("id", targetId)
        .eq("workspace_id", input.workspace_id)
        .maybeSingle();
      if (target.error) return errorResult("Não foi possível ler a ficha.");
      if (!target.data)
        return errorResult("Ficha não encontrada neste workspace.");
      const toEmail = normalizeEmail(target.data.email);
      if (!toEmail)
        return errorResult(
          "Esta ficha não tem um email válido. Acrescente o email na ficha antes de preparar o email.",
        );

      // Quem pediu para não receber emails não entra na lista. Sem acesso à tabela, a verificação é omitida
      // (o envio continua a ser uma decisão da pessoa que valida).
      const suppressed = await sb
        .from("suppressed_emails")
        .select("id")
        .eq("email", toEmail)
        .limit(1);
      if (!suppressed.error && (suppressed.data?.length ?? 0) > 0) {
        return errorResult(
          "Este endereço pediu para não receber emails. Nada foi guardado.",
        );
      }

      if (input.task_id) {
        const task = await sb
          .from("tasks")
          .select("id, status, related_id")
          .eq("id", input.task_id)
          .eq("workspace_id", input.workspace_id)
          .maybeSingle();
        if (task.error || !task.data)
          return errorResult("Tarefa não encontrada neste workspace.");
        if (task.data.status !== "pending")
          return errorResult("A tarefa indicada já não está pendente.");
        if (task.data.related_id !== targetId)
          return errorResult("A tarefa indicada não pertence a esta ficha.");
      }

      const subject = input.subject.trim();
      const inserted = await sb
        .from(EMAIL_REVIEW_TABLE)
        .insert({
          workspace_id: input.workspace_id,
          lead_id: input.lead_id ?? null,
          contact_id: input.contact_id ?? null,
          task_id: input.task_id ?? null,
          to_email: toEmail,
          subject,
          body: input.body.trim(),
          status: "pending",
          source: EMAIL_REVIEW_SOURCE_MCP,
          created_by: userId,
        })
        .select("id, status, created_at")
        .single();

      if (inserted.error) {
        // Índice único: já existe um rascunho por validar com este assunto para este destinatário.
        if (inserted.error.code === "23505") {
          const existing = await sb
            .from(EMAIL_REVIEW_TABLE)
            .select("id, status, created_at")
            .eq("workspace_id", input.workspace_id)
            .eq("to_email", toEmail)
            .eq("subject", subject)
            .in("status", ["pending", "sending"])
            .limit(1)
            .maybeSingle();
          if (existing.data) {
            ok = true;
            return jsonResult({
              queued: false,
              already_queued: true,
              email: { ...existing.data, to_name: target.data.name, subject },
              sent: false,
            });
          }
        }
        return errorResult("Não foi possível guardar o email para validar.");
      }
      ok = true;
      return jsonResult({
        queued: true,
        already_queued: false,
        sent: false,
        email: { ...inserted.data, to_name: target.data.name, subject },
        next_step:
          "O utilizador revê e envia em FastCRM → Caixa de Entrada → Emails para validar (/dashboard/inbox/emails-validar).",
      });
    } catch {
      return errorResult("Não foi possível guardar o email para validar.");
    } finally {
      await auditCall(
        supabase,
        ctx,
        "queue_email",
        auditWorkspace,
        startedAt,
        ok,
      );
    }
  },
});
