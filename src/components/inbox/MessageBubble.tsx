import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { FileText, Paperclip, Download, Info, AlertCircle, RotateCcw, Reply } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { MessageDeliveryStatus, getDeliveryStatus } from "./MessageDeliveryStatus";
import { ResponseInfoSheet } from "./ResponseInfoSheet";
import { cleanEmailPreview } from "@/lib/cleanEmailPreview";
import { WhatsAppProductMessageCard } from "@/components/whatsapp-pro/WhatsAppProductMessageCard";
import { WhatsAppAudioMessageCard } from "@/components/whatsapp-pro/WhatsAppAudioMessageCard";
import { InlineMessageTranslator } from "./InlineMessageTranslator";
import { InboxAttachmentView, isAttachmentPlaceholder, type InboxAttachmentData } from "./InboxAttachmentView";
import { QuotedMessage } from "./QuotedMessage";
import { useSwipeToReply } from "@/hooks/useSwipeToReply";
import { readableZapiMessage } from "../../../supabase/functions/_shared/zapiMessageContent";
interface MessageBubbleProps {
  message: {
    id: string;
    content: string;
    direction: "inbound" | "outbound";
    created_at: string;
    read_at?: string | null | undefined;
    delivered_at?: string | null | undefined;
    sent_at?: string | null | undefined;
    status?: string | undefined;
    channel_metadata?: Record<string, any> | undefined;
    message_type?: string | null | undefined;
    product_id?: string | null | undefined;
    media_url?: string | null | undefined;
    media_mime_type?: string | null | undefined;
    conversation_id?: string | undefined;
    metadata?: Record<string, any> | null | undefined;
    attachments?: InboxAttachmentData[] | null | undefined;
  };
  senderName?: string | undefined;
  senderAvatar?: string | undefined;
  companyName?: string | undefined;
  showTimestamp?: boolean | undefined;
  onRetry?: ((messageContent: string) => void) | undefined;
  onUseSuggestedReply?: ((text: string) => void) | undefined;
  onCreateTaskFromAudio?: ((title: string, description: string, priority: string | null) => void) | undefined;
  /** Responder a esta mensagem (botão, ou deslizar para a direita em ecrãs táteis). */
  onReply?: (() => void) | undefined;
  /** Mensagem que esta mensagem cita. */
  quoted?: { author: string; preview: string } | null | undefined;
}

export function MessageBubble({
  message,
  senderName,
  senderAvatar,
  companyName = "Empresa",
  showTimestamp = true,
  onRetry,
  onUseSuggestedReply,
  onCreateTaskFromAudio,
  onReply,
  quoted,
}: MessageBubbleProps) {
  const swipe = useSwipeToReply(onReply);
  const swipeStyle = swipe.offset ? { transform: `translateX(${swipe.offset}px)` } : undefined;
  const replyButton = onReply ? (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="h-8 w-8 shrink-0 text-muted-foreground opacity-70 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
      onClick={onReply}
      aria-label="Responder"
      title="Responder"
    >
      <Reply className="w-4 h-4" />
    </Button>
  ) : null;
  const quotedBlock = quoted ? <QuotedMessage author={quoted.author} preview={quoted.preview} className="mb-1.5" /> : null;
  const readable = readableZapiMessage(message);
  message = { ...message, content: readable.content, message_type: readable.messageType,
    media_url: readable.mediaUrl, attachments: readable.attachments as InboxAttachmentData[] };
  const isOutbound = message.direction === "outbound";
  const deliveryStatus = getDeliveryStatus(message);
  const isFailed = deliveryStatus === "failed";
  const isAudio = message.message_type === "audio";
  
  // Anexos: coluna `attachments` da mensagem (Messenger/Instagram, …) ou, nos canais antigos, channel_metadata.
  // O áudio do WhatsApp já tem cartão próprio (com transcrição), por isso não se repete aqui.
  const attachments = ((message.attachments && message.attachments.length ? message.attachments : message.channel_metadata?.["attachments"]) as InboxAttachmentData[] | undefined)
    ?.filter((att) => att && (att.url || att.storage_path))
    .filter((att) => !(isAudio && att.type?.includes("audio")));
  const hideText = !!attachments?.length && isAttachmentPlaceholder(message.content);

  const renderAttachment = (att: InboxAttachmentData, idx: number) => <InboxAttachmentView key={idx} attachment={att} />;
  const contentFlags = (readable.details["edited"] || readable.details["view_once"] || readable.details["expiration_seconds"]) ?
    <span className="block mt-1 text-[11px] text-muted-foreground">
      {[readable.details["edited"] ? "Editada" : null, readable.details["view_once"] ? "Visualização única" : null,
        readable.details["expiration_seconds"] ? "Mensagem temporária" : null].filter(Boolean).join(" · ")}
    </span> : null;

  const formattedTime = format(new Date(message.created_at), "HH:mm", { locale: pt });
  const formattedDate = format(new Date(message.created_at), "d MMM, HH:mm", { locale: pt });

  if (["system", "revoked", "event_response"].includes(readable.messageType)) {
    return <div className="my-3 px-3 text-center text-xs text-muted-foreground whitespace-pre-wrap break-words" role="note">
      {message.content}<span className="block mt-1">{formattedTime}</span>
    </div>;
  }

  // Get initials for avatar
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  if (isOutbound) {
    // Outbound message (sent by company) - aligned right
    return (
      <div className="flex justify-end items-center gap-1 mb-3 group" style={swipeStyle} {...swipe.handlers}>
        {replyButton}
        <div className="max-w-[78%] flex flex-col items-end">
          {/* Bubble */}
          <div className={cn(
            "rounded-2xl rounded-tr-sm px-3.5 py-2.5 shadow-xs",
            isFailed
              ? "border border-destructive/50 bg-destructive/5"
              : "bg-primary/10 border border-primary/20 text-foreground"
          )}>
            {quotedBlock}
            {isAudio ? (
              <WhatsAppAudioMessageCard
                messageId={message.id}
                conversationId={message.conversation_id ?? ""}
                mediaUrl={message.media_url ?? message.channel_metadata?.["attachments"]?.find((a: any) => a.type?.includes("audio"))?.url}
                isOutbound
              />
            ) : message.message_type === "product" && message.product_id ? (
              <WhatsAppProductMessageCard
                productId={message.product_id}
                caption={message.content}
                metadata={message.metadata ?? undefined}
              />
            ) : (
              hideText ? null : <p className="text-sm whitespace-pre-wrap leading-relaxed break-words">{cleanEmailPreview(message.content, 5000)}</p>
            )}

            {/* Attachments */}
            {contentFlags}
            {attachments && attachments.length > 0 && (
              <div className={cn("flex flex-wrap gap-2", !hideText && "mt-3 pt-3 border-t border-primary/15")}>
                {attachments.map((att, idx) => renderAttachment(att, idx))}
              </div>
            )}
          </div>

          {/* Failed indicator */}
          {isFailed && (
            <div className="flex items-center justify-end gap-2 mt-1.5">
              <span className="text-[10px] text-destructive flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                Falha ao enviar
              </span>
              {onRetry && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-[10px] text-destructive hover:text-destructive gap-1"
                  onClick={() => onRetry(message.content)}
                >
                  <RotateCcw className="w-3 h-3" />
                  Reenviar
                </Button>
              )}
            </div>
          )}

          {/* Footer: sender + time + delivery (single source) */}
          {showTimestamp && !isFailed && (
            <div className="flex items-center justify-end gap-1.5 mt-1 px-1 opacity-60 group-hover:opacity-100 transition-opacity">
              <span className="text-[11px] text-muted-foreground">{companyName}</span>
              <span className="text-[11px] text-muted-foreground">·</span>
              <span className="text-[11px] text-muted-foreground">{formattedTime}</span>
              <MessageDeliveryStatus status={deliveryStatus} />
              <ResponseInfoSheet messageId={message.id}>
                <button className="text-muted-foreground hover:text-primary transition-colors">
                  <Info className="w-3 h-3" />
                </button>
              </ResponseInfoSheet>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Inbound message (received) - aligned left
  return (
    <div className="flex gap-2.5 mb-3 group" style={swipeStyle} {...swipe.handlers}>
      <Avatar className="h-8 w-8 shrink-0 mt-0.5">
        <AvatarImage src={senderAvatar} />
        <AvatarFallback className="text-xs bg-primary/10 text-primary">
          {senderName ? getInitials(senderName) : "?"}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0 max-w-[82%]">
        {/* Bubble */}
        <div className="flex items-center gap-1">
        <div className="bg-muted/70 border border-border/50 rounded-2xl rounded-tl-sm px-3.5 py-2.5 shadow-xs inline-block max-w-full min-w-0">
          {quotedBlock}
          {isAudio ? (
            <WhatsAppAudioMessageCard
              messageId={message.id}
              conversationId={message.conversation_id ?? ""}
              mediaUrl={message.media_url ?? message.channel_metadata?.["attachments"]?.find((a: any) => a.type?.includes("audio"))?.url}
              onUseSuggestedReply={onUseSuggestedReply}
              onCreateTask={onCreateTaskFromAudio}
            />
          ) : message.message_type === "product" && message.product_id ? (
            <WhatsAppProductMessageCard
              productId={message.product_id}
              caption={message.content}
              metadata={message.metadata ?? undefined}
            />
          ) : (
            hideText ? null : (
              <>
                <p className="text-sm whitespace-pre-wrap leading-relaxed break-words text-foreground">{cleanEmailPreview(message.content, 5000)}</p>
                <InlineMessageTranslator text={message.content} />
              </>
            )
          )}

          {/* Attachments */}
          {contentFlags}
          {attachments && attachments.length > 0 && (
            <div className={cn("flex flex-wrap gap-2", !hideText && "mt-3 pt-3 border-t border-border/50")}>
              {attachments.map((att, idx) => renderAttachment(att, idx))}
            </div>
          )}
        </div>
        {replyButton}
        </div>

        {/* Footer: sender + time (single source) */}
        {showTimestamp && (
          <div className="flex items-center gap-1.5 mt-1 px-1 opacity-60 group-hover:opacity-100 transition-opacity">
            <span className="text-[11px] font-medium text-muted-foreground">{senderName || "Desconhecido"}</span>
            <span className="text-[11px] text-muted-foreground">·</span>
            <span className="text-[11px] text-muted-foreground">{formattedTime}</span>
          </div>
        )}
      </div>
    </div>
  );
}
