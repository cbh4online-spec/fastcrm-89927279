/**
 * FastCRM Omnichannel Command Center — Channel Adapter Types
 *
 * Camada abstracta sobre todos os canais de comunicação.
 * O frontend nunca menciona o fornecedor — apenas o canal lógico.
 *
 * WhatsApp continua a usar `src/integrations/whatsapp/*` por baixo;
 * o `whatsappAdapter` deste módulo serve de bridge para essa camada.
 */

export type CommunicationChannelType =
  | "whatsapp"
  | "email"
  | "instagram_dm"
  | "facebook_messenger"
  | "website_chat"
  | "website_form"
  | "phone"
  | "sms"
  | "telegram"
  | "manual";

export type CommunicationChannelStatus =
  | "active"
  | "inactive"
  | "error"
  | "pending_setup"
  | "coming_soon";

export type CommunicationDirection = "inbound" | "outbound" | "internal" | "system";

export type CommunicationMessageType =
  | "text"
  | "image"
  | "audio"
  | "video"
  | "document"
  | "product"
  | "template"
  | "email"
  | "form_submission"
  | "call_log"
  | "system_event"
  | "internal_note";

export interface ChannelCapabilities {
  can_send_text: boolean;
  can_send_media: boolean;
  can_receive_media: boolean;
  can_send_templates: boolean;
  can_track_read: boolean;
  can_track_delivery: boolean;
  can_receive_audio: boolean;
  can_make_calls: boolean;
  can_record_calls: boolean;
  can_transcribe: boolean;
  can_thread_messages: boolean;
}

export interface OutgoingMessage {
  workspaceId: string;
  channelType: CommunicationChannelType;
  conversationId?: string | null | undefined;
  contactId?: string | null | undefined;
  to: string; // phone, email, page id, etc.
  subject?: string | undefined;
  text?: string | undefined;
  htmlContent?: string | undefined;
  mediaUrl?: string | undefined;
  mediaMimeType?: string | undefined;
  attachments?: Array<{ url: string; mimeType?: string | undefined; fileName?: string | undefined }> | undefined;
  productId?: string | undefined;
  templateId?: string | undefined;
  metadata?: Record<string, unknown> | undefined;
}

export interface SendResult {
  success: boolean;
  externalMessageId?: string | null | undefined;
  error?: string | undefined;
  rawResponse?: unknown;
}

export interface IncomingMessage {
  channelType: CommunicationChannelType;
  externalMessageId: string;
  externalThreadId: string;
  from: string;
  fromName?: string | undefined;
  to?: string | undefined;
  subject?: string | undefined;
  messageType: CommunicationMessageType;
  text?: string | undefined;
  htmlContent?: string | undefined;
  mediaUrl?: string | undefined;
  mediaMimeType?: string | undefined;
  attachments?: Array<{ url: string; mimeType?: string | undefined; fileName?: string | undefined }> | undefined;
  receivedAt: Date;
  raw: unknown;
}

export interface IncomingStatus {
  channelType: CommunicationChannelType;
  externalMessageId: string;
  status: "queued" | "sent" | "delivered" | "read" | "failed" | "received";
  occurredAt: Date;
  raw: unknown;
}

export interface ConnectionTestResult {
  ok: boolean;
  message: string;
  latencyMs?: number | undefined;
}

export interface CommunicationChannelAdapter {
  readonly type: CommunicationChannelType;
  readonly capabilities: ChannelCapabilities;

  sendMessage(payload: OutgoingMessage): Promise<SendResult>;
  parseIncomingPayload(raw: unknown): IncomingMessage | null;
  parseStatusPayload(raw: unknown): IncomingStatus | null;
  testConnection(): Promise<ConnectionTestResult>;
  getCapabilities(): ChannelCapabilities;
}
