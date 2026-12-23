import { normalizeSearchTerm } from "@/lib/search/normalize";
import { useState, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fromZonedTime } from "date-fns-tz";
import { Link, useNavigate } from "@/lib/router-compat";
import { Phone } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useProductivityHub, UnifiedItem } from "@/hooks/useProductivityHub";
import { useContextAlerts } from "@/hooks/useContextAlerts";
import { useAdminNotifications } from "@/hooks/useAdminNotifications";
import { useToggleTaskStatus, useUpdateTask } from "@/hooks/useTasks";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DocumentListLayout,
  DocumentListToolbar,
} from "@/components/documents/listing";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Bell,
  Check,
  Eye,
  Clock,
  ShieldAlert,
  Info,
  CheckSquare,
  MessageCircle,
  TrendingDown,
  ShoppingCart,
  CheckCircle2,
  User,
  Building2,
  Calendar,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow, format } from "date-fns";
import { pt } from "date-fns/locale";
import { addDaysYmd, isTaskOverdue } from "@/lib/tasks/taskDue";
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";
import { compareByUrgency, taskMatchesPeriod, TASK_ALERT_PERIODS, TaskAlertPeriod } from "@/lib/alerts/alertRules";
import { Input } from "@/components/ui/input";

type CategoryFilter = "all" | "alert" | "notification" | "task" | "followup" | "deal" | "purchase" | "call_lead";
type SortKey = "created_at" | "severity";

const CATEGORY_CONFIG: Record<
  string,
  { icon: typeof Bell; label: string; color: string; bg: string }
> = {
  alert: { icon: ShieldAlert, label: "Sistema", color: "text-orange-500", bg: "bg-orange-500/10" },
  notification: { icon: Bell, label: "Notificações", color: "text-blue-500", bg: "bg-blue-500/10" },
  task: { icon: CheckSquare, label: "Tarefas", color: "text-emerald-500", bg: "bg-emerald-500/10" },
  followup: { icon: MessageCircle, label: "Acompanhamentos", color: "text-primary", bg: "bg-primary/10" },
  deal: { icon: TrendingDown, label: "Negócios sem atividade", color: "text-destructive", bg: "bg-destructive/10" },
  purchase: { icon: ShoppingCart, label: "Ciclo de compra", color: "text-warning", bg: "bg-warning/10" },
  call_lead: { icon: Phone, label: "Leads para ligar", color: "text-primary", bg: "bg-primary/10" },
};

const SEVERITY_BADGE: Record<string, { label: string; className: string }> = {
  critical: { label: "Crítico", className: "bg-destructive/10 text-destructive border-destructive/20" },
  warning: { label: "Atenção", className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20" },
  info: { label: "Info", className: "bg-muted text-muted-foreground border-border" },
  success: { label: "Concluído", className: "bg-green-500/10 text-green-600 border-green-500/20" },
};


function FilterChip({
  active,
  onClick,
  icon: Icon,
  label,
  count,
  tone,
}: {
  active: boolean;
  onClick: () => void;
  icon?: typeof Bell | undefined;
  label: string;
  count: number | null;
  tone?: string | undefined;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-auto min-h-10 w-max min-w-max shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-2 text-xs transition-colors md:gap-2 md:px-3.5 md:text-sm",
        active
          ? "border-primary bg-primary text-primary-foreground shadow-xs"
          : "border-border bg-card text-foreground hover:border-primary/40",
      )}
    >
      {Icon && <Icon className={cn("hidden h-3.5 w-3.5 shrink-0 md:block", !active && tone)} />}
      <span className="font-medium">{label}</span>
      <span
        className={cn(
          "shrink-0 rounded-full px-1 text-[10px] font-semibold md:px-1.5 md:text-xs",
          active ? "bg-primary-foreground/20" : "bg-muted text-muted-foreground",
        )}
      >
        {count ?? "…"}
      </span>
    </Button>
  );
}

function AlertRow({
  item,
  onAction,
  navigate,
}: {
  item: UnifiedItem;
  onAction: (item: UnifiedItem, action: string) => void;
  navigate: (url: string) => void;
}) {
  const catCfg = CATEGORY_CONFIG[item.category];
  const CatIcon = catCfg?.icon ?? Info;
  const sev = SEVERITY_BADGE[item.severity] ?? SEVERITY_BADGE["info"];
  // Mesma regra da página de Tarefas (src/lib/tasks/taskDue.ts).
  const isOverdueTask = item.category === "task" && isTaskOverdue({ due_at: item.due_at ?? null });

  return (
    <div
      role="button"
      onClick={() => item.actionUrl && navigate(item.actionUrl)}
      className={cn(
        "group flex cursor-pointer items-center gap-4 rounded-lg border border-border bg-card px-4 py-3 shadow-xs transition-colors hover:border-primary/40 hover:shadow-md max-md:grid max-md:grid-cols-[2rem_minmax(0,1fr)] max-md:items-start max-md:gap-x-2 max-md:gap-y-1 max-md:px-3",
        item.severity === "critical" && "border-destructive/30",
      )}
    >
      <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full max-md:h-8 max-md:w-8", catCfg?.bg)}>
        <CatIcon className={cn("h-4 w-4", catCfg?.color)} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2 max-md:flex-col max-md:items-start max-md:gap-1">
          <span className="truncate text-sm font-semibold text-foreground max-md:w-full max-md:whitespace-normal max-md:break-words">{item.title}</span>
          <Badge variant="outline" className={cn("h-5 shrink-0 text-[10px] font-medium", sev!.className)}>
            {sev!.label}
          </Badge>
        </div>
        {item.message && (
          <span className="line-clamp-1 text-xs text-muted-foreground max-md:line-clamp-none max-md:break-words">{item.category === "deal" ? item.message.replace(/status: "open"/g, "estado: Em aberto").replace(/status:/g, "estado:") : item.message}</span>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground max-md:gap-x-2 [&>span]:max-md:max-w-full [&>span]:max-md:break-words [&>span>svg]:shrink-0">
          <span className="font-medium text-foreground/70">{catCfg?.label}</span>
          <span aria-hidden="true" className="max-md:hidden">·</span>
          <span>{formatDistanceToNow(new Date(item.created_at), { addSuffix: true, locale: pt })}</span>
          {item.related_name && (
            <>
              <span aria-hidden="true" className="max-md:hidden">·</span>
              <span className="inline-flex items-center gap-1">
                {item.related_type === "company" ? <Building2 className="h-3 w-3" /> : <User className="h-3 w-3" />}
                {item.related_name}
              </span>
            </>
          )}
          {item.assigned_name && (
            <>
              <span aria-hidden="true" className="max-md:hidden">·</span>
              <span className="inline-flex items-center gap-1">
                <User className="h-3 w-3" />
                {item.assigned_name}
              </span>
            </>
          )}
          {item.due_at && (
            <>
              <span aria-hidden="true" className="max-md:hidden">·</span>
              <span className={cn("inline-flex items-center gap-1", isOverdueTask && "font-medium text-destructive")}>
                <Calendar className="h-3 w-3" />
                {isOverdueTask ? "Atrasada: " : "Prazo: "}
                {format(new Date(item.due_at), "dd/MM HH:mm")}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 opacity-60 transition-opacity group-hover:opacity-100 max-md:col-start-2 max-md:flex-wrap max-md:justify-start max-md:opacity-100" onClick={(e) => e.stopPropagation()}>
        {item.status === "unread" && (
          <Button size="icon" variant="ghost" className="h-8 w-8 max-md:h-10 max-md:w-10" onClick={() => onAction(item, "read")} title="Marcar como lido" aria-label="Marcar como lido">
            <Eye className="h-3.5 w-3.5" />
          </Button>
        )}
        {item.source_table === "tasks" && (
          <>
            <Button size="icon" variant="ghost" className="h-8 w-8 max-md:h-10 max-md:w-auto max-md:gap-1.5 max-md:px-2" onClick={() => onAction(item, "complete")} title="Concluir tarefa" aria-label="Concluir tarefa">
              <Check className="h-3.5 w-3.5 text-green-600" />
              <span className="text-xs md:hidden">Concluir</span>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon" variant="ghost" className="h-8 w-8 max-md:h-10 max-md:w-auto max-md:gap-1.5 max-md:px-2" title="Adiar tarefa" aria-label="Adiar tarefa">
                  <Clock className="h-3.5 w-3.5" />
                  <span className="text-xs md:hidden">Adiar</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onAction(item, "snooze_1h")}>Daqui a 1 hora</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onAction(item, "snooze_tomorrow")}>Amanhã às 09h00</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onAction(item, "snooze_week")}>Daqui a 1 semana às 09h00</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
        {item.source_table === "context_alerts" && item.status !== "resolved" && (
          <>
            <Button size="icon" variant="ghost" className="h-8 w-8 max-md:h-10 max-md:w-10" onClick={() => onAction(item, "snooze")} title="Adiar 24h" aria-label="Adiar 24h">
              <Clock className="h-3.5 w-3.5" />
            </Button>
            <Button size="icon" variant="ghost" className="h-8 w-8 max-md:h-10 max-md:w-10" onClick={() => onAction(item, "resolve")} title="Resolver" aria-label="Resolver">
              <Check className="h-3.5 w-3.5 text-green-600" />
            </Button>
          </>
        )}
        {item.actionUrl && (
          <Button size="icon" variant="ghost" className="h-8 w-8 max-md:h-10 max-md:w-auto max-md:gap-1.5 max-md:px-2" onClick={() => { if (item.actionUrl) navigate(item.actionUrl); }} title="Abrir" aria-label="Abrir">
            <span className="text-xs md:hidden">Abrir</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

export default function AlertsPage() {
  const { data: items, isLoading } = useProductivityHub();
  const { markRead, resolve, snooze } = useContextAlerts();
  const { markAsRead, markAllAsRead } = useAdminNotifications();
  const toggleTask = useToggleTaskStatus();
  const updateTask = useUpdateTask();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  // A lista vem de várias origens; depois de cada ação é recarregada para o item sair de imediato.
  const refreshAlerts = () => queryClient.invalidateQueries({ queryKey: ["productivity-hub"] });

  const [category, setCategory] = useState<CategoryFilter>("all");
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(25);
  const [page, setPage] = useState(0);
  const [sortBy, setSortBy] = useState<SortKey>("severity");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [onlyCritical, setOnlyCritical] = useState(false);
  // Filtro de tarefas por data (só atua com o filtro "Tarefas" selecionado).
  const [taskPeriod, setTaskPeriod] = useState<TaskAlertPeriod>("action");
  const [taskDate, setTaskDate] = useState("");

  const everything = items ?? [];
  const taskItems = useMemo(() => everything.filter((i) => i.category === "task"), [everything]);
  // Fora do filtro "Tarefas", só contam as tarefas por tratar (atrasadas ou de hoje).
  const all = useMemo(
    () => everything.filter((i) => i.category !== "task" || taskMatchesPeriod({ due_at: i.due_at ?? null }, "action")),
    [everything],
  );
  const taskPeriodCounts = useMemo(() => {
    const c: Record<string, number> = {};
    TASK_ALERT_PERIODS.forEach((p) => {
      c[p.id] = taskItems.filter((i) => taskMatchesPeriod({ due_at: i.due_at ?? null }, p.id)).length;
    });
    return c;
  }, [taskItems]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: all.length };
    all.forEach((i) => {
      c[i.category] = (c[i.category] || 0) + 1;
    });
    return c;
  }, [all]);

  const filtered = useMemo(() => {
    let arr =
      category === "all"
        ? all
        : category === "task"
        ? taskItems.filter((i) => taskMatchesPeriod({ due_at: i.due_at ?? null }, taskPeriod, taskDate || null))
        : all.filter((i) => i.category === category);
    if (onlyCritical) arr = arr.filter((i) => i.severity === "critical");
    const q = search.trim().toLowerCase();
    if (q) {
      arr = arr.filter((i) =>
        [i.title, i.message, i.related_name, i.assigned_name]
          .filter(Boolean)
          .some((v) => String(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(q))),
      );
    }
    arr = [...arr].sort((a, b) => {
      let cmp = 0;
      if (sortBy === "created_at") {
        cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      } else if (sortBy === "severity") {
        // Urgência: críticos primeiro; no mesmo nível, prazo mais antigo e depois o mais recente.
        cmp = compareByUrgency(a, b);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return arr;
  }, [all, taskItems, taskPeriod, taskDate, category, search, sortBy, sortDir, onlyCritical]);

  const totalCount = filtered.length;
  const pageItems = filtered.slice(page * pageSize, page * pageSize + pageSize);
  const criticalCount = all.filter((i) => i.severity === "critical").length;

  const handleAction = (item: UnifiedItem, action: string) => {
    const done = { onSuccess: () => { refreshAlerts(); } };
    const failed = () => toast.error("Não foi possível concluir a ação. Tente novamente.");
    if (item.source_table === "context_alerts") {
      if (action === "read") markRead.mutate(item.id, done);
      if (action === "resolve") resolve.mutate(item.id, done);
      if (action === "snooze") snooze.mutate({ alertId: item.id, hours: 24 }, done);
    }
    if (item.source_table === "admin_notifications" && action === "read") {
      markAsRead.mutate(item.id, done);
    }
    if (item.source_table === "tasks") {
      if (action === "complete") {
        toggleTask.mutate(
          { id: item.id, currentStatus: "pending" },
          { onSuccess: (task) => { refreshAlerts(); if (!task.sequence_id) toast.success("Tarefa concluída"); }, onError: failed },
        );
      }
      const tomorrow = addDaysYmd(lisbonTodayYmd(), 1);
      const snoozeTo: Record<string, { due: Date; label: string }> = {
        snooze_1h: { due: new Date(Math.ceil((Date.now() + 3600_000) / 60_000) * 60_000), label: "daqui a 1 hora" },
        snooze_tomorrow: { due: fromZonedTime(`${tomorrow}T09:00:00`, "Europe/Lisbon"), label: "amanhã às 09h00" },
        snooze_week: { due: fromZonedTime(`${addDaysYmd(lisbonTodayYmd(), 7)}T09:00:00`, "Europe/Lisbon"), label: "daqui a 1 semana" },
      };
      const target = snoozeTo[action];
      if (target) {
        updateTask.mutate(
          { id: item.id, due_at: target.due.toISOString() },
          { onSuccess: () => { refreshAlerts(); toast.success(`Tarefa adiada para ${target.label}`); }, onError: failed },
        );
      }
    }
  };

  const categoryChips = (
    <div role="group" aria-label="Filtrar alertas por categoria" className="flex w-full min-w-0 max-w-full gap-2 overflow-x-auto overscroll-x-contain scroll-smooth px-1 py-1 motion-reduce:scroll-auto">
      <FilterChip
        active={category === "all"}
        onClick={() => {
          setCategory("all");
          setPage(0);
        }}
        label="Todos"
        count={isLoading ? null : counts["all"] ?? 0}
      />
      {Object.entries(CATEGORY_CONFIG)
        // Categorias sem itens ficam ocultas (exceto a que está selecionada), para a lista aparecer mais cedo.
        // "Tarefas" fica sempre acessível quando há tarefas pendentes, mesmo que nenhuma esteja por tratar:
        // é por esse filtro que se chega às de amanhã, de outro dia ou sem data.
        .filter(([key]) => isLoading || category === key || (counts[key] ?? 0) > 0 || (key === "task" && taskItems.length > 0))
        .map(([key, cfg]) => (
        <FilterChip
          key={key}
          active={category === key}
          onClick={() => {
            setCategory(key as CategoryFilter);
            setPage(0);
          }}
          icon={cfg.icon}
          label={key === "deal" ? "Negócios" : cfg.label}
          count={isLoading ? null : counts[key] ?? 0}
          tone={cfg.color}
        />
      ))}
    </div>
  );

  const agendaDay =
    taskPeriod === "date" && taskDate
      ? taskDate
      : taskPeriod === "tomorrow"
      ? addDaysYmd(lisbonTodayYmd(), 1)
      : lisbonTodayYmd();

  // Segunda linha de filtros: período das tarefas (Hoje, Amanhã, um dia concreto...).
  const taskPeriodChips = category === "task" && (
    <div role="group" aria-label="Filtrar tarefas por data" className="flex w-full min-w-0 max-w-full items-center gap-2 overflow-x-auto overscroll-x-contain px-1 pb-1">
      {TASK_ALERT_PERIODS.map((p) => (
        <Button
          key={p.id}
          type="button"
          size="sm"
          variant={taskPeriod === p.id ? "secondary" : "ghost"}
          aria-pressed={taskPeriod === p.id}
          onClick={() => { setTaskPeriod(p.id); setPage(0); }}
          className="h-8 shrink-0 gap-1.5 rounded-full px-3 text-xs"
        >
          {p.label}
          <span className="rounded-full bg-muted px-1.5 text-[10px] font-semibold text-muted-foreground">
            {isLoading ? "…" : taskPeriodCounts[p.id] ?? 0}
          </span>
        </Button>
      ))}
      <Input
        type="date"
        value={taskDate}
        onChange={(e) => {
          setTaskDate(e.target.value);
          setTaskPeriod(e.target.value ? "date" : "action");
          setPage(0);
        }}
        aria-label="Ver tarefas de um dia"
        title="Ver tarefas de um dia"
        className={cn("h-8 w-auto shrink-0 rounded-full px-3 text-xs", taskPeriod === "date" && "border-primary")}
      />
      <Button asChild size="sm" variant="ghost" className="h-8 shrink-0 gap-1 rounded-full px-3 text-xs">
        <Link to={`/dashboard/tasks?vista=agenda&dia=${agendaDay}`}>
          <Calendar className="h-3.5 w-3.5" />
          Abrir na Agenda
        </Link>
      </Button>
    </div>
  );

  return (
    <DashboardLayout>
      <DocumentListLayout
        className="max-md:pb-[calc(10rem+env(safe-area-inset-bottom))]"
        title="Alertas"
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(0);
        }}
        searchPlaceholder="Pesquisar por título, contacto ou mensagem"
        primaryAction={
          <Button
            onClick={() => markAllAsRead.mutate(undefined, { onSuccess: () => { refreshAlerts(); } })}
            variant="outline"
            className="h-12 rounded-full px-5 text-sm font-semibold"
          >
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Marcar todos como lidos
          </Button>
        }
        secondaryAction={
          // Fica visível enquanto o filtro estiver ativo, para poder ser sempre desligado.
          criticalCount > 0 || onlyCritical ? (
            <Button
              type="button"
              variant={onlyCritical ? "destructive" : "outline"}
              aria-pressed={onlyCritical}
              onClick={() => { setOnlyCritical((v) => !v); setPage(0); }}
              title={onlyCritical ? "Mostrar todos os alertas" : "Mostrar só os críticos"}
              className={cn("h-8 gap-1 rounded-full px-3 text-xs", !onlyCritical && "border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive")}
            >
              <ShieldAlert className="h-3 w-3" />
              {criticalCount} crítico{criticalCount > 1 ? "s" : ""}
            </Button>
          ) : undefined
        }
        chips={<div className="flex w-full min-w-0 flex-col gap-1">{categoryChips}{taskPeriodChips}</div>}
        toolbar={
          <DocumentListToolbar
            sortOptions={[
              { value: "severity", label: "Urgência" },
              { value: "created_at", label: "Data" },
            ]}
            sortValue={sortBy}
            onSortChange={(v) => {
              setSortBy(v as SortKey);
              // Urgência começa pelos críticos; Data começa pelos mais recentes.
              setSortDir(v === "severity" ? "asc" : "desc");
              setPage(0);
            }}
            sortDirection={sortDir}
            onToggleSortDirection={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
            pageSize={pageSize}
            pageSizeOptions={[10, 25, 50, 100]}
            onPageSizeChange={(v) => {
              setPageSize(v);
              setPage(0);
            }}
            totalCount={totalCount}
            countLabel="itens"
          />
        }
      >
        {isLoading ? (
          <div className="flex w-full min-w-0 flex-col gap-2 md:pr-20" aria-busy="true" aria-label="A carregar alertas">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-[72px] w-full rounded-lg" />
            ))}
          </div>
        ) : pageItems.length === 0 ? (
          <div className="space-y-3 py-16 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-green-500/40" />
            <p className="text-lg font-semibold text-muted-foreground">Tudo em ordem!</p>
            <p className="text-sm text-muted-foreground/70">
              {onlyCritical
                ? "Sem alertas críticos por tratar."
                : category === "all"
                ? "Sem alertas por tratar."
                : category === "task"
                ? taskPeriod === "action"
                  ? "Sem tarefas atrasadas nem para hoje."
                  : "Sem tarefas neste período."
                : `Sem ${CATEGORY_CONFIG[category]?.label?.toLowerCase() ?? "itens"} pendentes.`}
            </p>
          </div>
        ) : (
          <div className="flex w-full min-w-0 flex-col gap-2 md:pr-20">
            {pageItems.map((item) => (
              <AlertRow
                key={`${item.source_table}-${item.id}`}
                item={item}
                onAction={handleAction}
                navigate={navigate}
              />
            ))}
          </div>
        )}

        {totalCount > pageSize && (
          <div className="mt-4 flex flex-wrap items-center justify-end gap-2 text-sm md:pr-20">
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
      </DocumentListLayout>
    </DashboardLayout>
  );
}
