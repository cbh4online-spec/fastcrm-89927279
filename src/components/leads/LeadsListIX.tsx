import { presenceOptions, normalizePresenceSelection, matchesPresence } from "@/lib/filters/presenceConditions";
import { TableViewsMenu } from "@/components/common/TableViewsMenu";
import { usePersistedState } from "@/hooks/usePersistedState";
import { useClampListPage, useListPaging, useSessionState } from "@/hooks/useListPaging";
import { IcpScoreBadge } from "@/components/crm/LeadIcpScoreCard";
import { computeLeadPageKpis } from "@/lib/crm/leadKpis";
import { mobileCellClass, mobileCellLabel } from "@/components/documents/listing/mobileCardCell";
import { ListColumnsHeader } from "@/components/documents/listing/ListColumnsHeader";
import { useMemo, useState } from "react";
import { saveEntityListNavigation } from "@/hooks/useEntityListNavigation";
import { EntityArchiveFilter, type EntityArchiveState } from "@/components/entity/EntityArchiveFilter";
import { EntityStatusBadges } from "@/components/entity/EntityStatusBadges";
import { EntityArchiveBlockActions, EntityArchiveBlockDialogs, type EntityActionRequest } from "@/components/entity/EntityArchiveBlockActions";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Pencil } from "lucide-react";
import { RenameEntityDialog, type RenameEntityTarget } from "@/components/entity/RenameEntityDialog";
import { useNavigate } from "@/lib/router-compat";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DocumentListLayout,
  DocumentListToolbar,
  DocumentStatusBadge,
  type DocumentStatusTone,
  ListKPIStrip,
  type ListKPI,
  scoreToneClass,
  moneyToneClass,
} from "@/components/documents/listing";
import { Flame, Target, Euro, Clock } from "lucide-react";
import { useSmartLeads, type SmartLead } from "@/hooks/useSmartLeads";
import { CreateLeadDialog } from "@/components/crm/CreateLeadDialog";
import { EditLeadDialog, type EditableLead } from "@/components/crm/EditLeadDialog";
import { LoadingSpinner, EmptyState } from "@/components/design-system";
import {
  LEAD_COLUMNS,
  LeadsColumnsPicker,
  useLeadColumns,
} from "./LeadsColumnsPicker";
import { cn } from "@/lib/utils";
import { Copy } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useEntityListSelection } from "@/hooks/useEntityListSelection";
import { EntitySelectionBar } from "@/components/entity/EntitySelectionBar";
import { StartTaskSequenceDialog } from "@/components/tasks/StartTaskSequenceDialog";
import { Workflow } from "lucide-react";
import { EntityMergeDialog } from "@/components/entity/EntityMergeDialog";
import { UnifiedDuplicateDialog } from "@/components/crm/UnifiedDuplicateDialog";
import {
  EntityFacetFilters,
  EntityFacetChips,
  type FacetDef,
  type FacetOption,
} from "@/components/entity/EntityFacetFilters";
import { getSourceLabel, getLeadStatusLabel, getLeadTemperatureLabel } from "@/lib/leadSourceLabels";
import { useLeadFilterOptions } from "@/hooks/useSmartLeads";

const isArchiveState = (v: unknown): v is EntityArchiveState => v === "active" || v === "archived" || v === "all";

type SortKey =
  | "name"
  | "created_at"
  | "lead_score"
  | "icp_fit_score"
  | "estimated_value"
  | "last_contact_at"
  | "source"
  | "status";

const STATUS_LABEL: Record<string, { label: string; tone: DocumentStatusTone }> = {
  new: { label: "Novo", tone: "pending" },
  in_progress: { label: "Em curso", tone: "sent" },
  completed: { label: "Concluído", tone: "approved" },
};

const TEMP_LABEL: Record<string, { label: string; tone: DocumentStatusTone }> = {
  hot: { label: "Quente", tone: "overdue" },
  warm: { label: "Morno", tone: "pending" },
  cold: { label: "Frio", tone: "sent" },
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency: "EUR",
  }).format(value || 0);
}

/** Data e hora de criação (dd/mm/aaaa, hh:mm). */
function formatDateTime(value?: string | null) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return "—";
  }
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("pt-PT");
  } catch {
    return "—";
  }
}

function renderCell(col: string, lead: SmartLead) {
  switch (col) {
    case "status": {
      const meta = STATUS_LABEL[lead.status] ?? { label: lead.status, tone: "neutral" as DocumentStatusTone };
      return <DocumentStatusBadge label={meta.label} tone={meta.tone} />;
    }
    case "name":
      return (
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-foreground">
              {lead.name || "(sem nome)"}
            </span>
            <EntityStatusBadges
              size="sm"
              isBlocked={(lead as any).is_blocked}
              blockReason={(lead as any).block_reason}
              archivedAt={(lead as any).archived_at}
              archiveReason={(lead as any).archive_reason}
            />
          </div>
          {lead.company_name && (
            <span className="truncate text-xs text-muted-foreground">
              {lead.company_name}
            </span>
          )}
        </div>
      );
    case "email":
      return (
        <span className="truncate text-sm text-foreground">
          {lead.email || "—"}
        </span>
      );
    case "phone":
      return <span className="text-sm text-foreground">{lead.phone || "—"}</span>;
    case "company":
      return (
        <span className="truncate text-sm text-foreground">
          {lead.company_name || "—"}
        </span>
      );
    case "source":
      return (
        <span className="text-sm text-muted-foreground">{lead.source || "—"}</span>
      );
    case "temperature": {
      const meta = TEMP_LABEL[lead.ai_temperature] ?? {
        label: lead.ai_temperature || "—",
        tone: "neutral" as DocumentStatusTone,
      };
      return <DocumentStatusBadge label={meta.label} tone={meta.tone} />;
    }
    case "score":
      return (
        <div className="w-full text-right">
          <span className={cn("text-sm font-semibold tabular-nums", scoreToneClass(lead.lead_score))}>
            {lead.lead_score ?? 0}
          </span>
        </div>
      );
    case "icp":
      return (
        <div className="w-full text-right" title={(lead as any).icp_summary || undefined}>
          <IcpScoreBadge score={(lead as any).icp_fit_score} />
        </div>
      );
    case "value":
      return (
        <div className="w-full text-right">
          <span className={cn("text-sm font-semibold tabular-nums", moneyToneClass("revenue", lead.estimated_value || 0))}>
            {formatCurrency(lead.estimated_value || 0)}
          </span>
        </div>
      );
    case "created_at":
      return (
        <div className="w-full text-sm text-muted-foreground">
          {formatDateTime(lead.created_at)}
        </div>
      );
    case "last_contact": {
      const ts = lead.last_contact_at ? new Date(lead.last_contact_at).getTime() : 0;
      const stale = ts > 0 && Date.now() - ts > 14 * 24 * 60 * 60 * 1000;
      return (
        <div className={cn(
          "w-full text-right text-sm",
          !ts ? "text-destructive" : stale ? "text-warning font-medium" : "text-foreground",
        )}>
          {ts ? formatDate(lead.last_contact_at) : "Nunca"}
        </div>
      );
    }
    case "assigned_to":
      return (
        <span className="truncate text-sm text-foreground">
          {lead.assigned_to ? lead.assigned_to.slice(0, 8) : "—"}
        </span>
      );
    case "tags":
      return (
        <div className="flex flex-wrap gap-1">
          {(lead.tags || []).slice(0, 3).map((t) => (
            <span
              key={t}
              className={t.toLowerCase() === "stripe" ? "rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary" : "rounded-full bg-muted px-2 py-0.5 text-xs text-foreground"}
            >
              {t}
            </span>
          ))}
          {(!lead.tags || lead.tags.length === 0) && (
            <span className="text-xs text-muted-foreground">—</span>
          )}
        </div>
      );
    case "address": {
      const parts = [lead.address, lead.address_number, lead.address_floor]
        .map((v) => (v || "").trim())
        .filter(Boolean);
      return (
        <span className="truncate text-sm text-foreground" title={parts.join(", ")}>
          {parts.length ? parts.join(", ") : "—"}
        </span>
      );
    }
    case "postal_code":
      return <span className="text-sm text-foreground">{lead.postal_code || "—"}</span>;
    case "city":
      return <span className="truncate text-sm text-foreground">{lead.city || "—"}</span>;
    case "country":
      return <span className="truncate text-sm text-foreground">{lead.country || "—"}</span>;
    default:
      return null;
  }
}

const COLUMN_WIDTH: Record<string, string> = {
  status: "w-[90px] shrink-0",
  name: "min-w-[180px] flex-1",
  email: "min-w-[180px] flex-1",
  phone: "w-[130px] shrink-0",
  company: "min-w-[160px] flex-1",
  source: "w-[120px] shrink-0",
  temperature: "w-[100px] shrink-0",
  score: "w-[80px] shrink-0",
  icp: "w-[110px] shrink-0",
  value: "w-[130px] shrink-0",
  created_at: "w-[120px] shrink-0",
  last_contact: "w-[140px] shrink-0",
  assigned_to: "w-[120px] shrink-0",
  tags: "min-w-[140px] flex-1",
  address: "min-w-[200px] flex-1",
  postal_code: "w-[110px] shrink-0",
  city: "w-[140px] shrink-0",
  country: "w-[120px] shrink-0",
};

const NUMERIC_COLUMNS = ["score", "icp", "value", "last_contact"];

export function LeadsListIX() {
  const navigate = useNavigate();
  const [search, setSearch] = usePersistedState<string>("leads-ix-search", "");
  const { page, setPage, pageSize, setPageSize } = useListPaging("leads-ix");
  const [sortBy, setSortBy] = usePersistedState<SortKey>("leads-ix-sortBy-v2", "created_at");
  const [sortDir, setSortDir] = usePersistedState<"asc" | "desc">("leads-ix-sortDir-v2", "desc");
  const [createOpen, setCreateOpen] = useState(false);
  const [entityAction, setEntityAction] = useState<EntityActionRequest>(null);
  const [renameTarget, setRenameTarget] = useState<RenameEntityTarget | null>(null);
  const [editTarget, setEditTarget] = useState<EditableLead | null>(null);
  const { columns, setColumns } = useLeadColumns();

  // Página, linhas por página e «Ativos/Arquivados» ficam guardados ao abrir um registo e voltar.
  const [archiveState, setArchiveState] = useSessionState<EntityArchiveState>("leads-ix-archiveState", "active", isArchiveState);
  const [sourceFilter, setSourceFilter] = usePersistedState<string[]>("leads-ix-sourceFilter", []);
  const [tagFilter, setTagFilter] = usePersistedState<string[]>("leads-ix-tagFilter", []);
  const [statusFilter, setStatusFilter] = usePersistedState<string[]>("leads-ix-statusFilter", []);
  const [temperatureFilter, setTemperatureFilter] = usePersistedState<string[]>("leads-ix-temperatureFilter", []);
  const [icpFilter, setIcpFilter] = usePersistedState<string[]>("leads-ix-icpFilter", []);
  const [presenceFilter, setPresenceFilter] = usePersistedState<string[]>("leads-ix-presenceFilter", []);

  const { data, isLoading } = useSmartLeads({
    search,
    page,
    pageSize,
    archiveState,
    sortBy: `${sortBy}:${sortDir}`,
    sources: sourceFilter,
    tags: tagFilter,
    statuses: statusFilter,
    temperatures: temperatureFilter,
    presence: presenceFilter,
    smartFilter: icpFilter.includes("call_worthy") ? "call_worthy" : undefined,
  });

  const { data: filterOptions } = useLeadFilterOptions(archiveState === "all" ? "all" : archiveState);

  const facets = useMemo<FacetDef[]>(() => {
    const toOptions = (values: { value: string; count: number }[] | undefined, labelize?: (v: string) => string): FacetOption[] =>
      (values ?? []).map((v) => ({ value: v.value, label: labelize ? labelize(v.value) : v.value, count: v.count }));
    return [
      {
        key: "presence",
        label: "Condições",
        options: presenceOptions([{ key: "email", label: "email" }, { key: "phone", label: "telefone" }, { key: "company", label: "empresa" }, { key: "website", label: "website" }]),
        selected: presenceFilter,
        onChange: (v) => { setPresenceFilter((prev) => normalizePresenceSelection(prev, v)); setPage(0); },
      },
      {
        key: "source",
        label: "Origem",
        options: toOptions(filterOptions?.sources, getSourceLabel),
        selected: sourceFilter,
        onChange: (v) => { setSourceFilter(v); setPage(0); },
      },
      {
        key: "status",
        label: "Estado",
        options: toOptions(filterOptions?.statuses, getLeadStatusLabel),
        selected: statusFilter,
        onChange: (v) => { setStatusFilter(v); setPage(0); },
      },
      {
        key: "icp",
        label: "Encaixe",
        options: [{ value: "call_worthy", label: "Vale uma ligação (≥ 70)", count: 0 }],
        selected: icpFilter,
        onChange: (v) => { setIcpFilter(v); setPage(0); },
      },
      {
        key: "temperature",
        label: "Temperatura",
        options: toOptions(filterOptions?.temperatures, getLeadTemperatureLabel),
        selected: temperatureFilter,
        onChange: (v) => { setTemperatureFilter(v); setPage(0); },
      },
      {
        key: "tags",
        label: "Tags",
        options: toOptions(filterOptions?.tags),
        selected: tagFilter,
        onChange: (v) => { setTagFilter(v); setPage(0); },
      },
    ];
  }, [filterOptions, sourceFilter, statusFilter, temperatureFilter, tagFilter, presenceFilter]);

  const leads: SmartLead[] = data?.data ?? [];
  const totalCount = data?.totalCount ?? 0;
  useClampListPage(page, setPage, pageSize, isLoading ? null : totalCount);

  // A ordenação é feita no servidor (sortBy: "coluna:direção").
  const sortedLeads = leads;

  const orderedColumns = useMemo(
    () => LEAD_COLUMNS.filter((c) => columns.includes(c.key)).map((c) => c.key),
    [columns]
  );

  const [mergeOpen, setMergeOpen] = useState(false);
  const [startSequenceOpen, setStartSequenceOpen] = useState(false);
  const [duplicatesOpen, setDuplicatesOpen] = useState(false);
  const pageIds = useMemo(() => sortedLeads.map((l) => l.id), [sortedLeads]);
  const selection = useEntityListSelection(pageIds);
  const selectedRecords = useMemo(
    () => sortedLeads.filter((l) => selection.selectedSet.has(l.id)),
    [sortedLeads, selection.selectedSet],
  );


  const kpis = useMemo<ListKPI[]>(() => {
    const { hot, pipeline, stale, avg } = computeLeadPageKpis(sortedLeads);
    const scopeHint = totalCount > sortedLeads.length
      ? `Só nesta página: ${sortedLeads.length.toLocaleString("pt-PT")} de ${totalCount.toLocaleString("pt-PT")} leads filtradas`
      : `Todas as ${totalCount.toLocaleString("pt-PT")} leads filtradas`;
    return [
      { key: "hot", label: "Leads quentes", value: String(hot), hint: scopeHint, icon: Flame, tone: hot > 0 ? "danger" : "neutral" },
      { key: "pipeline", label: "Valor potencial", value: formatCurrency(pipeline), hint: scopeHint, icon: Euro, tone: "primary" },
      { key: "score", label: "Score médio", value: String(avg), hint: scopeHint, icon: Target, tone: avg >= 70 ? "success" : avg >= 40 ? "warning" : "neutral" },
      { key: "stale", label: "Sem contacto (14d)", value: String(stale), hint: scopeHint, icon: Clock, tone: stale > 0 ? "warning" : "neutral" },
    ].map((k) => {
      const active =
        k.key === "hot" ? temperatureFilter.length === 1 && temperatureFilter[0] === "hot"
        : k.key === "pipeline" ? sortBy === "estimated_value" && sortDir === "desc"
        : k.key === "score" ? sortBy === "lead_score" && sortDir === "desc"
        : sortBy === "last_contact_at" && sortDir === "asc";
      const onClick = () => {
        setPage(0);
        if (k.key === "hot") { setTemperatureFilter(active ? [] : ["hot"]); return; }
        const key: SortKey = k.key === "pipeline" ? "estimated_value" : k.key === "score" ? "lead_score" : "last_contact_at";
        if (active) { setSortBy("name"); setSortDir("asc"); }
        else { setSortBy(key); setSortDir(k.key === "stale" ? "asc" : "desc"); }
      };
      return { ...k, active, onClick };
    }) as ListKPI[];
  }, [sortedLeads, totalCount, temperatureFilter, sortBy, sortDir]);

  return (
    <DocumentListLayout
      title="Leads"
      searchValue={search}
      onSearchChange={(v) => {
        setSearch(v);
        setPage(0);
      }}
      searchPlaceholder="Pesquisar por nome, email ou empresa"
      primaryAction={
        <div className="flex w-full md:w-auto items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setDuplicatesOpen(true)}
            className="h-12 rounded-full px-6 text-sm font-semibold max-md:h-10 max-md:w-10 max-md:px-0"
          >
            <Copy className="mr-2 h-4 w-4 max-md:mr-0" />
            <span className="max-md:sr-only">Duplicados</span>
          </Button>
          <Button
            onClick={() => setCreateOpen(true)}
            className="h-12 rounded-full bg-primary px-6 max-md:h-10 max-md:flex-1 text-sm font-semibold shadow-xs hover:bg-primary/90"
          >
            <Plus className="mr-2 h-4 w-4" />
            Criar Lead
          </Button>
        </div>
      }

      toolbar={
        <DocumentListToolbar
          sortOptions={[
            { value: "name", label: "Nome" },
            { value: "created_at", label: "Data de criação" },
            { value: "lead_score", label: "Score" },
            { value: "icp_fit_score", label: "Encaixe (cliente ideal)" },
            { value: "estimated_value", label: "Valor estimado" },
            { value: "last_contact_at", label: "Último contacto" },
            { value: "source", label: "Origem" },
            { value: "status", label: "Estado" },
          ]}
          sortValue={sortBy}
          onSortChange={(v) => setSortBy(v as SortKey)}
          sortDirection={sortDir}
          onToggleSortDirection={() =>
            setSortDir((d) => (d === "asc" ? "desc" : "asc"))
          }
          pageSize={pageSize}
          pageSizeOptions={[10, 25, 50, 100]}
          onPageSizeChange={(v) => {
            setPageSize(v);
            setPage(0);
          }}
          totalCount={totalCount}
          countLabel="Leads"
          extra={
            <div className="flex items-center gap-2">
              <EntityArchiveFilter value={archiveState} onChange={(v) => { setArchiveState(v); setPage(0); }} />
              <EntityFacetFilters facets={facets} />
              <TableViewsMenu storageKey="leads-ix" getState={() => ({ visibleColumns: columns, columnOrder: columns, filters: { sourceFilter, tagFilter, statusFilter, temperatureFilter, icpFilter, presenceFilter }, sortValue: `${sortBy}:${sortDir}`, searchValue: search })} onApply={(v) => { const fv = v.filters as Record<string, unknown>; setSourceFilter(Array.isArray(fv["sourceFilter"]) ? fv["sourceFilter"] as string[] : []); setTagFilter(Array.isArray(fv["tagFilter"]) ? fv["tagFilter"] as string[] : []); setStatusFilter(Array.isArray(fv["statusFilter"]) ? fv["statusFilter"] as string[] : []); setTemperatureFilter(Array.isArray(fv["temperatureFilter"]) ? fv["temperatureFilter"] as string[] : []); setIcpFilter(Array.isArray(fv["icpFilter"]) ? fv["icpFilter"] as string[] : []); setPresenceFilter(Array.isArray(fv["presenceFilter"]) ? fv["presenceFilter"] as string[] : []); if (v.visibleColumns?.length) setColumns(v.visibleColumns as any); if (v.sortValue) { const [b, d] = v.sortValue.split(":"); setSortBy(b as SortKey); setSortDir(d === "desc" ? "desc" : "asc"); } setSearch(v.searchValue ?? ""); setPage(0); }} />
              <div className="hidden md:block"><LeadsColumnsPicker value={columns} onChange={setColumns} /></div>
            </div>
          }
        />
      }
    >
      <ListKPIStrip items={kpis} isLoading={isLoading} note="Valores calculados sobre a página atual de resultados." />

      <EntityFacetChips facets={facets} />

      <EntitySelectionBar
        count={selection.count}
        entityLabel="lead"
        onMerge={() => setMergeOpen(true)}
        onClear={selection.clear}
        fixedOnMobile
      >
        <Button variant="outline" className="min-h-11" onClick={() => setStartSequenceOpen(true)}><Workflow className="mr-2 h-4 w-4" />Inscrever em sequência</Button>
      </EntitySelectionBar>
      {selection.count > 0 && <div className="h-32 md:hidden" aria-hidden />}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : sortedLeads.length === 0 ? (
        <EmptyState
          title="Sem leads"
          description="Não foram encontrados leads com os filtros atuais."
        />
      ) : (
        <div className="flex flex-col gap-2">
          <div className="hidden md:flex items-center gap-4 px-4">
            <Checkbox
              checked={selection.allPageSelected}
              onCheckedChange={() => selection.togglePage()}
              aria-label="Selecionar todas as leads da página"
            />
            <div className="min-w-0 flex-1">
              <ListColumnsHeader
                orderedColumns={orderedColumns}
                definitions={LEAD_COLUMNS}
                columnWidth={COLUMN_WIDTH}
                rightAlignedKeys={NUMERIC_COLUMNS}
              />
            </div>
          </div>
          {sortedLeads.map((lead, idx) => (
            <div
              key={lead.id}
              role="button"
              onClick={() => {
                saveEntityListNavigation("lead", sortedLeads.map((l) => l.id), "/dashboard/leads");
                navigate(`/dashboard/leads/${lead.id}`);
              }}
              className={cn(
                "flex cursor-pointer items-center gap-4 max-md:flex-wrap max-md:gap-x-3 max-md:gap-y-1 md:overflow-x-auto rounded-xl border border-border px-4 py-3 shadow-xs transition-colors hover:border-primary/40 hover:bg-accent/40 hover:shadow-md",
                idx % 2 === 1 ? "bg-muted/20" : "bg-card",
                ((lead as any).is_blocked || (lead as any).archived_at) && "opacity-60",
                selection.isSelected(lead.id) && "border-primary/50 bg-primary/5",
              )}
            >
              <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                <Checkbox
                  checked={selection.isSelected(lead.id)}
                  onCheckedChange={() => selection.toggle(lead.id)}
                  aria-label={`Selecionar ${lead.name || "lead"}`}
                />
              </div>
              {orderedColumns.map((col, colIdx) => (
                <div
                  key={col}
                  data-label={mobileCellLabel(col, LEAD_COLUMNS.find((d) => d.key === col)?.label)}
                  className={cn(
                    "flex min-w-0 items-center overflow-hidden",
                    COLUMN_WIDTH[col] ?? "min-w-[120px]",
                    mobileCellClass(col, colIdx, lead as any),
                  )}
                >
                  {renderCell(col, lead)}
                </div>
              ))}
              <div className="ml-auto shrink-0 max-md:order-3" onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Ações">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      className="gap-2"
                      onSelect={() => setTimeout(() => setRenameTarget({ id: lead.id, name: lead.name }), 0)}
                    >
                      <Pencil className="h-4 w-4" />
                      Renomear
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="gap-2"
                      onSelect={() => setTimeout(() => setEditTarget(lead as unknown as EditableLead), 0)}
                    >
                      <Pencil className="h-4 w-4" />
                      Editar
                    </DropdownMenuItem>
                    <EntityArchiveBlockActions
                      entity="lead"
                      id={lead.id}
                      isBlocked={(lead as any).is_blocked}
                      archivedAt={(lead as any).archived_at}
                      withSeparator
                      onRequestBlock={(rid) => setEntityAction({ action: "block", id: rid })}
                      onRequestArchive={(rid) => setEntityAction({ action: "archive", id: rid })}
                    />
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          ))}
        </div>
      )}

      {totalCount > pageSize && (
        <div className="mt-4 flex items-center justify-end gap-2 text-sm max-md:justify-center">
          <Button
            variant="ghost"
            size="sm"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            Anterior
          </Button>
          <span className="text-muted-foreground">
            Página {page + 1} de {Math.max(1, Math.ceil(totalCount / pageSize))}
          </span>
          <Button
            variant="ghost"
            size="sm"
            disabled={(page + 1) * pageSize >= totalCount}
            onClick={() => setPage((p) => p + 1)}
          >
            Seguinte
          </Button>
        </div>
      )}

      <CreateLeadDialog open={createOpen} onOpenChange={setCreateOpen} />
      <StartTaskSequenceDialog open={startSequenceOpen} onOpenChange={setStartSequenceOpen} leads={selectedRecords.map(lead => ({ id: lead.id, name: lead.name }))} onFinished={selection.clear} />
      <EntityMergeDialog
        open={mergeOpen}
        onOpenChange={setMergeOpen}
        entity="lead"
        records={selectedRecords as any}
        onMerged={selection.clear}
      />
      <UnifiedDuplicateDialog open={duplicatesOpen} onOpenChange={setDuplicatesOpen} entityType="leads" />

      <RenameEntityDialog
        entity="lead"
        target={renameTarget}
        onOpenChange={(o) => { if (!o) setRenameTarget(null); }}
      />

      <EditLeadDialog
        lead={editTarget}
        open={!!editTarget}
        onOpenChange={(o) => { if (!o) setEditTarget(null); }}
      />



      <EntityArchiveBlockDialogs
        entity="lead"
        request={entityAction}
        onOpenChange={(o) => { if (!o) setEntityAction(null); }}
      />
    </DocumentListLayout>
  );
}
