import { presenceOptions, normalizePresenceSelection, matchesPresence } from "@/lib/filters/presenceConditions";
import { TableViewsMenu } from "@/components/common/TableViewsMenu";
import { usePersistedState } from "@/hooks/usePersistedState";
import { useClampListPage, useListPaging, useSessionState } from "@/hooks/useListPaging";
import { normalizeSearchTerm, matchesAllWords } from "@/lib/search/normalize";
import { mobileCellClass, mobileCellLabel } from "@/components/documents/listing/mobileCardCell";
import { ListColumnsHeader } from "@/components/documents/listing/ListColumnsHeader";
import { useMemo, useState } from "react";
import { saveEntityListNavigation } from "@/hooks/useEntityListNavigation";
import { EntityArchiveFilter, type EntityArchiveState } from "@/components/entity/EntityArchiveFilter";
import { EntityStatusBadges } from "@/components/entity/EntityStatusBadges";
import { EntityArchiveBlockActions, EntityArchiveBlockDialogs, type EntityActionRequest } from "@/components/entity/EntityArchiveBlockActions";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { RenameEntityDialog, type RenameEntityTarget } from "@/components/entity/RenameEntityDialog";
import { MoreHorizontal, Pencil, X } from "lucide-react";
import { isInCurrentMonth } from "@/lib/dates/currentMonth";
import { useNavigate, useSearchParams } from "@/lib/router-compat";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DocumentListLayout,
  DocumentListToolbar,
  ListKPIStrip,
  type ListKPI,
  moneyToneClass,
  statusToneClass,
  scoreToneClass,
  abcToneClass,
  variation,
  type MoneyKind,
} from "@/components/documents/listing";
import {
  ArrowUpRight,
  ArrowDownRight,
  Euro,
  Wallet,
  Clock,
  AlertTriangle,
  Receipt,
  Users,
} from "lucide-react";
import {
  ListColumnsPicker,
  useListColumns,
  type ListColumnDef,
} from "@/components/documents/listing/ListColumnsPicker";
import { usePageElementVisibility } from "@/hooks/usePageElementVisibility";
import { useCompanies, type Company } from "@/hooks/useCompanies";
import { useCompaniesFinancials, useCompaniesYearFinancials, type CompanyFinancials } from "@/hooks/useCompaniesFinancials";

import { CreateCompanyDialog } from "@/components/companies/CreateCompanyDialog";
import { LoadingSpinner, EmptyState } from "@/components/design-system";
import { cn } from "@/lib/utils";
import { Copy } from "lucide-react";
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
  | "total_revenue"
  | "pending_total"
  | "overdue_total"
  | "last_purchase"
  | "cycle_delay"
  | "pare_score";

const COLUMNS: ListColumnDef[] = [
  { key: "created_at", label: "Data de criação", required: true },
  { key: "name", label: "Nome", required: true },
  { key: "tax_id", label: "NIF", defaultVisible: true },
  { key: "email", label: "Email", defaultVisible: true },
  { key: "phone", label: "Telefone", defaultVisible: false },
  { key: "website", label: "Website", defaultVisible: false },
  { key: "industry", label: "Indústria", defaultVisible: false },
  { key: "size", label: "Dimensão", defaultVisible: false },
  { key: "country", label: "País", defaultVisible: false },
  { key: "client_number", label: "Nº cliente", defaultVisible: false },
  { key: "abc_category", label: "Categoria ABC", defaultVisible: false },
  { key: "pare_score", label: "Score PARE", defaultVisible: false },
  { key: "icp_fit_score", label: "Adequação ICP", defaultVisible: false },
  { key: "total_revenue", label: "Faturação total (s/IVA)", defaultVisible: true },
  { key: "average_ticket", label: "Ticket médio (s/IVA)", defaultVisible: false },
  { key: "sales_2026", label: "Vendas 2026", defaultVisible: false },
  { key: "sales_2025", label: "Vendas 2025", defaultVisible: false },
  { key: "sales_2024", label: "Vendas 2024", defaultVisible: false },
  { key: "payment_status", label: "Estado pagamento", defaultVisible: true },
  { key: "paid_total", label: "Pago (c/IVA)", defaultVisible: false },
  { key: "pending_total", label: "Pendente", defaultVisible: false },
  { key: "overdue_total", label: "Vencido (c/IVA)", defaultVisible: false },
  { key: "invoice_count", label: "Nº faturas", defaultVisible: false },
  { key: "last_purchase_date", label: "Última compra", defaultVisible: false },
  { key: "last_purchase_value", label: "Valor última compra (s/IVA)", defaultVisible: false },
  { key: "days_since_purchase", label: "Dias sem comprar", defaultVisible: false },
  { key: "purchase_cycle", label: "Ciclo de compra", defaultVisible: true },
  { key: "tags", label: "Tags", defaultVisible: false },
];


const COLUMN_WIDTH: Record<string, string> = {
  name: "min-w-[200px] flex-1",
  tax_id: "w-[120px] shrink-0",
  email: "min-w-[200px] flex-1",
  phone: "w-[140px] shrink-0",
  website: "min-w-[160px] flex-1",
  industry: "w-[140px] shrink-0",
  size: "w-[110px] shrink-0",
  country: "w-[100px] shrink-0",
  client_number: "w-[110px] shrink-0",
  abc_category: "w-[110px] shrink-0",
  pare_score: "w-[90px] shrink-0",
  icp_fit_score: "w-[90px] shrink-0",
  total_revenue: "w-[150px] shrink-0",
  average_ticket: "w-[130px] shrink-0",
  sales_2026: "w-[130px] shrink-0",
  sales_2025: "w-[130px] shrink-0",
  sales_2024: "w-[130px] shrink-0",
  payment_status: "w-[130px] shrink-0",
  paid_total: "w-[120px] shrink-0",
  pending_total: "w-[120px] shrink-0",
  overdue_total: "w-[120px] shrink-0",
  invoice_count: "w-[90px] shrink-0",
  last_purchase_date: "w-[130px] shrink-0",
  last_purchase_value: "w-[130px] shrink-0",
  days_since_purchase: "w-[110px] shrink-0",
  purchase_cycle: "w-[130px] shrink-0",

  created_at: "w-[120px] shrink-0",
  tags: "min-w-[140px] flex-1",
};

const NUMERIC_COLUMNS = [
  "pare_score", "icp_fit_score", "total_revenue", "average_ticket",
  "sales_2026", "sales_2025", "sales_2024", "payment_status",
  "paid_total", "pending_total", "overdue_total", "invoice_count",
  "last_purchase_date", "last_purchase_value", "days_since_purchase", "purchase_cycle", "created_at",
];

function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" }).format(value || 0);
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
  try { return new Date(value).toLocaleDateString("pt-PT"); } catch { return "—"; }
}

function moneyCell(kind: MoneyKind, value: number | null | undefined) {
  const v = Number(value) || 0;
  return (
    <div className="w-full text-right">
      <span className={cn("text-sm font-semibold tabular-nums", moneyToneClass(kind, v))}>
        {formatCurrency(v)}
      </span>
    </div>
  );
}

function salesCell(value: number | null | undefined, previous: number | null | undefined) {
  const v = Number(value) || 0;
  const delta = variation(v, Number(previous) || 0);
  return (
    <div className="w-full text-right">
      <span className={cn("text-sm font-semibold tabular-nums", moneyToneClass("revenue", v))}>
        {formatCurrency(v)}
      </span>
      {delta !== null && Math.abs(delta) >= 1 && (
        <span
          className={cn(
            "ml-1 inline-flex items-center text-[11px] font-medium",
            delta >= 0 ? "text-success" : "text-destructive",
          )}
        >
          {delta >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
          {Math.abs(delta).toFixed(0)}%
        </span>
      )}
    </div>
  );
}

function paymentStatusCell(fin: CompanyFinancials | undefined) {
  if (!fin || fin.invoice_count === 0) {
    return (
      <div className="w-full text-right">
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
          Sem faturas
        </span>
      </div>
    );
  }
  let label = "Pago";
  let kind: MoneyKind = "paid";
  if (fin.overdue_total > 0.01) {
    label = "Vencido";
    kind = "overdue";
  } else if (fin.pending_total > 0.01) {
    label = fin.paid_total > 0.01 ? "Parcial" : "Pendente";
    kind = "pending";
  }
  return (
    <div className="w-full text-right">
      <span className={cn("inline-block rounded-full px-2 py-0.5 text-xs font-semibold", statusToneClass(kind))}>
        {label}
      </span>
    </div>
  );
}

function renderCell(col: string, c: Company, fin: CompanyFinancials | undefined) {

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
          {c.legal_name && c.legal_name !== c.name && (
            <span className="truncate text-xs text-muted-foreground">{c.legal_name}</span>
          )}
        </div>
      );
    case "tax_id": return <span className="text-sm text-foreground">{c.tax_id || "—"}</span>;
    case "email": return <span className="truncate text-sm text-foreground">{c.email || "—"}</span>;
    case "phone": return <span className="text-sm text-foreground">{c.phone || "—"}</span>;
    case "website": return <span className="truncate text-sm text-foreground">{c.website || "—"}</span>;
    case "industry": return <span className="truncate text-sm text-foreground">{c.industry || "—"}</span>;
    case "size": return <span className="text-sm text-foreground">{c.size || "—"}</span>;
    case "country": return <span className="text-sm text-foreground">{c.country || "—"}</span>;
    case "client_number": return <span className="text-sm text-foreground">{c.client_number || "—"}</span>;
    case "abc_category":
      return c.abc_category ? (
        <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", abcToneClass(c.abc_category))}>
          {c.abc_category}
        </span>
      ) : (
        <span className="text-sm text-muted-foreground/60">—</span>
      );
    case "pare_score":
      return <div className="w-full text-right"><span className={cn("text-sm font-semibold tabular-nums", scoreToneClass(c.pare_score))}>{c.pare_score ?? 0}</span></div>;
    case "icp_fit_score":
      return <div className="w-full text-right"><span className={cn("text-sm font-semibold tabular-nums", scoreToneClass(c.icp_fit_score))}>{c.icp_fit_score ?? 0}</span></div>;
    case "total_revenue": return moneyCell("revenue", fin?.net_total ?? c.total_revenue);
    case "average_ticket":
      return moneyCell("revenue", fin && fin.invoice_count > 0 ? fin.net_total / fin.invoice_count : c.average_ticket);
    case "sales_2026": return salesCell(fin?.sales_2026 ?? c.sales_2026, fin?.sales_2025);
    case "sales_2025": return salesCell(fin?.sales_2025 ?? c.sales_2025, fin?.sales_2024);
    case "sales_2024": return salesCell(fin?.sales_2024 ?? c.sales_2024, fin?.sales_2023);
    case "payment_status": return paymentStatusCell(fin);
    case "paid_total": return moneyCell("paid", fin?.paid_total ?? 0);
    case "pending_total": return moneyCell("pending", fin?.pending_total ?? 0);
    case "overdue_total": return moneyCell("overdue", fin?.overdue_total ?? 0);
    case "invoice_count":
      return <div className="w-full text-right"><span className={cn("text-sm font-semibold tabular-nums", (fin?.invoice_count ?? 0) > 0 ? "text-foreground" : "text-muted-foreground/60")}>{fin?.invoice_count ?? 0}</span></div>;
    case "last_purchase_date":
      return <div className="w-full text-right text-sm text-foreground">{formatDate(fin?.last_invoice_date ?? c.last_purchase_date)}</div>;
    case "last_purchase_value":
      return moneyCell("revenue", fin?.cadence.lastValue ?? 0);
    case "days_since_purchase":
      return <div className="w-full text-right text-sm tabular-nums text-foreground">{fin?.cadence.daysSinceLast != null ? `${fin.cadence.daysSinceLast} d` : "—"}</div>;
    case "purchase_cycle": {
      const cd = fin?.cadence;
      if (!cd || cd.avgIntervalDays == null) return <span className="text-sm text-muted-foreground/60">—</span>;
      const tone = cd.status === "late" ? "bg-destructive/10 text-destructive" : cd.status === "due" ? "bg-warning/15 text-warning-foreground" : "bg-muted text-foreground";
      const label = cd.status === "late" ? `Atraso ${cd.delayDays} d` : cd.status === "due" ? "Recomprar" : "No ciclo";
      return (
        <div className="flex w-full flex-col items-end gap-0.5" title={`Compra a cada ~${cd.avgIntervalDays} dias`}>
          <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", tone)}>{label}</span>
          <span className="text-[11px] text-muted-foreground">a cada {cd.avgIntervalDays} d{cd.valueDrop ? " · valor ↓" : ""}</span>
        </div>
      );
    }

    case "created_at":
      return <div className="w-full text-right text-sm text-muted-foreground">{formatDateTime(c.created_at)}</div>;
    case "tags":
      return (
        <div className="flex flex-wrap gap-1">
          {(c.tags || []).slice(0, 3).map((t) => (
            <span key={t} className={t.toLowerCase() === "stripe" ? "rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary" : "rounded-full bg-muted px-2 py-0.5 text-xs text-foreground"}>{t}</span>
          ))}
          {(!c.tags || c.tags.length === 0) && <span className="text-xs text-muted-foreground">—</span>}
        </div>
      );
    default: return null;
  }
}

export function CompaniesListIX() {
  const navigate = useNavigate();
  // Página, linhas por página e «Ativos/Arquivados» ficam guardados ao abrir um registo e voltar.
  const [archiveState, setArchiveState] = useSessionState<EntityArchiveState>("companies-ix-archiveState", "active", isArchiveState);
  const { companies, isLoading } = useCompanies({ archiveState });
  const { financialsById } = useCompaniesFinancials();
  const [kpiYear, setKpiYear] = useState<number | null>(null);
  const { yearById, isLoading: yearLoading } = useCompaniesYearFinancials(kpiYear);
  const yearOptions = useMemo(() => {
    const y = new Date().getFullYear();
    return Array.from({ length: 6 }, (_, i) => y - i);
  }, []);

  const [search, setSearch] = usePersistedState<string>("companies-ix-search", "");
  const { page, setPage, pageSize, setPageSize } = useListPaging("companies-ix");
  const [sortBy, setSortBy] = usePersistedState<SortKey>("companies-ix-sortBy-v2", "created_at");
  const [sortDir, setSortDir] = usePersistedState<"asc" | "desc">("companies-ix-sortDir-v2", "desc");
  const [createOpen, setCreateOpen] = useState(false);
  const [entityAction, setEntityAction] = useState<EntityActionRequest>(null);
  const [renameTarget, setRenameTarget] = useState<RenameEntityTarget | null>(null);
  const [searchParams] = useSearchParams();
  const [quick, setQuick] = useState<string | null>(() => searchParams.get("quick"));
  const onlyOverdue = quick === "overdue";
  const toggleQuick = (k: string) => { setQuick((q) => (q === k ? null : k)); setPage(0); };
  const [mergeOpen, setMergeOpen] = useState(false);
  const [duplicatesOpen, setDuplicatesOpen] = useState(false);
  const [sourceFilter, setSourceFilter] = usePersistedState<string[]>("companies-ix-sourceFilter", []);
  const [tagFilter, setTagFilter] = usePersistedState<string[]>("companies-ix-tagFilter", []);
  const [industryFilter, setIndustryFilter] = usePersistedState<string[]>("companies-ix-industryFilter", []);
  const [cityFilter, setCityFilter] = usePersistedState<string[]>("companies-ix-cityFilter", []);
  const [abcFilter, setAbcFilter] = usePersistedState<string[]>("companies-ix-abcFilter", []);
  const [presenceFilter, setPresenceFilter] = usePersistedState<string[]>("companies-ix-presenceFilter", []);

  const { isElementVisible } = usePageElementVisibility("companies");
  const availableColumns = useMemo(
    () => COLUMNS.filter((c) => c.required || isElementVisible("column", c.key)),
    [isElementVisible],
  );
  const { columns, setColumns } = useListColumns("companies-list-columns-v1", COLUMNS);

  const all = (companies as Company[]) ?? [];

  const facets = useMemo<FacetDef[]>(
    () => [
      {
        key: "presence",
        label: "Condições",
        options: presenceOptions([{ key: "email", label: "email" }, { key: "phone", label: "telefone" }, { key: "tax_id", label: "NIF" }, { key: "website", label: "website" }]),
        selected: presenceFilter,
        onChange: (v) => { setPresenceFilter((prev) => normalizePresenceSelection(prev, v)); setPage(0); },
      },
      {
        key: "source",
        label: "Origem",
        options: buildFacetOptions(all, (c) => c.source, getSourceLabel),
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
        key: "industry",
        label: "Indústria",
        options: buildFacetOptions(all, (c) => c.industry),
        selected: industryFilter,
        onChange: (v) => { setIndustryFilter(v); setPage(0); },
      },
      {
        key: "city",
        label: "Cidade",
        options: buildFacetOptions(all, (c) => (c as { city?: string | null | undefined }).city),
        selected: cityFilter,
        onChange: (v) => { setCityFilter(v); setPage(0); },
      },
      {
        key: "abc",
        label: "Categoria ABC",
        options: buildFacetOptions(all, (c) => c.abc_category),
        selected: abcFilter,
        onChange: (v) => { setAbcFilter(v); setPage(0); },
      },
    ],
    [all, sourceFilter, tagFilter, industryFilter, cityFilter, abcFilter, presenceFilter],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let arr = all;
    if (q) {
      arr = arr.filter((c) => matchesAllWords([c.name, c.email, c.tax_id, c.website, c.phone], q));
    }
    if (quick) {
      const yearAgo = Date.now() - 365 * 24 * 60 * 60 * 1000;
      arr = arr.filter((c) => {
        const f = financialsById.get(c.id);
        if (!f) return false;
        if (quick === "overdue") return f.overdue_total > 0.01;
        if (quick === "pending") return f.pending_total > 0.01;
        if (quick === "paid") return f.paid_total > 0.01;
        if (quick === "revenue" || quick === "ticket") return f.invoice_count > 0;
        if (quick === "active") return !!f.last_invoice_date && new Date(f.last_invoice_date).getTime() >= yearAgo;
        if (quick === "active_month") return isInCurrentMonth(f.last_invoice_date);
        if (quick === "new_month") return isInCurrentMonth(f.first_invoice_date);
        if (quick === "cycle_late") return f.cadence.status === "late";
        if (quick === "cycle_due") return f.cadence.status === "due";
        if (quick === "value_drop") return f.cadence.valueDrop;
        if (quick.startsWith("idle_")) return (f.cadence.daysSinceLast ?? -1) > Number(quick.slice(5));
        return true;
      });
    }
    arr = arr.filter(
      (c) =>
        matchesFacet(sourceFilter, c.source) &&
        matchesFacet(tagFilter, c.tags) &&
        matchesFacet(industryFilter, c.industry) &&
        matchesFacet(cityFilter, (c as { city?: string | null | undefined }).city) &&
        matchesFacet(abcFilter, c.abc_category) &&
        matchesPresence(presenceFilter, (f) => (c as unknown as Record<string, unknown>)[f]),
    );
    const time = (v?: string | null) => (v ? new Date(v).getTime() : 0);
    arr = [...arr].sort((a, b) => {
      let cmp = 0;
      if (sortBy === "name") cmp = (a.name || "").localeCompare(b.name || "");
      else if (sortBy === "created_at") cmp = time(a.created_at) - time(b.created_at);
      else if (sortBy === "total_revenue")
        cmp = (financialsById.get(a.id)?.net_total ?? a.total_revenue ?? 0) - (financialsById.get(b.id)?.net_total ?? b.total_revenue ?? 0);
      else if (sortBy === "pending_total")
        cmp = (financialsById.get(a.id)?.pending_total ?? 0) - (financialsById.get(b.id)?.pending_total ?? 0);
      else if (sortBy === "overdue_total")
        cmp = (financialsById.get(a.id)?.overdue_total ?? 0) - (financialsById.get(b.id)?.overdue_total ?? 0);
      else if (sortBy === "last_purchase")
        cmp = time(financialsById.get(a.id)?.last_invoice_date ?? a.last_purchase_date)
          - time(financialsById.get(b.id)?.last_invoice_date ?? b.last_purchase_date);
      else if (sortBy === "cycle_delay")
        cmp = (financialsById.get(a.id)?.cadence.delayDays ?? -1) - (financialsById.get(b.id)?.cadence.delayDays ?? -1);
      else if (sortBy === "pare_score") cmp = (a.pare_score || 0) - (b.pare_score || 0);
      return sortDir === "asc" ? cmp : -cmp;
    });
    return arr;
  }, [all, search, sortBy, sortDir, financialsById, quick, sourceFilter, tagFilter, industryFilter, cityFilter, abcFilter, presenceFilter]);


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
    let revenue = 0, paid = 0, pending = 0, overdue = 0, invoices = 0, active = 0, late = 0, due = 0, drop = 0;
    const cutoff = Date.now() - 365 * 24 * 60 * 60 * 1000;
    for (const c of filtered) {
      const f = financialsById.get(c.id);
      if (!f) continue;
      const m = yearById ? yearById.get(c.id) : f;
      if (m) {
        revenue += m.net_total;
        paid += m.paid_total;
        pending += m.pending_total;
        overdue += m.overdue_total;
        invoices += m.invoice_count;
      }
      if (yearById) {
        if (m && m.invoice_count > 0) active += 1;
      } else {
        const last = f.last_invoice_date ? new Date(f.last_invoice_date).getTime() : 0;
        if (last >= cutoff) active += 1;
      }
      if (f.cadence.status === "late") late += 1;
      if (f.cadence.status === "due") due += 1;
      if (f.cadence.valueDrop) drop += 1;
    }
    const ticket = invoices > 0 ? revenue / invoices : 0;
    return [
      { key: "revenue", label: "Faturação (s/IVA)", value: formatCurrency(revenue), icon: Euro, tone: "primary", hint: `${invoices} faturas${kpiYear ? ` em ${kpiYear}` : " (total)"}` },
      { key: "paid", label: "Recebido (c/IVA)", value: formatCurrency(paid), icon: Wallet, tone: paid > 0 ? "success" : "neutral", hint: "Montante pago registado nas faturas (inclui IVA)" },
      { key: "pending", label: "Pendente (c/IVA)", value: formatCurrency(pending), icon: Clock, tone: pending > 0.01 ? "warning" : "neutral" },
      {
        key: "overdue",
        label: "Vencido",
        value: formatCurrency(overdue),
        icon: AlertTriangle,
        tone: overdue > 0.01 ? "danger" : "neutral",
        hint: onlyOverdue ? "A filtrar" : "Clique para filtrar",
      },
      { key: "ticket", label: "Ticket médio (s/IVA)", value: formatCurrency(ticket), icon: Receipt, tone: "neutral", hint: "Faturação s/IVA ÷ nº de faturas" },
      { key: "active", label: "Clientes ativos", value: String(active), icon: Users, tone: "neutral", hint: kpiYear ? `com faturação em ${kpiYear}` : "com faturação a 12 meses" },
      { key: "cycle_late", label: "Fora do ciclo de compra", value: String(late), icon: AlertTriangle, tone: late > 0 ? "danger" : "neutral", hint: "Sem comprar há mais de 30% do seu ciclo habitual" },
      { key: "cycle_due", label: "Em janela de recompra", value: String(due), icon: Clock, tone: due > 0 ? "warning" : "neutral", hint: "Já atingiram o ciclo médio" },
      { key: "value_drop", label: "Queda no valor", value: String(drop), icon: Receipt, tone: drop > 0 ? "warning" : "neutral", hint: "Última compra < 50% do ticket médio" },
    ].map((k) => ({ ...k, active: quick === k.key, onClick: () => toggleQuick(k.key) })) as ListKPI[];
  }, [filtered, financialsById, yearById, kpiYear, onlyOverdue, quick]);

  return (
    <DocumentListLayout
      title="Empresas"
      searchValue={search}
      onSearchChange={(v) => { setSearch(v); setPage(0); }}
      searchPlaceholder="Pesquisar por nome, NIF, e-mail ou website"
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
            Criar Empresa
          </Button>
        </div>
      }

      toolbar={
        <DocumentListToolbar
          sortOptions={[
            { value: "name", label: "Nome" },
            { value: "created_at", label: "Data de criação" },
            { value: "total_revenue", label: "Faturação (s/IVA)" },
            { value: "pending_total", label: "Valor pendente" },
            { value: "overdue_total", label: "Valor vencido" },
            { value: "last_purchase", label: "Última compra" },
            { value: "cycle_delay", label: "Atraso no ciclo de compra" },
            { value: "pare_score", label: "Score PARE" },
          ]}
          sortValue={sortBy}
          onSortChange={(v) => setSortBy(v as SortKey)}
          sortDirection={sortDir}
          onToggleSortDirection={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
          pageSize={pageSize}
          pageSizeOptions={[10, 25, 50, 100]}
          onPageSizeChange={(v) => { setPageSize(v); setPage(0); }}
          totalCount={totalCount}
          countLabel="Empresas"
          extra={
            <div className="flex items-center gap-2">
              {(quick === "active_month" || quick === "new_month") && (
                <button
                  type="button"
                  onClick={() => { setQuick(null); setPage(0); }}
                  aria-label="Remover filtro"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 text-xs font-medium text-primary hover:bg-primary/20 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {quick === "active_month" ? "Faturados este mês" : "Novos clientes este mês"}
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <EntityArchiveFilter value={archiveState} onChange={(v) => { setArchiveState(v); setPage(0); }} />
              <EntityFacetFilters facets={facets} />
              <select
                aria-label="Sem compras há"
                value={quick?.startsWith("idle_") ? quick : ""}
                onChange={(e) => { setQuick(e.target.value || null); setPage(0); }}
                className="h-9 rounded-full border border-border bg-background px-3 text-sm text-foreground"
              >
                <option value="">Sem compras há…</option>
                <option value="idle_30">+30 dias</option>
                <option value="idle_60">+60 dias</option>
                <option value="idle_90">+90 dias</option>
                <option value="idle_180">+180 dias</option>
              </select>
              <TableViewsMenu storageKey="companies-ix" getState={() => ({ visibleColumns: columns, columnOrder: columns, filters: { sourceFilter, tagFilter, industryFilter, cityFilter, abcFilter, presenceFilter }, sortValue: `${sortBy}:${sortDir}`, searchValue: search })} onApply={(v) => { const fv = v.filters as Record<string, unknown>; setSourceFilter(Array.isArray(fv["sourceFilter"]) ? fv["sourceFilter"] as string[] : []); setTagFilter(Array.isArray(fv["tagFilter"]) ? fv["tagFilter"] as string[] : []); setIndustryFilter(Array.isArray(fv["industryFilter"]) ? fv["industryFilter"] as string[] : []); setCityFilter(Array.isArray(fv["cityFilter"]) ? fv["cityFilter"] as string[] : []); setAbcFilter(Array.isArray(fv["abcFilter"]) ? fv["abcFilter"] as string[] : []); setPresenceFilter(Array.isArray(fv["presenceFilter"]) ? fv["presenceFilter"] as string[] : []); if (v.visibleColumns?.length) setColumns(v.visibleColumns as any); if (v.sortValue) { const [b, d] = v.sortValue.split(":"); setSortBy(b as SortKey); setSortDir(d === "desc" ? "desc" : "asc"); } setSearch(v.searchValue ?? ""); setPage(0); }} />
              <div className="hidden md:block"><ListColumnsPicker definitions={availableColumns} value={columns} onChange={setColumns} /></div>
            </div>
          }
        />
      }
    >
      <div className="mb-3 flex items-center gap-2">
        <label htmlFor="kpi-year" className="text-sm text-muted-foreground">Ano dos indicadores</label>
        <select
          id="kpi-year"
          value={kpiYear ?? ""}
          onChange={(e) => setKpiYear(e.target.value ? Number(e.target.value) : null)}
          className="h-9 rounded-full border border-border bg-background px-3 text-sm text-foreground"
        >
          <option value="">Todos os anos</option>
          {yearOptions.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
      <ListKPIStrip
        items={kpis}
        isLoading={isLoading || yearLoading}
        note={kpiYear
          ? `Valores financeiros de faturas emitidas em ${kpiYear}, sobre os resultados filtrados. Indicadores de ciclo de compra usam todo o histórico.`
          : "Valores calculados sobre os resultados filtrados (todo o histórico)."}
      />

      <EntityFacetChips facets={facets} />


      <EntitySelectionBar
        count={selection.count}
        entityLabel="empresa"
        onMerge={() => setMergeOpen(true)}
        onClear={selection.clear}
      />

      {isLoading ? (
        <div className="flex justify-center py-12"><LoadingSpinner /></div>
      ) : pageItems.length === 0 ? (
        <EmptyState title="Sem empresas" description="Não foram encontradas empresas com os filtros atuais." />
      ) : (
        <div className="flex flex-col gap-2">
          <div className="hidden md:flex items-center gap-4 px-4">
            <Checkbox
              checked={selection.allPageSelected}
              onCheckedChange={() => selection.togglePage()}
              aria-label="Selecionar todas as empresas da página"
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

          {pageItems.map((c, idx) => {
            const fin = financialsById.get(c.id);
            const hasOverdue = (fin?.overdue_total ?? 0) > 0.01;
            const inactive = !!((c as any).archived_at || (c as any).is_blocked);
            return (
            <div
              key={c.id}
              role="button"
              onClick={() => {
                saveEntityListNavigation("company", filtered.map((x) => x.id), "/dashboard/companies");
                navigate(`/dashboard/companies/${c.id}`);
              }}
              className={cn(
                "flex cursor-pointer items-center gap-4 max-md:flex-wrap max-md:gap-x-3 max-md:gap-y-1 md:overflow-x-auto rounded-xl border px-4 py-3 shadow-xs transition-colors hover:border-primary/40 hover:bg-accent/40 hover:shadow-md",
                idx % 2 === 1 ? "bg-muted/20" : "bg-card",
                hasOverdue ? "border-l-4 border-l-destructive border-border" : "border-border",
                inactive && "opacity-60",
                selection.isSelected(c.id) && "border-primary/50 bg-primary/5",
              )}
            >
              <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                <Checkbox
                  checked={selection.isSelected(c.id)}
                  onCheckedChange={() => selection.toggle(c.id)}
                  aria-label={`Selecionar ${c.name || "empresa"}`}
                />
              </div>
              {orderedColumns.map((col, colIdx) => (

                <div key={col} data-label={mobileCellLabel(col, COLUMNS.find((d) => d.key === col)?.label)} className={cn("flex min-w-0 items-center overflow-hidden", COLUMN_WIDTH[col] ?? "min-w-[120px]", mobileCellClass(col, colIdx, c as any))}>
                  {renderCell(col, c, financialsById.get(c.id))}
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
                      entity="company"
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
            );
          })}
        </div>
      )}

      {totalCount > pageSize && (
        <div className="mt-4 flex items-center justify-end gap-2 text-sm max-md:justify-center">
          <Button variant="ghost" size="sm" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>Anterior</Button>
          <span className="text-muted-foreground">Página {page + 1} de {Math.max(1, Math.ceil(totalCount / pageSize))}</span>
          <Button variant="ghost" size="sm" disabled={(page + 1) * pageSize >= totalCount} onClick={() => setPage((p) => p + 1)}>Seguinte</Button>
        </div>
      )}

      <CreateCompanyDialog open={createOpen} onOpenChange={setCreateOpen} />
      <EntityMergeDialog
        open={mergeOpen}
        onOpenChange={setMergeOpen}
        entity="company"
        records={selectedRecords as any}
        onMerged={selection.clear}
      />
      <UnifiedDuplicateDialog open={duplicatesOpen} onOpenChange={setDuplicatesOpen} entityType="companies" />

      <RenameEntityDialog
        entity="company"
        target={renameTarget}
        onOpenChange={(o) => { if (!o) setRenameTarget(null); }}
      />

      <EntityArchiveBlockDialogs
        entity="company"
        request={entityAction}
        onOpenChange={(o) => { if (!o) setEntityAction(null); }}
      />
    </DocumentListLayout>
  );
}
