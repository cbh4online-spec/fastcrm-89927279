import { useMemo, useState } from "react";
import { DayButton as RdpDayButton, type DayButtonProps } from "react-day-picker";
import { AlertCircle, CalendarDays, CalendarIcon, ChevronLeft, ChevronRight, Clock, Pencil, Plus, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";
import {
  addDaysYmd,
  formatYmdLong,
  formatYmdShort,
  formatYmdWeekday,
  isTaskOverdue,
  localDateToYmd,
  taskDueTimeLabel,
  taskDueYmd,
  weekDaysYmd,
  ymdToLocalDate,
} from "@/lib/tasks/taskDue";
import type { Task, TaskStatus } from "@/hooks/useTasks";
import { sortTasksByDayAndPriority } from "@/lib/tasks/taskPriority";
import { TaskSequenceBadge } from "./TaskSequenceBadge";

export type AgendaMode = "day" | "week";

interface TaskAgendaViewProps {
  tasks: Task[];
  isLoading: boolean;
  selectedYmd: string;
  mode: AgendaMode;
  onSelectYmd: (ymd: string) => void;
  onModeChange: (mode: AgendaMode) => void;
  /** Abre a vista Dia num dia concreto (dia e período mudam numa só navegação). */
  onOpenDay: (ymd: string) => void;
  onToggleStatus: (taskId: string, currentStatus: TaskStatus) => void;
  onEdit: (task: Task) => void;
  onCreateForDay: (ymd: string) => void;
}

function AgendaTaskRow({
  task,
  compact,
  onToggleStatus,
  onEdit,
}: {
  task: Task;
  compact?: boolean | undefined;
  onToggleStatus: (taskId: string, currentStatus: TaskStatus) => void;
  onEdit: (task: Task) => void;
}) {
  const overdue = isTaskOverdue(task);
  const time = taskDueTimeLabel(task.due_at);
  const done = task.status === "done";

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-lg border bg-card p-3 transition-colors hover:bg-muted/40",
        compact && "gap-2 p-2",
        done && "opacity-60",
        overdue && "border-red-500/30 bg-red-500/5",
      )}
    >
      <Checkbox
        checked={done}
        onCheckedChange={() => onToggleStatus(task.id, task.status)}
        aria-label={done ? `Reabrir tarefa: ${task.title}` : `Concluir tarefa: ${task.title}`}
        className="mt-0.5"
      />
      <div className="min-w-0 flex-1">
        {compact ? (
          <button
            type="button"
            onClick={() => onEdit(task)}
            className={cn(
              "block w-full text-left text-xs font-medium break-words hover:underline",
              done && "line-through text-muted-foreground",
            )}
            title="Editar ou reagendar"
          >
            {task.title}
          </button>
        ) : (
          <p className={cn("text-sm font-medium break-words", done && "line-through text-muted-foreground")}>
            {task.title}
          </p>
        )}
        {task.sequence_id && (
          <div className="mt-1 flex min-w-0">
            <TaskSequenceBadge task={task} />
          </div>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className={cn(
              "gap-1 text-xs",
              overdue ? "border-red-500/30 bg-red-500/10 text-red-600" : "text-muted-foreground",
            )}
          >
            {overdue ? <AlertCircle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
            {time ?? "Dia inteiro"}
            {overdue && " · Atrasada"}
          </Badge>
          {task.assigned_to && !compact && (
            <Badge variant="outline" className="gap-1 text-xs">
              <User className="h-3 w-3" />
              Atribuída
            </Badge>
          )}
        </div>
      </div>
      {!compact && (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={() => onEdit(task)}
          aria-label={`Editar ou reagendar: ${task.title}`}
          title="Editar ou reagendar"
        >
          <Pencil className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

export function TaskAgendaView({
  tasks,
  isLoading,
  selectedYmd,
  mode,
  onSelectYmd,
  onModeChange,
  onOpenDay,
  onToggleStatus,
  onEdit,
  onCreateForDay,
}: TaskAgendaViewProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const todayYmd = lisbonTodayYmd();

  // Tarefas por dia de calendário (Lisboa).
  const tasksByDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of tasks) {
      const ymd = taskDueYmd(task.due_at);
      if (!ymd) continue;
      const list = map.get(ymd);
      if (list) list.push(task);
      else map.set(ymd, [task]);
    }
    return map;
  }, [tasks]);

  const pendingCountByDay = useMemo(() => {
    const counts = new Map<string, number>();
    tasksByDay.forEach((list, ymd) => {
      const pending = list.filter((task) => task.status === "pending").length;
      if (pending > 0) counts.set(ymd, pending);
    });
    return counts;
  }, [tasksByDay]);

  const dayTasks = useMemo(
    () => sortTasksByDayAndPriority<Task>(tasksByDay.get(selectedYmd) ?? []),
    [tasksByDay, selectedYmd],
  );
  const dayPending = dayTasks.filter((task) => task.status === "pending");
  const dayDone = dayTasks.filter((task) => task.status === "done");
  const weekDays = useMemo(() => weekDaysYmd(selectedYmd), [selectedYmd]);
  const step = mode === "week" ? 7 : 1;

  const DayButton = ({ children, ...buttonProps }: DayButtonProps) => {
    const count = pendingCountByDay.get(localDateToYmd(buttonProps.day.date));
    return (
      <RdpDayButton {...buttonProps}>
        <span className="relative flex h-full w-full items-center justify-center">
          {children}
        {count ? (
          <span
            className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-0.5 text-[9px] font-semibold leading-none text-primary-foreground"
            aria-label={`${count} ${count === 1 ? "tarefa pendente" : "tarefas pendentes"}`}
          >
            {count > 9 ? "9+" : count}
          </span>
        ) : null}
        </span>
      </RdpDayButton>
    );
  };

  const title =
    mode === "week"
      ? `${formatYmdShort(weekDays[0]!)} a ${formatYmdShort(weekDays[6]!)}`
      : formatYmdLong(selectedYmd);

  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        {/* Navegação por data */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={selectedYmd === todayYmd ? "secondary" : "outline"}
            size="sm"
            onClick={() => onSelectYmd(todayYmd)}
          >
            Hoje
          </Button>
          <div className="flex items-center">
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={() => onSelectYmd(addDaysYmd(selectedYmd, -step))}
              aria-label={mode === "week" ? "Semana anterior" : "Dia anterior"}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={() => onSelectYmd(addDaysYmd(selectedYmd, step))}
              aria-label={mode === "week" ? "Semana seguinte" : "Dia seguinte"}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2" aria-label="Escolher data">
                <CalendarIcon className="h-4 w-4" />
                {formatYmdShort(selectedYmd)}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                weekStartsOn={1}
                selected={ymdToLocalDate(selectedYmd)}
                defaultMonth={ymdToLocalDate(selectedYmd)}
                onSelect={(date) => {
                  if (!date) return;
                  onSelectYmd(localDateToYmd(date));
                  setPickerOpen(false);
                }}
                components={{
                  Chevron: ({ orientation }) =>
                    orientation === "left" ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />,
                  DayButton,
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>

          <div className="ml-auto flex items-center gap-1 rounded-lg border p-0.5">
            <Button
              variant={mode === "day" ? "secondary" : "ghost"}
              size="sm"
              className="h-8"
              onClick={() => onModeChange("day")}
              aria-pressed={mode === "day"}
            >
              Dia
            </Button>
            <Button
              variant={mode === "week" ? "secondary" : "ghost"}
              size="sm"
              className="h-8"
              onClick={() => onModeChange("week")}
              aria-pressed={mode === "week"}
            >
              Semana
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold first-letter:uppercase">{title}</h3>
            {mode === "day" && (
              <p className="text-xs text-muted-foreground">
                {formatYmdShort(selectedYmd)} · {dayPending.length}{" "}
                {dayPending.length === 1 ? "tarefa pendente" : "tarefas pendentes"}
                {dayDone.length > 0 && ` · ${dayDone.length} ${dayDone.length === 1 ? "concluída" : "concluídas"}`}
              </p>
            )}
          </div>
          {mode === "day" && (
            <Button size="sm" variant="outline" className="gap-1" onClick={() => onCreateForDay(selectedYmd)}>
              <Plus className="h-4 w-4" />
              Nova tarefa neste dia
            </Button>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        ) : mode === "day" ? (
          dayTasks.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground">
              <CalendarDays className="mx-auto mb-2 h-10 w-10 opacity-50" />
              <p className="text-sm font-medium">Sem tarefas para este dia</p>
              <Button size="sm" className="mt-3 gap-1" onClick={() => onCreateForDay(selectedYmd)}>
                <Plus className="h-4 w-4" />
                Criar tarefa
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {[...dayPending, ...dayDone].map((task) => (
                <AgendaTaskRow key={task.id} task={task} onToggleStatus={onToggleStatus} onEdit={onEdit} />
              ))}
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-7 md:gap-2">
            {weekDays.map((ymd) => {
              const list = sortTasksByDayAndPriority<Task>(tasksByDay.get(ymd) ?? []);
              const isToday = ymd === todayYmd;
              return (
                <div
                  key={ymd}
                  className={cn("min-w-0 rounded-lg border p-2", isToday && "border-primary/50 bg-primary/5")}
                >
                  <button
                    type="button"
                    className="mb-2 flex w-full items-baseline justify-between gap-1 rounded-xs text-left hover:underline"
                    onClick={() => onOpenDay(ymd)}
                    aria-label={`Abrir ${formatYmdLong(ymd)}`}
                  >
                    <span className="text-xs font-semibold capitalize">
                      {formatYmdWeekday(ymd)} {ymd.slice(8, 10)}/{ymd.slice(5, 7)}
                    </span>
                    {list.length > 0 && <span className="text-[11px] text-muted-foreground">{list.length}</span>}
                  </button>
                  {list.length === 0 ? (
                    <p className="py-2 text-center text-[11px] text-muted-foreground">Sem tarefas</p>
                  ) : (
                    <div className="space-y-1.5">
                      {list.map((task) => (
                        <AgendaTaskRow
                          key={task.id}
                          task={task}
                          compact
                          onToggleStatus={onToggleStatus}
                          onEdit={onEdit}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
