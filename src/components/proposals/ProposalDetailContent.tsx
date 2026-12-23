import { useState, useEffect, useMemo } from "react";
import { getPublicBaseUrl } from "@/utils/getPublicDomain";
import { useNavigate } from "@/lib/router-compat";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Eye,
  Send,
  Copy,
  ExternalLink,
  History,
  Activity,
  Loader2,
  FileText,
  Building2,
  User,
  Euro,
  Pencil,
  Save,
  X,
  TrendingUp,
  UserCheck,
  FileSearch,
  ArrowLeft,
} from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { toast } from "sonner";
import { POSProposalItemsEditor } from "./POSProposalItemsEditor";
import { ProposalClientSection } from "./ProposalClientSection";
import { ProposalConditionsSection, type ConditionsData } from "./ProposalConditionsSection";
import { ProposalScopeSection, type ScopeData } from "./ProposalScopeSection";
import { ProposalTimelineSection, type TimelineData } from "./ProposalTimelineSection";
import { ProposalReferencesSection, type ReferencesData } from "./ProposalReferencesSection";
import { ProposalStepNavigation } from "./ProposalStepNavigation";
import { ProposalViewToggle } from "./ProposalViewToggle";
import { ProposalInternalView } from "./ProposalInternalView";
import { ProposalChangeRequestDialog } from "./ProposalChangeRequestDialog";
import { ProposalClientDocument } from "./ProposalClientDocument";
import { ProposalDocumentPreviewDialog } from "./ProposalDocumentPreviewDialog";
import { ProposalToRenewalCTA } from "./ProposalToRenewalCTA";
import { ProposalToRentalCTA } from "./ProposalToRentalCTA";
import { VoiceProposalAssistant, type VoiceScopeResult, type VoiceTimelineResult, type VoiceConditionsResult, type VoiceReferencesResult } from "./VoiceProposalAssistant";
import { ProposalNarrationButton } from "@/components/voice/ProposalNarrationButton";
import { PAYMENT_CONDITIONS, type ClientType } from "./proposalConstants";
import {
  useProposal,
  useProposalVersions,
  useProposalActivity,
  usePublishProposal,
  useUpdateProposal,
  useProposalItems,
  useToggleProposalItem,
} from "@/hooks/useProposals";
import { useProposalAI } from "@/hooks/useProposalAI";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceMembers } from "@/hooks/useWorkspaceMembers";
import { supabase } from "@/integrations/supabase/client";
import type { ProposalStatus } from "@/types/proposal";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsMobile } from "@/hooks/use-mobile";
import { proposalTotals } from "@/lib/pricing/proposalPricing";

interface ProposalDetailContentProps {
  proposalId: string;
  renderMode: "dialog" | "page";
  onClose?: (() => void) | undefined;
}

const statusConfig: Record<ProposalStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; className?: string | undefined }> = {
  draft: { label: "Rascunho", variant: "secondary" },
  published: { label: "Publicada", variant: "default", className: "bg-blue-500 hover:bg-blue-600" },
  accepted: { label: "Aceite", variant: "default", className: "bg-green-500 hover:bg-green-600" },
  expired: { label: "Expirada", variant: "destructive" },
  rejected: { label: "Rejeitada", variant: "destructive" },
};

const DEFAULT_SCOPE_DATA: ScopeData = {
  objectives: "",
  deliverables: [],
  exclusions: [],
  assumptions: "",
};

const DEFAULT_TIMELINE_DATA: TimelineData = {
  phases: [],
  startDate: undefined,
};

const DEFAULT_REFERENCES_DATA: ReferencesData = {
  projects: [],
  testimonial: { quote: "", author: "", company: "", role: "" },
  certifications: [],
};

export function ProposalDetailContent({
  proposalId,
  renderMode,
  onClose,
}: ProposalDetailContentProps) {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [mode, setMode] = useState<"view" | "edit">("view");
  const [currentStep, setCurrentStep] = useState(0);
  const [viewMode, setViewMode] = useState<"internal" | "client">("internal");
  const [showDocumentPreview, setShowDocumentPreview] = useState(false);
  const [workspaceData, setWorkspaceData] = useState<Record<string, unknown> | null>(null);
  const [activeViewTab, setActiveViewTab] = useState<"preview" | "versions" | "activity">("preview");
  const { currentWorkspace } = useWorkspace();
  const queryClient = useQueryClient();
  
  // Edit form state
  const [editTitle, setEditTitle] = useState("");
  const [editPrice, setEditPrice] = useState<number | null>(null);
  const [editCtaText, setEditCtaText] = useState("");
  const [editCtaColor, setEditCtaColor] = useState("");
  
  // Client data state
  const [clientData, setClientData] = useState({
    clientType: "contact" as ClientType,
    contactId: null as string | null,
    companyId: null as string | null,
    leadId: null as string | null,
    billingName: "",
    billingNif: "",
    billingAddress: "",
  });
  
  // Conditions data state
  const [conditionsData, setConditionsData] = useState<ConditionsData>({
    paymentConditions: "30_dias",
    customPaymentConditions: "",
    validityDays: 30,
    notes: "",
    currency: "EUR",
  });

  // New section states
  const [scopeData, setScopeData] = useState<ScopeData>(DEFAULT_SCOPE_DATA);
  const [timelineData, setTimelineData] = useState<TimelineData>(DEFAULT_TIMELINE_DATA);
  const [referencesData, setReferencesData] = useState<ReferencesData>(DEFAULT_REFERENCES_DATA);
  const [showChangeRequestDialog, setShowChangeRequestDialog] = useState(false);

  const { data: proposal, isLoading } = useProposal(proposalId);
  const { data: versions } = useProposalVersions(proposalId);
  const { data: activity } = useProposalActivity(proposalId);
  const { data: proposalItems } = useProposalItems(proposalId);
  const { data: workspaceMembers } = useWorkspaceMembers();
  const publishProposal = usePublishProposal();
  const updateProposal = useUpdateProposal();
  const toggleItem = useToggleProposalItem();

  // AI Hook
  const {
    generateScope,
    generateTimeline,
    suggestConditions,
    suggestReferences,
    isGeneratingScope,
    isGeneratingTimeline,
    isSuggestingConditions,
    isSuggestingReferences,
  } = useProposalAI();
  
  // Calculate real total from items
  const enabledItems = proposalItems?.filter(item => item.is_enabled !== false) || [];
  const calculatedTotal = enabledItems.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  
  // Calculate costs and margin from enabled items
  const totalCost = enabledItems.reduce((sum, item) => {
    const directCost = item.cost_snapshot ?? 0;
    const opCost = item.operational_cost_snapshot ?? 0;
    return sum + ((directCost + opCost) * item.quantity);
  }, 0);
  const totalMargin = calculatedTotal - totalCost;
  const marginPct = calculatedTotal > 0 ? (totalMargin / calculatedTotal) * 100 : 0;
  
  // Use calculated total when items exist, otherwise proposal.price
  const displayPrice = proposalItems && proposalItems.length > 0 
    ? proposalTotals(enabledItems).total
    : proposal?.price;
  
  // Auto-sync proposals.price when discrepancy detected
  useEffect(() => {
    if (proposalItems && proposalItems.length > 0 && proposal && !updateProposal.isPending) {
      const storedPrice = proposal.price || 0;
      if (Math.abs(calculatedTotal - storedPrice) > 0.01) {
        updateProposal.mutate({
          id: proposalId,
          price: calculatedTotal,
        });
      }
    }
  }, [proposalItems, proposal?.price, calculatedTotal, proposalId]);
  
  // Handle item toggle
  const handleItemToggle = (itemId: string, isEnabled: boolean) => {
    toggleItem.mutate({ itemId, isEnabled, proposalId });
  };

  // Handle accept proposal
  const handleAcceptProposal = async () => {
    if (!proposal) return;
    try {
      await updateProposal.mutateAsync({
        id: proposalId,
        status: "accepted",
      });
      toast.success("Proposta aceite com sucesso!");
    } catch {
      toast.error("Erro ao aceitar a proposta.");
    }
  };

  // Handle change request
  const handleChangeRequest = async (message: string) => {
    if (!proposal || !currentWorkspace) return;
    try {
      await supabase.from("proposal_activity_logs").insert({
        proposal_id: proposalId,
        workspace_id: currentWorkspace.id,
        action: "change_requested",
        details: { message },
      });
      await updateProposal.mutateAsync({
        id: proposalId,
        status: "draft",
      });
      queryClient.invalidateQueries({ queryKey: ["proposal-activity", proposalId] });
      toast.success("Pedido de alteração registado. A proposta voltou a rascunho.");
    } catch {
      toast.error("Erro ao registar o pedido de alteração.");
    }
  };
  
  // Handle item price change
  const handleItemPriceChange = async (itemId: string, price: number) => {
    try {
      const { error } = await supabase
        .from("proposal_items")
        .update({ unit_price: price })
        .eq("id", itemId);
      
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["proposal-items", proposalId] });
    } catch (error: any) {
      toast.error(`Erro ao atualizar preço: ${error.message}`);
    }
  };
  
  // Handle item quantity change
  const handleItemQuantityChange = async (itemId: string, quantity: number) => {
    if (quantity < 1) return;
    try {
      const { error } = await supabase
        .from("proposal_items")
        .update({ quantity })
        .eq("id", itemId);
      
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["proposal-items", proposalId] });
    } catch (error: any) {
      toast.error(`Erro ao atualizar quantidade: ${error.message}`);
    }
  };

  // Handle item name change
  const handleItemNameChange = async (itemId: string, name: string) => {
    try {
      const { error } = await supabase
        .from("proposal_items")
        .update({ name })
        .eq("id", itemId);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["proposal-items", proposalId] });
    } catch (error: any) {
      toast.error(`Erro ao atualizar nome: ${error.message}`);
    }
  };

  // Handle item description change
  const handleItemDescriptionChange = async (itemId: string, description: string) => {
    try {
      const { error } = await supabase
        .from("proposal_items")
        .update({ description })
        .eq("id", itemId);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["proposal-items", proposalId] });
    } catch (error: any) {
      toast.error(`Erro ao atualizar descrição: ${error.message}`);
    }
  };

  // Handle item discount change
  const handleItemDiscountChange = async (itemId: string, discount: number | undefined) => {
    try {
      // Find the item to calculate discounted price
      const item = proposalItems?.find(i => i.id === itemId);
      if (!item) return;
      const originalPrice = (item as any).original_unit_price ?? item.unit_price;
      const newPrice = discount ? originalPrice * (1 - discount / 100) : originalPrice;
      const { error } = await supabase
        .from("proposal_items")
        .update({ unit_price: newPrice })
        .eq("id", itemId);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["proposal-items", proposalId] });
    } catch (error: any) {
      toast.error(`Erro ao atualizar desconto: ${error.message}`);
    }
  };
  
  // Initialize edit form when proposal loads or when switching to edit mode
  const initializeEditForm = () => {
    if (proposal) {
      setEditTitle(proposal.title);
      setEditPrice(proposal.price);
      setEditCtaText(proposal.cta_text);
      setEditCtaColor(proposal.cta_color);
      
      // Initialize client data
      const hasCompany = !!proposal.company_id;
      const oppLead = (proposal as any).lead ?? proposal.opportunity?.lead;
      const useLead = !proposal.company_id && !proposal.contact_id && !!oppLead;
      setClientData({
        clientType: hasCompany ? "company" : useLead ? "lead" : "contact",
        contactId: proposal.contact_id,
        companyId: proposal.company_id,
        leadId: useLead ? oppLead!.id : null,
        billingName: proposal.contact?.name || proposal.company?.name || (useLead ? oppLead!.name : "") || "",
        billingNif: proposal.billing_nif || proposal.contact?.tax_id || proposal.company?.tax_id || "",
        billingAddress: proposal.billing_address || proposal.contact?.address || proposal.company?.address || "",
      });
      
      // Initialize conditions data
      const paymentValue = proposal.payment_conditions || "30_dias";
      const isCustom = !PAYMENT_CONDITIONS.some(p => p.value === paymentValue);
      setConditionsData({
        paymentConditions: isCustom ? "custom" : paymentValue,
        customPaymentConditions: isCustom ? paymentValue : "",
        validityDays: proposal.validity_days || 30,
        notes: proposal.notes || "",
        currency: proposal.currency || "EUR",
        priceDisplay: ((proposal.styles as any)?.price_display === "total_only" ? "total_only" : "detailed"),
      });

      // Initialize new section data from JSONB columns
      const proposalAny = proposal as any;
      if (proposalAny.scope_data && typeof proposalAny.scope_data === 'object') {
        setScopeData({ ...DEFAULT_SCOPE_DATA, ...proposalAny.scope_data });
      } else {
        setScopeData(DEFAULT_SCOPE_DATA);
      }
      
      if (proposalAny.timeline_data && Array.isArray(proposalAny.timeline_data)) {
        setTimelineData({ phases: proposalAny.timeline_data, startDate: undefined });
      } else if (proposalAny.timeline_data && typeof proposalAny.timeline_data === 'object') {
        setTimelineData({ ...DEFAULT_TIMELINE_DATA, ...proposalAny.timeline_data });
      } else {
        setTimelineData(DEFAULT_TIMELINE_DATA);
      }
      
      if (proposalAny.references_data && typeof proposalAny.references_data === 'object') {
        setReferencesData({ ...DEFAULT_REFERENCES_DATA, ...proposalAny.references_data });
      } else {
        setReferencesData(DEFAULT_REFERENCES_DATA);
      }
    }
  };
  
  // Initialize when proposal loads
  useEffect(() => {
    if (proposal && mode === "view") {
      initializeEditForm();
    }
  }, [proposal]);
  
  // Fetch workspace data for client document
  useEffect(() => {
    const fetchWorkspaceData = async () => {
      if (!currentWorkspace?.id) return;
      const { data } = await supabase
        .from("workspaces")
        .select("*, logo_url, company_iban, signature_name, signature_title, payment_info")
        .eq("id", currentWorkspace.id)
        .single();
      if (data) {
        setWorkspaceData(data);
      }
    };
    fetchWorkspaceData();
  }, [currentWorkspace?.id]);
  
  const handleStartEditing = () => {
    initializeEditForm();
    setMode("edit");
    setCurrentStep(0);
  };
  
  const handleCancelEdit = () => {
    setMode("view");
    setCurrentStep(0);
  };
  
  const handleSaveEdit = async () => {
    if (!proposal) return;
    
    const paymentConditionsValue = conditionsData.paymentConditions === "custom" 
      ? conditionsData.customPaymentConditions 
      : conditionsData.paymentConditions;
    
    try {
      const { error } = await supabase
        .from("proposals")
        .update({
          title: editTitle,
          price: editPrice,
          cta_text: editCtaText,
          cta_color: editCtaColor,
          contact_id: clientData.clientType === "contact" ? clientData.contactId : null,
          company_id: clientData.clientType === "company" ? clientData.companyId : null,
          lead_id: clientData.clientType === "lead" ? clientData.leadId : null,
          billing_nif: clientData.billingNif || null,
          billing_address: clientData.billingAddress || null,
          payment_conditions: paymentConditionsValue || null,
          validity_days: conditionsData.validityDays,
          notes: conditionsData.notes || null,
          currency: conditionsData.currency,
          styles: { ...((proposal.styles as any) || {}), price_display: conditionsData.priceDisplay || "detailed" } as any,
          scope_data: JSON.parse(JSON.stringify(scopeData)) as any,
          timeline_data: JSON.parse(JSON.stringify(timelineData.phases)) as any,
          references_data: JSON.parse(JSON.stringify(referencesData)) as any,
        })
        .eq("id", proposal.id);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ["proposals"] });
      queryClient.invalidateQueries({ queryKey: ["proposal", proposalId] });
      
      toast.success("Proposta atualizada!");
      setMode("view");
      setCurrentStep(0);
    } catch (error: any) {
      toast.error(`Erro ao atualizar proposta: ${error.message}`);
    }
  };

  const getPublicUrl = (slug: string) => {
    return `${getPublicBaseUrl()}/p/${slug}`;
  };

  const handleCopyLink = () => {
    if (proposal) {
      navigator.clipboard.writeText(getPublicUrl(proposal.slug));
      toast.success("Link copiado!");
    }
  };

  const handlePublish = async () => {
    if (proposal) {
      await publishProposal.mutateAsync(proposal.id);
    }
  };
  
  const handleAssignedToChange = async (userId: string) => {
    if (proposal) {
      await updateProposal.mutateAsync({
        id: proposal.id,
        assigned_to: userId === "_none" ? null : userId,
      });
    }
  };

  const formatCurrency = (value: number | null, currency?: string) => {
    if (!value) return "-";
    return new Intl.NumberFormat("pt-PT", {
      style: "currency",
      currency: currency || "EUR",
    }).format(value);
  };

  // Completed steps tracking
  const completedSteps = useMemo(() => {
    const completed = new Set<number>();
    if (proposalItems && proposalItems.length > 0) completed.add(0);
    if (scopeData.objectives || scopeData.deliverables.length > 0) completed.add(1);
    if (timelineData.phases.length > 0) completed.add(2);
    if (conditionsData.paymentConditions) completed.add(3);
    if (referencesData.projects.length > 0 || referencesData.testimonial.quote) completed.add(4);
    if (clientData.contactId || clientData.companyId || clientData.leadId) completed.add(5);
    return completed;
  }, [proposalItems, scopeData, timelineData, conditionsData, referencesData, clientData]);

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      navigate("/dashboard/proposals");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!proposal) return null;

  const statusInfo = statusConfig[proposal.status];

  // Render step content
  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="h-full">
            <POSProposalItemsEditor 
              proposalId={proposalId}
              currency={conditionsData.currency || proposal?.currency || "EUR"}
              onSaved={async () => {
                await queryClient.refetchQueries({ 
                  queryKey: ["proposal", proposalId] 
                });
              }}
            />
          </div>
        );
      case 1:
        return (
          <ScrollArea className="h-full">
            <div className="max-w-3xl mx-auto p-1">
              <ProposalScopeSection
                data={scopeData}
                onChange={setScopeData}
                disabled={mode !== "edit"}
                onGenerateWithAI={async () => {
                  const proposalData = {
                    id: proposalId,
                    title: proposal?.title || "",
                    price: displayPrice || 0,
                    status: proposal?.status || "draft",
                    items: proposalItems?.map(i => ({
                      name: i.name,
                      quantity: i.quantity,
                      unit_price: i.unit_price,
                      description: i.description || undefined,
                    })) || [],
                  };
                  const result = await generateScope(proposalData);
                  if (result) {
                    setScopeData({
                      objectives: result.objectives,
                      deliverables: result.deliverables,
                      exclusions: result.exclusions,
                      assumptions: result.assumptions,
                      isAIGenerated: true,
                    });
                    toast.success("Âmbito gerado com sucesso!");
                  }
                }}
                isGenerating={isGeneratingScope}
              />
            </div>
          </ScrollArea>
        );
      case 2:
        return (
          <ScrollArea className="h-full">
            <div className="max-w-3xl mx-auto p-1">
              <ProposalTimelineSection
                data={timelineData}
                onChange={setTimelineData}
                disabled={mode !== "edit"}
                onGenerateWithAI={async () => {
                  const proposalData = {
                    id: proposalId,
                    title: proposal?.title || "",
                    price: displayPrice || 0,
                    status: proposal?.status || "draft",
                    items: proposalItems?.map(i => ({
                      name: i.name,
                      quantity: i.quantity,
                      unit_price: i.unit_price,
                    })) || [],
                  };
                  const result = await generateTimeline(proposalData, scopeData);
                  if (result) {
                    setTimelineData({
                      phases: result.phases.map((p, i) => ({
                        id: `ai-${i}`,
                        type: p.type,
                        title: p.title,
                        duration: p.duration,
                        week: p.week,
                        description: p.description,
                      })),
                      isAIGenerated: true,
                    });
                    toast.success("Cronograma gerado com sucesso!");
                  }
                }}
                isGenerating={isGeneratingTimeline}
              />
            </div>
          </ScrollArea>
        );
      case 3:
        return (
          <ScrollArea className="h-full">
            <div className="max-w-2xl mx-auto p-1">
              <ProposalConditionsSection
                data={conditionsData}
                onChange={setConditionsData}
                createdAt={proposal?.created_at}
                disabled={mode !== "edit"}
                onGenerateWithAI={async () => {
                  const proposalData = {
                    id: proposalId,
                    title: proposal?.title || "",
                    price: displayPrice || 0,
                    status: proposal?.status || "draft",
                    items: proposalItems?.map(i => ({
                      name: i.name,
                      quantity: i.quantity,
                      unit_price: i.unit_price,
                    })) || [],
                  };
                  const result = await suggestConditions(proposalData);
                  if (result) {
                    const isCustom = !PAYMENT_CONDITIONS.some(p => p.value === result.paymentConditions);
                    setConditionsData(prev => ({
                      ...prev,
                      paymentConditions: isCustom ? "custom" : result.paymentConditions,
                      customPaymentConditions: isCustom ? result.paymentConditions : "",
                      validityDays: result.validityDays,
                      notes: result.notes,
                      isAIGenerated: true,
                    }));
                    toast.success("Condições sugeridas com sucesso!");
                  }
                }}
                isGenerating={isSuggestingConditions}
              />
            </div>
          </ScrollArea>
        );
      case 4:
        return (
          <ScrollArea className="h-full">
            <div className="max-w-4xl mx-auto p-1">
              <ProposalReferencesSection
                data={referencesData}
                onChange={setReferencesData}
                disabled={mode !== "edit"}
                onGenerateWithAI={async () => {
                  const proposalData = {
                    id: proposalId,
                    title: proposal?.title || "",
                    price: displayPrice || 0,
                    status: proposal?.status || "draft",
                    items: proposalItems?.map(i => ({
                      name: i.name,
                      quantity: i.quantity,
                      unit_price: i.unit_price,
                    })) || [],
                  };
                  const result = await suggestReferences(proposalData);
                  if (result) {
                    setReferencesData({
                      projects: result.projects.map((p, i) => ({
                        id: `ai-${i}`,
                        title: p.title,
                        description: p.description,
                      })),
                      testimonial: result.testimonial,
                      certifications: result.certifications,
                      isAIGenerated: true,
                    });
                    toast.success("Referências sugeridas com sucesso!");
                  }
                }}
                isGenerating={isSuggestingReferences}
              />
            </div>
          </ScrollArea>
        );
      case 5:
        return (
          <ScrollArea className="h-full">
            <div className="max-w-2xl mx-auto p-1">
              <ProposalClientSection
                data={clientData}
                onChange={(d) => setClientData({ ...d, leadId: d.leadId ?? null })}
                disabled={mode !== "edit"}
              />
            </div>
          </ScrollArea>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <div className={cn(
        "flex flex-col",
        renderMode === "dialog" ? "h-full" : "h-[calc(100vh-4rem)]"
      )}>
        {/* Compact Header */}
        <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-background border-b shrink-0">
          <div className="px-4 md:px-6 py-3">
            <div className="flex items-center justify-between gap-4">
              {/* Left: Back button (page mode) + Title and Status */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {renderMode === "page" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClose}
                    className="shrink-0 -ml-2"
                  >
                    <ArrowLeft className="h-4 w-4 mr-1" />
                    Voltar
                  </Button>
                )}
                <div className="p-1.5 rounded-lg bg-primary/10 shrink-0">
                  <FileText className="h-4 w-4 text-primary" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base md:text-lg font-semibold text-foreground truncate">
                      {proposal.title}
                    </h2>
                    <Badge 
                      variant={statusInfo.variant} 
                      className={cn("font-medium shrink-0", statusInfo.className)}
                    >
                      {statusInfo.label}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground mt-0.5">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span 
                          className={cn(
                            "flex items-center gap-1",
                            proposal.opportunity?.id && "cursor-pointer hover:text-primary transition-colors"
                          )}
                          onClick={() => proposal.opportunity?.id && navigate(`/dashboard/opportunities/${proposal.opportunity.id}`)}
                        >
                          <Building2 className="h-3 w-3" />
                          {proposal.opportunity?.title || "-"}
                          {proposal.opportunity?.id && <ExternalLink className="h-2.5 w-2.5 opacity-60" />}
                        </span>
                      </TooltipTrigger>
                      {proposal.opportunity?.id && <TooltipContent>Ver Oportunidade</TooltipContent>}
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span 
                          className={cn(
                            "flex items-center gap-1",
                            (proposal.company?.id || proposal.contact?.id) && "cursor-pointer hover:text-primary transition-colors"
                          )}
                          onClick={() => {
                            if (proposal.company?.id) {
                              navigate(`/dashboard/companies/${proposal.company.id}`);
                            } else if (proposal.contact?.id) {
                              navigate(`/dashboard/contacts/${proposal.contact.id}`);
                            }
                          }}
                        >
                          <User className="h-3 w-3" />
                          {proposal.company?.name || proposal.contact?.name || proposal.opportunity?.lead?.name || "-"}
                          {(proposal.company?.id || proposal.contact?.id) && <ExternalLink className="h-2.5 w-2.5 opacity-60" />}
                        </span>
                      </TooltipTrigger>
                      {(proposal.company?.id || proposal.contact?.id) && <TooltipContent>Ver Ficha CRM</TooltipContent>}
                    </Tooltip>
                    <span className="flex items-center gap-1 font-semibold text-primary">
                      <Euro className="h-3 w-3" />
                      {formatCurrency(displayPrice ?? null, proposal.currency)}
                    </span>
                    {proposalItems && proposalItems.length > 0 && (
                      <span className={cn(
                        "flex items-center gap-1",
                        marginPct >= 30 ? "text-green-600" : "text-red-600"
                      )}>
                        <TrendingUp className="h-3 w-3" />
                        {marginPct.toFixed(0)}% margem
                      </span>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Right: Actions */}
              <div className="flex items-center gap-2 shrink-0">
                {/* Voice Assistant */}
                {mode === "edit" && (
                  <VoiceProposalAssistant
                    proposalData={{
                      id: proposalId,
                      title: proposal?.title || "",
                      price: displayPrice || 0,
                      items: proposalItems?.map(i => ({
                        name: i.name,
                        quantity: i.quantity,
                        unit_price: i.unit_price,
                      })) || [],
                    }}
                    onScopeGenerated={(result: VoiceScopeResult) => {
                      setScopeData({
                        objectives: result.objectives,
                        deliverables: result.deliverables,
                        exclusions: result.exclusions,
                        assumptions: result.assumptions,
                        isAIGenerated: true,
                      });
                      setCurrentStep(1);
                      toast.success("Âmbito gerado por voz!");
                    }}
                    onTimelineGenerated={(result: VoiceTimelineResult) => {
                      setTimelineData({
                        phases: result.phases.map((p, idx) => ({
                          id: `voice-${idx}`,
                          type: p.type,
                          title: p.title,
                          duration: p.duration,
                          week: p.week,
                          description: p.description,
                        })),
                        isAIGenerated: true,
                      });
                      setCurrentStep(2);
                      toast.success("Cronograma gerado por voz!");
                    }}
                    onConditionsGenerated={(result: VoiceConditionsResult) => {
                      const isCustom = !PAYMENT_CONDITIONS.some(p => p.value === result.paymentConditions);
                      setConditionsData(prev => ({
                        ...prev,
                        paymentConditions: isCustom ? "custom" : result.paymentConditions,
                        customPaymentConditions: isCustom ? result.paymentConditions : "",
                        validityDays: result.validityDays,
                        notes: result.notes,
                        isAIGenerated: true,
                      }));
                      setCurrentStep(3);
                      toast.success("Condições geradas por voz!");
                    }}
                    onReferencesGenerated={(result: VoiceReferencesResult) => {
                      setReferencesData({
                        projects: result.projects.map((p, idx) => ({
                          id: `voice-${idx}`,
                          title: p.title,
                          description: p.description,
                        })),
                        testimonial: { ...result.testimonial, role: result.testimonial.role || "" },
                        certifications: result.certifications,
                        isAIGenerated: true,
                      });
                      setCurrentStep(4);
                      toast.success("Referências geradas por voz!");
                    }}
                  />
                )}

                {/* Account Manager Select */}
                <Select
                  value={proposal.assigned_to || "_none"}
                  onValueChange={handleAssignedToChange}
                >
                  <SelectTrigger className="w-auto h-8 text-xs border-muted gap-1 hidden md:flex">
                    <UserCheck className="h-3.5 w-3.5" />
                    <SelectValue>
                      {proposal.assigned_to_profile ? (
                        <span className="truncate max-w-24">{proposal.assigned_to_profile.full_name || proposal.assigned_to_profile.email}</span>
                      ) : (
                        "Responsável"
                      )}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_none">Nenhum</SelectItem>
                    {workspaceMembers?.map((member) => (
                      <SelectItem key={member.user_id} value={member.user_id}>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-5 w-5">
                            <AvatarImage src={member.profile?.avatar_url || undefined} />
                            <AvatarFallback className="text-[10px]">
                              {member.profile?.full_name?.charAt(0) || "?"}
                            </AvatarFallback>
                          </Avatar>
                          <span>{member.profile?.full_name || member.profile?.email}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {mode === "view" ? (
                  <>
                    {proposalItems && proposalItems.length > 0 && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setShowDocumentPreview(true)}
                        className="hidden md:flex"
                      >
                        <FileSearch className="h-4 w-4 mr-1" />
                        Pré-visualizar
                      </Button>
                      )}
                    <ProposalNarrationButton proposalId={proposalId} compact />
                    {(proposal.status === "draft" || proposal.status === "published") && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={handleStartEditing}
                      >
                        <Pencil className="h-4 w-4 mr-1" />
                        <span className="hidden md:inline">Editar</span>
                      </Button>
                    )}
                    {proposal.status === "draft" && (
                      <Button 
                        onClick={handlePublish} 
                        disabled={publishProposal.isPending}
                        size="sm"
                        className="bg-primary hover:bg-primary/90"
                      >
                        {publishProposal.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <Send className="h-4 w-4 mr-1" />
                            <span className="hidden md:inline">Publicar</span>
                          </>
                        )}
                      </Button>
                    )}
                    {proposal.status === "published" && (
                      <>
                        <Button variant="outline" size="sm" onClick={handleCopyLink}>
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(getPublicUrl(proposal.slug), "_blank")}
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                    {proposal.status === "accepted" && (
                      <>
                        <ProposalToRenewalCTA 
                          proposal={proposal as any} 
                          proposalItems={(proposalItems?.map(i => ({
                            id: i.id,
                            name: i.name,
                            quantity: i.quantity,
                            unit_price: i.unit_price,
                            cost_price: (i as any).cost_price,
                            description: i.description,
                            product_id: i.product_id,
                            product: i.product,
                          })) || []) as never}
                        />
                        <ProposalToRentalCTA
                          proposal={proposal as any}
                          proposalItems={(proposalItems?.map(i => ({
                            id: i.id,
                            name: i.name,
                            quantity: i.quantity,
                            unit_price: i.unit_price,
                            cost_price: (i as any).cost_price,
                            description: i.description,
                            product_id: i.product_id,
                          })) || []) as never}
                        />
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={handleCancelEdit}
                    >
                      <X className="h-4 w-4 mr-1" />
                      <span className="hidden md:inline">Cancelar</span>
                    </Button>
                    <Button 
                      size="sm" 
                      onClick={handleSaveEdit}
                      disabled={updateProposal.isPending}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {updateProposal.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-1" />
                          <span className="hidden md:inline">Guardar</span>
                        </>
                      )}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {mode === "edit" ? (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="px-4 md:px-6 py-4 border-b bg-muted/30 shrink-0">
                <ProposalStepNavigation
                  currentStep={currentStep}
                  onStepChange={setCurrentStep}
                  completedSteps={completedSteps}
                />
              </div>
              <div className="flex-1 min-h-0 p-4 md:p-6 overflow-hidden">
                {renderStepContent()}
              </div>
            </div>
          ) : (
            <Tabs
              value={activeViewTab}
              onValueChange={(v) => setActiveViewTab(v as "preview" | "versions" | "activity")}
              className="flex-1 flex flex-col min-h-0"
            >
              <div className="flex items-center justify-between px-4 md:px-6 py-3 border-b bg-muted/30 shrink-0">
                <TabsList className="bg-transparent p-0 h-auto gap-1">
                  <TabsTrigger 
                    value="preview"
                    className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full px-4 py-1.5"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Visualização
                  </TabsTrigger>
                  <TabsTrigger 
                    value="versions"
                    className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full px-4 py-1.5"
                  >
                    <History className="h-4 w-4 mr-2" />
                    Versões ({versions?.length || 0})
                  </TabsTrigger>
                  <TabsTrigger 
                    value="activity"
                    className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full px-4 py-1.5"
                  >
                    <Activity className="h-4 w-4 mr-2" />
                    Atividade
                  </TabsTrigger>
                </TabsList>

                {activeViewTab === "preview" && (
                  <ProposalViewToggle 
                    viewMode={viewMode} 
                    onChange={setViewMode} 
                  />
                )}
              </div>

              <TabsContent value="preview" className="flex-1 min-h-0 mt-0 p-4 md:p-6 bg-muted/20">
                <ScrollArea className="h-full">
                  {viewMode === "internal" ? (
                    <ProposalInternalView
                      proposal={proposal}
                      items={proposalItems?.map(item => ({
                        id: item.id,
                        name: item.name,
                        description: item.description,
                        quantity: item.quantity,
                        unit_price: item.unit_price,
                        total_price: item.total_price || (item.quantity * item.unit_price),
                        product: item.product,
                        is_enabled: item.is_enabled,
                        cost_snapshot: item.cost_snapshot,
                        operational_cost_snapshot: item.operational_cost_snapshot,
                        product_id: item.product_id,
                        product_status: item.product?.status,
                        sku: item.product?.sku,
                      }))}
                      onItemToggle={handleItemToggle}
                      onQuantityChange={handleItemQuantityChange}
                      onPriceChange={handleItemPriceChange}
                      onNameChange={handleItemNameChange}
                      onDescriptionChange={handleItemDescriptionChange}
                      onDiscountChange={handleItemDiscountChange}
                      onAccept={handleAcceptProposal}
                      onRequestChange={() => setShowChangeRequestDialog(true)}
                    />
                  ) : (
                    <ProposalClientDocument
                      proposal={proposal}
                      items={proposalItems?.map(item => {
                        const productImages = item.product?.images;
                        const primaryIndex = item.product?.primary_image_index ?? 0;
                        const imageUrl = productImages && productImages.length > 0 
                          ? productImages[primaryIndex] || productImages[0]
                          : null;
                        
                        return {
                          id: item.id,
                          name: item.name,
                          description: item.description,
                          quantity: item.quantity,
                          unit_price: item.unit_price,
                          total_price: item.total_price || (item.quantity * item.unit_price),
                          product: item.product,
                          is_enabled: item.is_enabled,
                          image_url: imageUrl,
                        };
                      })}
                      workspace={workspaceData as Record<string, unknown> & { id: string; name: string }}
                    />
                  )}
                </ScrollArea>
              </TabsContent>

              <TabsContent value="versions" className="flex-1 min-h-0 mt-0 p-4 md:p-6">
                <ScrollArea className="h-full">
                  <div className="space-y-3 max-w-2xl mx-auto">
                    {versions?.map((version) => (
                      <Card key={version.id} className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">Versão {version.version}</p>
                            <p className="text-sm text-muted-foreground">
                              {version.change_summary}
                            </p>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(version.created_at), "dd/MM/yyyy HH:mm", {
                              locale: pt,
                            })}
                          </p>
                        </div>
                      </Card>
                    ))}
                    {(!versions || versions.length === 0) && (
                      <p className="text-center text-muted-foreground py-8">
                        Nenhuma versão registrada.
                      </p>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="activity" className="flex-1 min-h-0 mt-0 p-4 md:p-6">
                <ScrollArea className="h-full">
                  <div className="space-y-3 max-w-2xl mx-auto">
                    {activity?.map((log) => (
                      <Card key={log.id} className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium capitalize">{log.action}</p>
                            {log.details && (
                              <p className="text-sm text-muted-foreground">
                                {JSON.stringify(log.details)}
                              </p>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(log.created_at), "dd/MM/yyyy HH:mm", {
                              locale: pt,
                            })}
                          </p>
                        </div>
                      </Card>
                    ))}
                    {(!activity || activity.length === 0) && (
                      <p className="text-center text-muted-foreground py-8">
                        Nenhuma atividade registrada.
                      </p>
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>

      {/* Full-screen Document Preview Dialog */}
      {proposalItems && (
        <ProposalDocumentPreviewDialog
          open={showDocumentPreview}
          onOpenChange={setShowDocumentPreview}
          proposal={proposal}
          items={proposalItems.map(item => {
            const productImages = item.product?.images;
            const primaryIndex = item.product?.primary_image_index ?? 0;
            const imageUrl = productImages && productImages.length > 0 
              ? productImages[primaryIndex] || productImages[0]
              : null;
            
            return {
              id: item.id,
              name: item.name,
              description: item.description || "",
              quantity: item.quantity,
              unit_price: item.unit_price,
              total_price: item.quantity * item.unit_price,
              product: item.product,
              is_enabled: item.is_enabled,
              image_url: imageUrl,
            };
          })}
          workspace={workspaceData as any}
          scopeData={scopeData}
          timelineData={timelineData}
          referencesData={referencesData}
        />
      )}

      <ProposalChangeRequestDialog
        open={showChangeRequestDialog}
        onOpenChange={setShowChangeRequestDialog}
        onSubmit={handleChangeRequest}
      />
    </>
  );
}
