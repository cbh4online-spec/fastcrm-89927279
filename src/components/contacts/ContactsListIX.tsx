import { presenceOptions, normalizePresenceSelection, matchesPresence } from "@/lib/filters/presenceConditions";
import { TableViewsMenu } from "@/components/common/TableViewsMenu";
import { usePersistedState } from "@/hooks/usePersistedState";
import { useClampListPage, useListPaging, useSessionState } from "@/hooks/useListPaging";
import { normalizeSearchTerm, matchesAllWords } from "@/lib/search/normalize";
import { displayLabel } from "@/lib/crm/displayLabels";
import { mobileCellClass, mobileCellLabel } from "@/components/documents/listing/mobileCardCell";
import { ListColumnsHeader } from "@/components/documents/listing/ListColumnsHeader";
import { useMemo, useState } from "react";
import { useNavigate } from "@/lib/router-compat";
import { Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DocumentListLayout,
  DocumentListToolbar,
  ListKPIStrip,
  type ListKPI,
  scoreToneClass,
} from "@/components/documents/listing";
import { Users, UserPlus, Mail, Phone, Lock } from "lucide-react";
import {
  ListColumnsPicker,
  useListColumns,
  type ListColumnDef,
} from "@/components/documents/listing/ListColumnsPicker";
import { usePageElementVisibility } from "@/hooks/usePageElementVisibility";
import { useContacts, type Contact } from "@/hooks/useContacts";
import { CreateContactDialog } from "@/components/contacts/CreateContactDialog";
import { ContactsCsvImportDialog } from "@/components/contacts/ContactsCsvImportDialog";
import { LoadingSpinner, EmptyState } from "@/components/design-system";
import { saveEntityListNavigation } from "@/hooks/useEntityListNavigation";
import { EntityArchiveFilter, type EntityArchiveState } from "@/components/entity/EntityArchiveFilter";
import { EntityStatusBadges } from "@/components/entity/EntityStatusBadges";
import { EntityArchiveBlockActions, EntityArchiveBlockDialogs, type EntityActionRequest } from "@/components/entity/EntityArchiveBlockActions";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { RenameEntityDialog, type RenameEntityTarget } from "@/components/entity/RenameEntityDialog";
import { MoreHorizontal, Copy, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { useEntityListSelection } from "@/hooks/useEntityListSelection";
import { EntitySelectionBar } from "@/components/entity/EntitySelectionBar";
import { EntityMergeDialog } from "@/components/entity/EntityMergeDialog";
import { UnifiedDuplicateDialog } from "@/components/crm/UnifiedDuplicateDialog";
import {
  EntityFacetFilters,
  EntityFacetChips,
  buildFacetOptions,
  matchesFacet,
  type FacetDef,
} from "@/components/entity/EntityFacetFilters";
import { getSourceLabel } from "@/lib/leadSourceLabels";

const isArchiveState = (v: unknown): v is EntityArchiveState => v === "active" || v === "archived" || v === "all";

type SortKey =
  | "name"
  | "created_at"
  | "pare_score"
  | "icp_fit_score"
  | "engagement_score"
  | "next_followup_at"
  | "city";

const COLUMNS: ListColumnDef[] = [
  { key: "created_at", label: "Data de criação", required: true },
  { key: "name", label: "Nome", required: true },
  { key: "email", label: "Email", defaultVisible: true },
  { key: "phone", label: "Telefone", defaultVisible: true },
  { key: "company", label: "Empresa", defaultVisible: true },
  { key: "job_title", label: "Cargo", defaultVisible: false },
  { key: "tax_id", label: "NIF", defaultVisible: false },
  { key: "client_number", label: "Nº cliente", defaultVisible: false },
  { key: "lead_status", label: "Estado", defaultVisible: false },
  { key: "pare_score", label: "Score PARE", defaultVisible: true },
  { key: "icp_fit_score", label: "Adequação ICP", defaultVisible: false },
  { key: "engagement_score", label: "Envolvimento", defaultVisible: false },
  { key: "next_followup_at", label: "Próximo follow-up", defaultVisible: false },
  { key: "tags", label: "Tags", defaultVisible: false },
  { key: "address", label: "Morada", defaultVisible: false },
  { key: "postal_code", label: "Código Postal", defaultVisible: false },
  { key: "city", label: "Cidade", defaultVisible: false },
  { key: "country", label: "País", defaultVisible: false },
];

const COLUMN_WIDTH: Record<string, string> = {
  name: "min-w-[180px] flex-1",
  email: "min-w-[200px] flex-1",
  phone: "w-[140px] shrink-0",
  company: "min-w-[160px] flex-1",
  job_title: "w-[140px] shrink-0",
  tax_id: "w-[110px] shrink-0",
  client_number: "w-[110px] shrink-0",
  lead_status: "w-[110px] shrink-0",
  pare_score: "w-[90px] shrink-0",
  icp_fit_score: "w-[90px] shrink-0",
  engagement_score: "w-[110px] shrink-0",
  created_at: "w-[120px] shrink-0",
  next_followup_at: "w-[140px] shrink-0",
  tags: "min-w-[140px] flex-1",
  address: "min-w-[200px] flex-1",
  postal_code: "w-[110px] shrink-0",
  city: "w-[140px] shrink-0",
  country: "w-[120px] shrink-0",
};

const NUMERIC_COLUMNS = [
  "pare_score", "icp_fit_score", "engagement_score", "created_at", "next_followup_at",
];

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
  try { return new Date(value).toLocaleDateString("pt-PT"); } catch { return "—"; }
}

function renderCell(col: string, c: Contact) {
  switch (col) {
    case "name":
      return (
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-foreground">{c.name || "(sem nome)"}</span>
            <EntityStatusBadges
              size="sm"
              isBlocked={(c as any).is_blocked}
              blockReason={(c as any).block_reason}
              archivedAt={(c as any).archived_at}
              archiveReason={(c as any).archive_reason}
            />
          </div>
          {c.company && <span className="truncate text-xs text-muted-foreground">{c.company}</span>}
        </div>
      );
    case "email": return <span className="truncate text-sm text-foreground">{c.email || "—"}</span>;
    case "phone": return <span className="text-sm text-foreground">{c.phone || "—"}</span>;
    case "company": return <span className="truncate text-sm text-foreground">{c.company || "—"}</span>;
    case "job_title": return <span className="truncate text-sm text-foreground">{c.job_title || "—"}</span>;
    case "tax_id": return <span className="text-sm text-foreground">{c.tax_id || "—"}</span>;
    case "client_number": return <span className="text-sm text-foreground">{c.client_number || "—"}</span>;
    case "lead_status": return <span className="text-sm text-foreground">{displayLabel(c.lead_status)}</span>;
    case "pare_score":
      return <div className="w-full shrink-0 text-right max-md:w-auto max-md:min-w-fit max-md:text-left"><span className={cn("text-sm font-semibold tabular-nums max-md:text-xs", scoreToneClass(c.pare_score))}>{c.pare_score ?? 0}</span></div>;
    case "icp_fit_score":
      return <div className="w-full text-right"><span className={cn("text-sm font-semibold tabular-nums", scoreToneClass(c.icp_fit_score))}>{c.icp_fit_score ?? 0}</span></div>;
    case "engagement_score":
      return <div className="w-full text-right"><span className={cn("text-sm font-semibold tabular-nums", scoreToneClass(c.engagement_score))}>{c.engagement_score ?? 0}</span></div>;
    case "created_at":
      return <div className="w-full shrink-0 text-right text-sm text-muted-foreground max-md:w-auto max-md:min-w-fit max-md:text-left max-md:text-xs">{c.created_at ? formatDateTime(c.created_at) : "Sem data"}</div>;
    case "next_followup_at": {
      const ts = c.next_followup_at ? new Date(c.next_followup_at).getTime() : 0;
      const late = ts > 0 && ts < Date.now();
      return (
        <div className={cn("w-full text-right text-sm", late ? "font-semibold text-destructive" : ts ? "text-foreground" : "text-muted-foreground/60")}>
          {formatDate(c.next_followup_at)}
        </div>
      );
    }
    case "tags":
      return (
        <div className="flex flex-wrap gap-1">
          {(c.tags || []).slice(0, 3).map((t) => (
            <span key={t} className={t.toLowerCase() === "stripe" ? "rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary" : "rounded-full bg-muted px-2 py-0.5 text-xs text-foreground"}>{t}</span>
          ))}
          {(!c.tags || c.tags.length === 0) && <span className="text-xs text-muted-foreground">—</span>}
        </div>
      );
    case "address": {
      const parts = [c.address, c.address_number, c.address_floor]
        .map((v) => (v || "").trim())
        .filter(Boolean);
      return (
        <span className="truncate text-sm text-foreground" title={parts.join(", ")}>
          {parts.length ? parts.join(", ") : "—"}
        </span>
      );
    }
    case "postal_code":
      return <span className="text-sm text-foreground">{c.postal_code || "—"}</span>;
    case "city":
      return <span className="truncate text-sm text-foreground">{c.city || "—"}</span>;
    case "country":
      return <span className="truncate text-sm text-foreground">{c.country || "—"}</span>;
    default: return null;
  }
}

export function ContactsListIX() {
  const navigate = useNavigate();
  // Página, linhas por página e «Ativos/Arquivados» ficam guardados ao abrir um registo e voltar.
  const [archiveState, setArchiveState] = useSessionState<EntityArchiveState>("contacts-ix-archiveState", "active", isArchiveState);
  const { contacts, isLoading } = useContacts({ archiveState });
  const [search, setSearch] = usePersistedState<string>("contacts-ix-search", "");
  const { page, setPage, pageSize, setPageSize } = useListPaging("contacts-ix");
  const [sortBy, setSortBy] = usePersistedState<SortKey>("contacts-ix-sortBy-v2", "created_at");
  const [sortDir, setSortDir] = usePersistedState<"asc" | "desc">("contacts-ix-sortDir-v2", "desc");
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [entityAction, setEntityAction] = useState<EntityActionRequest>(null);
  const [renameTarget, setRenameTarget] = useState<RenameEntityTarget | null>(null);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [duplicatesOpen, setDuplicatesOpen] = useState(false);
  const [sourceFilter, setSourceFilter] = usePersistedState<string[]>("contacts-ix-sourceFilter", []);
  const [tagFilter, setTagFilter] = usePersistedState<string[]>("contacts-ix-tagFilter", []);
  const [statusFilter, setStatusFilter] = usePersistedState<string[]>("contacts-ix-statusFilter", []);
  const [cityFilter, setCityFilter] = usePersistedState<string[]>("contacts-ix-cityFilter", []);
  const [presenceFilter, setPresenceFilter] = usePersistedState<string[]>("contacts-ix-presenceFilter", []);
  const { isElementVisible } = usePageElementVisibility("contacts");
  const availableColumns = useMemo(
    () => COLUMNS.filter((c) => c.required || isElementVisible("column", c.key)),
    [isElementVisible],
  );
  const { columns, setColumns } = useListColumns("contacts-list-columns-v1", COLUMNS);

  const all = (contacts as Contact[]) ?? [];

  const contactSource = (c: Contact) => c.source || c.lead_source || null;

  const facets = useMemo<FacetDef[]>(
    () => [
      {
        key: "presence",
        label: "Condições",
        options: presenceOptions([{ key: "email", label: "email" }, { key: "phone", label: "telefone" }, { key: "company", label: "empresa" }, { key: "tax_id", label: "NIF" }]),
        selected: presenceFilter,
        onChange: (v) => { setPresenceFilter((prev) => normalizePresenceSelection(prev, v)); setPage(0); },
      },
      {
        key: "source",
        label: "Origem",
        options: buildFacetOptions(all, contactSource, getSourceLabel),
        selected: sourceFilter,
        onChange: (v) => { setSourceFilter(v); setPage(0); },
      },
      {
        key: "tags",
        label: "Tags",
        options: buildFacetOptions(all, (c) => c.tags),
        selected: tagFilter,
        onChange: (v) => { setTagFilter(v); setPage(0); },
      },
      {
        key: "lead_status",
        label: "Estado",
        options: buildFacetOptions(all, (c) => c.lead_status, displayLabel),
        selected: statusFilter,
        onChange: (v) => { setStatusFilter(v); setPage(0); },
      },
      {
        key: "city",
        label: "Cidade",
        options: buildFacetOptions(all, (c) => c.city),
        selected: cityFilter,
        onChange: (v) => { setCityFilter(v); setPage(0); },
      },
    ],
    [all, sourceFilter, tagFilter, statusFilter, cityFilter, presenceFilter],
  );

  const [quick, setQuick] = useState<string | null>(null);
  const baseFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let arr = all;
    if (q) {
      arr = arr.filter((c) => matchesAllWords([c.name, c.email, c.tax_id, c.company, c.phone], q));
    }
    arr = arr.filter(
      (c) =>
        matchesFacet(sourceFilter, contactSource(c)) &&
        matchesFacet(tagFilter, c.tags) &&
        matchesFacet(statusFilter, c.lead_status) &&
        matchesFacet(cityFilter, c.city) &&
        matchesPresence(presenceFilter, (f) => (c as unknown as Record<string, unknown>)[f]),
    );
    const time = (v?: string | null) => (v ? new Date(v).getTime() : 0);
    arr = [...arr].sort((a, b) => {
      let cmp = 0;
      if (sortBy === "name") cmp = (a.name || "").localeCompare(b.name || "");
      else if (sortBy === "created_at") cmp = time(a.created_at) - time(b.created_at);
      else if (sortBy === "pare_score") cmp = (a.pare_score || 0) - (b.pare_score || 0);
      else if (sortBy === "icp_fit_score") cmp = (a.icp_fit_score || 0) - (b.icp_fit_score || 0);
      else if (sortBy === "engagement_score") cmp = (a.engagement_score || 0) - (b.engagement_score || 0);
      else if (sortBy === "next_followup_at") cmp = time(a.next_followup_at) - time(b.next_followup_at);
      else if (sortBy === "city") cmp = (a.city || "").localeCompare(b.city || "");
      return sortDir === "asc" ? cmp : -cmp;
    });
    return arr;
  }, [all, search, sortBy, sortDir, sourceFilter, tagFilter, statusFilter, cityFilter, presenceFilter]);

  const filtered = useMemo(() => {
    if (!quick || quick === "total") return baseFiltered;
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return baseFiltered.filter((c) => {
      if (quick === "recent") return new Date(c.created_at).getTime() >= cutoff;
      if (quick === "email") return !!c.email && /.+@.+\..+/.test(c.email);
      if (quick === "phone") return !!c.phone;
      if (quick === "restricted") return !!((c as any).is_blocked || (c as any).archived_at);
      return true;
    });
  }, [baseFiltered, quick]);

  const totalCount = filtered.length;
  useClampListPage(page, setPage, pageSize, isLoading ? null : totalCount);
  const pageItems = filtered.slice(page * pageSize, page * pageSize + pageSize);
  const orderedColumns = useMemo(
    () => availableColumns.filter((c) => columns.includes(c.key)).map((c) => c.key),
    [availableColumns, columns],
  );
  const pageIds = useMemo(() => pageItems.map((c) => c.id), [pageItems]);
  const selection = useEntityListSelection(pageIds);
  const selectedRecords = useMemo(
    () => filtered.filter((c) => selection.selectedSet.has(c.id)),
    [filtered, selection.selectedSet],
  );

  const kpis = useMemo<ListKPI[]>(() => {
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    let recent = 0, withEmail = 0, withPhone = 0, restricted = 0;
    for (const c of baseFiltered) {
      if (new Date(c.created_at).getTime() >= cutoff) recent += 1;
      if (c.email && /.+@.+\..+/.test(c.email)) withEmail += 1;
      if (c.phone) withPhone += 1;
      if ((c as any).is_blocked || (c as any).archived_at) restricted += 1;
    }
    const total = baseFiltered.length;
    const pct = (n: number) => (total > 0 ? `${Math.round((n / total) * 100)}% do total` : undefined);
    return [
      { key: "total", label: "Contactos", value: String(total), icon: Users, tone: "primary" },
      { key: "recent", label: "Novos (30 dias)", value: String(recent), icon: UserPlus, tone: recent > 0 ? "success" : "neutral" },
      { key: "email", label: "Com email", value: String(withEmail), icon: Mail, tone: "neutral", hint: pct(withEmail) },
      { key: "phone", label: "Com telefone", value: String(withPhone), icon: Phone, tone: "neutral", hint: pct(withPhone) },
      { key: "restricted", label: "Bloq. / arquivados", value: String(restricted), icon: Lock, tone: restricted > 0 ? "warning" : "neutral" },
    ].map((k) => ({
      ...k,
      active: k.key === "total" ? false : quick === k.key,
      onClick: () => { setQuick((q) => (k.key === "total" || q === k.key ? null : k.key)); setPage(0); },
    })) as ListKPI[];
  }, [baseFiltered, quick]);

  return (
    <DocumentListLayout
      title="Contactos"
      searchValue={search}
      onSearchChange={(v) => { setSearch(v); setPage(0); }}
      searchPlaceholder="Pesquisar por nome, código, e-mail ou NIF"
      primaryAction={
        <div className="flex w-full min-w-0 md:w-auto items-center gap-2">
          <Button variant="outline" onClick={() => setDuplicatesOpen(true)} className="hidden md:inline-flex h-12 rounded-full px-6 text-sm font-semibold">
            <Copy className="mr-2 h-4 w-4" />Duplicados
          </Button>
          <Button variant="outline" onClick={() => setImportOpen(true)} className="hidden md:inline-flex h-12 rounded-full px-6 text-sm font-semibold">
            <Upload className="mr-2 h-4 w-4" />Importar CSV
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="md:hidden h-10 w-10 shrink-0 rounded-full" aria-label="Mais ações">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setDuplicatesOpen(true)}><Copy className="mr-2 h-4 w-4" />Duplicados</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setImportOpen(true)}><Upload className="mr-2 h-4 w-4" />Importar CSV</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            onClick={() => navigate("/dashboard/contacts/new")}
            className="h-12 min-w-0 rounded-full bg-primary px-6 max-md:h-10 max-md:flex-1 text-sm font-semibold shadow-xs hover:bg-primary/90"
          >
            <Plus className="mr-2 h-4 w-4" />
            Criar Contacto
          </Button>
        </div>
      }

      toolbar={
        <DocumentListToolbar
          sortOptions={[
            { value: "name", label: "Nome" },
            { value: "created_at", label: "Data de criação" },
            { value: "pare_score", label: "Score PARE" },
            { value: "icp_fit_score", label: "Adequação ICP" },
            { value: "engagement_score", label: "Envolvimento" },
            { value: "next_followup_at", label: "Próximo follow-up" },
            { value: "city", label: "Cidade" },
          ]}
          sortValue={sortBy}
          onSortChange={(v) => setSortBy(v as SortKey)}
          sortDirection={sortDir}
          onToggleSortDirection={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
          pageSize={pageSize}
          pageSizeOptions={[10, 25, 50, 100]}
          onPageSizeChange={(v) => { setPageSize(v); setPage(0); }}
          totalCount={totalCount}
          countLabel="Contactos"
          extra={
            <div className="flex items-center gap-2">
              <EntityArchiveFilter value={archiveState} onChange={(v) => { setArchiveState(v); setPage(0); }} />
              <EntityFacetFilters facets={facets} />
              <TableViewsMenu storageKey="contacts-ix" getState={() => ({ visibleColumns: columns, columnOrder: columns, filters: { sourceFilter, tagFilter, statusFilter, cityFilter, presenceFilter }, sortValue: `${sortBy}:${sortDir}`, searchValue: search })} onApply={(v) => { const fv = v.filters as Record<string, unknown>; setSourceFilter(Array.isArray(fv["sourceFilter"]) ? fv["sourceFilter"] as string[] : []); setTagFilter(Array.isArray(fv["tagFilter"]) ? fv["tagFilter"] as string[] : []); setStatusFilter(Array.isArray(fv["statusFilter"]) ? fv["statusFilter"] as string[] : []); setCityFilter(Array.isArray(fv["cityFilter"]) ? fv["cityFilter"] as string[] : []); setPresenceFilter(Array.isArray(fv["presenceFilter"]) ? fv["presenceFilter"] as string[] : []); if (v.visibleColumns?.length) setColumns(v.visibleColumns as any); if (v.sortValue) { const [b, d] = v.sortValue.split(":"); setSortBy(b as SortKey); setSortDir(d === "desc" ? "desc" : "asc"); } setSearch(v.searchValue ?? ""); setPage(0); }} />
              <div className="hidden md:block"><ListColumnsPicker definitions={availableColumns} value={columns} onChange={setColumns} /></div>
            </div>
          }
        />
      }
    >
      <ListKPIStrip items={kpis} isLoading={isLoading} note="Valores calculados sobre os resultados filtrados." />

      <EntityFacetChips facets={facets} />


      <EntitySelectionBar
        count={selection.count}
        entityLabel="contacto"
        onMerge={() => setMergeOpen(true)}
        onClear={selection.clear}
      />

      {isLoading ? (
        <div className="flex justify-center py-12"><LoadingSpinner /></div>
      ) : pageItems.length === 0 ? (
        <EmptyState title="Sem contactos" description="Não foram encontrados contactos com os filtros atuais." />
      ) : (
        <div className="flex flex-col gap-2">
          <div className="hidden md:flex items-center gap-4 px-4">
            <Checkbox
              checked={selection.allPageSelected}
              onCheckedChange={() => selection.togglePage()}
              aria-label="Selecionar todos os contactos da página"
            />
            <div className="min-w-0 flex-1">
              <ListColumnsHeader
                orderedColumns={orderedColumns}
                definitions={availableColumns}
                columnWidth={COLUMN_WIDTH}
                rightAlignedKeys={NUMERIC_COLUMNS}
              />
            </div>
          </div>
          {pageItems.map((c, idx) => (
            <div
              key={c.id}
              role="button"
              onClick={() => {
                saveEntityListNavigation(
                  "contact",
                  filtered.map((f) => f.id),
                  "/dashboard/contacts",
                );
                navigate(`/dashboard/contacts/${c.id}`);
              }}
              className={cn(
                "flex cursor-pointer items-center gap-4 max-md:flex-wrap max-md:gap-x-3 max-md:gap-y-1 md:overflow-x-auto rounded-xl border border-border px-4 py-3 shadow-xs transition-colors hover:border-primary/40 hover:bg-accent/40 hover:shadow-md",
                idx % 2 === 1 ? "bg-muted/20" : "bg-card",
                ((c as any).is_blocked || (c as any).archived_at) && "opacity-60",
                selection.isSelected(c.id) && "border-primary/50 bg-primary/5",
              )}
            >
              <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                <Checkbox
                  checked={selection.isSelected(c.id)}
                  onCheckedChange={() => selection.toggle(c.id)}
                  aria-label={`Selecionar ${c.name || "contacto"}`}
                />
              </div>
              {orderedColumns.map((col, colIdx) => (
                <div key={col} data-label={mobileCellLabel(col, COLUMNS.find((d) => d.key === col)?.label)} className={cn("flex min-w-0 items-center overflow-hidden", COLUMN_WIDTH[col] ?? "min-w-[120px]", mobileCellClass(col, colIdx, c as any))}>
                  {renderCell(col, c)}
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
                      onSelect={() => setTimeout(() => setRenameTarget({ id: c.id, name: c.name }), 0)}
                    >
                      <Pencil className="h-4 w-4" />
                      Renomear
                    </DropdownMenuItem>
                    <EntityArchiveBlockActions
                      entity="contact"
                      id={c.id}
                      isBlocked={(c as any).is_blocked}
                      archivedAt={(c as any).archived_at}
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
          <Button variant="ghost" size="sm" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>Anterior</Button>
          <span className="text-muted-foreground">Página {page + 1} de {Math.max(1, Math.ceil(totalCount / pageSize))}</span>
          <Button variant="ghost" size="sm" disabled={(page + 1) * pageSize >= totalCount} onClick={() => setPage((p) => p + 1)}>Seguinte</Button>
        </div>
      )}

      <CreateContactDialog open={createOpen} onOpenChange={setCreateOpen} />
      <ContactsCsvImportDialog open={importOpen} onOpenChange={setImportOpen} />
      <EntityMergeDialog
        open={mergeOpen}
        onOpenChange={setMergeOpen}
        entity="contact"
        records={selectedRecords as any}
        onMerged={selection.clear}
      />
      <UnifiedDuplicateDialog open={duplicatesOpen} onOpenChange={setDuplicatesOpen} entityType="contacts" />
      <RenameEntityDialog
        entity="contact"
        target={renameTarget}
        onOpenChange={(o) => { if (!o) setRenameTarget(null); }}
      />

      <EntityArchiveBlockDialogs
        entity="contact"
        request={entityAction}
        onOpenChange={(o) => { if (!o) setEntityAction(null); }}
      />

    </DocumentListLayout>
  );
}
