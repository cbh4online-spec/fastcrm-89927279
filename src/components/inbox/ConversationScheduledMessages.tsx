import { useState } from "react";
import { AlertCircle, Clock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useCancelScheduledMessage,
  useConversationScheduledMessages,
  useDeleteScheduledMessage,
  type ScheduledWhatsAppMessage,
} from "@/hooks/useWhatsAppScheduled";
import { describeScheduleSlot } from "@/lib/whatsapp/scheduledSend";
import { EditScheduledMessageDialog } from "./EditScheduledMessageDialog";
import { QuotedMessage } from "./QuotedMessage";

interface Props {
  conversationId: string | null;
  groupId?: string | null | undefined;
  /** Autor e excerto da mensagem citada, pelo identificador do WhatsApp. */
  resolveQuote?: ((externalId: string) => { author: string; preview: string } | null) | undefined;
}

const FAILED_VISIBLE_MS = 24 * 60 * 60_000;

/** Mensagens agendadas desta conversa, no fim da conversa: «Agendada para <dia> às <hora>», com Editar e Cancelar. */
export function ConversationScheduledMessages({ conversationId, groupId, resolveQuote }: Props) {
  const { data, isLoading, error, refetch, isFetching } = useConversationScheduledMessages(conversationId, groupId);
  const cancel = useCancelScheduledMessage();
  const remove = useDeleteScheduledMessage();
  const [editing, setEditing] = useState<ScheduledWhatsAppMessage | null>(null);

  if (!conversationId) return null;
  if (isLoading) {
    return (
      <p className="flex items-center justify-end gap-2 text-xs text-muted-foreground" role="status">
        <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" /> A carregar mensagens agendadas…
      </p>
    );
  }
  if (error) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-end gap-2 text-xs text-destructive">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Não foi possível carregar as mensagens agendadas: {(error as Error).message || "erro desconhecido"}</span>
        <Button variant="outline" size="sm" className="h-7" disabled={isFetching} onClick={() => refetch()}>Tentar de novo</Button>
      </div>
    );
  }

  const rows = (data ?? []).filter(
    (m) => m.status === "pending" || Date.now() - new Date(m.updated_at).getTime() < FAILED_VISIBLE_MS,
  );
  if (rows.length === 0) return null;

  return (
    <div className="space-y-2" aria-label="Mensagens agendadas">
      {rows.map((m) => {
        const sending = m.status === "pending" && typeof m.metadata?.["browser_state"] === "string";
        const failed = m.status === "failed";
        const reply = m.reply_to_message_id?.trim();
        const quote = reply ? resolveQuote?.(reply) ?? { author: "Em resposta a", preview: "Mensagem citada" } : null;
        return (
          <div key={m.id} className="flex justify-end">
            <div className="max-w-[86%] md:max-w-[78%] rounded-2xl rounded-tr-sm border border-dashed border-border bg-muted/30 px-3.5 py-2.5 space-y-1.5">
              <p className={`flex items-start gap-1.5 text-xs font-medium ${failed ? "text-destructive" : "text-muted-foreground"}`}>
                {failed ? <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" /> : sending ? <Loader2 className="w-3.5 h-3.5 mt-0.5 shrink-0 animate-spin" aria-hidden="true" /> : <Clock className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />}
                <span className="break-words min-w-0">
                  {failed
                    ? `Não enviada: ${m.last_error || "motivo desconhecido"}`
                    : sending
                      ? "A enviar…"
                      : `Agendada para ${describeScheduleSlot(m.scheduled_at)}`}
                </span>
              </p>
              {quote && <QuotedMessage author={quote.author} preview={quote.preview} />}
              <p className="text-sm whitespace-pre-wrap break-words">{m.body}</p>
              {!sending && (
                <div className="flex justify-end gap-1">
                  {failed ? (
                    <Button variant="ghost" size="sm" className="h-8" disabled={remove.isPending} onClick={() => remove.mutate(m.id)}>Remover</Button>
                  ) : (
                    <>
                      <Button variant="ghost" size="sm" className="h-8" onClick={() => setEditing(m)}>Editar</Button>
                      <Button variant="ghost" size="sm" className="h-8" disabled={cancel.isPending} onClick={() => cancel.mutate(m.id)}>Cancelar</Button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
      <EditScheduledMessageDialog row={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
