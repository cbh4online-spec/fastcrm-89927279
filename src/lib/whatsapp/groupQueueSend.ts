import { throwIfSendRefused } from "@/lib/whatsapp/sendControlRefusal";
import { supabase } from "@/integrations/supabase/client";

/** O que o envio de uma linha de grupo precisa da fila (`whatsapp_scheduled_messages`). */
export interface QueuedGroupRow {
  id: string;
  body: string;
  conversation_id: string | null;
  group_id?: string | null | undefined;
  reply_to_message_id?: string | null | undefined;
}

/** Corpo do pedido a `whatsapp-pro-send` para uma linha de grupo (texto, com citação opcional). */
export function groupQueueSendBody(row: QueuedGroupRow, workspaceId: string) {
  const reply = row.reply_to_message_id?.trim();
  return {
    workspaceId,
    groupId: row.group_id ?? "",
    ...(row.conversation_id ? { conversationId: row.conversation_id } : {}),
    messageType: "text",
    text: row.body,
    ...(reply ? { replyToMessageId: reply } : {}),
    metadata: { source: "scheduled_send", queue_id: row.id },
  };
}

/** Motivo da falha: a mensagem da função e, quando existe, o motivo devolvido pela Z-API. */
export function groupQueueFailureReason(data: { error?: unknown; details?: unknown } | null | undefined): string {
  const error = typeof data?.error === "string" && data.error ? data.error : "Falha ao enviar para o grupo";
  const details = typeof data?.details === "string" && data.details ? data.details : "";
  return details && !error.includes(details) ? `${error}: ${details}` : error;
}

/**
 * Envia uma linha da fila para um grupo WhatsApp pela sessão do utilizador. Os dados da Z-API
 * ficam só no servidor; a função grava a mensagem de saída na conversa do grupo.
 */
export async function sendQueuedGroupMessage(row: QueuedGroupRow, workspaceId: string): Promise<{ providerMessageId: string | null }> {
  const { data, error } = await supabase.functions.invoke("whatsapp-pro-send", { body: groupQueueSendBody(row, workspaceId) });
  if (error) {
    let detail: { error?: unknown; details?: unknown } | null = null;
    try {
      detail = (await (error as { context?: Response | undefined }).context?.clone().json()) ?? null;
    } catch {
      /* corpo sem JSON */
    }
    throw new Error(detail?.error ? groupQueueFailureReason(detail) : "Falha ao enviar para o grupo");
  }
  throwIfSendRefused(data);
  if (data?.error || !data?.success) throw new Error(groupQueueFailureReason(data));
  return { providerMessageId: typeof data.providerMessageId === "string" ? data.providerMessageId : null };
}
