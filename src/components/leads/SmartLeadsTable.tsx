import { useLeadsContactPause } from "@/hooks/useLeadContactPause";
import { ContactPauseBadge } from "@/components/leads/ContactPauseBadge";
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { LeadCourseLine, LeadNewBadge } from "@/components/leads/LeadArrivalBadges";
import { useLeadsArrival } from "@/hooks/useLeadArrival";
import { useSidebarBadges } from "@/hooks/useSidebarBadges";
import { useNavigate, Link, useSearchParams } from "@/lib/router-compat";
import { 
  useSmartLeads, 
  useAnalyzeLead, 
  useBulkAnalyzeLeads,
  SmartLeadsFilters,
  SmartLead,
} from "@/hooks/useSmartLeads";
import { useBulkAnalyzeEntityLinkedIn } from "@/hooks/useEntitySocialMediaAnalysis";
import { useDeleteLeads, useUpdateLead, useBulkUpdateLeads } from "@/hooks/useLeads";
import { useLeadDuplicateGroupsPersisted } from "@/hooks/useLeadDuplicateEngine";
import { useWorkspaceTags, useSyncLeadTagsToWorkspace } from "@/hooks/useWorkspaceTags";
import { BulkActionsBar } from "@/components/crm/unified/BulkActionsBar";
import { StartTaskSequenceDialog } from "@/components/tasks/StartTaskSequenceDialog";
import { BulkEditField } from "@/components/crm/unified/BulkEditDialog";
import { CreateLeadDialog } from "@/components/crm/CreateLeadDialog";
import { PageHeader } from "@/components/common/PageHeader";
import { Toolbar } from "@/components/common/Toolbar";
import { FilterSidebar, FilterGroup } from "@/components/common/FilterSidebar";
import { TableViewsMenu } from "@/components/common/TableViewsMenu";
import { usePersistedState } from "@/hooks/usePersistedState";
import { ColumnSelector, ColumnConfig, useColumnPreferences } from "@/components/common/ColumnSelector";
import { StickyTableWrapper, stickyHeaderCheckboxStyles, stickyHeaderNameStyles, stickyCheckboxStyles, stickyNameStyles } from "@/components/common/StickyTable";
import { InlineEditableTableCell } from "@/components/common/InlineEditableTableCell";
import { SmartImportWizard } from "@/components/imports/SmartImportWizard";
import { LeadMobileCard } from "@/components/leads/LeadMobileCard";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Sparkles, Trash2, RefreshCw, Download, ChevronLeft, ChevronRight, PanelLeftClose, PanelLeft, Flame, Thermometer, Snowflake, Clock, UserX, MessageSquare, Target, Activity, Linkedin, ExternalLink, MoreHorizontal, Reply, Settings2, Archive, Building2, Users, Copy, Upload, FileSpreadsheet, Zap, TrendingUp, AlertTriangle, Star, Mail, Phone, MapPin, Globe, Database, Timer, Megaphone } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { EmptyState, SearchEmptyState, LoadingSpinner, TableSkeleton } from "@/components/design-system";
import { EntityAutomationsSection } from "@/components/automations/EntityAutomationsSection";
import { UnifiedDuplicateDialog } from "@/components/crm/UnifiedDuplicateDialog";
import { LeadDuplicateReviewPanel } from "@/components/leads/LeadDuplicateReviewPanel";
import { LeadsKanbanDnD } from "@/components/leads/LeadsKanbanDnD";
import { useTranslation } from "react-i18next";
import { useIsMobile } from "@/hooks/use-mobile";
const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export function SmartLeadsTable() {
  const { t } = useTranslation("crm");
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [searchParams] = useSearchParams();
  const sourceFromUrl = searchParams.get("source") || "";

  const LEAD_COLUMNS: ColumnConfig[] = useMemo(() => [
    { id: "name", label: t("col_lead"), category: "basic", defaultVisible: true },
    { id: "email", label: t("col_email"), category: "basic", defaultVisible: false },
    { id: "phone", label: t("col_phone"), category: "basic", defaultVisible: false },
    { id: "external_email", label: t("col_externalEmail"), category: "basic", defaultVisible: false },
    { id: "fax", label: t("col_fax"), category: "basic", defaultVisible: false },
    { id: "source", label: t("col_source"), category: "basic", defaultVisible: false },
    { id: "status", label: t("col_status"), category: "basic", defaultVisible: true },
    { id: "lead_type", label: t("col_leadType"), category: "basic", defaultVisible: true },
    { id: "tags", label: t("col_tags"), category: "basic", defaultVisible: false },
    { id: "company_name", label: t("col_company"), category: "basic", defaultVisible: false },
    { id: "company_status", label: t("col_companyStatus"), category: "basic", defaultVisible: false },
    { id: "address", label: t("col_address"), category: "basic", defaultVisible: false },
    { id: "city", label: t("col_city"), category: "basic", defaultVisible: false },
    { id: "county", label: t("col_county"), category: "basic", defaultVisible: false },
    { id: "parish", label: t("col_parish"), category: "basic", defaultVisible: false },
    { id: "region", label: t("col_region"), category: "basic", defaultVisible: false },
    { id: "postal_code", label: t("col_postalCode"), category: "basic", defaultVisible: false },
    { id: "latitude", label: t("col_latitude"), category: "basic", defaultVisible: false },
    { id: "longitude", label: t("col_longitude"), category: "basic", defaultVisible: false },
    { id: "temperature", label: t("col_temperature"), category: "ai", defaultVisible: true, description: t("col_temperatureDesc") },
    { id: "score", label: t("col_score"), category: "ai", defaultVisible: true, description: t("col_scoreDesc") },
    { id: "ai_lead_type", label: t("col_aiLeadType"), category: "ai", defaultVisible: false },
    { id: "next_action", label: t("col_nextAction"), category: "ai", defaultVisible: true },
    { id: "insight", label: t("col_insight"), category: "ai", defaultVisible: false },
    { id: "ai_analyzed_at", label: t("col_lastAnalysis"), category: "ai", defaultVisible: false },
    { id: "sla", label: t("col_sla"), category: "business", defaultVisible: true, description: t("col_slaDesc") },
    { id: "estimated_value", label: t("col_estimatedValue"), category: "business", defaultVisible: false },
    { id: "conversion_prob", label: t("col_conversionProb"), category: "business", defaultVisible: false },
    { id: "automation", label: t("col_automation"), category: "business", defaultVisible: false },
    { id: "assigned_to", label: t("col_assignedTo"), category: "business", defaultVisible: false },
    { id: "last_contact_at", label: t("col_lastContact"), category: "business", defaultVisible: false },
    { id: "business_category", label: t("col_businessCategory"), category: "business", defaultVisible: false },
    { id: "services", label: t("col_services"), category: "business", defaultVisible: false },
    { id: "tax_id", label: t("col_taxId"), category: "business", defaultVisible: false },
    { id: "founding_date", label: t("col_foundingDate"), category: "business", defaultVisible: false },
    { id: "capital_social", label: t("col_capitalSocial"), category: "business", defaultVisible: false },
    { id: "legal_nature", label: t("col_legalNature"), category: "business", defaultVisible: false },
    { id: "cae_codes", label: t("col_caeCodes"), category: "business", defaultVisible: false },
    { id: "cae_description", label: t("col_caeDescription"), category: "business", defaultVisible: false },
    { id: "website", label: t("col_website"), category: "relations", defaultVisible: false },
    { id: "linkedin_url", label: t("col_linkedin"), category: "relations", defaultVisible: false },
    { id: "facebook_url", label: t("col_facebook"), category: "relations", defaultVisible: false },
    { id: "instagram_url", label: t("col_instagram"), category: "relations", defaultVisible: false },
    { id: "twitter_url", label: t("col_twitter"), category: "relations", defaultVisible: false },
    { id: "google_place_id", label: t("col_googlePlaceId"), category: "relations", defaultVisible: false },
    { id: "rating", label: t("col_rating"), category: "relations", defaultVisible: false },
    { id: "reviews_count", label: t("col_reviewsCount"), category: "relations", defaultVisible: false },
    { id: "price_level", label: t("col_priceLevel"), category: "relations", defaultVisible: false },
    { id: "external_instagram_id", label: t("col_instagramId"), category: "relations", defaultVisible: false },
    { id: "external_whatsapp_id", label: t("col_whatsappId"), category: "relations", defaultVisible: false },
    { id: "external_username", label: t("col_externalUsername"), category: "relations", defaultVisible: false },
    { id: "created_at", label: t("col_createdAt"), category: "basic", defaultVisible: false },
    { id: "updated_at", label: t("col_updatedAt"), category: "basic", defaultVisible: false },
  ], [t]);

  const filterGroups: FilterGroup[] = useMemo(() => [
    { id: "data", label: "Dados Preenchidos", icon: <Database className="h-4 w-4" />, defaultOpen: true, items: [
      { id: "has_email", label: "Com Email", icon: <Mail className="h-4 w-4 text-primary" /> },
      { id: "has_phone", label: "Com Telefone", icon: <Phone className="h-4 w-4 text-primary" /> },
      { id: "has_website", label: "Com Website", icon: <Globe className="h-4 w-4 text-primary" /> },
      { id: "has_linkedin", label: "Com LinkedIn", icon: <Linkedin className="h-4 w-4 text-primary" /> },
      { id: "has_address", label: "Com Morada", icon: <MapPin className="h-4 w-4 text-primary" /> },
      { id: "has_company", label: "Com Empresa", icon: <Building2 className="h-4 w-4 text-primary" /> },
      { id: "no_email", label: "Sem Email", icon: <Mail className="h-4 w-4 text-muted-foreground" /> },
      { id: "no_phone", label: "Sem Telefone", icon: <Phone className="h-4 w-4 text-muted-foreground" /> },
    ]},
    { id: "temperature", label: t("filterTemperature"), icon: <Thermometer className="h-4 w-4" />, defaultOpen: true, items: [
      { id: "temp_hot", label: t("filterHot"), icon: <Flame className="h-4 w-4 text-red-500" /> },
      { id: "temp_warm", label: t("filterWarm"), icon: <Thermometer className="h-4 w-4 text-orange-500" /> },
      { id: "temp_cold", label: t("filterCold"), icon: <Snowflake className="h-4 w-4 text-blue-500" /> },
    ]},
    { id: "source", label: "Origem", icon: <Target className="h-4 w-4" />, items: [
      { id: "source_website", label: "Website" },
      { id: "source_referral", label: "Referência" },
      { id: "source_linkedin", label: "LinkedIn" },
      { id: "source_cold_call", label: "Cold Call" },
      { id: "source_import", label: "Importação" },
      { id: "source_google_maps", label: "Google Maps" },
      { id: "source_instagram", label: "Instagram" },
    ]},
    { id: "status", label: t("filterStatus"), icon: <Target className="h-4 w-4" />, defaultOpen: true, items: [
      { id: "status_new", label: t("filterNew") },
      { id: "status_contacted", label: t("filterContacted") },
      { id: "status_qualified", label: t("filterQualified") },
      { id: "status_proposal", label: t("filterInProposal") },
      { id: "status_lost", label: t("filterLost") },
    ]},
    { id: "activity", label: t("filterActivity"), icon: <Activity className="h-4 w-4" />, items: [
      { id: "activity_waiting", label: t("filterWaitingReply"), icon: <Clock className="h-4 w-4" /> },
      { id: "activity_no_reply", label: t("filterNoReply48h"), icon: <UserX className="h-4 w-4 text-amber-500" /> },
      { id: "activity_engaged", label: t("filterActiveConversation"), icon: <MessageSquare className="h-4 w-4 text-green-500" /> },
    ]},
    { id: "smart", label: t("filterSmartFilters"), icon: <Sparkles className="h-4 w-4" />, items: [
      { id: "smart_hot", label: t("filterMaxPriority") },
      { id: "smart_ready", label: t("filterReadyToConvert") },
      { id: "smart_nurture", label: t("filterNurture") },
      { id: "smart_risk", label: t("filterAtRisk") },
    ]},
  ], [t]);

  
  const pageTabs = useMemo(() => [
    { id: "leads", label: t("tabLeads") },
    { id: "kanban", label: "Kanban" },
    { id: "duplicates", label: isMobile ? "Duplicados" : "Duplicate Review" },
    { id: "smart-lists", label: isMobile ? "Listas" : t("tabSmartLists") },
    { id: "automations", label: isMobile ? "Auto." : t("tabAutomations") },
    { id: "import", label: t("tabImport") },
  ], [t, isMobile]);

  const leadBulkEditFields: BulkEditField[] = useMemo(() => [
    { key: "status", label: t("col_status"), type: "select", section: "info", options: [
      { value: "new", label: "Novo" },
      { value: "in_progress", label: "Em Progresso" },
      { value: "completed", label: "Concluído" },
    ]},
    { key: "lead_type", label: t("col_leadType"), type: "select", section: "info", options: [
      { value: "person", label: "Pessoa" },
      { value: "company", label: "Empresa" },
    ]},
    { key: "source", label: t("col_source"), type: "text", section: "info" },
    { key: "company_name", label: t("col_company"), type: "text", section: "info" },
    { key: "city", label: t("col_city"), type: "text", section: "location" },
    { key: "region", label: t("col_region"), type: "text", section: "location" },
    { key: "industry", label: "Indústria", type: "text", section: "classification" },
    { key: "business_category", label: t("col_businessCategory"), type: "text", section: "classification" },
  ], [t]);

  const sortOptions = useMemo(() => [
    { value: "created_desc", label: t("sortNewest") },
    { value: "created_asc", label: t("sortOldest") },
    { value: "score_desc", label: t("sortHighestScore") },
    { value: "score_asc", label: t("sortLowestScore") },
    { value: "value_desc", label: t("sortHighestValue") },
    { value: "last_contact_desc", label: t("sortLastContact") },
  ], [t]);

  const [filters, setFilters] = usePersistedState<SmartLeadsFilters>("leads-table-filters", { page: 0, pageSize: 25 });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [startSequenceOpen, setStartSequenceOpen] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isDuplicatesOpen, setIsDuplicatesOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const currentPage = (filters.page ?? 0) + 1;
  const pageSize = filters.pageSize ?? 25;
  const setCurrentPage = (p: number) => setFilters(prev => ({ ...prev, page: p - 1 }));
  const setPageSize = (s: number) => setFilters(prev => ({ ...prev, pageSize: s, page: 0 }));
  const [activeTab, setActiveTab] = useState("leads");
  const [showFilterSidebar, setShowFilterSidebar] = useState(false);
  const [activeFilterId, setActiveFilterId] = usePersistedState<string | undefined>("leads-table-active-filter", undefined);
  const [searchValue, setSearchValue] = useState(sourceFromUrl || filters.search || "");

  useEffect(() => {
    if (sourceFromUrl) {
      setSearchValue(sourceFromUrl);
      setFilters(prev => ({ ...prev, search: sourceFromUrl }));
    }
  }, [sourceFromUrl]);
  const [sortValue, setSortValue] = usePersistedState<string>("leads-table-sort", "created_desc");
  const [importFile, setImportFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { visibleColumns, setVisibleColumns, columnOrder, setColumnOrder } = useColumnPreferences("leads-table-columns", LEAD_COLUMNS);

  const orderedVisibleColumns = useMemo(() => {
    return LEAD_COLUMNS
      .filter(col => visibleColumns.has(col.id) && col.id !== "name")
      .sort((a, b) => {
        const indexA = columnOrder.indexOf(a.id);
        const indexB = columnOrder.indexOf(b.id);
        if (indexA === -1 && indexB === -1) return 0;
        if (indexA === -1) return 1;
        if (indexB === -1) return -1;
        return indexA - indexB;
      });
  }, [visibleColumns, columnOrder, LEAD_COLUMNS]);

  const totalColumns = orderedVisibleColumns.length + 3;

  const { data: leadsResult, isLoading, refetch } = useSmartLeads({ ...filters, sortBy: sortValue });
  const leads = leadsResult?.data;
  const serverTotalCount = leadsResult?.totalCount ?? 0;
  const deleteLeads = useDeleteLeads();
  const updateLead = useUpdateLead();
  const bulkUpdateLeads = useBulkUpdateLeads();
  const analyzeLead = useAnalyzeLead();
  const bulkAnalyze = useBulkAnalyzeLeads();
  const bulkAnalyzeLinkedIn = useBulkAnalyzeEntityLinkedIn('lead');
  const { data: duplicateGroups = [] } = useLeadDuplicateGroupsPersisted();
  const { data: workspaceTags = [] } = useWorkspaceTags();
  const syncTags = useSyncLeadTagsToWorkspace();

  const handleInlineUpdate = useCallback(async (entityId: string, field: string, value: unknown) => {
    try {
      await updateLead.mutateAsync({ id: entityId, [field]: value } as any);
      toast.success("Campo atualizado");
    } catch {
      toast.error("Erro ao atualizar campo");
    }
  }, [updateLead]);

  // Build a map of leadId -> duplicate group count
  const duplicateLeadIds = useMemo(() => {
    const map = new Map<string, number>();
    for (const group of duplicateGroups) {
      for (const item of group.items) {
        map.set(item.lead_id, (map.get(item.lead_id) || 0) + 1);
      }
    }
    return map;
  }, [duplicateGroups]);

  // Server-side pagination — leads already come paginated from useSmartLeads
  const displayLeads = leads || [];
  const totalLeads = serverTotalCount;
  const totalPages = Math.ceil(totalLeads / pageSize);
  const paginatedLeads = displayLeads;
  const { data: pauseById } = useLeadsContactPause(useMemo(() => displayLeads.map((lead) => lead.id), [displayLeads]));
  const { data: arrivalById } = useLeadsArrival(useMemo(() => displayLeads.map((lead) => lead.id), [displayLeads]));
  const { pendingLeads: newLeadsCount } = useSidebarBadges();
  const handlePageSizeChange = (newSize: string) => { setPageSize(Number(newSize)); };

  const handleFilterSelect = (filterId: string) => {
    const newFilterId = filterId === activeFilterId ? undefined : filterId;
    setActiveFilterId(newFilterId);
    const base = { page: 0, pageSize };
    if (!newFilterId) { setFilters(base); return; }
    // Column presence filters
    if (newFilterId === "has_email") setFilters({ ...base, hasField: "email" });
    else if (newFilterId === "has_phone") setFilters({ ...base, hasField: "phone" });
    else if (newFilterId === "has_website") setFilters({ ...base, hasField: "website" });
    else if (newFilterId === "has_linkedin") setFilters({ ...base, hasField: "linkedin_url" });
    else if (newFilterId === "has_address") setFilters({ ...base, hasField: "address" });
    else if (newFilterId === "has_company") setFilters({ ...base, hasField: "company_name" });
    else if (newFilterId === "no_email") setFilters({ ...base, missingField: "email" });
    else if (newFilterId === "no_phone") setFilters({ ...base, missingField: "phone" });
    // Source filters
    else if (newFilterId.startsWith("source_")) setFilters({ ...base, source: newFilterId.replace("source_", "") });
    // Temperature filters
    else if (newFilterId === "temp_hot") setFilters({ ...base, temperature: "hot" });
    else if (newFilterId === "temp_warm") setFilters({ ...base, temperature: "warm" });
    else if (newFilterId === "temp_cold") setFilters({ ...base, temperature: "cold" });
    // Status filters
    else if (newFilterId === "status_new") setFilters({ ...base, status: "new" });
    else if (newFilterId === "status_contacted") setFilters({ ...base, status: "in_progress" });
    else if (newFilterId === "status_qualified") setFilters({ ...base, status: "completed" });
    else if (newFilterId === "status_proposal") setFilters({ ...base, status: "in_progress" });
    else if (newFilterId === "status_lost") setFilters({ ...base, status: "completed" });
    // Activity/smart filters
    else if (newFilterId === "activity_waiting") setFilters({ ...base, smartFilter: "no_response" });
    else if (newFilterId === "activity_no_reply") setFilters({ ...base, smartFilter: "no_response" });
    else if (newFilterId === "activity_engaged") setFilters({ ...base, smartFilter: "high_intent" });
    else if (newFilterId === "smart_hot") setFilters({ ...base, smartFilter: "hot" });
    else if (newFilterId === "smart_ready") setFilters({ ...base, smartFilter: "high_intent" });
    else if (newFilterId === "smart_nurture") setFilters({ ...base, temperature: "warm" });
    else if (newFilterId === "smart_risk") setFilters({ ...base, smartFilter: "no_response" });
  };

  const allSelected = paginatedLeads.length > 0 && paginatedLeads.every(l => selectedIds.has(l.id));
  const someSelected = selectedIds.size > 0 && !allSelected;
  const toggleSelectAll = () => {
    if (allSelected) { const n = new Set(selectedIds); paginatedLeads.forEach(l => n.delete(l.id)); setSelectedIds(n); }
    else { const n = new Set(selectedIds); paginatedLeads.forEach(l => n.add(l.id)); setSelectedIds(n); }
  };
  const toggleSelect = (id: string) => { const n = new Set(selectedIds); n.has(id) ? n.delete(id) : n.add(id); setSelectedIds(n); };

  const handleBulkDelete = async () => {
    try { await deleteLeads.mutateAsync(Array.from(selectedIds)); toast.success(t("leadsDeleted", { count: selectedIds.size })); setSelectedIds(new Set()); setShowDeleteDialog(false); }
    catch { toast.error(t("errorDeletingLeads")); }
  };

  const handleAnalyzeLead = async (leadId: string) => {
    setAnalyzingId(leadId);
    try { await analyzeLead.mutateAsync({ leadId }); toast.success(t("leadAnalyzed")); }
    catch (error: any) {
      if (error?.message?.includes("Rate limit")) toast.error(t("rateLimitReached"));
      else if (error?.message?.includes("Payment required")) toast.error(t("aiCreditsExhausted"));
      else toast.error(t("errorAnalyzing"));
    } finally { setAnalyzingId(null); }
  };

  const handleBulkAnalyze = async () => {
    if (selectedIds.size === 0) return;
    toast.loading(t("analyzingLeads", { count: selectedIds.size }));
    try {
      const result = await bulkAnalyze.mutateAsync(Array.from(selectedIds));
      toast.dismiss();
      toast.success(result.failed > 0 ? t("leadsAnalyzedWithFailures", { successful: result.successful, failed: result.failed }) : t("leadsAnalyzed", { successful: result.successful }));
      setSelectedIds(new Set());
    } catch { toast.dismiss(); toast.error(t("errorBulkAnalyze")); }
  };

  const handleBulkAnalyzeLinkedIn = async () => {
    if (selectedIds.size === 0) return;
    const selectedLeads = leads?.filter(l => selectedIds.has(l.id) && (l as any).linkedin_url) || [];
    if (selectedLeads.length === 0) { toast.error(t("noLinkedInUrl")); return; }
    toast.loading(t("analyzingLinkedIn", { count: selectedLeads.length }));
    try {
      const entities = selectedLeads.map(l => ({ id: l.id, name: l.name || 'Lead', linkedin_url: (l as any).linkedin_url as string }));
      const result = await bulkAnalyzeLinkedIn.mutateAsync(entities);
      toast.dismiss();
      const successful = result.filter(r => r.success).length;
      const failed = result.filter(r => !r.success).length;
      toast.success(failed > 0 ? t("linkedInAnalyzedWithFailures", { successful, failed }) : t("linkedInAnalyzed", { successful }));
      setSelectedIds(new Set());
    } catch { toast.dismiss(); toast.error(t("errorLinkedInBulk")); }
  };

  const handleExport = () => {
    const selected = leads?.filter(l => selectedIds.has(l.id)) || [];
    const csv = [["Nome", "Email", "Telefone", "Temperatura", "Score"].join(","), ...selected.map(l => [l.name, l.email || "", l.phone || "", l.ai_temperature || "", l.lead_score || ""].join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" }); const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `leads-${new Date().toISOString().split("T")[0]}.csv`; a.click(); URL.revokeObjectURL(url);
    toast.success(t("exportComplete"));
  };

  const filtersActive = !!activeFilterId || Object.keys(filters).some(k => filters[k as keyof SmartLeadsFilters]);

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-0">
      <FilterSidebar filterGroups={filterGroups} activeFilterId={activeFilterId} onFilterSelect={handleFilterSelect} onClearFilter={() => setActiveFilterId(undefined)} isOpen={showFilterSidebar} onClose={() => setShowFilterSidebar(false)} />

      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <PageHeader title={t("leads")} count={totalLeads} tabs={pageTabs} activeTab={activeTab} onTabChange={setActiveTab}
          actions={[
            { label: t("import"), icon: <Upload className="h-4 w-4" />, onClick: () => setActiveTab("import"), variant: "outline" },
            { label: t("newLead"), icon: <Plus className="h-4 w-4" />, onClick: () => setIsCreateDialogOpen(true) },
          ]}
        />

        <Toolbar searchValue={searchValue} searchPlaceholder={t("searchLeads")} onSearchChange={(v) => { setSearchValue(v); setFilters(prev => ({ ...prev, search: v || undefined, page: 0 })); }}
          showFilters={true} filtersActive={filtersActive}
          onToggleFilters={() => setShowFilterSidebar(!showFilterSidebar)}
          onClearFilters={() => { setActiveFilterId(undefined); setSearchValue(""); setFilters({ page: 0, pageSize }); }}
          sortOptions={sortOptions} sortValue={sortValue} onSortChange={setSortValue}
          leftActions={<Button variant="ghost" size="sm" onClick={() => setShowFilterSidebar(!showFilterSidebar)} className="gap-2 hidden sm:inline-flex">{showFilterSidebar ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeft className="h-4 w-4" />}</Button>}
          rightActions={
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <TableViewsMenu storageKey="leads-table" getState={() => ({ visibleColumns: Array.from(visibleColumns), columnOrder, filters: filters as Record<string, unknown>, activeFilterId, sortValue, searchValue })} onApply={(v) => { setVisibleColumns(new Set(v.visibleColumns)); if (v.columnOrder?.length) setColumnOrder(v.columnOrder); setFilters({ ...(v.filters as any), page: 0, pageSize: (v.filters as any).pageSize ?? pageSize }); setActiveFilterId(v.activeFilterId); if (v.sortValue) setSortValue(v.sortValue); setSearchValue(v.searchValue ?? ""); }} />
              <ColumnSelector columns={LEAD_COLUMNS} visibleColumns={visibleColumns} columnOrder={columnOrder} onVisibleColumnsChange={setVisibleColumns} onColumnOrderChange={setColumnOrder} />
              <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs sm:text-sm">
                <Link to="/dashboard/leads/resposta"><Timer className="w-4 h-4" /><span className="hidden sm:inline">Resposta às leads</span></Link>
              </Button>
              <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs sm:text-sm">
                <Link to="/dashboard/meta/anuncios"><Megaphone className="w-4 h-4" /><span className="hidden sm:inline">Anúncios</span></Link>
              </Button>
              <Button variant="outline" size="sm" onClick={() => setActiveTab("duplicates")} className={cn("gap-1.5 text-xs sm:text-sm", duplicateGroups.length > 0 && "border-warning/40")}>
                <Users className="w-4 h-4" />
                <span className="hidden sm:inline">Duplicados</span>
                {duplicateGroups.length > 0 && <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 bg-warning/10 text-warning">{duplicateGroups.length}</Badge>}
              </Button>
              <Button variant="outline" size="icon" className="h-8 w-8 sm:hidden" onClick={() => refetch()}><RefreshCw className="w-4 h-4" /></Button>
              <Button variant="outline" size="sm" onClick={() => refetch()} className="gap-2 hidden sm:inline-flex"><RefreshCw className="w-4 h-4" />{t("refresh")}</Button>
            </div>
          }
          className="mt-4"
        />

        {activeTab === "duplicates" ? (
          <div className="mt-4 flex-1 px-4"><LeadDuplicateReviewPanel /></div>
        ) : activeTab === "kanban" ? (
          <LeadsKanbanDnD leads={displayLeads as SmartLead[]} isLoading={isLoading} />
        ) : activeTab === "automations" ? (
          <div className="mt-4 flex-1"><EntityAutomationsSection entityType="lead" showHeader={false} /></div>
        ) : activeTab === "smart-lists" ? (
          <div className="mt-4 flex-1 px-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { icon: <Flame className="h-5 w-5 text-destructive" />, title: "Leads Quentes", desc: "Score alto e atividade recente", filter: "smart_hot" },
                { icon: <TrendingUp className="h-5 w-5 text-primary" />, title: "Prontos a Converter", desc: "Alta intenção de compra detetada", filter: "smart_ready" },
                { icon: <AlertTriangle className="h-5 w-5 text-warning" />, title: "Em Risco", desc: "Sem resposta há mais de 48h", filter: "smart_risk" },
                { icon: <Thermometer className="h-5 w-5 text-orange-500" />, title: "Nurture", desc: "Leads mornos para acompanhar", filter: "smart_nurture" },
                { icon: <Star className="h-5 w-5 text-yellow-500" />, title: "Melhor Score", desc: "Top leads por pontuação AI", filter: "score_desc" },
                { icon: <Clock className="h-5 w-5 text-muted-foreground" />, title: "Contacto Recente", desc: "Últimos leads contactados", filter: "last_contact_desc" },
              ].map((list) => (
                <Card key={list.title} className="cursor-pointer hover:border-primary/40 transition-colors" onClick={() => {
                  if (list.filter.includes("_desc")) {
                    setSortValue(list.filter);
                  } else {
                    handleFilterSelect(list.filter);
                  }
                  setActiveTab("leads");
                }}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      {list.icon}
                      {list.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground">{list.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ) : activeTab === "import" ? (
          <div className="mt-4 flex-1 px-4">
            {importFile ? (
              <SmartImportWizard
                file={importFile}
                importType="leads"
                onClose={() => setImportFile(null)}
                onComplete={() => { setImportFile(null); setActiveTab("leads"); refetch(); }}
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
                  <Upload className="w-10 h-10 text-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Importar Leads</h3>
                <p className="text-sm text-muted-foreground mb-6 max-w-md text-center">
                  Carregue um ficheiro CSV ou Excel para importar leads em massa. O assistente inteligente irá mapear automaticamente as colunas.
                </p>
                <div className="flex gap-3">
                  <Button onClick={() => fileInputRef.current?.click()} className="gap-2">
                    <FileSpreadsheet className="h-4 w-4" />
                    Selecionar Ficheiro
                  </Button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setImportFile(file);
                    e.target.value = "";
                  }}
                />
                <p className="text-xs text-muted-foreground mt-4">Formatos suportados: CSV, XLSX, XLS</p>
              </div>
            )}
          </div>
        ) : (
          <>
            {selectedIds.size > 0 && (() => {
              const leadTags = [...new Set((leads || []).flatMap(l => (l as any).tags || []))];
              const wsTags = workspaceTags.map(t => t.name);
              const allTags = [...new Set([...wsTags, ...leadTags])].sort();
              return (
                <div className="mt-4 space-y-2">
                  <BulkActionsBar
                    entityType="leads"
                    selectedCount={selectedIds.size}
                    onClearSelection={() => setSelectedIds(new Set())}
                    onDelete={handleBulkDelete}
                    onExport={handleExport}
                    onAddTags={async (tags) => {
                      await bulkUpdateLeads.mutateAsync({ ids: Array.from(selectedIds), changes: { tags } });
                      syncTags.mutate(tags);
                      toast.success(`Tags aplicadas a ${selectedIds.size} leads`);
                      setSelectedIds(new Set());
                    }}
                    onBulkEdit={async (changes) => {
                      await bulkUpdateLeads.mutateAsync({ ids: Array.from(selectedIds), changes });
                      toast.success(`${selectedIds.size} leads atualizados`);
                      setSelectedIds(new Set());
                    }}
                    editableFields={leadBulkEditFields}
                    availableTags={allTags}
                    onStartSequence={() => setStartSequenceOpen(true)}
                  />
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={handleBulkAnalyze} disabled={bulkAnalyze.isPending}><Sparkles className="w-4 h-4 mr-2" />{t("analyzeAI")}</Button>
                    <Button variant="outline" size="sm" onClick={handleBulkAnalyzeLinkedIn} disabled={bulkAnalyzeLinkedIn.isPending}><Linkedin className="w-4 h-4 mr-2" />{t("analyzeLinkedIn")}</Button>
                  </div>
                </div>
              );
            })()}

            {(newLeadsCount > 0 || filters.onlyNew) && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant={filters.onlyNew ? "default" : "outline"}
                  className={cn(!filters.onlyNew && "border-red-500/40 text-red-600 hover:bg-red-500/10")}
                  onClick={() => setFilters(prev => ({ ...prev, onlyNew: !prev.onlyNew, page: 0 }))}
                >
                  <span className="mr-2 inline-block h-2 w-2 rounded-full bg-red-500" />
                  {filters.onlyNew ? "A mostrar só novas por tratar · ver todas" : `${newLeadsCount} ${newLeadsCount === 1 ? "lead nova" : "leads novas"} por abrir`}
                </Button>
              </div>
            )}

            {/* Mobile: Card View / Desktop: Table View */}
            {isMobile ? (
              <div className="mt-3 space-y-2">
                {isLoading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="rounded-lg border bg-card p-3 animate-pulse">
                        <div className="flex items-center gap-2.5">
                          <div className="h-5 w-5 rounded-xs bg-muted" />
                          <div className="h-9 w-9 rounded-full bg-muted" />
                          <div className="flex-1 space-y-1.5">
                            <div className="h-4 w-32 rounded-xs bg-muted" />
                            <div className="h-3 w-20 rounded-xs bg-muted" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : !displayLeads.length ? (
                  <div className="text-center py-8">
                    {searchValue ? <SearchEmptyState query={searchValue} /> : (
                      <EmptyState type="leads" title={t("noLeadsYet")} description={t("noLeadsDesc")} action={{ label: t("addLead"), onClick: () => setIsCreateDialogOpen(true) }} />
                    )}
                  </div>
                ) : (
                  paginatedLeads.map((lead) => (
                    <LeadMobileCard
                      key={lead.id}
                      lead={lead}
                      isSelected={selectedIds.has(lead.id)}
                      onToggleSelect={() => toggleSelect(lead.id)}
                      onAnalyze={() => handleAnalyzeLead(lead.id)}
                      isAnalyzing={analyzingId === lead.id}
                      onClick={() => navigate(`/dashboard/leads/${lead.id}`)}
                      duplicateCount={duplicateLeadIds.get(lead.id)}
                      onShowDuplicates={() => setActiveTab("duplicates")}
                      arrival={arrivalById?.get(lead.id)}
                      contactPause={pauseById?.[lead.id]}
                    />
                  ))
                )}
              </div>
            ) : (
              <div className="mt-4 rounded-lg border border-border bg-card overflow-hidden flex-1 min-w-0 min-h-0 overflow-y-auto">
                <StickyTableWrapper minWidth={`${Math.max(1200, totalColumns * 120)}px`}>
                  <TableHeader>
                    <TableRow>
                      <TableHead className={cn("w-[40px] whitespace-nowrap", stickyHeaderCheckboxStyles)}>
                        <Checkbox checked={allSelected} ref={(el) => { if (el) (el as any).indeterminate = someSelected; }} onCheckedChange={toggleSelectAll} />
                      </TableHead>
                      <TableHead className={cn("min-w-[180px] whitespace-nowrap", stickyHeaderNameStyles)}>{t("col_lead")}</TableHead>
                      {orderedVisibleColumns.map(col => (
                        <TableHead key={col.id} className="whitespace-nowrap">
                          {col.category === "ai" ? <span className="flex items-center gap-1">{col.label}<span className="text-[10px] text-muted-foreground">IA</span></span> : col.label}
                        </TableHead>
                      ))}
                      <TableHead className="w-[100px] whitespace-nowrap"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow><TableCell colSpan={totalColumns} className="p-0"><TableSkeleton rows={5} columns={totalColumns} showHeader={false} /></TableCell></TableRow>
                    ) : !displayLeads.length ? (
                      <TableRow><TableCell colSpan={totalColumns} className="text-center py-8">
                        {searchValue ? <SearchEmptyState query={searchValue} /> : (
                          <EmptyState type="leads" title={t("noLeadsYet")} description={t("noLeadsDesc")} action={{ label: t("addLead"), onClick: () => setIsCreateDialogOpen(true) }} />
                        )}
                      </TableCell></TableRow>
                    ) : (
                      paginatedLeads.map((lead) => {
                        const initials = lead.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
                        const dupCount = duplicateLeadIds.get(lead.id);
                        return (
                          <TableRow key={lead.id} className={cn("group transition-colors cursor-pointer", selectedIds.has(lead.id) && "bg-muted/50", lead.slaBreach && "bg-destructive/5")} onClick={() => navigate(`/dashboard/leads/${lead.id}`)}>
                            <TableCell className={cn("w-[40px]", stickyCheckboxStyles)} onClick={(e) => e.stopPropagation()}><Checkbox checked={selectedIds.has(lead.id)} onCheckedChange={() => toggleSelect(lead.id)} /></TableCell>
                            <TableCell className={stickyNameStyles}>
                              <div className="flex items-center gap-3">
                                <Avatar className="h-9 w-9"><AvatarFallback className="bg-gradient-to-br from-primary/80 to-primary text-primary-foreground text-xs font-medium">{initials}</AvatarFallback></Avatar>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <Link to={`/dashboard/leads/${lead.id}`} className="font-medium text-foreground hover:text-primary hover:underline truncate block relative z-10">{lead.name}</Link>
                                    <LeadNewBadge info={arrivalById?.get(lead.id)} />
                                    <ContactPauseBadge pause={pauseById?.[lead.id]} />
                                    {dupCount && (
                                      <Badge 
                                        variant="outline" 
                                        className="text-[9px] px-1.5 py-0 h-4 border-warning/40 bg-warning/10 text-warning cursor-pointer shrink-0"
                                        onClick={(e) => { e.stopPropagation(); setActiveTab("duplicates"); }}
                                      >
                                        <Copy className="h-2.5 w-2.5 mr-0.5" />
                                        {dupCount}
                                      </Badge>
                                    )}
                                  </div>
                                  <LeadCourseLine info={arrivalById?.get(lead.id)} />
                                  {(lead as any).company_name && <div className="flex items-center gap-1 text-xs text-muted-foreground"><Building2 className="w-3 h-3" /><span className="truncate">{(lead as any).company_name}</span></div>}
                                </div>
                              </div>
                            </TableCell>
                            {orderedVisibleColumns.map(col => <TableCell key={col.id} onClick={(e) => e.stopPropagation()}><InlineEditableTableCell columnId={col.id} entity={lead as any} entityType="lead" onUpdate={handleInlineUpdate} /></TableCell>)}
                            <TableCell onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleAnalyzeLead(lead.id)} disabled={analyzingId === lead.id}><Sparkles className={cn("w-4 h-4", analyzingId === lead.id && "animate-pulse")} /></Button>
                                <Link to={`/dashboard/leads/${lead.id}`}><Button variant="ghost" size="icon" className="h-7 w-7"><ExternalLink className="w-4 h-4" /></Button></Link>
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="w-4 h-4" /></Button></DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="bg-popover z-50">
                                    <DropdownMenuItem><Reply className="w-4 h-4 mr-2" />{t("sendMessage")}</DropdownMenuItem>
                                    <DropdownMenuItem><Target className="w-4 h-4 mr-2" />{t("createOpportunity")}</DropdownMenuItem>
                                    <DropdownMenuItem><Settings2 className="w-4 h-4 mr-2" />{t("activateAutomation")}</DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem><Archive className="w-4 h-4 mr-2" />{t("archive")}</DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </StickyTableWrapper>
              </div>
            )}

            {totalLeads > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 px-1 sm:px-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                  <span>{t("show")}</span>
                  <Select value={pageSize.toString()} onValueChange={handlePageSizeChange}>
                    <SelectTrigger className="w-[60px] sm:w-[70px] h-8 text-xs sm:text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-popover z-50">{PAGE_SIZE_OPTIONS.map(size => <SelectItem key={size} value={size.toString()}>{size}</SelectItem>)}</SelectContent>
                  </Select>
                  <span className="hidden sm:inline">{t("perPage")}</span>
                  <span className="text-muted-foreground/70">({totalLeads})</span>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="text-xs sm:text-sm text-muted-foreground">{currentPage}/{totalPages || 1}</span>
                  <div className="flex items-center gap-0.5 sm:gap-1">
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /><ChevronLeft className="h-4 w-4 -ml-2" /></Button>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1}><ChevronLeft className="h-4 w-4" /></Button>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages || totalPages === 0}><ChevronRight className="h-4 w-4" /></Button>
                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages || totalPages === 0}><ChevronRight className="h-4 w-4" /><ChevronRight className="h-4 w-4 -ml-2" /></Button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        <CreateLeadDialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen} />

        <StartTaskSequenceDialog
          open={startSequenceOpen}
          onOpenChange={setStartSequenceOpen}
          leads={(leads || []).filter((l) => selectedIds.has(l.id)).map((l) => ({ id: l.id, name: l.name || "Lead" }))}
          onFinished={() => setSelectedIds(new Set())}
        />

        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("deleteLeadsTitle", { count: selectedIds.size })}</AlertDialogTitle>
              <AlertDialogDescription>{t("deleteLeadsDesc")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
              <AlertDialogAction onClick={handleBulkDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                {deleteLeads.isPending ? t("deleting") : t("delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <UnifiedDuplicateDialog open={isDuplicatesOpen} onOpenChange={setIsDuplicatesOpen} entityType="leads" />
      </div>
    </div>
  );
}
