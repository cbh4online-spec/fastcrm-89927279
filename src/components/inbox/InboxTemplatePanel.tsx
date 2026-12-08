import { normalizeSearchTerm } from "@/lib/search/normalize";
import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  FileText,
  Mail,
  Phone,
  Search,
  Star,
  StarOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Wand2,
  Copy,
  Target,
  MessageCircle,
  Calendar,
  Lightbulb,
  Plus,
  Save,
  TrendingUp,
  Zap,
  Brain,
  GitBranch,
  Sparkles,
  LayoutTemplate,
} from "lucide-react";
import { useTemplates, Template, TemplateGoal, TemplateType } from "@/hooks/useTemplates";
import { useCommunicationTemplates } from "@/hooks/useCommunicationTemplates";
import { useDynamicTemplateContext } from "@/hooks/useDynamicTemplateContext";
import { usePredictBestVariant, useTemplateVariants, useLogTemplateEvent, usePredictiveCopy } from "@/hooks/usePredictiveTemplates";
import { useComposeMessage, useLogStructureEvent } from "@/hooks/usePersuasionStructures";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useInboxAI, LeadData, OpportunityData } from "@/hooks/useInboxAI";
import { Message } from "@/hooks/useMessages";
import { 
  VariableContext, 
  validateTemplate, 
  renderTemplate, 
  extractVariables 
} from "@/lib/templateVariables";
import { listEmptyVariables, renderDynamicTemplate } from "@/lib/dynamicTemplateEngine";
import { stripStructureLabels } from "@/lib/templateUtils";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useCRMAnalytics } from "@/hooks/useCRMAnalytics";
import { TemplateFormDialog } from "@/components/communication/TemplateFormDialog";
import { CommunicationTemplate, TemplateChannel } from "@/types/communicationTemplate";

interface InboxTemplatePanelProps {
  channel: string;
  messages: Message[];
  templateContext: VariableContext;
  leadData?: LeadData;
  leadId?: string;
  opportunityData?: OpportunityData;
  onApply: (content: string, subject?: string) => void;
  trigger?: React.ReactNode;
  externalOpen?: boolean;
  onExternalOpenChange?: (open: boolean) => void;
  /** Abre o painel com o modelo indicado em `?template=` (botão «Usar agora» da página de modelos). */
  openFromUrl?: boolean;
}

const channelConfig: Record<string, { icon: React.ElementType; label: string; templateType: TemplateType }> = {
  email: { icon: Mail, label: "Email", templateType: "email" },
  whatsapp: { icon: Phone, label: "WhatsApp", templateType: "whatsapp" },
  instagram: { icon: MessageCircle, label: "Instagram", templateType: "instagram_dm" },
  sms: { icon: MessageCircle, label: "SMS", templateType: "sms" },
};

const goalConfig: Record<TemplateGoal, { icon: React.ElementType; label: string; color: string }> = {
  qualification: { icon: Target, label: "Qualificação", color: "bg-blue-500/10 text-blue-700 border-blue-500/30" },
  follow_up: { icon: MessageCircle, label: "Follow-up", color: "bg-green-500/10 text-green-700 border-green-500/30" },
  booking: { icon: Calendar, label: "Agendamento", color: "bg-purple-500/10 text-purple-700 border-purple-500/30" },
  closing: { icon: CheckCircle2, label: "Fecho", color: "bg-amber-500/10 text-amber-700 border-amber-500/30" },
  support: { icon: Lightbulb, label: "Suporte", color: "bg-cyan-500/10 text-cyan-700 border-cyan-500/30" },
  other: { icon: FileText, label: "Outro", color: "bg-gray-500/10 text-gray-700 border-gray-500/30" },
};

/** Modelo de comunicação no formato que o painel usa. */
function mapCommTemplate(ct: CommunicationTemplate, workspaceId: string | undefined): Template {
  return {
    id: `comm_${ct.id}`,
    name: ct.name,
    content: ct.body,
    subject: ct.subject || '',
    type: (ct.channel === 'whatsapp' ? 'whatsapp' : 'email') as TemplateType,
    goal: 'follow_up' as TemplateGoal,
    is_active: true,
    usage_count: ct.usageCount || 0,
    workspace_id: workspaceId || '',
    created_at: ct.createdAt || '',
    updated_at: ct.updatedAt || '',
    _commTemplate: ct,
  } as Template & { _commTemplate: CommunicationTemplate };
}

export function InboxTemplatePanel({
  channel,
  messages,
  templateContext,
  leadData,
  leadId,
  opportunityData,
  onApply,
  trigger,
  externalOpen,
  onExternalOpenChange,
  openFromUrl,
}: InboxTemplatePanelProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = externalOpen !== undefined;
  const open = isControlled ? externalOpen : internalOpen;
  const setOpen = isControlled ? (onExternalOpenChange || (() => {})) : setInternalOpen;
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [editedContent, setEditedContent] = useState("");
  const [editedSubject, setEditedSubject] = useState("");
  const [isAdapting, setIsAdapting] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [showTemplateDialog, setShowTemplateDialog] = useState(false);
  const [templateToCreate, setTemplateToCreate] = useState<CommunicationTemplate | null>(null);
  const [predictedVariant, setPredictedVariant] = useState<any>(null);
  const [isComposing, setIsComposing] = useState(false);
  const [composedStructure, setComposedStructure] = useState<string | null>(null);
  const [composedConfidence, setComposedConfidence] = useState<string | null>(null);
  const [composedLength, setComposedLength] = useState<string | null>(null);
  const [composedCharCount, setComposedCharCount] = useState<number | null>(null);
  const [composedTargetLimit, setComposedTargetLimit] = useState<number | null>(null);
  // Variáveis do modelo escolhido que não têm valor para esta conversa (ficam em branco no texto).
  const [emptyVariables, setEmptyVariables] = useState<string[]>([]);

  const { currentWorkspace } = useWorkspace();
  const { trackTemplateUsed } = useCRMAnalytics();
  const { data: templates, isLoading: templatesLoading } = useTemplates({ isActive: true });
  const { personalizeTemplate, isLoading: aiLoading } = useInboxAI();
  const { data: commTemplates } = useCommunicationTemplates({ isActive: true });
  const { data: dynamicContext } = useDynamicTemplateContext(leadId);
  const predictBest = usePredictBestVariant();
  const logEvent = useLogTemplateEvent();
  const predictiveCopy = usePredictiveCopy();
  const composeMessage = useComposeMessage();
  const logStructureEvent = useLogStructureEvent();

  // Map channel to template channel type
  const getTemplateChannel = (): TemplateChannel => {
    switch (channel) {
      case 'email': return 'email';
      case 'whatsapp': return 'whatsapp';
      default: return 'inbox';
    }
  };

  // Handle create new template
  const handleCreateTemplate = () => {
    setTemplateToCreate(null);
    setShowTemplateDialog(true);
  };

  // Handle save current content as template
  const handleSaveAsTemplate = () => {
    if (!editedContent.trim()) {
      toast.error("Escreva conteúdo primeiro para guardar como template");
      return;
    }
    const prefilledTemplate: Partial<CommunicationTemplate> = {
      channel: getTemplateChannel(),
      subject: editedSubject || undefined,
      body: editedContent,
      language: 'pt',
      tone: 'professional',
      journeyContexts: ['followup'],
      isActive: true,
    };
    setTemplateToCreate(prefilledTemplate as CommunicationTemplate);
    setShowTemplateDialog(true);
  };

  // Get channel config
  const currentChannel = channelConfig[channel] || channelConfig.email;

  // Filter templates by channel
  const filteredTemplates = useMemo(() => {
    const query = searchQuery.toLowerCase();
    
    // 1. Templates from `templates` table
    let fromTemplates: Template[] = (templates || []).filter(t => {
      if (t.type !== currentChannel.templateType && t.type !== "email") return false;
      if (query) {
        return (
          t.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(query)) ||
          t.content.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(query)) ||
          (t.subject?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(query)))
        );
      }
      return true;
    });

    // 2. Communication templates mapped to Template format
    const fromComm: Template[] = (commTemplates || [])
      .filter(ct => ct.isActive)
      .filter(ct => {
        if (query) {
          return (
            ct.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(query)) ||
            ct.body.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(query)) ||
            (ct.subject?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(query)))
          );
        }
        return true;
      })
      .map(ct => mapCommTemplate(ct, currentWorkspace?.id));

    const all = [...fromTemplates, ...fromComm];

    // Sort: favorites first, then by usage
    all.sort((a, b) => {
      const aFav = favoriteIds.has(a.id) ? 1 : 0;
      const bFav = favoriteIds.has(b.id) ? 1 : 0;
      if (aFav !== bFav) return bFav - aFav;
      return (b.usage_count || 0) - (a.usage_count || 0);
    });

    return all;
  }, [templates, commTemplates, currentChannel.templateType, searchQuery, favoriteIds, currentWorkspace?.id]);

  // Get favorites
  const favoriteTemplates = useMemo(() => 
    filteredTemplates.filter(t => favoriteIds.has(t.id)),
  [filteredTemplates, favoriteIds]);

  // Recommended templates: sorted by conversion rate then usage
  const recommendedTemplates = useMemo(() => {
    if (!commTemplates) return [];
    return [...commTemplates]
      .filter(t => t.isActive)
      .sort((a, b) => {
        // Sort by conversion rate when available, then by name
        const aRate = a.usageCount > 0 ? (a.conversionCount || 0) / a.usageCount : 0;
        const bRate = b.usageCount > 0 ? (b.conversionCount || 0) / b.usageCount : 0;
        if (aRate !== bRate) return bRate - aRate;
        return a.name.localeCompare(b.name);
      })
      .slice(0, 10);
  }, [commTemplates]);

  // Validate selected template
  const validation = useMemo(() => {
    if (!selectedTemplate) return null;
    return validateTemplate(selectedTemplate.content, templateContext);
  }, [selectedTemplate, templateContext]);

  // Handle template selection
  const handleSelectTemplate = (template: Template) => {
    setSelectedTemplate(template);
    
    // Check if this is a mapped communication template
    const commTpl = (template as any)._commTemplate as CommunicationTemplate | undefined;
    
    if (commTpl) {
      // Build variables from dynamicContext or fallback from templateContext
      const vars: Record<string, string | number | undefined> = dynamicContext?.allVariables
        ? { ...dynamicContext.allVariables }
        : {};

      // Sender / user variables
      if (templateContext.user) {
        const userName = templateContext.user.full_name || '';
        if (!vars.sender_name) vars.sender_name = userName;
        if (!vars.responsavel_nome) vars.responsavel_nome = userName;
        if (!vars.assigned_user) vars.assigned_user = userName;
        if (!vars.sender_email && templateContext.user.email) vars.sender_email = templateContext.user.email;
      }

      // Workspace variables
      if (templateContext.workspace) {
        const wsName = templateContext.workspace.name || '';
        if (!vars.empresa_nome) vars.empresa_nome = wsName;
        if (!vars.workspace_name) vars.workspace_name = wsName;
      }

      // Contact variables
      if (templateContext.contact) {
        const contactName = templateContext.contact.name || '';
        if (!vars.nome_cliente) vars.nome_cliente = contactName;
        if (!vars.primeiro_nome) vars.primeiro_nome = contactName.split(' ')[0];
        if (!vars.first_name) vars.first_name = contactName.split(' ')[0];
        if (!vars.company_name && templateContext.contact.company) vars.company_name = templateContext.contact.company;
        if (!vars.city && (templateContext.contact as any).city) vars.city = (templateContext.contact as any).city;
      }

      // Lead variables
      if (templateContext.lead) {
        const leadName = templateContext.lead.name || '';
        if (!vars.nome_cliente) vars.nome_cliente = leadName;
        if (!vars.primeiro_nome) vars.primeiro_nome = leadName.split(' ')[0];
        if (!vars.first_name) vars.first_name = leadName.split(' ')[0];
        if (!vars.lead_score && (templateContext.lead as any).score) vars.lead_score = String((templateContext.lead as any).score);
        if (!vars.pipeline_stage && (templateContext.lead as any).stage) vars.pipeline_stage = (templateContext.lead as any).stage;
        if (!vars.potential_value && (templateContext.lead as any).value) vars.potential_value = String((templateContext.lead as any).value);
      }

      // Company variables
      if (templateContext.company) {
        if (!vars.company_name && templateContext.company.name) vars.company_name = templateContext.company.name;
        if (!vars.industry && (templateContext.company as any).industry) vars.industry = (templateContext.company as any).industry;
      }

      // Always process dynamic syntax (conditionals + variables)
      setEmptyVariables(listEmptyVariables(`${commTpl.subject ?? ''}\n${commTpl.body}`, vars));
      const rawContent = renderDynamicTemplate(commTpl.body, vars);
      const content = stripStructureLabels(rawContent);
      const subject = commTpl.subject
        ? renderDynamicTemplate(commTpl.subject, vars)
        : '';
      setEditedContent(content);
      setEditedSubject(subject);
    } else {
      setEmptyVariables([]);
      // Standard template rendering
      const rendered = stripStructureLabels(renderTemplate(template.content, templateContext));
      const renderedSubject = template.subject 
        ? renderTemplate(template.subject, templateContext)
        : "";
      setEditedContent(rendered);
      setEditedSubject(renderedSubject);
    }
  };

  // «Usar agora» na página de modelos abre a Caixa de Entrada com ?template=<id>: quando há uma
  // conversa aberta, o painel abre já com esse modelo preenchido para rever e inserir.
  const [searchParams, setSearchParams] = useSearchParams();
  const pendingTemplateId = openFromUrl ? searchParams.get("template") : null;
  useEffect(() => {
    if (!pendingTemplateId || !commTemplates) return;
    const found = commTemplates.find((t) => t.id === pendingTemplateId);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("template");
        return next;
      },
      { replace: true },
    );
    if (!found) {
      toast.error("Modelo não encontrado ou inativo");
      return;
    }
    handleSelectTemplate(mapCommTemplate(found, currentWorkspace?.id));
    setOpen(true);
    // O modelo é preenchido com os dados da conversa aberta: diz ao utilizador qual é.
    const recipient = templateContext.contact?.name || templateContext.lead?.name || "esta conversa";
    const wrongChannel = found.channel === "whatsapp" && channel !== "whatsapp";
    toast.info(`Modelo «${found.name}» preenchido para ${recipient}`, {
      description: wrongChannel
        ? "Atenção: é um modelo de WhatsApp e esta conversa é de outro canal. Reveja antes de inserir; nada é enviado sozinho."
        : "Reveja o texto e insira-o na mensagem. Nada é enviado sozinho.",
      duration: 8000,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingTemplateId, commTemplates]);

  // AI adapt template to conversation
  const handleAIAdapt = async () => {
    if (!selectedTemplate) return;
    
    setIsAdapting(true);
    try {
      const result = await personalizeTemplate(
        selectedTemplate,
        messages,
        leadData,
        opportunityData,
        channel
      );
      
      if (result?.personalizedText) {
        setEditedContent(result.personalizedText);
        if (result.subject) {
          setEditedSubject(result.subject);
        }
        toast.success("Template adaptado pela AI");
      }
    } catch (error) {
      console.error("AI adaptation error:", error);
      toast.error("Erro ao adaptar template");
    } finally {
      setIsAdapting(false);
    }
  };

  // Apply template
  const handleApply = () => {
    if (!editedContent.trim()) {
      toast.error("O conteúdo não pode estar vazio");
      return;
    }
    
    // Check for unresolved variables
    const unresolvedVars = extractVariables(editedContent);
    if (unresolvedVars.length > 0) {
      toast.warning(`Atenção: ${unresolvedVars.length} variável(is) não resolvida(s)`);
    }
    if (emptyVariables.length > 0) {
      toast.warning("O modelo foi inserido com dados em falta", {
        description: `Sem valor: ${emptyVariables.map((v) => `{{${v}}}`).join(", ")}. Confirme o texto antes de enviar.`,
        duration: 8000,
      });
    }
    
    // Track template usage
    const commTpl = (selectedTemplate as any)?._commTemplate;
    trackTemplateUsed({
      structure_type: commTpl?.persuasionFramework || selectedTemplate?.goal || 'other',
      dynamic: !!(commTpl?.isDynamic),
      ai_adapted: isAdapting,
      pipeline_stage_when_used: undefined,
    });
    
    onApply(editedContent, editedSubject || undefined);
    setOpen(false);
    setSelectedTemplate(null);
    setEditedContent("");
    setEditedSubject("");
    setEmptyVariables([]);
    toast.success("Template inserido");
  };

  // Copy template
  const handleCopy = () => {
    const fullContent = editedSubject 
      ? `Assunto: ${editedSubject}\n\n${editedContent}`
      : editedContent;
    navigator.clipboard.writeText(fullContent);
    toast.success("Copiado!");
  };

  // Toggle favorite
  const toggleFavorite = (templateId: string) => {
    setFavoriteIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(templateId)) {
        newSet.delete(templateId);
      } else {
        newSet.add(templateId);
      }
      return newSet;
    });
  };

  // Render template card
  const renderTemplateCard = (template: Template) => {
    const goalInfo = goalConfig[template.goal];
    const GoalIcon = goalInfo.icon;
    const isFavorite = favoriteIds.has(template.id);
    const isSelected = selectedTemplate?.id === template.id;
    const variables = extractVariables(template.content);

    return (
      <div
        key={template.id}
        onClick={() => handleSelectTemplate(template)}
        className={cn(
          "p-3 rounded-lg border cursor-pointer transition-all",
          isSelected 
            ? "border-primary bg-primary/5 ring-1 ring-primary" 
            : "border-border hover:border-primary/50 hover:bg-muted/30"
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-medium text-sm truncate">{template.name}</span>
              <Badge variant="outline" className={cn("text-[10px] py-0", goalInfo.color)}>
                <GoalIcon className="w-2.5 h-2.5 mr-1" />
                {goalInfo.label}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground line-clamp-2">
              {template.content.substring(0, 100)}...
            </p>
            {variables.length > 0 && (
              <div className="flex items-center gap-1 mt-2">
                <Badge variant="secondary" className="text-[10px] py-0">
                  {variables.length} variável(is)
                </Badge>
              </div>
            )}
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 flex-shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(template.id);
                  }}
                >
                  {isFavorite ? (
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ) : (
                    <StarOff className="w-4 h-4 text-muted-foreground" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {isFavorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
    );
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {!isControlled && (
        <SheetTrigger asChild>
          {trigger || (
            <Button variant="outline" size="sm" className="h-7 text-xs gap-1">
              <FileText className="w-3 h-3" />
              Templates
            </Button>
          )}
        </SheetTrigger>
      )}
      <SheetContent className="w-full sm:max-w-xl p-0 flex flex-col">
        <SheetHeader className="p-4 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <currentChannel.icon className="w-5 h-5 text-primary" />
              <SheetTitle>Templates de {currentChannel.label}</SheetTitle>
            </div>
            <Button
              onClick={handleCreateTemplate}
              size="sm"
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Novo
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Escolha um template e deixe a AI adaptá-lo à conversa
          </p>
        </SheetHeader>

        <div className="flex-1 flex overflow-hidden">
          {/* Template List */}
          <div className="w-1/2 border-r flex flex-col min-h-0 overflow-hidden">
            {/* Search */}
            <div className="p-3 border-b">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Pesquisar templates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-sm"
                />
              </div>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <TabsList className="mx-3 mt-2 h-8 w-auto justify-start">
                <TabsTrigger value="all" className="text-xs h-7">
                  Todos ({filteredTemplates.length})
                </TabsTrigger>
                <TabsTrigger value="recommended" className="text-xs h-7">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  Recomendados
                </TabsTrigger>
                <TabsTrigger value="favorites" className="text-xs h-7">
                  <Star className="w-3 h-3 mr-1" />
                  Favoritos ({favoriteTemplates.length})
                </TabsTrigger>
              </TabsList>

              <ScrollArea className="flex-1 p-3">
                <TabsContent value="all" className="m-0 space-y-2">
                  {templatesLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="w-5 h-5 animate-spin text-primary" />
                    </div>
                  ) : filteredTemplates.length === 0 ? (
                    <div className="text-center py-8 text-sm text-muted-foreground">
                      Nenhum template encontrado
                    </div>
                  ) : (
                    filteredTemplates.map(renderTemplateCard)
                  )}
                </TabsContent>

                <TabsContent value="recommended" className="m-0 space-y-2">
                  {recommendedTemplates.length === 0 ? (
                    <div className="text-center py-8 text-sm text-muted-foreground">
                      <TrendingUp className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                      Sem dados de conversão ainda
                    </div>
                  ) : (
                    recommendedTemplates.map(ct => (
                      <div
                        key={ct.id}
                        onClick={() => {
                          const content = ct.isDynamic && dynamicContext
                            ? renderDynamicTemplate(ct.body, dynamicContext.allVariables)
                            : ct.body;
                          const subject = ct.subject
                            ? (ct.isDynamic && dynamicContext
                              ? renderDynamicTemplate(ct.subject, dynamicContext.allVariables)
                              : ct.subject)
                            : '';
                          setEditedContent(content);
                          setEditedSubject(subject);
                        }}
                        className="p-3 rounded-lg border cursor-pointer transition-all hover:border-primary/50 hover:bg-muted/30"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium text-sm truncate block">{ct.name}</span>
                              {ct.isDynamic && (
                                <Badge variant="outline" className="text-[10px] py-0 gap-0.5 flex-shrink-0">
                                  <Zap className="h-2.5 w-2.5" />
                                  Dinâmico
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                              {ct.body.substring(0, 80)}...
                            </p>
                            {ct.isDynamic && dynamicContext && (
                              <Badge variant="secondary" className="text-[10px] py-0 mt-1">
                                Personalizado
                              </Badge>
                            )}
                          </div>
                          <Badge variant="secondary" className="text-[10px] py-0 flex-shrink-0">
                            {ct.usageCount > 0 ? `${((ct.conversionCount || 0) / ct.usageCount * 100).toFixed(0)}%` : '0%'}
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="favorites" className="m-0 space-y-2">
                  {favoriteTemplates.length === 0 ? (
                    <div className="text-center py-8 text-sm text-muted-foreground">
                      <StarOff className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
                      Nenhum favorito
                    </div>
                  ) : (
                    favoriteTemplates.map(renderTemplateCard)
                  )}
                </TabsContent>
              </ScrollArea>
            </Tabs>
          </div>

          {/* Template Editor */}
          <div className="w-1/2 flex flex-col">
            {selectedTemplate ? (
              <>
                {/* Template Info */}
                <div className="p-3 border-b">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h4 className="font-medium text-sm truncate">{selectedTemplate.name}</h4>
                    <Badge variant="outline" className="text-[10px]">
                      {goalConfig[selectedTemplate.goal].label}
                    </Badge>
                  </div>

                  {/* Validation Status */}
                  {emptyVariables.length > 0 && (
                    <Alert variant="destructive" className="py-2 mb-2">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription className="text-xs">
                        Sem dados para {emptyVariables.map((v) => `{{${v}}}`).join(", ")} nesta conversa. Essas partes ficaram
                        em branco no texto: complete-as à mão antes de inserir.
                      </AlertDescription>
                    </Alert>
                  )}
                  {validation && (
                    <div className="space-y-1">
                      {validation.unresolvedVariables.length > 0 ? (
                        <Alert className="py-1.5 px-2">
                          <AlertCircle className="h-3 w-3" />
                          <AlertDescription className="text-[10px] ml-1">
                            {validation.unresolvedVariables.length} variável(is) sem dados. 
                            A AI pode completar.
                          </AlertDescription>
                        </Alert>
                      ) : (
                        <div className="flex items-center gap-1.5 text-green-600 text-xs">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Todas variáveis preenchidas</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* AI Compose & Adapt Buttons */}
                <div className="p-3 border-b bg-muted/20 space-y-2">
                  {/* Compose with AI (Structure Router) */}
                  {selectedTemplate && commTemplates && (() => {
                    const ct = commTemplates.find(c => c.name === selectedTemplate.name);
                    if (!ct) return null;
                    return (
                      <Button
                        onClick={async () => {
                          setIsComposing(true);
                          try {
                            const result = await composeMessage.mutateAsync({
                              template_id: ct.id,
                              workspace_id: currentWorkspace?.id || '',
                              channel: channel || 'email',
                              lead_id: leadId,
                              pipeline_stage: (leadData as any)?.pipeline_stage,
                              intent_label: (leadData as any)?.intent_label,
                              sentiment_label: (leadData as any)?.sentiment_label,
                              lead_score: (leadData as any)?.score,
                              potential_value: (opportunityData as any)?.value,
                            });
                            if (result?.body) {
                              setEditedContent(result.body);
                              if (result.subject) setEditedSubject(result.subject);
                              setComposedStructure(result.structure_key);
                              setComposedConfidence(result.confidence);
                              setComposedLength(result.chosen_length || null);
                              setComposedCharCount(result.char_count || null);
                              setComposedTargetLimit(result.target_char_limit || null);
                              toast.success(`Mensagem composta: ${result.structure_key} (${result.chosen_length || 'medium'})`);
                            }
                          } catch (err) {
                            console.error(err);
                            toast.error("Erro ao compor mensagem com IA");
                          } finally {
                            setIsComposing(false);
                          }
                        }}
                        disabled={isComposing}
                        variant="outline"
                        className="w-full gap-2 border-primary/30"
                        size="sm"
                      >
                        {isComposing ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <LayoutTemplate className="w-4 h-4" />
                        )}
                        Compor com IA (Estrutura Preditiva)
                      </Button>
                    );
                  })()}

                  {composedStructure && (
                    <div className="flex items-center gap-1.5 justify-center flex-wrap">
                      <Badge variant="secondary" className="text-[10px] py-0 gap-0.5">
                        <LayoutTemplate className="h-2.5 w-2.5" />
                        {composedStructure}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] py-0">
                        {composedConfidence === 'high' ? '🟢' : composedConfidence === 'medium' ? '🟡' : '🔴'} {composedConfidence}
                      </Badge>
                      {composedLength && (
                        <Badge variant="outline" className="text-[10px] py-0 gap-0.5">
                          {composedLength === 'short' ? '📝' : composedLength === 'long' ? '📄' : '📃'}
                          {composedLength === 'short' ? 'Curto' : composedLength === 'long' ? 'Longo' : 'Médio'}
                        </Badge>
                      )}
                      {composedCharCount !== null && composedTargetLimit !== null && (
                        <Badge 
                          variant="outline" 
                          className={`text-[10px] py-0 ${composedCharCount > composedTargetLimit ? 'text-destructive border-destructive/30' : 'text-green-600 border-green-500/30'}`}
                        >
                          {composedCharCount}/{composedTargetLimit} chars
                        </Badge>
                      )}
                    </div>
                  )}

                  <Button
                    onClick={handleAIAdapt}
                    disabled={isAdapting || aiLoading}
                    className="w-full gap-2"
                    size="sm"
                  >
                    {isAdapting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Wand2 className="w-4 h-4" />
                    )}
                    Adaptar com AI à conversa
                  </Button>
                  <p className="text-[10px] text-muted-foreground text-center mt-1.5">
                    A AI personaliza o template com base no contexto da conversa
                  </p>
                </div>

                {/* Editor */}
                <ScrollArea className="flex-1 p-3">
                  <div className="space-y-3">
                    {/* Subject (for email) */}
                    {channel === "email" && (
                      <div>
                        <label className="text-xs font-medium text-muted-foreground mb-1 block">
                          Assunto
                        </label>
                        <Input
                          value={editedSubject}
                          onChange={(e) => setEditedSubject(e.target.value)}
                          placeholder="Assunto do email..."
                          className="text-sm"
                        />
                      </div>
                    )}

                    {/* Content */}
                    <div>
                      <label className="text-xs font-medium text-muted-foreground mb-1 block">
                        Mensagem
                      </label>
                      <Textarea
                        value={editedContent}
                        onChange={(e) => setEditedContent(e.target.value)}
                        placeholder="Conteúdo da mensagem..."
                        className="min-h-[200px] text-sm resize-none"
                      />
                    </div>

                    {/* Unresolved Variables Warning */}
                    {extractVariables(editedContent).length > 0 && (
                      <Alert variant="destructive" className="py-2">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription className="text-xs">
                          {extractVariables(editedContent).length} variável(is) não substituída(s).
                          Edite manualmente ou use "Adaptar com AI".
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                </ScrollArea>

                {/* Actions */}
                <div className="p-3 border-t flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopy}
                    className="gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    Copiar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSaveAsTemplate}
                    disabled={!editedContent.trim()}
                    className="gap-1"
                  >
                    <Save className="w-3 h-3" />
                    Guardar
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleApply}
                    className="flex-1 gap-1"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    Inserir
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center p-4">
                <div className="text-center">
                  <FileText className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                  <p className="text-sm text-muted-foreground">
                    Selecione um template da lista
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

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
      </SheetContent>
    </Sheet>
  );
}
