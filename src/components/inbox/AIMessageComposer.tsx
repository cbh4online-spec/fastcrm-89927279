import { useState, useRef, useEffect, useImperativeHandle, forwardRef, useCallback, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import {
  Send,
  Sparkles,
  Shrink,
  Target,
  FileText,
  Loader2,
  RefreshCw,
  CheckCircle2,
  Copy,
  Save,
  Languages,
  CheckSquare,
  Zap,
  Paperclip,
  Reply,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useInboxAI, LeadData, OpportunityData, ReplySuggestion, ModifyAction } from "@/hooks/useInboxAI";
import { Message } from "@/hooks/useMessages";
import { InboxTemplatePanel } from "./InboxTemplatePanel";
import { VariableContext } from "@/lib/templateVariables";
import { TemplateFormDialog } from "@/components/communication/TemplateFormDialog";
import { CommunicationTemplate, TemplateChannel } from "@/types/communicationTemplate";
import { useCRMAnalytics } from "@/hooks/useCRMAnalytics";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useCannedShortcut } from "@/hooks/useCannedShortcut";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "@/lib/router-compat";
import { Settings2 } from "lucide-react";
import { VoiceNoteRecorder } from "./VoiceNoteRecorder";
import { ConversationSendProductButton } from "./ConversationSendProductButton";
import { InsertBookingLinkButton } from "./InsertBookingLinkButton";
import { appendToDraft, getDraft, onComposerInsert, setDraft } from "@/lib/inbox/composerBridge";
import { clearPendingTemplate, getPendingTemplate, subscribePendingTemplate } from "@/lib/inbox/pendingTemplate";
import { useCommunicationTemplates } from "@/hooks/useCommunicationTemplates";
import { WhatsAppAttachmentTray } from "./WhatsAppAttachmentTray";
import { useWhatsAppAttachmentSender } from "@/hooks/useWhatsAppAttachmentSender";
import { ScheduleSendPopover } from "@/components/inbox/ScheduleSendPopover";
import { QuotedMessage } from "@/components/inbox/QuotedMessage";
import { addAttachments, type PendingAttachment } from "@/lib/whatsapp/attachmentSend";
import { WA_ATTACHMENT_ACCEPT, WA_ATTACHMENT_MAX_FILES } from "../../../supabase/functions/_shared/whatsappAttachments";

interface AIMessageComposerProps {
  conversationId: string;
  messages: Message[];
  leadData?: LeadData | undefined;
  opportunityData?: OpportunityData | undefined;
  channel: string;
  templateContext: VariableContext;
  /** Devolve false (ou lança erro) quando a mensagem não foi enviada, para o rascunho ser mantido. */
  onSend: (message: string) => Promise<boolean | void>;
  onSendAndResolve?: ((message: string) => Promise<boolean | void>) | undefined;
  /** Agendar a saída da mensagem (só texto). Devolve true quando ficou agendada. */
  onSchedule?: ((message: string, scheduledAtIso: string) => Promise<boolean>) | undefined;
  /** Mensagem a que se está a responder (citada por cima da caixa de escrita). */
  replyTo?: { author: string; preview: string } | null | undefined;
  onCancelReply?: (() => void) | undefined;
  isSending?: boolean | undefined;
  disabled?: boolean | undefined;
}

export interface AIMessageComposerRef {
  focus: () => void;
  setMessage: (text: string) => void;
}

export const AIMessageComposer = forwardRef<AIMessageComposerRef, AIMessageComposerProps>(
  ({ conversationId, messages, leadData, opportunityData, channel, templateContext, onSend, onSendAndResolve, onSchedule, replyTo, onCancelReply, isSending, disabled }, ref) => {
    // O rascunho pertence à conversa: guarda-se por conversa e repõe-se ao voltar a ela.
    const [message, setMessageState] = useState(() => getDraft(conversationId));
    const setMessage = useCallback(
      (text: string) => {
        setMessageState(text);
        setDraft(conversationId, text);
      },
      [conversationId],
    );
    const [showAIPanel, setShowAIPanel] = useState(false);
    const [showAIBar, setShowAIBar] = useState(() => {
      if (typeof window === "undefined") return false;
      return localStorage.getItem("inbox-ai-bar") === "1";
    });
    const [suggestions, setSuggestions] = useState<ReplySuggestion[]>([]);
    const [reasoning, setReasoning] = useState<string>("");
    const [isModifying, setIsModifying] = useState(false);
    const [modifyingAction, setModifyingAction] = useState<ModifyAction | null>(null);
    const [showTemplateDialog, setShowTemplateDialog] = useState(false);
    const [templateToCreate, setTemplateToCreate] = useState<CommunicationTemplate | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // Anexos (só WhatsApp): imagens, vídeos e PDF enviados como media pelo fornecedor do workspace.
    const supportsAttachments = channel === "whatsapp";
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
    const [attachmentsBusy, setAttachmentsBusy] = useState(false);
    const attachmentsRef = useRef<PendingAttachment[]>([]);
    attachmentsRef.current = attachments;
    const revokePreview = (item: PendingAttachment) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    };
    // Os anexos pertencem à conversa: ao mudar de conversa (ou sair) são descartados.
    useEffect(() => {
      return () => {
        attachmentsRef.current.forEach(revokePreview);
        setAttachments([]);
      };
    }, [conversationId]);
    const pendingAttachments = attachments.filter((a) => a.status !== "sent");
    const hasPendingAttachments = pendingAttachments.length > 0;
    const sendTextForAttachments = useCallback(async (text: string) => {
      try {
        return (await onSend(text)) !== false;
      } catch {
        return false;
      }
    }, [onSend]);
    const sendAttachments = useWhatsAppAttachmentSender(conversationId, sendTextForAttachments);

    const handleFilesChosen = (list: FileList | null) => {
      const files = Array.from(list ?? []);
      if (!files.length) return;
      const { next, rejected } = addAttachments(
        attachmentsRef.current,
        files,
        () => crypto.randomUUID(),
        (file, kind) => (kind === "document" ? null : URL.createObjectURL(file)),
      );
      setAttachments(next);
      rejected.forEach((r) => toast.error(`${r.name}: ${r.message}`));
    };

    const removeAttachment = (id: string) => {
      setAttachments((prev) => {
        const item = prev.find((a) => a.id === id);
        if (item) revokePreview(item);
        return prev.filter((a) => a.id !== id);
      });
    };
    
    const { isLoading, suggestReplies, modifyReply } = useInboxAI();
    const { trackConversationReplied, trackAISuggestionGenerated, trackAISuggestionAccepted, trackAISuggestionRejected } = useCRMAnalytics();
    const { currentWorkspace } = useWorkspace();
    const aiSuggestionUsed = useRef(false);
    const aiUsedInReply = useRef(false);
    const templateUsedInReply = useRef(false);

    // Modelo trazido da página de modelos («Usar agora»): fica como oferta nesta conversa e só é
    // preenchido quando o utilizador carrega em «Usar nesta conversa».
    const pendingTemplateId = useSyncExternalStore(subscribePendingTemplate, getPendingTemplate, getPendingTemplate);
    const { data: activeCommTemplates } = useCommunicationTemplates({ isActive: true });
    const pendingTemplate = pendingTemplateId ? activeCommTemplates?.find((t) => t.id === pendingTemplateId) ?? null : null;
    const [templateToOpenId, setTemplateToOpenId] = useState<string | null>(null);
    // Um pedido feito numa conversa não passa para a seguinte.
    useEffect(() => setTemplateToOpenId(null), [conversationId]);

    const { user } = useAuth();
    const agentName =
      (user?.user_metadata as any)?.full_name ||
      (user?.user_metadata as any)?.name ||
      user?.email?.split("@")[0] ||
      "";

    // Canned responses / snippets via slash-command
    const { isOpen: cannedOpen, filtered: cannedFiltered, selectedIndex: cannedIndex, handleSelect: handleCannedSelect, handleKeyDown: handleCannedKeyDown } = useCannedShortcut({
      workspaceId: currentWorkspace?.id,
      inputValue: message,
      variableContext: {
        contactName: leadData?.name,
        contactEmail: leadData?.email,
        contactPhone: leadData?.phone,
        contactCompany: (leadData as any)?.company ?? null,
        agentName,
      },
      onSelect: (expandedContent) => {
        setMessage(expandedContent);
        textareaRef.current?.focus();
      },
    });
    // Map channel to template channel type
    const getTemplateChannel = (): TemplateChannel => {
      switch (channel) {
        case 'email': return 'email';
        case 'whatsapp': return 'whatsapp';
        default: return 'inbox';
      }
    };

    // Handle save current message as template
    const handleSaveAsTemplate = () => {
      if (!message.trim()) {
        toast.error("Escreva uma mensagem primeiro para guardar como template");
        return;
      }
      const prefilledTemplate: Partial<CommunicationTemplate> = {
        channel: getTemplateChannel(),
        body: message,
        language: 'pt',
        tone: 'professional',
        journeyContexts: ['followup'],
        isActive: true,
      };
      setTemplateToCreate(prefilledTemplate as CommunicationTemplate);
      setShowTemplateDialog(true);
    };

    // Texto pedido pelo painel lateral («inserir resposta») para esta conversa.
    useEffect(() => {
      return onComposerInsert(conversationId, (text) => {
        setMessage(text);
        textareaRef.current?.focus();
      });
    }, [conversationId, setMessage]);

    useImperativeHandle(ref, () => ({
      focus: () => textareaRef.current?.focus(),
      setMessage: (text: string) => setMessage(text),
    }));

    const isLastMessageOutbound = messages.length > 0 && messages[messages.length - 1]?.direction === "outbound";

    const handleSuggestReply = async () => {
      if (messages.length === 0) {
        toast.info("Sem mensagens para analisar.");
        return;
      }
      if (isLastMessageOutbound) {
        toast.info("O cliente ainda não respondeu. Aguarde uma resposta antes de pedir sugestões.");
        return;
      }
      setShowAIPanel(true);
      setSuggestions([]);
      setReasoning("");
      
      const result = await suggestReplies(messages, leadData, opportunityData, channel);
      if (result) {
        setSuggestions(result.suggestions);
        setReasoning(result.reasoning);
        trackAISuggestionGenerated({ context: 'inbox', intent_detected: undefined, recommended_tone: result.suggestions[0]?.tone });
      }
    };

    const handleModifyReply = async (action: ModifyAction) => {
      if (!message.trim()) {
        toast.error("Escreva uma mensagem primeiro para modificar");
        return;
      }
      
      setIsModifying(true);
      setModifyingAction(action);
      
      const result = await modifyReply(message, action, messages, channel);
      if (result) {
        setMessage(result.modifiedText);
        toast.success(result.changes);
      }
      
      setIsModifying(false);
      setModifyingAction(null);
    };

    const handleSelectSuggestion = (text: string) => {
      setMessage(text);
      setShowAIPanel(false);
      aiUsedInReply.current = true;
      aiSuggestionUsed.current = true;
      trackAISuggestionAccepted({ context: 'inbox', tone_used: undefined, edited_before_send: false });
      textareaRef.current?.focus();
    };

    const handleCloseAIPanel = useCallback(() => {
      if (!aiSuggestionUsed.current && suggestions.length > 0) {
        trackAISuggestionRejected({ context: 'inbox' });
      }
      setShowAIPanel(false);
      aiSuggestionUsed.current = false;
    }, [suggestions.length, trackAISuggestionRejected]);

    const handleTemplateApply = (content: string, subject?: string) => {
      setMessage(content);
      templateUsedInReply.current = true;
      textareaRef.current?.focus();
    };

    const handleSendWithAttachments = async () => {
      if (attachmentsBusy || isSending || disabled) return;
      setAttachmentsBusy(true);
      try {
        const result = await sendAttachments(pendingAttachments, message, (id, patch) =>
          setAttachments((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a))),
        );
        if (result.textDelivered) setMessage("");
        // Os enviados saem da lista (já aparecem na conversa); os que falharam ficam com o motivo.
        setAttachments((prev) => {
          prev.filter((a) => a.status === "sent").forEach(revokePreview);
          return prev.filter((a) => a.status !== "sent");
        });
        if (result.failed > 0) {
          toast.error(
            result.failed === 1 ? "1 anexo não foi enviado" : `${result.failed} anexos não foram enviados`,
            { description: "Veja o motivo junto do ficheiro. Pode tentar de novo ou removê-lo." },
          );
        } else if (result.sent > 0) {
          toast.success(result.sent === 1 ? "Anexo enviado" : `${result.sent} anexos enviados`);
        } else if (!result.textDelivered) {
          toast.error("A mensagem não foi enviada; os anexos ficaram por enviar.");
        }
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Falha ao enviar os anexos");
      } finally {
        setAttachmentsBusy(false);
        requestAnimationFrame(() => textareaRef.current?.focus());
      }
    };

    const handleSend = async () => {
      if (supportsAttachments && hasPendingAttachments) return handleSendWithAttachments();
      if (!message.trim() || isSending || disabled) return;
      trackConversationReplied({
        response_time_minutes: 0,
        ai_used: aiUsedInReply.current,
        template_used: templateUsedInReply.current,
        follow_up_scheduled: false,
      });
      const sent = await runSend(() => onSend(message.trim()));
      if (!sent) return;
      aiUsedInReply.current = false;
      templateUsedInReply.current = false;
    };

    // Só limpa a caixa quando o envio corre bem; em caso de falha o texto fica para tentar de novo.
    // O cursor volta sempre à caixa, para as teclas seguintes não serem lidas como atalhos.
    const runSend = async (send: () => Promise<unknown>): Promise<boolean> => {
      let ok = true;
      try {
        ok = (await send()) !== false;
      } catch {
        ok = false;
      }
      if (ok) setMessage("");
      requestAnimationFrame(() => textareaRef.current?.focus());
      return ok;
    };

    const handleSendAndResolve = () => {
      // Com anexos, envia-os primeiro; a conversa só se resolve depois, à mão.
      if (supportsAttachments && hasPendingAttachments) return void handleSendWithAttachments();
      if (!onSendAndResolve || !message.trim() || isSending || disabled) return;
      void runSend(() => onSendAndResolve(message.trim()));
    };

    const handleCopy = (text: string) => {
      navigator.clipboard.writeText(text);
      toast.success("Copiado!");
    };

    const getToneLabel = (tone: string) => {
      const labels: Record<string, string> = {
        formal: "Formal",
        friendly: "Amigável",
        empathetic: "Empático",
        professional: "Profissional",
      };
      return labels[tone] || tone;
    };

    const getToneColor = (tone: string) => {
      const colors: Record<string, string> = {
        formal: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
        friendly: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
        empathetic: "bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300",
        professional: "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300",
      };
      return colors[tone] || colors["professional"];
    };

    const getChannelLabel = (ch: string) => {
      const labels: Record<string, string> = {
        whatsapp: "WhatsApp",
        email: "Email",
        instagram: "Instagram",
        facebook: "Facebook",
        sms: "SMS",
        webchat: "Webchat",
      };
      return labels[ch] || ch;
    };

    return (
      <div className="p-3 border-t border-border bg-card space-y-2 max-h-[50vh] flex flex-col">
        {/* Modelo trazido da página de modelos: oferta explícita, nunca inserção automática */}
        {pendingTemplateId && activeCommTemplates && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-xs"
          >
            <span className="min-w-0 break-words">
              {pendingTemplate
                ? <>Modelo <strong>«{pendingTemplate.name}»</strong> pronto a usar. Só é preenchido se o escolher aqui.</>
                : "O modelo escolhido já não está disponível (inativo ou eliminado)."}
            </span>
            <span className="flex items-center gap-1.5">
              {pendingTemplate && (
                <Button
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => {
                    setTemplateToOpenId(pendingTemplate.id);
                    clearPendingTemplate();
                  }}
                >
                  Usar nesta conversa
                </Button>
              )}
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => clearPendingTemplate()}>
                Dispensar
              </Button>
            </span>
          </div>
        )}
        {/* AI toggle header */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
          <Button
            variant={showAIBar ? "secondary" : "ghost"}
            size="sm"
            onClick={() => {
              setShowAIBar((p) => {
                const next = !p;
                if (typeof window !== "undefined") {
                  localStorage.setItem("inbox-ai-bar", next ? "1" : "0");
                }
                if (!next) setShowAIPanel(false);
                return next;
              });
            }}
            className="h-7 text-xs gap-1"
          >
            <Sparkles className="w-3 h-3" />
            IA
          </Button>
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSuggestReply}
                  disabled={isLoading || isLastMessageOutbound || messages.length === 0}
                  className="h-7 text-xs gap-1"
                >
                  {isLoading && !isModifying ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Sparkles className="w-3 h-3" />
                  )}
                  Sugerir resposta
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <p>
                {messages.length === 0
                  ? "Ainda não há mensagens para analisar"
                  : isLastMessageOutbound
                    ? "O cliente ainda não respondeu — aguarde uma resposta"
                    : "A IA analisa a conversa e os dados do CRM e sugere respostas"}
              </p>
            </TooltipContent>
          </Tooltip>
          </div>
          <div className="flex items-center gap-1.5">
          <InsertBookingLinkButton
            disabled={disabled}
            onInsert={(url, invite) => {
              // Caixa vazia: o link vai com uma mensagem. Com texto já escrito, junta só o link.
              setMessage(appendToDraft(message, message.trim() ? url : invite));
              textareaRef.current?.focus();
            }}
          />
          <InboxTemplatePanel
            channel={channel}
            messages={messages}
            templateContext={templateContext}
            leadData={leadData}
            opportunityData={opportunityData}
            onApply={handleTemplateApply}
            templateToOpenId={templateToOpenId}
            onTemplateOpened={() => setTemplateToOpenId(null)}
            trigger={
              <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
                <FileText className="w-3 h-3" />
                Templates
              </Button>
            }
          />
          </div>
        </div>

        {/* AI Actions Bar (collapsible) */}
        {showAIBar && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-muted-foreground mr-1">AI:</span>
          
          
          <TooltipProvider delayDuration={300}>
            {/* Shorten Reply */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleModifyReply("shorten")}
                  disabled={isLoading || !message.trim()}
                  className="h-7 text-xs gap-1"
                >
                  {isModifying && modifyingAction === "shorten" ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Shrink className="w-3 h-3" />
                  )}
                  Encurtar
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Torna a resposta mais curta e concisa</p>
              </TooltipContent>
            </Tooltip>

            {/* Make Commercial */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleModifyReply("commercial" as ModifyAction)}
                  disabled={isLoading || !message.trim()}
                  className="h-7 text-xs gap-1"
                >
                  {isModifying && modifyingAction === ("commercial" as ModifyAction) ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Target className="w-3 h-3" />
                  )}
                  Mais comercial
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Adiciona tom comercial focado em conversão</p>
              </TooltipContent>
            </Tooltip>

            {/* Formal tone */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleModifyReply("formal" as ModifyAction)}
                  disabled={isLoading || !message.trim()}
                  className="h-7 text-xs gap-1"
                >
                  {isModifying && modifyingAction === ("formal" as ModifyAction) ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Languages className="w-3 h-3" />
                  )}
                  Mais formal
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Reescreve a mensagem num tom mais formal</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        )}

        {/* Channel indicator */}
        {showAIBar && (
        <div className="flex items-center gap-2 text-xs">
          <Badge variant="outline" className="text-[10px] py-0">
            {getChannelLabel(channel)}
          </Badge>
          <span className="text-muted-foreground">
            Tom adaptado ao canal
          </span>
        </div>
        )}


        {/* AI Suggestions Panel */}
        {showAIPanel && (
          <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-3 shrink overflow-y-auto max-h-48">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium">Sugestões AI</span>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleSuggestReply}
                  disabled={isLoading}
                  className="h-6 w-6 p-0"
                >
                  <RefreshCw className={cn("w-3 h-3", isLoading && "animate-spin")} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCloseAIPanel}
                  className="h-6 text-xs"
                >
                  Fechar
                </Button>
              </div>
            </div>

            {isLoading && suggestions.length === 0 ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
                <span className="ml-2 text-sm text-muted-foreground">A gerar sugestões...</span>
              </div>
            ) : suggestions.length > 0 ? (
              <>
                {reasoning && (
                  <p className="text-xs text-muted-foreground italic border-l-2 border-primary/30 pl-2">
                    {reasoning}
                  </p>
                )}
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {suggestions.map((suggestion, index) => (
                    <div
                      key={index}
                      className="rounded-md border border-border bg-background p-2.5 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <Badge className={cn("text-[10px] py-0", getToneColor(suggestion.tone))}>
                          {getToneLabel(suggestion.tone)}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground">{suggestion.intent}</span>
                      </div>
                      <p className="text-sm max-h-24 overflow-y-auto">{suggestion.text}</p>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleSelectSuggestion(suggestion.text)}
                          className="h-6 text-xs gap-1"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Usar
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopy(suggestion.text)}
                          className="h-6 text-xs gap-1"
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-2">
                Não foi possível gerar sugestões. Tente novamente.
              </p>
            )}
          </div>
        )}

        {replyTo && (
          <div className="mb-2 flex items-start gap-2 rounded-md border bg-muted/40 px-3 py-2" role="status">
            <Reply className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="text-[11px] text-muted-foreground">A responder a</p>
              <QuotedMessage author={replyTo.author} preview={replyTo.preview} />
            </div>
            <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={onCancelReply} aria-label="Retirar citação" title="Retirar citação">
              <X className="w-4 h-4" />
            </Button>
          </div>
        )}

        {supportsAttachments && (
          <WhatsAppAttachmentTray items={attachments} onRemove={removeAttachment} />
        )}

        {/* Message Input */}
        <div className="flex gap-2 relative">
          <Textarea
            ref={textareaRef}
            placeholder={disabled ? "Janela de 24h expirada — não é possível responder" : "Escreva uma mensagem..."}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              // Check canned shortcut first
              if (handleCannedKeyDown(e)) return;
              
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                if (onSendAndResolve && message.trim()) {
                  handleSendAndResolve();
                } else {
                  handleSend();
                }
              } else if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            className="min-h-[60px] resize-none flex-1"
            rows={2}
            disabled={disabled}
          />

          {/* Snippets / canned responses dropdown */}
          {cannedOpen && (
            <div className="absolute bottom-full left-0 right-12 mb-1 bg-popover border rounded-lg shadow-lg max-h-64 overflow-y-auto z-50">
              {cannedFiltered.length > 0 ? (
                cannedFiltered.map((r, i) => (
                  <button
                    key={r.id}
                    type="button"
                    className={cn(
                      "w-full text-left px-3 py-2 text-sm flex items-start gap-2 hover:bg-muted/50 transition-colors",
                      i === cannedIndex && "bg-muted/50"
                    )}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleCannedSelect(r);
                    }}
                  >
                    <Badge variant="outline" className="font-mono text-[9px] shrink-0 mt-0.5">/{r.shortcut}</Badge>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-medium">{r.title}</span>
                        {r.is_personal && (
                          <Badge variant="secondary" className="text-[9px] px-1 py-0 h-4">pessoal</Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {r.content.replace(/<[^>]+>/g, "").slice(0, 80)}
                      </p>
                    </div>
                    <Zap className="h-3 w-3 text-muted-foreground shrink-0 mt-0.5" />
                  </button>
                ))
              ) : (
                <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                  Nenhum snippet encontrado para "/{message.slice(1)}"
                </div>
              )}
              <div className="px-3 py-1.5 border-t text-[10px] text-muted-foreground flex items-center justify-between">
                <span>↑↓ navegar • Enter inserir • Esc fechar</span>
                <Link
                  to="/dashboard/inbox/snippets"
                  className="flex items-center gap-1 hover:text-foreground transition-colors"
                  onMouseDown={(e) => e.preventDefault()}
                >
                  <Settings2 className="h-3 w-3" />
                  Gerir
                </Link>
              </div>
            </div>
          )}
          <div className="flex flex-col gap-1 items-stretch">
            <div className="flex items-center gap-1">
              {supportsAttachments && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={WA_ATTACHMENT_ACCEPT}
                    className="hidden"
                    aria-hidden="true"
                    tabIndex={-1}
                    onChange={(e) => {
                      handleFilesChosen(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={disabled || isSending || attachmentsBusy || pendingAttachments.length >= WA_ATTACHMENT_MAX_FILES}
                        aria-label="Anexar ficheiros"
                      >
                        <Paperclip className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Anexar imagem (JPEG/PNG até 5 MB), vídeo (MP4/3GP até 16 MB) ou PDF (até 15 MB), até {WA_ATTACHMENT_MAX_FILES}</p>
                    </TooltipContent>
                  </Tooltip>
                </>
              )}
              <ConversationSendProductButton
                conversationId={conversationId}
                channel={channel}
                disabled={disabled || isSending}
              />
              <VoiceNoteRecorder
                conversationId={conversationId}
                channel={channel}
                disabled={disabled || isSending}
              />
              {onSchedule && (
                <ScheduleSendPopover
                  message={message}
                  disabled={disabled || isSending || attachmentsBusy || hasPendingAttachments}
                  disabledReason={hasPendingAttachments ? "Só é possível agendar mensagens de texto, sem anexos." : undefined}
                  onSchedule={async (text, iso) => {
                    const ok = await onSchedule(text, iso);
                    if (ok) setMessage("");
                    return ok;
                  }}
                />
              )}
              <Button
                onClick={handleSend}
                disabled={(!message.trim() && !(supportsAttachments && hasPendingAttachments)) || isSending || disabled || attachmentsBusy}
                className="h-9 px-4"
                aria-label={hasPendingAttachments ? "Enviar com anexos" : "Enviar"}
              >
                {isSending || attachmentsBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
            {onSendAndResolve && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleSendAndResolve}
                    disabled={!message.trim() || isSending || disabled}
                    className="h-7 text-[10px] gap-1 px-2"
                  >
                    <CheckSquare className="w-3 h-3" />
                    Resolver
                  </Button>
                </TooltipTrigger>
                <TooltipContent><p>Enviar e Resolver (⌘+Enter)</p></TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>

        {/* Safety Notice */}
        <p className="text-[10px] text-muted-foreground text-center">
          AI sugere respostas • Revisão humana sempre necessária antes de enviar
        </p>

        {/* Template Form Dialog */}
        <TemplateFormDialog
          open={showTemplateDialog}
          onOpenChange={setShowTemplateDialog}
          template={templateToCreate}
          onClose={() => {
            setShowTemplateDialog(false);
            setTemplateToCreate(null);
          }}
        />
      </div>
    );
  }
);

AIMessageComposer.displayName = "AIMessageComposer";
