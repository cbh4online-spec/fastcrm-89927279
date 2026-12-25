import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Sparkles,
  User,
  Zap,
  X,
  ExternalLink,
  Mail,
  Phone,
  Tag,
  Target,
  Calendar,
  UserPlus,
  MessageSquare,
  Loader2,
  Check,
  FileText,
  RefreshCw,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useConversation,
  useAssignConversation,
} from "@/hooks/useConversations";
import { useMessages } from "@/hooks/useMessages";
import { useLead, useUpdateLead } from "@/hooks/useLeads";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { InlineHeaderTags } from "@/components/entity/InlineHeaderTags";
import { useContact } from "@/hooks/useContacts";
import { useCompany } from "@/hooks/useCompanies";
import { useOpportunities } from "@/hooks/useOpportunities";
import { useAgentMembers } from "@/hooks/useWorkspaceMembers";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { useAuth } from "@/contexts/AuthContext";
import { ConversationIntelligencePanel } from "./ConversationIntelligencePanel";
import { WhatsAppInboxIntelligencePanel } from "./WhatsAppInboxIntelligencePanel";
import { CrmExtractionPanel, type PanelMessage } from "./CrmExtractionPanel";
import { isGroupConversation } from "@/lib/inbox/conversationKind";
import { useConversationSummary } from "@/hooks/useConversationSummary";
import { UnifiedActivityLog } from "@/components/crm/UnifiedActivityLog";
import { ScheduleFollowupDialog } from "./ScheduleFollowupDialog";
import { CreateOpportunityFromInboxDialog } from "./CreateOpportunityFromInboxDialog";
import { CreateTicketFromConversationDialog } from "@/components/whatsapp-pro/CreateTicketFromConversationDialog";
import { Link } from "@/lib/router-compat";
import { formatDistanceToNow } from "date-fns";
import { pt } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { WascriptContactToolsGate } from "@/components/whatsapp-pro/WascriptContactToolsGate";

interface InboxContextPanelProps {
  conversationId: string | null;
  onClose: () => void;
  onInsertReply?: ((text: string) => void) | undefined;
}

function ConversationSummaryTab({
  conversationId,
  messages,
  leadName,
  channel,
  lastMessageAt,
}: {
  conversationId: string | null;
  messages: any[] | undefined;
  leadName?: string | undefined;
  channel?: string | undefined;
  lastMessageAt?: string | undefined;
}) {
  const { summary, isLoading, error, refresh } = useConversationSummary({
    conversationId,
    messages,
    leadName,
    channel,
    lastMessageAt,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-6 space-y-2">
        <p className="text-xs text-destructive">{error}</p>
        <Button
          variant="outline"
          size="sm"
          className="text-xs h-7"
          onClick={refresh}
        >
          <RefreshCw className="w-3 h-3 mr-1" /> Tentar novamente
        </Button>
      </div>
    );
  }

  if (!summary) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        Sem resumo disponível
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {/* Status */}
      <div className="flex items-center justify-between">
        <Badge variant="secondary" className="text-xs">
          {summary.status}
        </Badge>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={refresh}
        >
          <RefreshCw className="w-3 h-3" />
        </Button>
      </div>

      {/* Bullet Points */}
      <div className="space-y-2">
        {summary.bulletPoints.map((point, i) => (
          <div key={i} className="flex items-start gap-2 text-sm">
            <span className="text-primary mt-0.5">•</span>
            <span>{point}</span>
          </div>
        ))}
      </div>

      {/* Last Action */}
      <div className="text-xs text-muted-foreground border-t border-border pt-2">
        Última ação: {summary.lastAction}
      </div>
    </div>
  );
}

export function InboxContextPanel({
  conversationId,
  onClose,
  onInsertReply,
}: InboxContextPanelProps) {
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const { data: conversation } = useConversation(conversationId || undefined);
  const { data: messages } = useMessages(conversationId || undefined);
  const { data: lead } = useLead(conversation?.lead_id || undefined);
  const { data: contact } = useContact(conversation?.contact_id || undefined);
  const { data: company } = useCompany(conversation?.company_id || undefined);
  const { data: opportunities } = useOpportunities();
  const { data: agents } = useAgentMembers();
  const assignConversation = useAssignConversation();

  const [showFollowup, setShowFollowup] = useState(false);
  const [showCreateOpp, setShowCreateOpp] = useState(false);
  const [showCreateTicket, setShowCreateTicket] = useState(false);
  const [ticketPrefill, setTicketPrefill] = useState<{
    title: string;
    description: string;
    priority: "low" | "medium" | "high" | "critical";
  } | null>(null);
  const [showNote, setShowNote] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [savingTags, setSavingTags] = useState(false);
  const queryClient = useQueryClient();
  const updateLead = useUpdateLead();

  // Notas internas desta conversa (só a equipa as vê; nunca são enviadas ao cliente).
  const notesQuery = useQuery({
    queryKey: ["conversation-notes", conversationId],
    enabled: !!conversationId && !!currentWorkspace?.id,
    queryFn: async () => {
      const { data, error } = await workspaceClient
        .from("entity_notes")
        .select("id, content, created_at")
        .eq("workspace_id", currentWorkspace!.id)
        .eq("entity_type", "conversation")
        .eq("entity_id", conversationId!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as Array<{
        id: string;
        content: string;
        created_at: string;
      }>;
    },
  });

  const leadOpportunities =
    opportunities?.filter((o) => o.lead_id === lead?.id) || [];
  const totalValue = leadOpportunities.reduce(
    (acc, o) => acc + (o.value || 0),
    0,
  );
  const displayName = lead?.name || contact?.name || "Desconhecido";
  const displayEmail = lead?.email || contact?.email;
  const displayPhone = lead?.phone || contact?.phone;
  const displayTags = lead?.tags || contact?.tags || [];
  const avatarUrl = (lead as any)?.avatar_url || (contact as any)?.avatar_url;

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();

  const handleAssign = (userId: string | null) => {
    if (!conversationId) return;
    assignConversation.mutate(
      { conversationId, assignTo: userId },
      {
        onSuccess: () =>
          toast.success(
            userId ? "Utilizador atribuído" : "Atribuição removida",
          ),
        onError: () => toast.error("Erro ao atribuir"),
      },
    );
  };

  // As etiquetas pertencem ao lead (ou ao contacto, se a conversa não tiver lead).
  const handleTagsChange = async (tags: string[]) => {
    if (savingTags) return;
    setSavingTags(true);
    try {
      if (lead) {
        await updateLead.mutateAsync({ id: lead.id, tags });
      } else if (contact) {
        const { error } = await workspaceClient
          .from("contacts")
          .update({ tags })
          .eq("id", contact.id);
        if (error) throw error;
        queryClient.invalidateQueries({ queryKey: ["contact", contact.id] });
        queryClient.invalidateQueries({
          queryKey: ["contacts", currentWorkspace?.id],
        });
      }
    } catch {
      toast.error("Não foi possível guardar as etiquetas");
    } finally {
      setSavingTags(false);
    }
  };

  const handleSaveNote = async () => {
    if (!conversationId || !noteText.trim() || !currentWorkspace) return;
    setSavingNote(true);
    try {
      const { error } = await workspaceClient.from("entity_notes").insert({
        entity_type: "conversation",
        entity_id: conversationId,
        content: noteText.trim(),
        created_by: user?.id || null,
        workspace_id: currentWorkspace.id,
        note_type: "text",
      });
      if (error) throw error;
      toast.success("Nota adicionada");
      setNoteText("");
      setShowNote(false);
      queryClient.invalidateQueries({
        queryKey: ["conversation-notes", conversationId],
      });
    } catch {
      toast.error("Erro ao guardar nota");
    } finally {
      setSavingNote(false);
    }
  };

  if (!conversationId) {
    return (
      <div className="h-full flex items-center justify-center p-4">
        <p className="text-sm text-muted-foreground">Selecione uma conversa</p>
      </div>
    );
  }

  return (
    <div className="h-full min-h-0 min-w-0 flex flex-col bg-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Avatar className="h-7 w-7">
            <AvatarImage src={avatarUrl} />
            <AvatarFallback className="text-[10px] font-medium bg-primary/10 text-primary">
              {getInitials(displayName)}
            </AvatarFallback>
          </Avatar>
          <span className="text-sm font-medium truncate">{displayName}</span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={onClose}
        >
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="ai" className="flex-1 flex flex-col min-h-0">
        <TabsList
          className="w-full grid grid-cols-4 h-9 mx-3 mt-2"
          style={{ width: "calc(100% - 1.5rem)" }}
        >
          <TabsTrigger value="ai" className="text-xs gap-1">
            <Sparkles className="w-3 h-3" />
            AI
          </TabsTrigger>
          <TabsTrigger value="summary" className="text-xs gap-1">
            <FileText className="w-3 h-3" />
            Resumo
          </TabsTrigger>
          <TabsTrigger value="lead" className="text-xs gap-1">
            <User className="w-3 h-3" />
            Lead
          </TabsTrigger>
          <TabsTrigger value="actions" className="text-xs gap-1">
            <Zap className="w-3 h-3" />
            Ações
          </TabsTrigger>
        </TabsList>

        {/* AI Insights Tab */}
        <TabsContent value="ai" className="flex-1 m-0 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-3">
              {/* Sugestões de registos CRM a partir de mensagens (inclui grupos); só gravam com confirmação. */}
              {conversation?.channel === "whatsapp" && conversationId && (
                <CrmExtractionPanel
                  conversationId={conversationId}
                  workspaceId={conversation?.workspace_id}
                  isGroup={isGroupConversation(
                    conversation as Parameters<typeof isGroupConversation>[0],
                  )}
                  messages={messages as PanelMessage[] | undefined}
                />
              )}
              {/* Análise IA estruturada (10 campos, cache + auto a cada inbound) */}
              {conversation?.channel === "whatsapp" && (
                <WhatsAppInboxIntelligencePanel
                  conversationId={conversationId}
                  workspaceId={conversation?.workspace_id}
                  onInsertReply={onInsertReply}
                  onCreateOpportunity={() => setShowCreateOpp(true)}
                  onCreateTask={(prefill) => {
                    const params = new URLSearchParams({
                      title: prefill.title,
                      description: prefill.description,
                      priority: prefill.priority,
                      conversation_id: conversationId || "",
                    });
                    window.open(
                      `/dashboard/tasks/new?${params.toString()}`,
                      "_blank",
                    );
                  }}
                  onCreateTicket={(prefill) => {
                    const p = prefill?.priority as
                      "low" | "medium" | "high" | "critical" | undefined;
                    setTicketPrefill({
                      title: prefill?.title ?? "Pedido de suporte",
                      description: prefill?.description ?? "",
                      priority:
                        p && ["low", "medium", "high", "critical"].includes(p)
                          ? p
                          : "medium",
                    });
                    setShowCreateTicket(true);
                  }}
                  onSendProduct={(productName) => {
                    const params = new URLSearchParams({
                      q: productName,
                      conversation_id: conversationId || "",
                    });
                    window.open(
                      `/dashboard/products?${params.toString()}`,
                      "_blank",
                    );
                  }}
                />
              )}
              {messages && messages.length > 0 ? (
                <ConversationIntelligencePanel
                  messages={messages}
                  leadData={
                    lead
                      ? {
                          name: lead.name,
                          email: lead.email || undefined,
                          phone: lead.phone || undefined,
                          status: lead.status,
                        }
                      : undefined
                  }
                  channel={conversation?.channel}
                  lastMessageAt={conversation?.last_message_at || undefined}
                  onInsertReply={onInsertReply}
                  onCreateOpportunity={() => setShowCreateOpp(true)}
                  onScheduleFollowup={() => setShowFollowup(true)}
                />
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Sem mensagens para analisar
                </p>
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Summary Tab */}
        <TabsContent value="summary" className="flex-1 m-0 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-3">
              <ConversationSummaryTab
                conversationId={conversationId}
                messages={messages}
                leadName={displayName}
                channel={conversation?.channel}
                lastMessageAt={conversation?.last_message_at || undefined}
              />
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Lead Data Tab */}
        <TabsContent value="lead" className="flex-1 m-0 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-3 space-y-4">
              {/* Contact Info */}
              <div className="space-y-2">
                {displayEmail && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="truncate">{displayEmail}</span>
                  </div>
                )}
                {displayPhone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span>{displayPhone}</span>
                  </div>
                )}
                {company && (
                  <div className="flex items-center gap-2 text-sm">
                    <Target className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span>{company.name}</span>
                  </div>
                )}
              </div>

              {/* Value Summary */}
              {totalValue > 0 && (
                <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                  <p className="text-lg font-semibold text-primary">
                    {new Intl.NumberFormat("pt-PT", {
                      style: "currency",
                      currency: "EUR",
                    }).format(totalValue)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Valor total · {leadOpportunities.length} oportunidade(s)
                  </p>
                </div>
              )}

              {/* Etiquetas do lead ou contacto, editáveis a partir da conversa */}
              {(lead || contact) && (
                <div className="space-y-1.5">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Tag className="w-3 h-3" /> Etiquetas
                    {savingTags && <Loader2 className="w-3 h-3 animate-spin" />}
                  </span>
                  <InlineHeaderTags
                    tags={displayTags}
                    onTagsChange={handleTagsChange}
                  />
                </div>
              )}

              {/* Last Contact */}
              {conversation?.last_message_at && (
                <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Calendar className="w-3 h-3" />
                  Último contacto:{" "}
                  {formatDistanceToNow(new Date(conversation.last_message_at), {
                    addSuffix: true,
                    locale: pt,
                  })}
                </div>
              )}

              {/* Profile Link */}
              {(lead || contact) && (
                <Link
                  to={
                    lead
                      ? `/dashboard/leads/${lead.id}`
                      : `/dashboard/contacts/${contact?.id}`
                  }
                >
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full h-8 text-xs"
                  >
                    <ExternalLink className="w-3 h-3 mr-1.5" />
                    Ver Perfil Completo
                  </Button>
                </Link>
              )}

              {/* Activity Log */}
              {lead && (
                <div className="pt-2">
                  <h4 className="text-xs font-medium text-muted-foreground mb-2">
                    Histórico
                  </h4>
                  <UnifiedActivityLog
                    entityType="lead"
                    entityId={lead.id}
                    compact
                    limit={5}
                  />
                </div>
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Actions Tab */}
        <TabsContent value="actions" className="flex-1 m-0 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-3 space-y-2">
              {conversation?.channel === "whatsapp" && (
                <WascriptContactToolsGate phone={displayPhone} />
              )}
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start h-9 text-xs"
                onClick={() => setShowCreateOpp(true)}
                disabled={!lead}
              >
                <Target className="w-4 h-4 mr-2" />
                Criar Oportunidade
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start h-9 text-xs"
                onClick={() => setShowFollowup(true)}
                disabled={!lead || !conversationId}
              >
                <Calendar className="w-4 h-4 mr-2" />
                Agendar Follow-up
              </Button>

              {/* Assign User Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start h-9 text-xs"
                    disabled={!conversationId}
                  >
                    <UserPlus className="w-4 h-4 mr-2" />
                    {conversation?.assigned_to
                      ? `Atribuído: ${agents?.find((a) => a.user_id === conversation.assigned_to)?.profile?.full_name || "..."}`
                      : "Atribuir Utilizador"}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56">
                  <DropdownMenuItem onClick={() => handleAssign(null)}>
                    <span className="text-muted-foreground">
                      Sem atribuição
                    </span>
                  </DropdownMenuItem>
                  {agents?.map((agent) => (
                    <DropdownMenuItem
                      key={agent.user_id}
                      onClick={() => handleAssign(agent.user_id)}
                    >
                      {agent.profile?.full_name ||
                        agent.profile?.email ||
                        agent.user_id.slice(0, 8)}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Quick Actions via Kernel */}
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start h-9 text-xs"
                disabled={!conversationId}
                onClick={async () => {
                  if (!conversationId || !currentWorkspace) return;
                  const { supabase } =
                    await import("@/integrations/supabase/client");
                  const { generateRequestId } = await import("@/lib/requestId");
                  const correlationId = generateRequestId();
                  const { error } = await supabase.functions.invoke(
                    "kernel-run-actions",
                    {
                      body: {
                        workspace_id: currentWorkspace.id,
                        action_key: "CREATE_TASK",
                        entity_kind: "conversation",
                        entity_id: conversationId,
                        correlation_id: correlationId,
                      },
                    },
                  );
                  if (error) toast.error("Erro ao criar tarefa");
                  else toast.success("Tarefa criada via Kernel");
                }}
              >
                <Zap className="w-4 h-4 mr-2" />
                Criar Tarefa (Kernel)
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start h-9 text-xs"
                disabled={!conversationId}
                onClick={async () => {
                  if (!conversationId || !currentWorkspace) return;
                  const { supabase } =
                    await import("@/integrations/supabase/client");
                  const { generateRequestId } = await import("@/lib/requestId");
                  const correlationId = generateRequestId();
                  const { error } = await supabase.functions.invoke(
                    "kernel-run-actions",
                    {
                      body: {
                        workspace_id: currentWorkspace.id,
                        action_key: "RUN_AI_AGENT_JOB",
                        entity_kind: "conversation",
                        entity_id: conversationId,
                        correlation_id: correlationId,
                      },
                    },
                  );
                  if (error) toast.error("Erro ao executar agente");
                  else toast.success("Agente AI executado via Kernel");
                }}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Executar Agente AI (Kernel)
              </Button>

              {/* Add Note */}
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start h-9 text-xs"
                onClick={() => setShowNote(!showNote)}
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                Adicionar Nota
              </Button>
              {showNote && (
                <div className="space-y-2 pt-1">
                  <Textarea
                    placeholder="Escrever nota..."
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    className="min-h-[60px] text-xs"
                  />
                  <Button
                    size="sm"
                    className="w-full h-8 text-xs"
                    onClick={handleSaveNote}
                    disabled={!noteText.trim() || savingNote}
                  >
                    {savingNote ? (
                      <Loader2 className="w-3 h-3 animate-spin mr-1" />
                    ) : (
                      <Check className="w-3 h-3 mr-1" />
                    )}
                    Guardar Nota
                  </Button>
                </div>
              )}

              {/* Notas internas já guardadas */}
              <div className="pt-2 space-y-1.5">
                <h4 className="text-xs font-medium text-muted-foreground">
                  Notas internas
                </h4>
                {notesQuery.isLoading ? (
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Loader2 className="w-3 h-3 animate-spin" /> A carregar
                    notas...
                  </p>
                ) : notesQuery.isError ? (
                  <p className="text-xs text-destructive">
                    Não foi possível carregar as notas.
                  </p>
                ) : (notesQuery.data ?? []).length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Ainda não há notas nesta conversa.
                  </p>
                ) : (
                  notesQuery.data!.map((note) => (
                    <div
                      key={note.id}
                      className="rounded-md border border-border bg-muted/30 p-2"
                    >
                      <p className="text-xs whitespace-pre-wrap break-words">
                        {note.content}
                      </p>
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        {formatDistanceToNow(new Date(note.created_at), {
                          addSuffix: true,
                          locale: pt,
                        })}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      {showFollowup && conversationId && lead && (
        <ScheduleFollowupDialog
          open={showFollowup}
          onOpenChange={setShowFollowup}
          conversationId={conversationId}
          leadId={lead.id}
          leadName={lead.name}
        />
      )}
      {showCreateOpp && lead && conversationId && (
        <CreateOpportunityFromInboxDialog
          open={showCreateOpp}
          onOpenChange={setShowCreateOpp}
          conversationId={conversationId}
          leadId={lead.id}
          leadName={lead.name}
        />
      )}
      {conversationId && (
        <CreateTicketFromConversationDialog
          open={showCreateTicket}
          onOpenChange={setShowCreateTicket}
          conversationId={conversationId}
          contactId={(conversation as any)?.contact_id ?? null}
          leadId={lead?.id ?? null}
          contactName={lead?.name ?? null}
          contactPhone={lead?.phone ?? null}
          prefill={ticketPrefill ?? undefined}
        />
      )}
    </div>
  );
}
