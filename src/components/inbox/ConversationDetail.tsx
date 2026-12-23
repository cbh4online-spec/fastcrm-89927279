import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { groupDisplayName, groupMessageSender, isGroupConversation } from "@/lib/inbox/conversationKind";
import { Link } from "@/lib/router-compat";
import { useConversation, useMarkConversationRead, useUpdateConversationStatus, useAssignConversation, useLinkConversationLead } from "@/hooks/useConversations";
import { isToday, isYesterday, format as formatDateFns, isSameDay, differenceInHours, differenceInMinutes } from "date-fns";
import { pt } from "date-fns/locale";
import { MessageBubble } from "./MessageBubble";
import { useMessages, useSendMessage } from "@/hooks/useMessages";
import { useOpportunities } from "@/hooks/useOpportunities";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MoreVertical,
  CheckCircle,
  Archive,
  XCircle,
  Mail,
  Phone,
  MessageSquare,
  Instagram,
  Facebook,
  Globe,
  Calendar,
  Clock,
  UserPlus,
  ArrowLeft,
  MousePointerClick,
  CalendarClock,
  ExternalLink,
} from "lucide-react";
import { WhatsAppInteractiveButtonsDialog } from "./WhatsAppInteractiveButtonsDialog";
import { useCreateLead } from "@/hooks/useLeads";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { WhatsAppWebFallbackError } from "@/lib/whatsapp/sendFallback";
import { openWhatsAppChat } from "@/lib/whatsapp/openWhatsAppChat";
import { VariableContext } from "@/lib/templateVariables";
import { buildInboxTemplateContext } from "@/lib/inbox/templateContext";
import { EmailMessageBubble } from "./EmailMessageBubble";
import { AIMessageComposer, AIMessageComposerRef } from "./AIMessageComposer";
import { useLeadContactPause } from "@/hooks/useLeadContactPause";
import { contactPauseState } from "@/lib/leads/contactPauseDisplay";
import { useContactPauseConfirm } from "@/hooks/useContactPauseConfirm";
import { ConversationScheduledMessages } from "@/components/inbox/ConversationScheduledMessages";
import { useScheduleWhatsAppMessage } from "@/hooks/useWhatsAppScheduled";
import { buildInboxScheduleRow } from "@/lib/whatsapp/inboxSchedule";
import { quotedReferenceId, replyPreviewText, replyTargetFromMessage, type ReplyTarget } from "@/lib/inbox/messageReply";
import { ContactPauseBanner } from "@/components/leads/ContactPauseBanner";
import { AutopilotDraftBanner } from "./AutopilotDraftBanner";
import { ConversationTagBar } from "./ConversationTagBar";
import { InstagramWindowAlert } from "./InstagramWindowAlert";
import { CreateProposalDialog } from "@/components/proposals/CreateProposalDialog";
import { ScheduleAppointmentDialog } from "@/components/whatsapp-pro/ScheduleAppointmentDialog";
import { CreateTicketFromConversationDialog } from "@/components/whatsapp-pro/CreateTicketFromConversationDialog";
import { LifeBuoy } from "lucide-react";
import { AssignConversationButton } from "@/components/team-inbox/AssignConversationButton";
import { ConversationPrivacyPopover } from "./ConversationPrivacyPopover";
import { ConversationRecordLink } from "./ConversationRecordLink";
import { LeadData, OpportunityData } from "@/hooks/useInboxAI";
import { PriorityScoreBadge } from "./PriorityScoreBadge";
import { useAuth } from "@/contexts/AuthContext";
import { useCRMAnalytics } from "@/hooks/useCRMAnalytics";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { EmptyState, LoadingSpinner } from "@/components/design-system";

const channelIcons: Record<string, React.ComponentType<{ className?: string | undefined }>> = {
  whatsapp: Phone,
  email: Mail,
  sms: MessageSquare,
  webchat: Globe,
  instagram: Instagram,
  facebook: Facebook,
  ghl: MessageSquare,
  other: MessageSquare,
};

interface ConversationDetailProps {
  conversationId: string | null;
  onBack?: (() => void) | undefined;
}

export function ConversationDetail({ conversationId, onBack }: ConversationDetailProps) {
  const { user } = useAuth();
  const workspaceCtx = useWorkspace();
  const currentWorkspace = workspaceCtx?.currentWorkspace;
  const { data: conversation, isLoading: convLoading } = useConversation(conversationId || undefined);
  const pauseLeadId = (conversation as any)?.lead?.id ?? conversation?.lead_id ?? null;
  const { data: contactPause } = useLeadContactPause(pauseLeadId);
  const pauseConfirm = useContactPauseConfirm(contactPause);
  const { data: messages, isLoading: messagesLoading } = useMessages(conversationId || undefined);
  const { data: opportunities } = useOpportunities();
  const sendMessage = useSendMessage();
  const scheduleMessage = useScheduleWhatsAppMessage();
  const markRead = useMarkConversationRead();
  const updateStatus = useUpdateConversationStatus();
  const { trackConversationOpened } = useCRMAnalytics();
  const createLead = useCreateLead();
  const linkLead = useLinkConversationLead();

  const [showProposalDialog, setShowProposalDialog] = useState(false);
  const [selectedOpportunityId, setSelectedOpportunityId] = useState<string | null>(null);
  const [igWindowExpired, setIgWindowExpired] = useState(false);
  const [showButtonsDialog, setShowButtonsDialog] = useState(false);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [showTicketDialog, setShowTicketDialog] = useState(false);
  // Resposta a uma mensagem concreta (só em grupos): fica citada por cima da caixa de escrita.
  const [replyTo, setReplyTo] = useState<ReplyTarget | null>(null);
  useEffect(() => setReplyTo(null), [conversationId]);
  const isGroup = isGroupConversation(conversation as any);
  const messageAuthor = useCallback(
    (m: { direction: string; metadata?: unknown }) =>
      m.direction === "outbound" ? "Você" : groupMessageSender(m.metadata) || "Participante",
    [],
  );
  // Mensagens por identificador do WhatsApp, para mostrar o excerto de cada citação.
  const quoteIndex = useMemo(() => {
    const index = new Map<string, { author: string; preview: string }>();
    if (!isGroup) return index;
    for (const m of messages ?? []) {
      const id = (m as { external_message_id?: string | null | undefined }).external_message_id;
      if (id) index.set(id, { author: messageAuthor(m as any), preview: replyPreviewText(m.content) });
    }
    return index;
  }, [messages, isGroup, messageAuthor]);
  const resolveQuote = useCallback((id: string) => quoteIndex.get(id) ?? null, [quoteIndex]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<AIMessageComposerRef>(null);
  const trackedConvId = useRef<string | null>(null);

  // ── Analytics: conversation.opened ──
  useEffect(() => {
    if (!conversation || trackedConvId.current === conversation.id) return;
    trackedConvId.current = conversation.id;

    const priorityScore = (conversation as any).conversation_priority_score || 0;
    trackConversationOpened({
      priority_score: priorityScore,
      sla_risk: priorityScore > 70,
      pipeline_stage: undefined,
      potential_value: 0,
      conversion_probability: 0,
      channel: conversation.channel,
    });
  }, [conversation, trackConversationOpened]);

  // Build lead data for AI
  const leadData: LeadData | undefined = useMemo(() => {
    if (!conversation?.lead) return undefined;
    return {
      id: conversation.lead.id,
      name: conversation.lead.name,
      email: conversation.lead.email || undefined,
      phone: conversation.lead.phone || undefined,
      status: (conversation.lead as any).status || undefined,
      source: (conversation.lead as any).source || undefined,
      tags: (conversation.lead as any).tags || undefined,
    };
  }, [conversation?.lead]);

  // Find opportunity linked to this lead
  const opportunityData: OpportunityData | undefined = useMemo(() => {
    if (!conversation?.lead_id || !opportunities) return undefined;
    const opp = opportunities.find(o => o.lead_id === conversation.lead_id);
    if (!opp) return undefined;
    return {
      id: opp.id,
      title: opp.title,
      value: opp.value,
      stage: opp.stage_id,
      status: opp.status,
    };
  }, [conversation?.lead_id, opportunities]);

  // Contexto dos modelos: contacto, lead e empresa do cliente desta conversa.
  const templateContext: VariableContext = buildInboxTemplateContext(conversation, user, currentWorkspace);

  // Handle sending message
  // Devolve false quando a mensagem não saiu, para a caixa de texto manter o rascunho.
  const handleSendMessage = async (content: string): Promise<boolean> => {
    if (!conversationId) return false;
    // Lead em pausa: pedir confirmação; «Cancelar» mantém o texto no compositor.
    if (!(await pauseConfirm.confirm())) return false;
    try {
      await sendMessage.mutateAsync({ conversationId, content, replyToMessageId: replyTo?.externalId ?? null });
      setReplyTo(null);
      return true;
    } catch (error) {
      if (error instanceof WhatsAppWebFallbackError) {
        // A mensagem não é gravada aqui: a extensão guarda-a quando aparecer no WhatsApp Web.
        toast.warning("Linha WhatsApp do CRM desligada", {
          description: "Envie pelo WhatsApp Web: a mensagem abre já escrita, basta carregar em Enter.",
          duration: 15000,
          action: {
            label: "Enviar no WhatsApp Web",
            onClick: () => {
              if (!openWhatsAppChat(error.phone, error.text)) toast.error("Número de telefone inválido");
            },
          },
        });
        return false;
      }
      const msg = error instanceof Error ? error.message : "Falha ao enviar mensagem";
      toast.error(msg);
      return false;
    }
  };

  // Agendar a saída da mensagem (WhatsApp, só texto): sai pelo mesmo envio da caixa de escrita.
  const handleScheduleMessage = async (content: string, scheduledAtIso: string): Promise<boolean> => {
    if (!conversationId || !conversation) return false;
    const pauseState = contactPauseState(contactPause);
    if (pauseState === "hard") {
      toast.error("Esta lead está marcada como «Não contactar». Não é possível agendar mensagens.");
      return false;
    }
    if (!(await pauseConfirm.confirm())) return false;
    const row = buildInboxScheduleRow({
      conversationId,
      conversation: conversation as any,
      content,
      scheduledAtIso,
      replyToMessageId: replyTo?.externalId ?? null,
      pauseConfirmed: pauseState === "soft",
    });
    if (!row) {
      toast.error("Esta conversa não tem número de destino para agendar.");
      return false;
    }
    try {
      await scheduleMessage.mutateAsync(row);
      setReplyTo(null);
      return true;
    } catch {
      return false;
    }
  };

  // Mark as read when viewing
  useEffect(() => {
    if (conversation && conversation.unread_count > 0) {
      markRead.mutate(conversation.id);
    }
  }, [conversation?.id, conversation?.unread_count]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const startReply = (message: { external_message_id?: string | null | undefined; content?: string | null | undefined; direction: string; metadata?: unknown }) => {
    const target = replyTargetFromMessage(message, messageAuthor(message));
    if (!target) return;
    setReplyTo(target);
    composerRef.current?.focus();
  };

  const handleStatusChange = async (status: "open" | "closed" | "pending" | "archived") => {
    if (!conversationId) return;
    try {
      await updateStatus.mutateAsync({ conversationId, status });
      const labels: Record<string, string> = {
        open: "Conversa reaberta",
        closed: "Conversa fechada",
        pending: "Conversa marcada como pendente",
        archived: "Conversa arquivada",
      };
      toast.success(labels[status]);
    } catch (error) {
      toast.error("Falha ao atualizar estado");
    }
  };

  if (!conversationId) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/20">
        <EmptyState
          type="messages"
          title="Nenhuma conversa selecionada"
          description="Selecione uma conversa da lista para ver as mensagens"
        />
      </div>
    );
  }

  if (convLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <LoadingSpinner size="lg" label="A carregar conversa..." />
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="h-full flex items-center justify-center">
        <p className="text-muted-foreground">Conversa não encontrada</p>
      </div>
    );
  }

  const ChannelIcon = channelIcons[conversation.channel] || MessageSquare;
  const priorityScore = (conversation as any).conversation_priority_score || 0;
  const simplifiedStatus = (conversation as any).conversation_status_simplified;

  return (
    <div className="h-full min-h-0 min-w-0 flex flex-col bg-background">
      {/* Compact Header */}
      <div className="px-2 md:px-4 py-2.5 border-b border-border flex shrink-0 items-center justify-between bg-card">
        <div className="flex items-center gap-2 md:gap-3 min-w-0">
          {onBack && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="h-8 w-8 p-0 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
          )}
          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
            <ChannelIcon className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-foreground text-sm truncate">
                {groupDisplayName(conversation as any) || conversation.lead?.name || (conversation as any).contact?.name || ((conversation as any).channel_metadata as any)?.from_name || ((conversation as any).channel_metadata as any)?.from_email || (((conversation as any).channel_metadata as any)?.source === "meta_page" ? (conversation.channel === "instagram" ? "Contacto do Instagram" : "Contacto do Messenger") : null) || conversation.external_thread_id || "Desconhecido"}
              </h3>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px] px-1.5 py-0 shrink-0",
                  conversation.status === "open" && "border-green-500/50 text-green-600",
                  conversation.status === "pending" && "border-amber-500/50 text-amber-600",
                  conversation.status === "closed" && "border-muted-foreground/50",
                  conversation.status === "archived" && "border-amber-500/50 text-amber-600"
                )}
              >
                {conversation.status === "open" ? "Aberta" :
                 conversation.status === "pending" ? "Pendente" :
                 conversation.status === "closed" ? "Fechada" : "Arquivada"}
              </Badge>
              {priorityScore > 0 && <PriorityScoreBadge score={priorityScore} />}
              {/* Unknown contact: show create lead button */}
              {!conversation.lead && !conversation.contact_id && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-5 text-[10px] px-2 gap-1"
                  disabled={createLead.isPending}
                  onClick={() => {
                    const meta = (conversation as any).channel_metadata || {};
                    // Conversas do Messenger/Instagram não têm email: o lead nasce com o nome da pessoa.
                    const isMetaPage = meta?.source === "meta_page";
                    const email = isMetaPage ? '' : (meta?.email || meta?.from_email ||
                                  conversation.external_thread_id || '');
                    const name = isMetaPage
                      ? (meta?.from_name || (conversation.channel === "instagram" ? "Contacto do Instagram" : "Contacto do Messenger"))
                      : (email.split('@')[0] || 'Novo Lead');
                    createLead.mutate({
                      name,
                      email: email || undefined,
                      source: conversation.channel,
                      ...(isMetaPage && meta?.instagram_username ? { instagram_url: `https://instagram.com/${meta.instagram_username}` } : {}),
                    }, {
                      onSuccess: (lead: any) => {
                        toast.success("Lead criado com sucesso");
                        // Liga a conversa ao lead, para a ficha ficar a um clique.
                        if (lead?.id) linkLead.mutate({ conversationId: conversation.id, leadId: lead.id });
                      },
                      onError: (err: any) => {
                        if (err?.message === "DUPLICATE_EMAIL") {
                          toast.error("Já existe um lead com este email.");
                        } else {
                          toast.error("Erro ao criar lead");
                        }
                      },
                    });
                  }}
                >
                  <UserPlus className="w-3 h-3" />
                  Criar Lead
                </Button>
              )}
              {!conversation.lead && !conversation.lead_id && !conversation.contact_id && (
                <ConversationRecordLink
                  conversationId={conversation.id}
                  personName={((conversation as any).channel_metadata as any)?.from_name ?? null}
                />
              )}
              {(conversation.lead?.id || conversation.lead_id) ? (
                <Button asChild variant="outline" size="sm" className="h-5 text-[10px] px-2 gap-1">
                  <Link to={`/dashboard/leads/${conversation.lead?.id || conversation.lead_id}`}>
                    <ExternalLink className="w-3 h-3" />
                    Abrir lead
                  </Link>
                </Button>
              ) : (conversation as any).contact_id ? (
                <Button asChild variant="outline" size="sm" className="h-5 text-[10px] px-2 gap-1">
                  <Link to={`/dashboard/contacts/${(conversation as any).contact_id}`}>
                    <ExternalLink className="w-3 h-3" />
                    Abrir contacto
                  </Link>
                </Button>
              ) : null}
            </div>
            <span className="text-xs text-muted-foreground capitalize">{conversation.channel}</span>
            {(() => {
              const meta = ((conversation as any).channel_metadata ?? {}) as any;
              if (meta?.source !== "meta_page" || !meta?.instagram_username) return null;
              return (
                <span className="text-xs text-muted-foreground">
                  {" · "}@{meta.instagram_username}
                  {typeof meta.instagram_followers === "number" ? ` · ${meta.instagram_followers.toLocaleString("pt-PT")} seguidores` : ""}
                  {meta.instagram_verified ? " · verificada" : ""}
                  {meta.follows_business ? " · segue a sua conta" : ""}
                </span>
              );
            })()}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <AssignConversationButton
            conversationId={conversation.id}
            currentAssigneeId={conversation.assigned_to}
            variant="icon"
          />
          <ConversationPrivacyPopover conversationId={conversation.id} />
          {conversation.channel === "whatsapp" && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={() => setShowScheduleDialog(true)}
              title="Agendar interação com este contacto"
            >
              <CalendarClock className="w-4 h-4" />
              <span className="hidden sm:inline">Agendar</span>
            </Button>
          )}
          {conversation.channel === "whatsapp" && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={() => setShowTicketDialog(true)}
              title="Criar ticket de suporte a partir desta conversa"
            >
              <LifeBuoy className="w-4 h-4" />
              <span className="hidden sm:inline">Ticket</span>
            </Button>
          )}
          {conversation.channel === "whatsapp" && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={() => setShowButtonsDialog(true)}
              title="Enviar mensagem com botões interativos"
            >
              <MousePointerClick className="w-4 h-4" />
              <span className="hidden sm:inline">Botões</span>
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleStatusChange("open")}>
                <CheckCircle className="w-4 h-4 mr-2" />
                Marcar como Aberta
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleStatusChange("pending")}>
                <Clock className="w-4 h-4 mr-2" />
                Marcar como Pendente
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleStatusChange("closed")}>
                <XCircle className="w-4 h-4 mr-2" />
                Fechar Conversa
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => handleStatusChange("archived")}>
                <Archive className="w-4 h-4 mr-2" />
                Arquivar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Etiquetas da conversa */}
      <ConversationTagBar
        key={conversation.id}
        conversationId={conversation.id}
        serverTags={conversation.user_tags}
      />

      {/* Messages Area */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <InstagramWindowAlert
          messages={messages || []}
          channel={conversation.channel}
          onExpiredChange={setIgWindowExpired}
        />
        <ScrollArea className="flex-1 min-h-0">
          {messagesLoading ? (
            <div className="flex items-center justify-center p-4 py-8">
              <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !messages?.length ? (
            <div className="flex items-center justify-center p-4 py-8 text-muted-foreground">
              Sem mensagens
            </div>
          ) : (
            <div className="space-y-2 p-4 md:p-6 min-w-0 max-w-3xl mx-auto w-full">
              {messages.map((message, index) => {
                const msgDate = new Date(message.created_at || message.sent_at);
                const prevDate = index > 0 ? new Date(messages[index - 1]!.created_at || messages[index - 1]!.sent_at) : null;
                const showDateSeparator = !prevDate || !isSameDay(msgDate, prevDate);

                // Time gap separator (2+ hours between messages on same day)
                const showTimeGap = prevDate && isSameDay(msgDate, prevDate) && differenceInHours(msgDate, prevDate) >= 2;
                const gapHours = prevDate ? differenceInHours(msgDate, prevDate) : 0;
                const gapMinutes = prevDate ? differenceInMinutes(msgDate, prevDate) : 0;
                const gapLabel = gapHours >= 1
                  ? `${gapHours}h depois`
                  : `${gapMinutes}min depois`;

                const getDateLabel = (date: Date) => {
                  if (isToday(date)) return "Hoje";
                  if (isYesterday(date)) return "Ontem";
                  return formatDateFns(date, "d MMM yyyy", { locale: pt });
                };

                if (conversation.channel === "email") {
                  return (
                    <div key={message.id}>
                      {showDateSeparator && (
                        <div className="flex items-center gap-3 py-3">
                          <div className="flex-1 h-px bg-border" />
                          <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <Calendar className="w-3 h-3" />
                            {getDateLabel(msgDate)}
                          </span>
                          <div className="flex-1 h-px bg-border" />
                        </div>
                      )}
                      {showTimeGap && !showDateSeparator && (
                        <div className="flex items-center gap-3 py-2">
                          <div className="flex-1 h-px bg-border/50" />
                          <span className="text-[10px] text-muted-foreground/60 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {gapLabel}
                          </span>
                          <div className="flex-1 h-px bg-border/50" />
                        </div>
                      )}
                      <EmailMessageBubble message={message} channelMetadata={(conversation as any).channel_metadata as Record<string, unknown> | null} />
                    </div>
                  );
                }

                return (
                  <div key={message.id}>
                    {showDateSeparator && (
                      <div className="flex items-center gap-3 py-3">
                        <div className="flex-1 h-px bg-border" />
                        <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <Calendar className="w-3 h-3" />
                          {getDateLabel(msgDate)}
                        </span>
                        <div className="flex-1 h-px bg-border" />
                      </div>
                    )}
                    {showTimeGap && !showDateSeparator && (
                      <div className="flex items-center gap-3 py-2">
                        <div className="flex-1 h-px bg-border/50" />
                        <span className="text-[10px] text-muted-foreground/60 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {gapLabel}
                        </span>
                        <div className="flex-1 h-px bg-border/50" />
                      </div>
                    )}
                    <MessageBubble
                      message={{
                        id: message.id,
                        content: message.content,
                        direction: message.direction as "inbound" | "outbound",
                        created_at: message.created_at || message.sent_at,
                        read_at: message.read_at,
                        delivered_at: message.delivered_at,
                        sent_at: message.sent_at,
                        message_type: (message as { message_type?: string | null | undefined }).message_type ?? null,
                        product_id: (message as { product_id?: string | null | undefined }).product_id ?? null,
                        media_url: (message as { media_url?: string | null | undefined }).media_url ?? null,
                        media_mime_type: (message as { media_mime_type?: string | null | undefined }).media_mime_type ?? null,
                        conversation_id: conversationId,
                        metadata: (message as { metadata?: Record<string, unknown> | null | undefined }).metadata ?? null,
                        attachments: (message as { attachments?: unknown }).attachments as never,
                      }}
                      senderName={
                        message.direction === "inbound"
                          ? groupMessageSender((message as { metadata?: unknown }).metadata) || (isGroupConversation(conversation as any) ? "Participante" : null) || conversation.lead?.name || ((conversation as any).channel_metadata as any)?.from_name || ((conversation as any).channel_metadata as any)?.from_email || "Desconhecido"
                          : undefined
                      }
                      companyName="Você"
                      showTimestamp={true}
                      onUseSuggestedReply={(text) => composerRef.current?.setMessage(text)}
                      onReply={isGroup && (message as any).external_message_id ? () => startReply(message as any) : undefined}
                      quoted={(() => {
                        if (!isGroup) return null;
                        const ref = quotedReferenceId((message as { metadata?: unknown }).metadata);
                        return ref ? resolveQuote(ref) ?? { author: "Mensagem citada", preview: "Mensagem anterior, fora desta conversa carregada." } : null;
                      })()}
                      onCreateTaskFromAudio={(title, description, priority) => {
                        const params = new URLSearchParams({
                          title,
                          description,
                          ...(priority ? { priority } : {}),
                          ...(conversation.lead?.id ? { lead_id: String(conversation.lead.id) } : {}),
                        });
                        window.open(`/dashboard/tasks/new?${params.toString()}`, "_blank");
                      }}
                    />
                  </div>
                );
              })}
            </div>
          )}
          {conversation.channel === "whatsapp" && (
            <div className="px-4 md:px-6 pb-4 min-w-0 max-w-3xl mx-auto w-full">
              <ConversationScheduledMessages
                conversationId={conversationId}
                groupId={isGroup ? conversation.external_thread_id : null}
                resolveQuote={resolveQuote}
              />
            </div>
          )}
          <div ref={messagesEndRef} />
        </ScrollArea>

        {/* Rascunho do Auto-Pilot: só vai para o compositor; a pessoa envia */}
        <AutopilotDraftBanner
          target={conversationId ? { conversationId } : null}
          onUse={(text) => composerRef.current?.setMessage(text)}
        />

        <ContactPauseBanner pause={contactPause} className="mx-3 mb-2 w-auto" />
        {pauseConfirm.dialog}

        {/* AI Message Composer */}
        <AIMessageComposer
          key={conversationId}
          ref={composerRef}
          conversationId={conversationId}
          messages={messages || []}
          leadData={leadData}
          opportunityData={opportunityData}
          channel={conversation.channel}
          templateContext={templateContext}
          onSend={handleSendMessage}
          onSchedule={conversation.channel === "whatsapp" ? handleScheduleMessage : undefined}
          replyTo={replyTo}
          onCancelReply={() => setReplyTo(null)}
          isSending={sendMessage.isPending}
          disabled={igWindowExpired}
        />
      </div>

      {/* Create Proposal Dialog */}
      {selectedOpportunityId && (
        <CreateProposalDialog
          open={showProposalDialog}
          onOpenChange={(open) => {
            setShowProposalDialog(open);
            if (!open) setSelectedOpportunityId(null);
          }}
          opportunityId={selectedOpportunityId}
        />
      )}

      {conversation.channel === "whatsapp" && (
        <WhatsAppInteractiveButtonsDialog
          open={showButtonsDialog}
          onOpenChange={setShowButtonsDialog}
          conversationId={conversationId}
        />
      )}

      <ScheduleAppointmentDialog
        open={showScheduleDialog}
        onOpenChange={setShowScheduleDialog}
        conversationId={conversation.id}
        contactId={(conversation as any).contact_id ?? null}
        contactName={
          (conversation as any).contact?.name ??
          (conversation as any).lead?.name ??
          null
        }
        contactPhone={
          (conversation as any).contact?.phone ??
          (conversation as any).lead?.phone ??
          null
        }
        leadId={conversation.lead_id ?? null}
      />

      <CreateTicketFromConversationDialog
        open={showTicketDialog}
        onOpenChange={setShowTicketDialog}
        conversationId={conversation.id}
        contactId={(conversation as any).contact_id ?? null}
        leadId={conversation.lead_id ?? null}
        contactName={
          (conversation as any).contact?.name ??
          (conversation as any).lead?.name ??
          null
        }
        contactPhone={
          (conversation as any).contact?.phone ??
          (conversation as any).lead?.phone ??
          null
        }
      />
    </div>
  );
}
