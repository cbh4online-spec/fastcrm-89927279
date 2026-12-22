import { useState, useMemo, useRef, useCallback, useEffect } from "react";
import { useSearchParams, useNavigate } from "@/lib/router-compat";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/common/PageHeader";
import { TaskList } from "@/components/tasks/TaskList";
import { TaskKanbanView } from "@/components/tasks/TaskKanbanView";
import { TaskAgendaView, AgendaMode } from "@/components/tasks/TaskAgendaView";
import { TaskOverdueBanner } from "@/components/tasks/TaskOverdueBanner";
import { WhatsAppSendPauseBanner } from "@/components/whatsapp/WhatsAppSendPauseBanner";
import { TaskTodayFocus } from "@/components/tasks/TaskTodayFocus";
import { TasksFilterSidebar, TaskFilters } from "@/components/tasks/TasksFilterSidebar";
import { TaskProductivityStats } from "@/components/tasks/TaskProductivityStats";
import { TaskQuickActions } from "@/components/tasks/TaskQuickActions";
import { TaskAISuggestions, AITaskSuggestion } from "@/components/tasks/TaskAISuggestions";
import { CreateTaskDialog } from "@/components/tasks/CreateTaskDialog";
import { EditTaskDialog } from "@/components/tasks/EditTaskDialog";
import { OPEN_TASK_EVENT, taskUpdateErrorMessage } from "@/lib/tasks/taskSequence";
import { useTasks, useCreateTask, useDeleteTask, useToggleTaskStatus, useUpdateTask, Task, TaskRelatedType } from "@/hooks/useTasks";
import { Plus, ListTodo, LayoutGrid, Sparkles, CalendarDays, ListOrdered, PhoneCall } from "lucide-react";
import { CallQueueView } from "@/components/tasks/CallQueueView";
import { useCapability } from "@/hooks/useCapability";
import { Button } from "@/components/ui/button";
import { TaskSequencesPanel } from "@/components/tasks/sequences/TaskSequencesPanel";
import type { SequenceLeaveGuard } from "@/components/tasks/sequences/TaskSequenceEditor";
import { toast } from "sonner";
import { isToday, parseISO, isThisWeek, isThisMonth } from "date-fns";
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";
import type { TaskPriority } from "@/types/taskTemplate";
import { sortTasksByDayAndPriority } from "@/lib/tasks/taskPriority";
import { diffDaysYmd, isTaskOverdue, isValidYmd, taskDueYmd } from "@/lib/tasks/taskDue";

type ViewMode = "list" | "kanban" | "agenda";

export default function TasksPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const canManageSequences = useCapability("workspace.manage");
  const showingSequences = searchParams.get("vista") === "sequencias";
  const showingCalls = searchParams.get("vista") === "chamadas";
  const sequenceLeaveGuard = useRef<SequenceLeaveGuard | null>(null);
  const registerLeaveGuard = useCallback((guard: SequenceLeaveGuard | null) => { sequenceLeaveGuard.current = guard; }, []);
  const [viewMode, setViewMode] = useState<ViewMode>(searchParams.get("vista") === "agenda" ? "agenda" : "list");
  const [agendaMode, setAgendaMode] = useState<AgendaMode>(searchParams.get("periodo") === "semana" ? "week" : "day");
  const diaParam = searchParams.get("dia");
  const selectedYmd = isValidYmd(diaParam) ? diaParam : lisbonTodayYmd();
  const [filters, setFilters] = useState<TaskFilters>({ status: "all", dateRange: "all", relatedType: "all" });
  const [initialTitle, setInitialTitle] = useState("");
  const [initialDueDays, setInitialDueDays] = useState(3);
  const [showAI, setShowAI] = useState(false);

  useEffect(() => {
    if (searchParams.get("vista") === "agenda") { setViewMode("agenda"); setShowAI(false); }
  }, [searchParams]);

  const { data: tasks = [], isLoading } = useTasks();
  // Ação «Ver» do aviso de próxima tarefa: abre a tarefa no diálogo de edição.
  const pendingOpenId = useRef<string | null>(null);
  useEffect(() => {
    const onOpen = (event: Event) => {
      const id = (event as CustomEvent<{ taskId: string }>).detail?.taskId;
      if (!id) return;
      const found = tasks.find((t) => t.id === id);
      if (found) setEditTask(found); else pendingOpenId.current = id;
    };
    window.addEventListener(OPEN_TASK_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_TASK_EVENT, onOpen);
  }, [tasks]);
  useEffect(() => {
    if (!pendingOpenId.current) return;
    const found = tasks.find((t) => t.id === pendingOpenId.current);
    if (found) { setEditTask(found); pendingOpenId.current = null; }
  }, [tasks]);
  const createTask = useCreateTask();
  const deleteTask = useDeleteTask();
  const toggleStatus = useToggleTaskStatus();
  const updateTask = useUpdateTask();

  // Computed stats
  const pendingTasks = useMemo(() => tasks.filter((t) => t.status === "pending"), [tasks]);
  const completedTasks = useMemo(() => tasks.filter((t) => t.status === "done"), [tasks]);
  const overdueTasks = useMemo(() => pendingTasks.filter((t) => isTaskOverdue(t)), [pendingTasks]);
  const todayTasks = useMemo(() => {
    const today = lisbonTodayYmd();
    return sortTasksByDayAndPriority(pendingTasks.filter((t) => taskDueYmd(t.due_at) === today));
  }, [pendingTasks]);

  // A vista Agenda guarda o dia e o período no URL, para poder ser partilhada e recarregada.
  const updateAgendaParams = (next: { vista?: ViewMode | undefined; dia?: string | undefined; periodo?: AgendaMode | undefined }) => {
    const params = new URLSearchParams(searchParams);
    params.delete("estado");
    params.delete("sequencia");
    const vista = next.vista ?? viewMode;
    if (vista === "agenda") {
      params.set("vista", "agenda");
      params.set("dia", next.dia ?? selectedYmd);
      if ((next.periodo ?? agendaMode) === "week") params.set("periodo", "semana");
      else params.delete("periodo");
    } else {
      params.delete("vista");
      params.delete("dia");
      params.delete("periodo");
    }
    setSearchParams(params, { replace: true });
  };

  const handleSelectDay = (ymd: string) => updateAgendaParams({ vista: "agenda", dia: ymd });
  const handleAgendaMode = (mode: AgendaMode) => {
    setAgendaMode(mode);
    updateAgendaParams({ vista: "agenda", periodo: mode });
  };
  // Dia e período numa só navegação, para o clique num dia da semana abrir esse dia e não o anterior.
  const handleOpenDay = (ymd: string) => {
    setAgendaMode("day");
    updateAgendaParams({ vista: "agenda", dia: ymd, periodo: "day" });
  };

  // Apply filters
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (filters.status !== "all" && t.status !== filters.status) return false;
      if (filters.relatedType !== "all" && t.related_type !== filters.relatedType) return false;
      if (filters.dateRange !== "all" && t.due_at) {
        const d = parseISO(t.due_at);
        if (filters.dateRange === "overdue" && !isTaskOverdue(t)) return false;
        if (filters.dateRange === "today" && !isToday(d)) return false;
        if (filters.dateRange === "week" && !isThisWeek(d, { weekStartsOn: 1 })) return false;
        if (filters.dateRange === "month" && !isThisMonth(d)) return false;
      } else if (filters.dateRange !== "all" && !t.due_at) {
        return filters.dateRange !== "overdue"; // tasks without date are not overdue
      }
      return true;
    });
  }, [tasks, filters]);

  const handleCreate = async (task: { title: string; due_at?: string | undefined; related_type?: TaskRelatedType | undefined; related_id?: string | undefined; priority?: TaskPriority | undefined }) => {
    try {
      await createTask.mutateAsync({ ...task });
      toast.success("Tarefa criada com sucesso");
    } catch { toast.error("Erro ao criar tarefa"); }
  };

  const handleDelete = async (taskId: string) => {
    try {
      await deleteTask.mutateAsync(taskId);
      toast.success("Tarefa eliminada");
    } catch { toast.error("Erro ao eliminar tarefa"); }
  };

  const handleToggle = async (taskId: string, currentStatus: "pending" | "done") => {
    try {
      await toggleStatus.mutateAsync({ id: taskId, currentStatus });
    } catch (error) { toast.error(taskUpdateErrorMessage(error)); }
  };

  const handleEditSave = async (id: string, updates: { title?: string | undefined; due_at?: string | null | undefined; assigned_to?: string | null | undefined; priority?: TaskPriority | undefined }) => {
    try {
      await updateTask.mutateAsync({ id, ...updates } as never);
      toast.success("Tarefa atualizada");
    } catch { toast.error("Erro ao atualizar tarefa"); }
  };

  const handleQuickAction = (_action: string, title: string) => {
    setInitialTitle(title);
    setInitialDueDays(1);
    setCreateOpen(true);
  };

  const handleAISuggestion = (s: AITaskSuggestion) => {
    setInitialTitle(s.title);
    setInitialDueDays(s.dueDays);
    setCreateOpen(true);
  };

  const openCreate = () => {
    setInitialTitle("");
    // Na Agenda, a nova tarefa assume o dia selecionado (nunca um dia já passado).
    setInitialDueDays(viewMode === "agenda" ? Math.max(0, diffDaysYmd(selectedYmd, lisbonTodayYmd())) : 3);
    setCreateOpen(true);
  };

  const openCreateForDay = (ymd: string) => {
    setInitialTitle("");
    setInitialDueDays(Math.max(0, diffDaysYmd(ymd, lisbonTodayYmd())));
    setCreateOpen(true);
  };

  const handleTabChange = (id: string) => {
    const change = () => {
      if (id === "sequencias" || id === "chamadas") {
        setShowAI(false);
        const params = new URLSearchParams(searchParams);
        params.set("vista", id);
        setSearchParams(params);
      } else if (id === "ai") {
        setShowAI(true);
        if (showingSequences || showingCalls) updateAgendaParams({ vista: "list" });
      } else {
        setShowAI(false);
        setViewMode(id as ViewMode);
        updateAgendaParams({ vista: id as ViewMode });
      }
    };
    if (showingSequences && sequenceLeaveGuard.current) sequenceLeaveGuard.current(change); else change();
  };

  return (
    <DashboardLayout>
      <div className="p-4 sm:p-6 space-y-4">
        <WhatsAppSendPauseBanner />
        {/* Overdue Banner */}
        {!showingSequences && !showingCalls && <TaskOverdueBanner
          count={overdueTasks.length}
          onFocusOverdue={() => setFilters({ ...filters, dateRange: "overdue", status: "pending" })}
        />}

        {/* Header */}
        <PageHeader
          title="Tarefas"
          count={pendingTasks.length}
          description="Hub de produtividade — gere, prioriza e executa"
          tabs={[
            { id: "list", label: "Lista", icon: <ListTodo className="w-4 h-4" /> },
            { id: "chamadas", label: "Chamadas", icon: <PhoneCall className="w-4 h-4" /> },
            { id: "agenda", label: "Agenda", icon: <CalendarDays className="w-4 h-4" /> },
            { id: "kanban", label: "Kanban", icon: <LayoutGrid className="w-4 h-4" /> },
            { id: "ai", label: "Sugestões IA", icon: <Sparkles className="w-4 h-4" /> },
            ...(canManageSequences ? [{ id: "sequencias", label: "Sequências", icon: <ListOrdered className="w-4 h-4" /> }] : []),
          ]}
          activeTab={showingSequences ? "sequencias" : showingCalls ? "chamadas" : showAI ? "ai" : viewMode}
          onTabChange={handleTabChange}
          actions={showingSequences ? canManageSequences ? [
            { label: "Nova sequência", icon: <Plus className="h-4 w-4" />, className: "min-h-11 [&>span]:inline", onClick: () => {
              const open = () => { const params = new URLSearchParams(searchParams); params.set("sequencia", "nova"); setSearchParams(params); };
              if (sequenceLeaveGuard.current) sequenceLeaveGuard.current(open); else open();
            } },
          ] : [] : showingCalls ? [] : [
            { label: "Nova Tarefa", icon: <Plus className="h-4 w-4" />, onClick: openCreate },
          ]}
        />

        {showingSequences ? canManageSequences ? <TaskSequencesPanel registerLeaveGuard={registerLeaveGuard} /> : (
          <section className="py-8 space-y-4"><p>Não tem permissão para gerir sequências de tarefas.</p><Button onClick={() => navigate("/dashboard/tasks")}>Voltar às tarefas</Button></section>
        ) : showingCalls ? <CallQueueView /> : <>

        {/* Main layout */}
        <div className="flex gap-6">
          {/* Sidebar */}
          <aside className="hidden lg:block w-[260px] shrink-0 space-y-6">
            <TasksFilterSidebar filters={filters} onFiltersChange={setFilters} />

            <TaskProductivityStats
              totalTasks={tasks.length}
              completedTasks={completedTasks.length}
              overdueTasks={overdueTasks.length}
              todayTasks={todayTasks.length}
              completedToday={completedTasks.filter((t) => t.updated_at && isToday(parseISO(t.updated_at))).length}
              streak={0}
            />

            <TaskQuickActions entityName="Geral" onQuickAction={handleQuickAction} />
          </aside>

          {/* Content */}
          <div className="flex-1 min-w-0 space-y-4">
            {/* Today Focus */}
            {!showAI && viewMode === "list" && (
              <TaskTodayFocus tasks={todayTasks} onToggleStatus={handleToggle as never} />
            )}

            {/* Views */}
            {showAI ? (
              <TaskAISuggestions
                entityType="lead"
                entityId=""
                entityName="Geral"
                onAddTask={handleAISuggestion}
              />
            ) : viewMode === "agenda" ? (
              <TaskAgendaView
                tasks={filteredTasks}
                isLoading={isLoading}
                selectedYmd={selectedYmd}
                mode={agendaMode}
                onSelectYmd={handleSelectDay}
                onModeChange={handleAgendaMode}
                onOpenDay={handleOpenDay}
                onToggleStatus={handleToggle as never}
                onEdit={setEditTask}
                onCreateForDay={openCreateForDay}
              />
            ) : viewMode === "kanban" ? (
              <TaskKanbanView
                tasks={filteredTasks}
                onToggleStatus={handleToggle as never}
                onEdit={setEditTask}
              />
            ) : (
              <TaskList
                tasks={filteredTasks}
                isLoading={isLoading}
                onToggleStatus={handleToggle as never}
                onDelete={handleDelete}
                onEdit={setEditTask}
              />
            )}
          </div>
        </div>
        </>}

        {/* Dialogs */}
        <CreateTaskDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          onCreateTask={handleCreate}
          initialTitle={initialTitle}
          initialDueDays={initialDueDays}
          entityName="Geral"
        />

        <EditTaskDialog
          task={editTask}
          open={!!editTask}
          onOpenChange={(open) => { if (!open) setEditTask(null); }}
          onSave={handleEditSave}
          onDelete={handleDelete}
        />
      </div>
    </DashboardLayout>
  );
}
