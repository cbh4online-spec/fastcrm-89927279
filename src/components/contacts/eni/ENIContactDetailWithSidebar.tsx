import { UnifiedCallMenu } from "@/components/communications/UnifiedCallMenu";
import { ZapiCallButton } from "@/components/whatsapp-pro/ZapiCallButton";
import { CloudtalkCallHistory } from "@/components/integrations/CloudtalkCallHistory";
import { CloudtalkCallButton } from "@/components/integrations/CloudtalkCallButton";
import { WascriptContactToolsGate } from "@/components/whatsapp-pro/WascriptContactToolsGate";
import { ContactEssentialsCard } from "./ContactEssentialsCard";
import { EnsiContactCard } from "@/components/contacts/EnsiContactCard";
import { useWhatsAppStopSignals } from "@/hooks/useWhatsAppStopSignals";
import { resolveWhatsAppAvailability } from "@/lib/whatsapp/availability";
import { useState, useCallback, useEffect, useMemo } from "react";
import { socialMessageUrl } from '@/lib/social/socialProfiles';
import { Link, useNavigate, useParams } from "@/lib/router-compat";
import { useTranslation } from "react-i18next";
import { useContacts } from "@/hooks/useContacts";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PageBreadcrumbs } from "@/components/layout/PageBreadcrumbs";
import { ArrowLeft, Trash2, User, Clock, Building2, Shield, Sparkles, FileText, Mail, UserPlus, MoreHorizontal, GraduationCap } from "lucide-react";
import { LIFECYCLE_STAGE_CONFIG } from "@/types/studentJourney";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { InviteClientDialog } from "@/components/client-users/InviteClientDialog";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { ENIContact, ENTITY_TYPE_LABELS, EntityType } from "./ENIContactTypes";
import { IdentificationSection } from "./sections/IdentificationSection";
import { AddressSection } from "./sections/AddressSection";
import { ProfessionalProfileSection } from "./sections/ProfessionalProfileSection";
import { CommercialProfileSection } from "./sections/CommercialProfileSection";
import { FinancialSection } from "./sections/FinancialSection";
import { CommercialHistorySection } from "./sections/CommercialHistorySection";
import { NotesSection } from "@/components/leads/sections/NotesSection";
import { AIInsightsSection } from "./sections/AIInsightsSection";
import { AIDealInsightPanel } from "@/components/contacts/sections/AIDealInsightPanel";
import { DocumentsSection } from "./sections/DocumentsSection";
import { InvoiceHistorySection } from "./sections/InvoiceHistorySection";
import { AcquiredProductsSection } from "@/components/shared/AcquiredProductsSection";
import { CustomerJourneySection } from "@/components/customer-journey/CustomerJourneySection";
import { AIJourneySuggestionsPanel } from "@/components/customer-journey/AIJourneySuggestionsPanel";
import { EntitySocialMediaAnalysisSection } from "@/components/shared/EntitySocialMediaAnalysisSection";
import { useAnalyzeContact } from "@/hooks/useSmartContacts";
import { useContactPermissions } from "./useContactPermissions";
import { NifLookupResult } from "@/hooks/useNifLookup";
import { cn } from "@/lib/utils";
import { checkDuplicate } from "@/utils/duplicateCheck";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { CreateInvoiceDialog } from "@/components/invoices/CreateInvoiceDialog";
import { EntityHorizontalTabs } from "@/components/entity/EntityHorizontalTabs";
import { EntityDetailsPanel } from "@/components/entity/EntityDetailsPanel";
import { EntityHighlightsGrid } from "@/components/entity/EntityHighlightsGrid";
import { EntitySubTabs } from "@/components/entity/EntitySubTabs";
import { FinancialKPIStrip } from "@/components/shared/FinancialKPIStrip";
import { EntityTeamSection } from "@/components/entity/EntityTeamSection";
import { EntityDocumentsSection } from "@/components/entity/EntityDocumentsSection";
import { InlineHeaderTags } from "@/components/entity/InlineHeaderTags";
import { EditableEntityTitle } from "@/components/entity/EditableEntityTitle";
import { useEntityCounts } from "@/hooks/useEntityCounts";
import { MenuSection } from "@/types/entity";
import { LinkedCompanyCard } from "@/components/contacts/LinkedCompanyCard";
import { EntityCustomFieldsSection } from "@/components/shared/EntityCustomFieldsSection";
import { ActivityProfileBadge, ProfileCustomFieldsSection } from "@/components/activity-profile";
import { useActivityProfileContext } from "@/contexts/ActivityProfileContext";
import { useEntityActivityProfile } from "@/hooks/useActivityProfiles";
import { ContactMessagesSection } from "@/components/messages/ContactMessagesSection";
import { EntityTasksSection } from "@/components/tasks";
import { EntityAutomationSection } from "@/components/automations/EntityAutomationSection";
import { EntityAvatarUpload } from "@/components/shared/EntityAvatarUpload";
import { EntityOpportunitiesSection } from "@/components/opportunities/EntityOpportunitiesSection";
import { EntityCreditProposalsSection } from "@/modules/credit-intermediation/components/EntityCreditProposalsSection";
import { EntityProposalsSection } from "@/components/proposals/EntityProposalsSection";
import { AgentQueueStatus } from "@/components/ai-agents/AgentQueueStatus";
import { EntityMemoryPanel } from "@/components/ai-agents/EntityMemoryPanel";
import { ComposeEmailDialog, EmailHistorySection } from "@/components/email";
import { EntityTimelineSection } from "@/components/timeline";
import { RelationshipsPanel } from "@/components/objects/RelationshipsPanel";
import { ContactOrderNotesSection } from "@/components/contacts/sections/ContactOrderNotesSection";
import { LinkedSourceSummarySection } from "@/components/contacts/sections/LinkedSourceSummarySection";
import { ContactStudentJourneySection } from "@/components/contacts/sections/ContactStudentJourneySection";
import { useContactStudentJourneyProfile } from "@/hooks/useContactStudentJourneyProfile";
import { EntitySchedulingSection } from "@/components/scheduling/EntitySchedulingSection";
import { OutreachOneToOneSection } from "@/modules/outreach/components/OutreachOneToOneSection";
import { ContactScoresCard } from "./sections/ContactScoresCard";
import { R360Card } from "@/components/r360/R360Card";
import { ContactCampaignHistory } from "../sections/ContactCampaignHistory";
import { ContactLifecycleSection } from "./sections/ContactLifecycleSection";
import { ContactPreferencesSection } from "./sections/ContactPreferencesSection";
import { ContactAuditSection } from "./sections/ContactAuditSection";
import { RecommendationPanel } from "@/components/shared/RecommendationPanel";
import { CommercialSummaryCard } from "@/components/crm/commercial/CommercialSummaryCard";
import { CommercialRiskSignals } from "@/components/crm/commercial/CommercialRiskSignals";
import { EntityTicketsSection } from "@/components/helpdesk/EntityTicketsSection";
import { EntityRecordPager } from "@/components/entity/EntityRecordPager";
import { ContactMobileQuickActions } from "./ContactMobileQuickActions";
import { usePageElementVisibility } from "@/hooks/usePageElementVisibility";
import { useEntityNavIds } from "@/hooks/useEntityNavIds";
import { useEntityListNavigation } from "@/hooks/useEntityListNavigation";
import { WhatsAppCallButton } from "@/components/voice/WhatsAppCallButton";
import { WhatsAppMessageButton } from "@/components/whatsapp/WhatsAppMessageButton";

// Role labels are now translated via t()
function getTimeAgo(date: Date, t: (key: string, opts?: any) => string): string {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffInSeconds < 60) return t('common:timeNow');
  if (diffInSeconds < 3600) return t('common:timeMinutes', { count: Math.floor(diffInSeconds / 60) });
  if (diffInSeconds < 86400) return t('common:timeHours', { count: Math.floor(diffInSeconds / 3600) });
  return t('common:timeDays', { count: Math.floor(diffInSeconds / 86400) });
}

export function ENIContactDetailWithSidebar() {
  const { t } = useTranslation(['common', 'crm']);
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { contacts, isLoading, updateContact, deleteContact } = useContacts();
  const { currentWorkspace } = useWorkspace();
  const waContact = contacts?.find((c) => c.id === id) as { phone?: string | null | undefined; whatsapp_number?: string | null | undefined } | undefined;
  const waSignals = useWhatsAppStopSignals(currentWorkspace?.id, waContact?.whatsapp_number || waContact?.phone);
  const analyzeContact = useAnalyzeContact();
  const { data: counts } = useEntityCounts('contact', id);
  const allContactIds = useMemo(
    () =>
      [...(contacts ?? [])]
        .sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "", "pt", { sensitivity: "base" }))
        .map((c) => c.id),
    [contacts],
  );
  const contactNavIds = useEntityNavIds("contacts");
  const contactNavigation = useEntityListNavigation('contact', id, undefined, {
    fallbackIds: allContactIds.length > 1 ? allContactIds : contactNavIds,
    fallbackBasePath: "/dashboard/contacts",
  });

  const { setCurrentEntityProfile } = useActivityProfileContext();
  const { data: entityProfile } = useEntityActivityProfile('contact', id);
  
  const [activeSection, setActiveSection] = useState<MenuSection>('overview');
  const [showInvoiceDialog, setShowInvoiceDialog] = useState(false);
  const { isElementVisible: isActionVisible } = usePageElementVisibility('contacts');
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  
  // Student Journey profile check
  const { data: sjProfile } = useContactStudentJourneyProfile(id);
  
  const contact = contacts.find(c => c.id === id) as unknown as ENIContact | undefined;
  const { role } = useContactPermissions();

  // Set entity profile when it loads
  useEffect(() => {
    if (entityProfile) {
      setCurrentEntityProfile(entityProfile);
    }
    return () => setCurrentEntityProfile(null);
  }, [entityProfile, setCurrentEntityProfile]);

  const commercialHistoryFields = [
    'sales_2023', 'sales_2024', 'sales_2025', 'sales_2026',
    'total_revenue', 'average_ticket', 'last_purchase_date', 'abc_category'
  ];

  const handleFieldChange = useCallback(async (field: keyof ENIContact, value: unknown) => {
    if (!contact || !currentWorkspace) return;
    
    // Preventive duplicate check for email and tax_id
    if ((field === 'email' || field === 'tax_id') && typeof value === 'string' && value.trim()) {
      const duplicateName = await checkDuplicate('contacts', field, value, currentWorkspace.id, contact.id);
      if (duplicateName) {
        const label = field === 'email' ? 'email' : 'NIF';
        toast.error(`Já existe um contacto com este ${label}: "${duplicateName}"`);
        throw new Error(`DUPLICATE_${field.toUpperCase()}`);
      }
    }
    
    try {
      const updateData: Record<string, unknown> = { id: contact.id, [field]: value };
      if (commercialHistoryFields.includes(field)) {
        updateData["commercial_history_updated_at"] = new Date().toISOString();
      }
      await updateContact.mutateAsync(updateData as { id: string });
      toast.success(t('common:fieldUpdated'));
    } catch (e: any) {
      if (e?.message?.startsWith('DUPLICATE_')) throw e;
      toast.error(t('common:errorUpdatingField'));
    }
  }, [contact, updateContact, currentWorkspace]);

  const handleNifDataReceived = useCallback(async (data: NifLookupResult) => {
    if (!contact) return;
    const updateData: Record<string, unknown> = { id: contact.id };
    if (data.company_name && !contact.name) updateData["name"] = data.company_name;
    if (data.address && !contact.address) updateData["address"] = data.address;
    if (data.city && !contact.city) updateData["city"] = data.city;
    if (data.postal_code && !contact.postal_code) updateData["postal_code"] = data.postal_code;
    if (data.email && !contact.email) updateData["email"] = data.email;
    if (data.phone && !contact.phone) updateData["phone"] = data.phone;
    if (data.cae_codes?.[0] && !contact.cae_code) updateData["cae_code"] = data.cae_codes[0];
    if (data.cae_description && !contact.cae_description) updateData["cae_description"] = data.cae_description;
    if (Object.keys(updateData).length > 1) {
      try {
        await updateContact.mutateAsync(updateData as { id: string });
        toast.success(t('common:dataAutoFilled'));
      } catch {
        toast.error(t('common:errorAutoFill'));
      }
    }
  }, [contact, updateContact]);

  const handleDelete = async () => {
    if (!contact) return;
    try {
      await deleteContact.mutateAsync(contact.id);
      toast.success(t('common:contactDeleted'));
      navigate("/dashboard/contacts");
    } catch {
      toast.error(t('common:errorDeletingContact'));
    }
  };

  const handleGenerateInsights = () => {
    if (id) {
      analyzeContact.mutate({ contactId: id });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="text-center py-12">
        <User className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold mb-2">{t('common:contactNotFound')}</h2>
        <Button asChild>
          <Link to="/dashboard/contacts" aria-label="Voltar aos contactos">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar aos contactos
          </Link>
        </Button>
      </div>
    );
  }

  const whatsappState = resolveWhatsAppAvailability({
    phone: contact.phone,
    whatsappNumber: contact.whatsapp_number,
    hasWhatsapp: contact.has_whatsapp,
    isBlocked: (contact as { is_blocked?: boolean | null | undefined }).is_blocked,
    optedOut: waSignals.optedOut,
    consentRevoked: waSignals.consentRevoked,
    preferenceOff: contact.contact_preferences?.["whatsapp"] === false,
    checksPending: waSignals.pending,
  });
  const initials = contact.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  const entityType = (contact.entity_type || 'consumidor_final') as EntityType;

  const renderSectionContent = () => {
    switch (activeSection) {
      case 'overview':
        return (
          <div className="space-y-4">
            <ContactEssentialsCard
              contactId={contact.id}
              workspaceId={currentWorkspace?.id}
              email={contact.email}
              phone={contact.phone}
              whatsapp={whatsappState}
              marketingOptIn={!!contact.marketing_opt_in}
              preferences={contact.contact_preferences ?? null}
            />
            <R360Card entityType="contact" entityId={contact.id} entityName={contact.name} />
            <EnsiContactCard contactId={contact.id} workspaceId={currentWorkspace?.id} />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <IdentificationSection
                contact={contact}
                onFieldChange={handleFieldChange}
                onNifDataReceived={handleNifDataReceived}
              />
              <LinkedCompanyCard
                companyId={(contact as any).company_id}
                contactId={contact.id}
              />
            </div>
            <OutreachOneToOneSection
              entityType="contact"
              entityId={contact.id}
              entityName={contact.name}
              email={contact.email}
              phone={contact.phone}
              companyId={(contact as any).company_id ?? null}
              companyName={(contact as any).company_name ?? null}
              socialUrls={[
                (contact as any).linkedin_url ? { label: 'LinkedIn', url: socialMessageUrl('linkedin', (contact as any).linkedin_url) ?? (contact as any).linkedin_url } : null,
                (contact as any).instagram_url ? { label: 'Instagram', url: socialMessageUrl('instagram', (contact as any).instagram_url) ?? (contact as any).instagram_url } : null,
              ].filter(Boolean) as Array<{ label: string; url: string }>}
            />
            <details className="group rounded-lg border border-border/60 bg-card">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-medium focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring rounded-lg">
                <span>Informação avançada</span>
                <span className="text-xs text-muted-foreground">Pontuações, ciclo de vida, IA, recomendações e morada</span>
              </summary>
              <div className="space-y-4 border-t border-border/60 p-3 sm:p-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ContactScoresCard contact={contact} editable={role === 'owner' || role === 'admin'} />
              <ContactLifecycleSection contact={contact} onFieldChange={handleFieldChange} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <CustomerJourneySection contactId={id} />
              <AIJourneySuggestionsPanel 
                entityType="contact" 
                entityId={id!} 
                entityName={contact.name}
              />
            </div>
            <AIInsightsSection 
              contact={contact} 
              onGenerateInsights={handleGenerateInsights}
              isGenerating={analyzeContact.isPending}
            />
            <RecommendationPanel
              contactId={id}
              context="contact_view"
              mode="panel"
              onAddToProposal={(productId) => {
                navigate(`/dashboard/proposals/new?contact=${id}&product=${productId}`);
              }}
            />
            <AddressSection contact={contact} onFieldChange={handleFieldChange} />
              </div>
            </details>
          </div>
        );
      case 'marketing':
        return (
          <ContactCampaignHistory contactId={id} />
        );
      case 'insights':
        return (
          <div className="space-y-6">
            <AgentQueueStatus entityId={id!} entityType="contact" compact={false} showAnalyzeButton={true} />
            <AIInsightsSection 
              contact={contact} 
              onGenerateInsights={handleGenerateInsights}
              isGenerating={analyzeContact.isPending}
            />
            <AIDealInsightPanel contactId={id} />
            <EntitySocialMediaAnalysisSection
              entityType="contact" entityId={id!} entityName={contact.name}
              linkedinUrl={(contact as any).linkedin_url}
            />
            <EntityMemoryPanel entityId={id!} entityType="contact" entityName={contact.name} />
          </div>
        );
      case 'timeline':
        return (
          <EntityTimelineSection entityType="contact" entityId={id!} entityName={contact.name} />
        );
      case 'notes':
        return (
          <NotesSection entityType="contact" entityId={id!} entityName={contact.name} />
        );
      case 'communication':
        return (
          <EntitySubTabs
            tabs={[
              { id: 'emails', label: 'Emails' },
              { id: 'messages', label: 'Mensagens' },
              { id: 'scheduling', label: 'Agendamentos' },
            ]}
          >
            {(tab) => {
              switch (tab) {
                case 'emails':
                  return (
                    <EmailHistorySection
                      entityType="contact" entityId={id!}
                      entityEmail={contact.email || undefined} maxHeight="500px"
                    />
                  );
                case 'messages':
                  return (
                    <ContactMessagesSection
                      entityType="contact" entityId={id!} entityName={contact.name}
                      entityEmail={contact.email} entityPhone={contact.phone}
                    />
                  );
                case 'scheduling':
                  return (
                    <EntitySchedulingSection
                      entityType="contact" entityId={id!} entityName={contact.name}
                      entityEmail={contact.email} entityPhone={contact.phone}
                    />
                  );
                default: return null;
              }
            }}
          </EntitySubTabs>
        );
      case 'activity':
        return (
          <EntitySubTabs
            tabs={[
              { id: 'tasks', label: 'Tarefas' },
              { id: 'automations', label: 'Automações' },
              { id: 'calls', label: 'Chamadas' },
              { id: 'whatsapp', label: 'WhatsApp' },
            ]}
          >
            {(tab) => tab === 'tasks'
              ? <EntityTasksSection entityType="contact" entityId={id!} entityName={contact.name} />
              : tab === 'calls'
                ? <CloudtalkCallHistory contactId={id!} />
                : tab === 'whatsapp'
                ? <WascriptContactToolsGate phone={contact.phone} />
                : <EntityAutomationSection entityType="contact" entityId={id!} entityName={contact.name} />
            }
          </EntitySubTabs>
        );
      case 'business':
        return (
          <EntitySubTabs
            tabs={[
              { id: 'opportunities', label: 'Oportunidades' },
              { id: 'proposals', label: 'Propostas' },
              { id: 'credit', label: 'Crédito' },
            ]}
          >
            {(tab) => {
              switch (tab) {
                case 'opportunities':
                  return (
                    <EntityOpportunitiesSection
                      entityType="contact" entityId={id!} entityName={contact.name}
                      entityIndustry={(contact as any).business_area} entityNotes={contact.notes!}
                    />
                  );
                case 'proposals':
                  return <EntityProposalsSection entityType="contact" entityId={id!} entityName={contact.name} />;
                case 'credit':
                  return <EntityCreditProposalsSection entityType="contact" entityId={id!} entityName={contact.name} />;
                default: return null;
              }
            }}
          </EntitySubTabs>
        );
      case 'financial':
        return (
          <div className="space-y-4">
          <EntitySubTabs
            tabs={[
              { id: 'profile', label: 'Perfil' },
              { id: 'payments', label: 'Pagamentos' },
              { id: 'orders', label: 'Encomendas' },
              { id: 'history', label: 'Histórico' },
            ]}
          >
            {(tab) => {
              switch (tab) {
                case 'profile':
                  return (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <CommercialProfileSection contact={contact} onFieldChange={handleFieldChange as never} />
                      <FinancialSection contact={contact} onFieldChange={handleFieldChange} />
                    </div>
                  );
                case 'payments':
                  return (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <AcquiredProductsSection contactId={id!} />
                      <InvoiceHistorySection contactId={id!} />
                    </div>
                  );
                case 'orders':
                  return <ContactOrderNotesSection contactId={id!} />;
                case 'history':
                  return <CommercialHistorySection contact={contact} onFieldChange={handleFieldChange} />;
                default: return null;
              }
            }}
          </EntitySubTabs>
          </div>
        );
      case 'team':
        return (
          <EntityTeamSection
            entityType="contact"
            entityId={id!}
            entityName={contact.name}
          />
        );
      case 'relationships':
        return <RelationshipsPanel recordId={id!} entityType="contact" />;
      case 'files':
        return (
          <EntityDocumentsSection entityType="contact" entityId={id!} />
        );
      case 'data':
        return (
          <EntitySubTabs
            tabs={[
              { id: 'details', label: 'Informações' },
              { id: 'fields', label: 'Campos' },
              { id: 'audit', label: 'Auditoria' },
            ]}
          >
            {(tab) => {
              switch (tab) {
                case 'details':
                  return (
                    <div className="space-y-6">
                      {entityProfile && (
                        <ProfileCustomFieldsSection
                          entityType="contact" profileType={entityProfile.profile_type}
                          values={(contact as any).profile_field_values || {}}
                          onFieldChange={async (fieldName, value) => {
                            const currentValues = (contact as any).profile_field_values || {};
                            await handleFieldChange('profile_field_values' as keyof ENIContact, {
                              ...currentValues, [fieldName]: value,
                            });
                          }}
                        />
                      )}
                      <ProfessionalProfileSection contact={contact} onFieldChange={handleFieldChange} />
                      <ContactPreferencesSection
                        contact={contact} onFieldChange={handleFieldChange}
                        editable={role === 'owner' || role === 'admin'}
                      />
                    </div>
                  );
                case 'fields':
                  return <EntityCustomFieldsSection entityType="contact" entityId={id!} />;
                case 'audit':
                  return <ContactAuditSection contactId={id!} />;
                default: return null;
              }
            }}
          </EntitySubTabs>
        );
      case 'student-journey':
        return (
          <ContactStudentJourneySection 
            contactId={id!} contactName={contact.name} contactEmail={contact.email}
          />
        );
      case 'support':
        return (
          <EntityTicketsSection entityType="contact" entityId={id!} entityName={contact.name} />
        );
      default:
        return (
          <div className="text-center py-12 text-muted-foreground">
            {t('common:sectionInDevelopment')}
          </div>
        );
    }
  };

  return (
    <div
      className="flex flex-col lg:h-full -m-3 sm:-m-4 md:-m-6 min-w-0 max-w-[100vw] md:max-w-none overflow-x-clip"
      onTouchStart={(e) => { const el = e.currentTarget as any; el._sx = e.touches[0]!.clientX; el._sy = e.touches[0]!.clientY; }}
      onTouchEnd={(e) => {
        const el = e.currentTarget as any;
        const dx = e.changedTouches[0]!.clientX - (el._sx ?? 0);
        const dy = e.changedTouches[0]!.clientY - (el._sy ?? 0);
        const target = e.target as HTMLElement;
        if (target.closest('input,textarea,[role="tablist"],[data-vaul-drawer],.overflow-x-auto')) return;
        if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2) {
          try { navigator.vibrate?.(10); } catch { /* noop */ }
          if (dx < 0 && contactNavigation.nextId) contactNavigation.goNext();
          else if (dx > 0 && contactNavigation.prevId) contactNavigation.goPrev();
        }
      }}
    >
      <div className="hidden md:block bg-background px-6 pt-2">
        <PageBreadcrumbs items={[
          { label: "CRM", href: "/dashboard" },
          { label: t('crm:contacts'), href: "/dashboard/contacts" },
          { label: contact.name },
        ]} />
      </div>

      {/* Header */}
      <div className="border-b bg-background px-3 py-3 md:px-6 md:py-4">
        <div className="flex flex-wrap items-start gap-3 md:flex-nowrap md:gap-4">
          <Button asChild variant="ghost" size="icon" className="shrink-0">
            <Link
              to="/dashboard/contacts"
              aria-label="Voltar aos contactos"
              onClick={(e) => { e.stopPropagation(); }}
              onTouchEnd={(e) => e.stopPropagation()}
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
          </Button>
          <EntityAvatarUpload
            name={contact.name}
            value={(contact as any).avatar_url}
            onChange={(url) => handleFieldChange('avatar_url' as keyof ENIContact, url)}
            workspaceId={currentWorkspace?.id ?? ''}
            folder="contacts"
            size="md"
            compact
            className="shrink-0"
          />
          <div className="min-w-0 flex-1">
            <EditableEntityTitle
              value={contact.name}
              onSave={async (name) => {
                await updateContact.mutateAsync({ id: contact.id, name } as { id: string });
              }}
            />
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              <span>{ENTITY_TYPE_LABELS[entityType]}</span>
              {contact.company && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex max-w-[220px] items-center gap-1 truncate">
                    <Building2 className="w-3.5 h-3.5" />
                    {contact.company}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {t('common:updatedAgo', { time: getTimeAgo(new Date(contact.updated_at), t) })}
              </span>
              {role && (
                <>
                  <span aria-hidden="true">·</span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex cursor-help items-center gap-1">
                        <Shield className="w-3.5 h-3.5" />
                        {t(`common:role${role.charAt(0).toUpperCase() + role.slice(1)}`) || role}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{t('common:yourAccessLevel')}</p>
                    </TooltipContent>
                  </Tooltip>
                </>
              )}
            </div>
            <div className="mt-2 flex min-w-0 flex-nowrap items-center gap-2">
              {sjProfile && (
                <Link
                  to={`/dashboard/student-journey/profiles/${sjProfile.id}`}
                  aria-label="Abrir ficha do aluno"
                  className="shrink-0 rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Badge variant="secondary" className="gap-1 whitespace-nowrap">
                    <GraduationCap className="h-3 w-3" aria-hidden />
                    {LIFECYCLE_STAGE_CONFIG[sjProfile.lifecycle_stage as keyof typeof LIFECYCLE_STAGE_CONFIG]?.label ?? "Aluno"}
                  </Badge>
                </Link>
              )}
              <ActivityProfileBadge
                entityType="contact"
                entityId={id!}
                currentProfile={entityProfile}
                currentProfileId={(contact as any).activity_profile_id}
              />
              <InlineHeaderTags
                tags={contact.tags || []}
                onTagsChange={(newTags) => handleFieldChange('tags' as keyof ENIContact, newTags)}
              />
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 md:w-auto md:shrink-0 md:flex-nowrap">
            <EntityRecordPager navigation={contactNavigation} label="Contacto" className="shrink-0" />
            {contact.phone && whatsappState.canOpen && (
              <div className="hidden md:contents">
                <WhatsAppMessageButton
                  label="WhatsApp"
                  phone={contact.phone}
                  entityType="contact"
                  entityId={contact.id}
                  entityName={contact.name}
                  companyName={contact.company}
                />
              </div>
            )}
            <UnifiedCallMenu phone={contact.phone} entityType="contact" entityId={contact.id} entityName={contact.name} contactId={id} />
            {isActionVisible('action', 'new-invoice') && (
              <Button onClick={() => setShowInvoiceDialog(true)} className="gap-2">
                <FileText className="w-4 h-4" />
                {t('common:newInvoice')}
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Mais ações">
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {contact.email && (
                  <DropdownMenuItem onClick={() => setShowEmailDialog(true)} className="gap-2">
                    <Mail className="w-4 h-4" />
                    {t('common:sendEmail')}
                  </DropdownMenuItem>
                )}
                {isActionVisible('action', 'enrich-ai') && (
                <DropdownMenuItem
                  disabled={analyzeContact.isPending}
                  onSelect={(e) => { e.preventDefault(); handleGenerateInsights(); }}
                  className="gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  {analyzeContact.isPending ? t('common:analyzing') : t('common:analyzeWithAI')}
                </DropdownMenuItem>
                )}
                {contact.email && (
                  <InviteClientDialog
                    trigger={
                      <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="gap-2">
                        <UserPlus className="w-4 h-4" />
                        {t('common:inviteB2B')}
                      </DropdownMenuItem>
                    }
                    prefillData={{
                      contactId: id!,
                      name: contact.name,
                      email: contact.email,
                      phone: contact.phone || undefined,
                      taxId: contact.tax_id || undefined,
                      address: contact.address || undefined,
                      city: contact.city || undefined,
                      postalCode: contact.postal_code || undefined,
                      country: contact.country || undefined,
                    }}
                  />
                )}
                {(role === 'owner' || role === 'admin') && isActionVisible('action', 'delete') && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="gap-2 text-destructive focus:text-destructive">
                        <Trash2 className="w-4 h-4" />
                        {t('common:delete')}
                      </DropdownMenuItem>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{t('common:confirmDeleteTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>{t('common:confirmDeleteDescription')}</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>{t('common:cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
                          {t('common:delete')}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <ContactMobileQuickActions
          contactId={contact.id}
          workspaceId={currentWorkspace?.id}
          name={contact.name}
          phone={contact.phone}
          email={contact.email}
          lastActivityAt={contact.updated_at}
          whatsapp={whatsappState}
          onEmail={() => setShowEmailDialog(true)}
        />

        {/* Resumo financeiro sempre visível no cabeçalho */}
        <FinancialKPIStrip entityType="contact" entityId={id!} belongsToCompany={!!(contact as any).company_id} variant="header" className="mt-4" />
      </div>

      {/* Horizontal Tabs — fixas no topo ao fazer scroll no telemóvel */}
      <div className="sticky top-0 z-20 bg-background lg:static">
        <EntityHorizontalTabs
          entityType="contact"
          activeSection={activeSection}
          onSectionChange={setActiveSection}
          counts={counts}
          hasStudentJourneyProfile={!!sjProfile}
        />
      </div>

      {/* Main Content — no telemóvel usa o scroll nativo da página */}
      <div className="flex flex-col lg:flex-1 lg:flex-row lg:min-h-0 lg:overflow-hidden">
        <main className="min-w-0 lg:flex-1 lg:min-h-0 lg:overflow-y-auto">
            <div className="w-full p-3 pt-4 pb-28 sm:p-6 lg:pb-6 xl:max-w-none max-w-5xl mx-auto xl:mx-0">
              {activeSection === 'overview' && (
                <div className="mb-4 space-y-4">
                  <EntityHighlightsGrid entityType="contact" entity={contact as any} />
                  <CommercialSummaryCard entityType="contact" entityId={contact.id} />
                  <CommercialRiskSignals entityType="contact" entityId={contact.id} />
                  <LinkedSourceSummarySection contactId={contact.id} />
                </div>
              )}
              {renderSectionContent()}
            </div>
        </main>

        {/* Right Details Panel */}
        <EntityDetailsPanel entityType="contact" entity={contact as any} onUpdate={(field, value) => handleFieldChange(field as keyof ENIContact, value)} />
      </div>

      {/* Invoice Dialog */}
      <CreateInvoiceDialog
        open={showInvoiceDialog}
        onOpenChange={setShowInvoiceDialog}
        defaultContactId={id}
      />

      {/* Compose Email Dialog */}
      {contact.email && (
        <ComposeEmailDialog
          open={showEmailDialog}
          onOpenChange={setShowEmailDialog}
          recipient={{
            email: contact.email,
            name: contact.name,
            entityType: "contact",
            entityId: id!,
          }}
          templateContext={{
            contact: { 
              name: contact.name, 
              email: contact.email, 
              phone: contact.phone || undefined 
            },
          }}
        />
      )}
    </div>
  );
}
