import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCancelScheduledMessage, useScheduledWhatsAppMessages } from "@/hooks/useWhatsAppScheduled";
import { describeScheduleSlot } from "@/lib/whatsapp/scheduledSend";

/** Mensagens agendadas (pendentes) desta conversa, com «Cancelar». */
export function ConversationScheduledBanner({ conversationId }: { conversationId: string | null }) {
  const { data } = useScheduledWhatsAppMessages("pending", !!conversationId);
  const cancel = useCancelScheduledMessage();
  const rows = (data ?? []).filter((m) => m.conversation_id === conversationId && !(m.metadata as any)?.browser_state);
  if (!conversationId || rows.length === 0) return null;
  return (
    <div role="status" className="mx-3 mb-2 rounded-md border bg-muted/40 px-3 py-2 space-y-1">
      {rows.map((m) => (
        <div key={m.id} className="flex items-center gap-2 text-sm">
          <Clock className="w-4 h-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="flex-1 min-w-0 truncate">
            Mensagem agendada para {describeScheduleSlot(m.scheduled_at)}: <span className="text-muted-foreground">{m.body}</span>
          </span>
          <Button variant="ghost" size="sm" className="h-7" disabled={cancel.isPending} onClick={() => cancel.mutate(m.id)}>
            Cancelar
          </Button>
        </div>
      ))}
    </div>
  );
}
