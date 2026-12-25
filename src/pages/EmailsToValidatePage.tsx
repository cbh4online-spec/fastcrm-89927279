import { useState } from "react";
import { Link } from "@/lib/router-compat";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { Loader2, MailCheck, Save, Send, X } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import {
  useEmailConnections,
  type EmailConnection,
} from "@/hooks/useEmailConnection";
import { useEmailSignature } from "@/hooks/useEmailSignature";
import { useToggleTaskStatus } from "@/hooks/useTasks";
import {
  EMAILS_TO_VALIDATE_KEY,
  useEmailsToValidate,
  type EmailToValidate,
} from "@/hooks/useEmailsToValidate";
import {
  EMAIL_BODY_MAX,
  EMAIL_REVIEW_STATUS_LABEL,
  EMAIL_REVIEW_TABLE,
  EMAIL_SUBJECT_MAX,
  plainTextToHtml,
  validateEmailDraft,
} from "@/lib/email/reviewQueue";

// A tabela ainda não está nos tipos gerados.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const queue = () => (supabase as any).from(EMAIL_REVIEW_TABLE);

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : "Erro desconhecido";
}

function EmailRow({
  item,
  connection,
  signatureHtml,
}: {
  item: EmailToValidate;
  connection: EmailConnection | null;
  signatureHtml: string | null;
}) {
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const queryClient = useQueryClient();
  const toggleTask = useToggleTaskStatus();
  const [subject, setSubject] = useState(item.subject);
  const [body, setBody] = useState(item.body);
  const [busy, setBusy] = useState<null | "send" | "save" | "cancel">(null);
  const workspaceId = currentWorkspace?.id ?? null;
  const dirty = subject !== item.subject || body !== item.body;
  const invalid = validateEmailDraft({ subject, body });
  const locked = item.status === "sending";

  const refresh = () =>
    [
      EMAILS_TO_VALIDATE_KEY,
      "conversations",
      "messages",
      "entity-activities",
      "entity-timeline",
      "productivity-hub",
    ].forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));

  const save = async () => {
    if (!workspaceId || invalid || busy) return;
    setBusy("save");
    try {
      const { data, error } = await queue()
        .update({ subject: subject.trim(), body: body.trim() })
        .eq("id", item.id)
        .eq("workspace_id", workspaceId)
        .in("status", ["pending", "failed"])
        .select("id");
      if (error) throw error;
      if (!data?.length)
        throw new Error("Este email já foi tratado por outra pessoa.");
      toast.success("Alterações guardadas");
      refresh();
    } catch (e) {
      toast.error("Não foi possível guardar", { description: errorText(e) });
    } finally {
      setBusy(null);
    }
  };

  const cancel = async () => {
    if (!workspaceId || busy) return;
    setBusy("cancel");
    try {
      const { error } = await queue()
        .update({
          status: "cancelled",
          last_error: "Cancelado na página Emails para validar.",
        })
        .eq("id", item.id)
        .eq("workspace_id", workspaceId)
        .in("status", ["pending", "failed"]);
      if (error) throw error;
      toast.success(`Email para ${item.name} cancelado`);
      refresh();
    } catch (e) {
      toast.error("Não foi possível cancelar", { description: errorText(e) });
    } finally {
      setBusy(null);
    }
  };

  // O envio é o clique da pessoa nesta linha, pelo mesmo caminho de um email escrito à mão (email-send).
  const approve = async () => {
    if (!workspaceId || !connection || invalid || busy) return;
    setBusy("send");
    const finalSubject = subject.trim();
    const finalBody = body.trim();
    try {
      // Reserva a linha antes de enviar: dois cliques (ou duas pessoas) nunca enviam o mesmo email duas vezes.
      const claim = await queue()
        .update({
          status: "sending",
          subject: finalSubject,
          body: finalBody,
          sent_by: user?.id ?? null,
          last_error: null,
        })
        .eq("id", item.id)
        .eq("workspace_id", workspaceId)
        .in("status", ["pending", "failed"])
        .select("id");
      if (claim.error) throw claim.error;
      if (!claim.data?.length) {
        toast.warning("Este email já foi tratado. Nada foi enviado.");
        refresh();
        return;
      }

      let conversationId: string | null = null;
      try {
        const { data: conversation, error: convError } = await supabase
          .from("conversations")
          .insert({
            workspace_id: workspaceId,
            channel: "email",
            status: "open",
            last_message_at: new Date().toISOString(),
            channel_metadata: {
              recipient_email: item.toEmail,
              subject: finalSubject,
            },
            ...(item.entityType === "lead"
              ? { lead_id: item.entityId }
              : { contact_id: item.entityId }),
          })
          .select("id")
          .single();
        if (convError) throw convError;
        conversationId = conversation.id;

        const { error } = await supabase.functions.invoke("email-send", {
          body: {
            connectionId: connection.id,
            workspaceId,
            conversationId,
            to: item.toEmail,
            subject: finalSubject,
            body: signatureHtml
              ? `${plainTextToHtml(finalBody)}<br/><br/>--<br/>${signatureHtml}`
              : finalBody,
            isHtml: !!signatureHtml,
          },
        });
        if (error) throw error;
      } catch (sendError) {
        // Não repete sozinho: uma falha depois de o pedido sair podia enviar o email duas vezes.
        await queue()
          .update({
            status: "failed",
            last_error: errorText(sendError).slice(0, 500),
            conversation_id: conversationId,
          })
          .eq("id", item.id)
          .eq("status", "sending");
        throw sendError;
      }

      await queue()
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
          conversation_id: conversationId,
        })
        .eq("id", item.id)
        .eq("status", "sending");

      if (item.taskId) {
        const { data: task } = await supabase
          .from("tasks")
          .select("id, status")
          .eq("id", item.taskId)
          .maybeSingle();
        if (task?.status === "pending") {
          try {
            await toggleTask.mutateAsync({
              id: item.taskId,
              currentStatus: "pending",
            });
          } catch {
            toast.warning(
              "O email foi enviado, mas a tarefa não ficou concluída. Conclua-a na página de tarefas.",
            );
          }
        }
      }
      toast.success(`Email enviado a ${item.name}`);
    } catch (e) {
      toast.error(`O email para ${item.name} não foi enviado`, {
        description: errorText(e),
      });
    } finally {
      setBusy(null);
      refresh();
    }
  };

  const profile =
    item.entityType === "lead"
      ? `/dashboard/leads/${item.entityId}`
      : `/dashboard/contacts/${item.entityId}`;

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold break-words">{item.name}</span>
          <Badge
            variant={item.status === "failed" ? "destructive" : "secondary"}
            className="text-[11px]"
          >
            {EMAIL_REVIEW_STATUS_LABEL[item.status]}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {format(new Date(item.createdAt), "dd/MM/yyyy HH:mm")}
          </span>
          <Link to={profile} className="ml-auto text-xs underline">
            Abrir ficha
          </Link>
        </div>
        <p className="text-sm text-muted-foreground break-all">
          Para: {item.toEmail}
        </p>
        {item.status === "failed" && item.lastError && (
          <p className="rounded bg-destructive/10 p-2 text-xs text-destructive">
            O envio anterior falhou: {item.lastError}. Confirme na caixa de
            entrada se o email chegou a sair antes de tentar de novo.
          </p>
        )}
        <Input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          maxLength={EMAIL_SUBJECT_MAX}
          disabled={locked}
          aria-label={`Assunto do email para ${item.name}`}
        />
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={12}
          maxLength={EMAIL_BODY_MAX}
          disabled={locked}
          aria-label={`Texto do email para ${item.name}`}
        />
        <div className="flex flex-wrap items-center gap-2">
          {invalid && (
            <span className="text-xs text-destructive">{invalid}</span>
          )}
          {locked && (
            <span className="text-xs text-muted-foreground">
              Envio em curso. Se ficar assim, confirme na caixa de entrada se o
              email saiu.
            </span>
          )}
          {signatureHtml && !locked && (
            <span className="text-xs text-muted-foreground">
              A assinatura do workspace é acrescentada no envio.
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto gap-1.5"
            onClick={cancel}
            disabled={!!busy || locked}
          >
            {busy === "cancel" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <X className="h-4 w-4" />
            )}
            Cancelar email
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={save}
            disabled={!!busy || locked || !dirty || !!invalid}
          >
            {busy === "save" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Guardar alterações
          </Button>
          <Button
            size="sm"
            className="gap-1.5"
            onClick={approve}
            disabled={!!busy || locked || !!invalid || !connection}
          >
            {busy === "send" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {item.status === "failed" ? "Tentar de novo" : "Aprovar e enviar"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function EmailsToValidatePage() {
  const { data: list, isLoading, isError } = useEmailsToValidate();
  const { data: connections, isLoading: loadingConnections } =
    useEmailConnections();
  const { signatureHtml } = useEmailSignature();
  const connection = connections?.find((c) => c.is_active) ?? null;

  return (
    <DashboardLayout>
      <div className="container mx-auto max-w-[1000px] space-y-6 p-4 md:p-6">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <MailCheck className="h-6 w-6 text-primary" />
            Emails para validar
          </h1>
          <p className="text-sm text-muted-foreground">
            Emails preparados para leads e contactos, à espera da sua revisão.
            Nada é enviado sem carregar em «Aprovar e enviar».
          </p>
          {connection ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Os emails saem de {connection.email_address}.
            </p>
          ) : !loadingConnections ? (
            <p className="mt-2 rounded bg-amber-500/10 p-2 text-xs text-amber-700 dark:text-amber-400">
              Não há uma caixa de correio ativa neste workspace. Ligue uma em
              Definições → Canais para poder enviar.
            </p>
          ) : null}
        </div>
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : isError ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            Não foi possível carregar os emails. Recarregue a página.
          </p>
        ) : !list?.length ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            Não há emails por validar.
          </p>
        ) : (
          <div className="space-y-3">
            {list.map((item) => (
              <EmailRow
                key={`${item.id}:${item.status}`}
                item={item}
                connection={connection}
                signatureHtml={signatureHtml}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
