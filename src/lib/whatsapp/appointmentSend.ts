import { throwIfSendRefused } from "@/lib/whatsapp/sendControlRefusal";
import { supabase } from "@/integrations/supabase/client";
import { sendWhatsAppMessageNow } from "@/hooks/useWhatsAppMessage";
import { normalizeWhatsAppNumber } from "@/hooks/useWhatsAppCall";
import { isWhatsAppStopped } from "@/lib/whatsapp/stopCheck";

/** O contacto pediu para não ser contactado por WhatsApp: a mensagem não sai. */
export class WhatsAppStoppedError extends Error {
  constructor() {
    super("O contacto pediu para não ser contactado por WhatsApp.");
    this.name = "WhatsAppStoppedError";
  }
}

export interface AppointmentWhatsAppInput {
  workspaceId: string;
  userId: string | null;
  phone: string;
  message: string;
  contactId?: string | null | undefined;
  leadId?: string | null | undefined;
  contactName?: string | null | undefined;
  conversationId?: string | null | undefined;
  /** `appointment_confirmation` ou `appointment_reminder`. */
  source: string;
}

/**
 * Envia a confirmação ou um lembrete de um agendamento pela sessão do utilizador, pelo mesmo
 * caminho de um envio feito à mão (`sendWhatsAppMessageNow`), depois de confirmar a oposição do
 * contacto. Conversas sem ficha (nem contacto nem lead) seguem diretamente pela conversa.
 */
export async function sendAppointmentWhatsApp(input: AppointmentWhatsAppInput): Promise<{ providerMessageId: string | null }> {
  if (await isWhatsAppStopped(input.workspaceId, input.phone)) throw new WhatsAppStoppedError();

  const entity = input.contactId
    ? ({ entityType: "contact", entityId: input.contactId } as const)
    : input.leadId
      ? ({ entityType: "lead", entityId: input.leadId } as const)
      : null;

  if (entity) {
    const result = await sendWhatsAppMessageNow(
      {
        channel: "pro",
        message: input.message,
        phone: input.phone,
        entityType: entity.entityType,
        entityId: entity.entityId,
        entityName: input.contactName ?? null,
        conversationId: input.conversationId ?? null,
      },
      { workspaceId: input.workspaceId, userId: input.userId, source: input.source },
    );
    return { providerMessageId: result.providerMessageId };
  }

  const normalized = normalizeWhatsAppNumber(input.phone);
  if (!normalized) throw new Error("Número de telefone inválido");
  const text = input.message.trim();
  if (!text) throw new Error("Mensagem vazia");
  const { data, error } = await supabase.functions.invoke("whatsapp-pro-send", {
    body: {
      workspaceId: input.workspaceId,
      phone: `+${normalized}`,
      messageType: "text",
      text,
      conversationId: input.conversationId ?? null,
      metadata: { source: input.source },
    },
  });
  if (error) throw new Error(error.message || "Falha ao enviar pelo canal FastCRM");
  throwIfSendRefused(data);
  if (data?.error) throw new Error(String(data.error));
  return { providerMessageId: (data?.providerMessageId as string | undefined) ?? null };
}
