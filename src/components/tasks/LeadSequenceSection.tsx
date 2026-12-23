import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "@/lib/router-compat";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ListTodo, Loader2, Pause, Play, Square, Workflow } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useCapability } from "@/hooks/useCapability";
import { useTaskSequencesData, useStopTaskSequence } from "@/hooks/useTaskSequences";
import { sequenceExecutionKey, useChangeSequenceEnrollment, useTaskSequenceExecution, type SequenceExecutionData } from "@/hooks/useTaskSequenceExecution";
import { useTasks, useUpdateTask, useDeleteTask, type Task } from "@/hooks/useTasks";
import { enrollmentLabel, formatTaskDueForMessage, sequenceChannelLabels, sequenceLogStatusLabels, sequenceStepsOf, invalidateTaskQueries } from "@/lib/tasks/taskSequence";
import { sortTasksByDayAndPriority } from "@/lib/tasks/taskPriority";
import { SequenceChannelIcon } from "./sequences/SequenceChannelIcon";
import { StartTaskSequenceDialog } from "./StartTaskSequenceDialog";
import { EditTaskDialog } from "./EditTaskDialog";

/** Lead-only sidebar extension. Includes its task block so Sequence follows Tasks on both layouts. */
export function LeadSequenceSection({ lead }: { lead: { id: string; name: string; assigned_to?: string | null | undefined } }) {
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const canManage = useCapability("workspace.manage");
  const canAct = canManage || (Boolean(user?.id) && user?.id === lead.assigned_to);
  const [params] = useSearchParams();
  const forceOpen = params.get("bloco") === "sequencia";
  const query = useTaskSequenceExecution(lead.id);
  const sequences = useTaskSequencesData();
  const tasks = useTasks({ related_type: "lead", related_id: lead.id, status: "pending" });
  const change = useChangeSequenceEnrollment(lead.id);
  const stop = useStopTaskSequence();
  const queryClient = useQueryClient();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [startOpen, setStartOpen] = useState(false);
  const [stopOpen, setStopOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [allLogs, setAllLogs] = useState(false);
  const section = useRef<HTMLElement>(null);
  const enrollments = query.data?.enrollments ?? [];
  const running = enrollments.find(e => e.status === "active" || e.status === "paused");
  const current = running ?? enrollments[0];
  const previous = enrollments.filter(e => e.id !== current?.id && ["completed", "stopped", "failed"].includes(e.status));
  const sequence = sequences.data?.sequences.find(s => s.id === current?.sequence_id);
  const steps = current && sequences.data ? sequenceStepsOf(sequences.data, current.sequence_id) : [];
  const step = sequences.data?.steps.find(s => s.sequence_id === current?.sequence_id && s.position === current?.current_step_position);
  const currentLog = query.data?.logs.find(l => l.enrollment_id === current?.id && l.step_position === current?.current_step_position);
  const awaitingManual = currentLog?.status === "task_created" || currentLog?.send_mode === "manual";
  const logs = [...(query.data?.logs ?? [])].sort((a, b) => (b.sent_at ?? b.scheduled_at ?? b.created_at).localeCompare(a.sent_at ?? a.scheduled_at ?? a.created_at));
  const pendingTasks = sortTasksByDayAndPriority(tasks.data ?? []);
  const busy = change.isPending || stop.isPending;
  // Resuming a skipped automatic log needs the unimplemented runner. Do not pretend it works.
  const canResume = canManage && current?.status === "paused" && currentLog?.send_mode === "manual" && currentLog.status === "task_created" && pendingTasks.some(task => task.id === currentLog.task_id);
  useEffect(() => { setExpanded(Boolean(running) || forceOpen); }, [running?.id, forceOpen, lead.id]);
  useEffect(() => {
    if (!forceOpen) return;
    const frame = requestAnimationFrame(() => section.current?.scrollIntoView({ block: "nearest", behavior: "auto" }));
    return () => cancelAnimationFrame(frame);
  }, [forceOpen, query.isPending]);
  const toggle = async (status: "active" | "paused") => {
    if (!current || busy) return;
    try {
      await change.mutateAsync({ enrollment: current, status, nextRunAt: null });
      toast.success(status === "paused" ? "Sequência pausada." : "Sequência retomada.");
    } catch { toast.error("Não foi possível atualizar a sequência. Tente novamente."); }
  };
  const confirmStop = async (event: React.MouseEvent) => {
    event.preventDefault();
    if (!current || busy) return;
    const key = sequenceExecutionKey(currentWorkspace?.id, lead.id);
    await queryClient.cancelQueries({ queryKey: key });
    const before = queryClient.getQueryData<SequenceExecutionData>(key);
    if (before) queryClient.setQueryData<SequenceExecutionData>(key, { ...before, enrollments: before.enrollments.map(e => e.id === current.id ? { ...e, status: "stopped", stop_reason: "manual", next_run_at: null } : e) });
    try {
      await stop.mutateAsync({ relatedType: "lead", relatedId: lead.id, sequenceId: current.sequence_id, sequenceName: sequence?.name ?? "Sequência", silent: true });
      setStopOpen(false);
      toast.success("Sequência parada.");
    } catch {
      if (before) queryClient.setQueryData(key, before);
      toast.error("Não foi possível atualizar a sequência. Tente novamente.");
    } finally { invalidateTaskQueries(queryClient, currentWorkspace?.id); }
  };
  return <>
    <section className="border-b border-border p-4 space-y-2" aria-label="Tarefas da lead">
      <h2 className="flex items-center gap-2 text-sm font-semibold"><ListTodo className="h-4 w-4" />Tarefas</h2>
      {tasks.isPending ? <Skeleton className="h-12" /> : tasks.isError ? <><p className="text-xs text-destructive">Não foi possível carregar as tarefas.</p><Button variant="outline" className="min-h-11" onClick={() => tasks.refetch()}>Tentar novamente</Button></> : !pendingTasks.length ? <p className="text-xs text-muted-foreground">Sem tarefas pendentes.</p> : pendingTasks.slice(0, 3).map(task => <Button key={task.id} variant="ghost" className="min-h-11 h-auto w-full flex-col items-start whitespace-normal px-0 text-left" onClick={() => setEditTask(task)}><span className="break-words">{task.title}</span><span className="text-xs text-muted-foreground">{formatTaskDueForMessage(task.due_at)}</span></Button>)}
    </section>
    <section ref={section} id="lead-sequencia" className="border-b border-border" aria-label="Sequência da lead">
      <Collapsible open={expanded} onOpenChange={setExpanded}>
        <CollapsibleTrigger asChild><Button variant="ghost" className="min-h-11 w-full justify-between rounded-none px-4"><span className="flex items-center gap-2"><Workflow className="h-4 w-4" />Sequência</span><ChevronDown className="h-4 w-4" /></Button></CollapsibleTrigger>
        <CollapsibleContent className="px-4 pb-4 space-y-4">
          {query.isPending || sequences.isPending ? <div className="space-y-3"><Skeleton className="h-20" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div> : query.isError || sequences.isError ? <><p className="text-sm text-destructive">Não foi possível carregar a sequência.</p><Button variant="outline" className="min-h-11" onClick={() => { query.refetch(); sequences.refetch(); }}>Tentar novamente</Button></> : <>
            {!current ? <><p className="text-sm text-muted-foreground">Esta lead não está inscrita em nenhuma sequência.</p>{canAct && <Button className="min-h-11 w-full" onClick={() => setStartOpen(true)}>Inscrever em sequência</Button>}</> : <>
              <div className="space-y-2">
                <h3 className="text-sm font-semibold break-words">{sequence?.name ?? "Sequência"}</h3>
                <Badge variant={current.status === "failed" ? "destructive" : current.status === "active" ? "default" : "secondary"} className="max-w-full whitespace-normal">{enrollmentLabel(current.status, current.stop_reason)}</Badge>
                <p className="text-xs text-muted-foreground">Passo {Math.max(1, steps.findIndex(s => s.position === current.current_step_position) + 1)} de {steps.length} · {sequenceChannelLabels[step?.channel ?? "task"]} · {step?.send_mode === "automatic" ? "Automático" : "Manual"}</p>
                <p className="text-xs">Próximo envio: {current.status === "active" && !awaitingManual && current.next_run_at ? formatTaskDueForMessage(current.next_run_at) : "—"}</p>
              </div>
              {canAct && running && <div className="flex flex-col gap-2">
                {running.status === "active" && <Button variant="outline" className="min-h-11 w-full" disabled={busy} onClick={() => toggle("paused")}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Pause className="mr-2 h-4 w-4" />}Pausar</Button>}
                {canResume && <Button variant="outline" className="min-h-11 w-full" disabled={busy} onClick={() => toggle("active")}><Play className="mr-2 h-4 w-4" />Retomar</Button>}
                <Button variant="secondary" className="min-h-11 w-full" disabled={busy} onClick={() => setStopOpen(true)}><Square className="mr-2 h-4 w-4" />Parar</Button>
              </div>}
            </>}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold">Histórico de envios</h3>
              {!logs.length ? <p className="text-xs text-muted-foreground">Ainda não há envios registados.</p> : (allLogs ? logs : logs.slice(0, 5)).map(log => <div key={log.id} className="border-b border-border py-2 space-y-1 last:border-0">
                <div className="flex items-start gap-2"><SequenceChannelIcon channel={log.channel} /><span className="text-xs break-words">{sequences.data?.steps.find(s => s.id === log.step_id)?.title_template ?? `Passo ${log.step_position}`}</span></div>
                <Badge variant={log.status === "failed" || log.status === "bounced" ? "destructive" : ["sent", "delivered", "opened", "clicked", "replied"].includes(log.status) ? "default" : "secondary"}>{sequenceLogStatusLabels[log.status] ?? log.status}</Badge>
                <p className="text-xs text-muted-foreground">{formatTaskDueForMessage(log.sent_at ?? log.scheduled_at)}</p>
                {["failed", "bounced", "error"].includes(log.status) && log.error_message && <p className="text-xs text-destructive break-words [overflow-wrap:anywhere]">{log.error_message}</p>}
              </div>)}
              {logs.length > 5 && <Button variant="link" className="min-h-11 px-0" onClick={() => setAllLogs(!allLogs)}>{allLogs ? "Mostrar menos" : `Ver todos (${logs.length})`}</Button>}
            </div>
            {previous.length > 0 && <Collapsible><CollapsibleTrigger asChild><Button variant="ghost" className="min-h-11 w-full justify-between px-0">Sequências anteriores ({previous.length})<ChevronDown className="h-4 w-4" /></Button></CollapsibleTrigger><CollapsibleContent className="space-y-3">{previous.map(e => <div key={e.id} className="space-y-1 text-xs"><p className="font-medium break-words">{sequences.data?.sequences.find(s => s.id === e.sequence_id)?.name ?? "Sequência"}</p><Badge variant={e.status === "failed" ? "destructive" : "secondary"}>{enrollmentLabel(e.status, e.stop_reason)}</Badge><p className="text-muted-foreground">{formatTaskDueForMessage(e.completed_at ?? e.stopped_at)}</p></div>)}</CollapsibleContent></Collapsible>}
          </>}
        </CollapsibleContent>
      </Collapsible>
    </section>
    <StartTaskSequenceDialog open={startOpen} onOpenChange={setStartOpen} leads={[lead]} />
    <EditTaskDialog task={editTask} open={Boolean(editTask)} onOpenChange={open => { if (!open) setEditTask(null); }} onSave={async (id, updates) => { try { await updateTask.mutateAsync({ id, ...updates } as never); toast.success("Tarefa atualizada."); } catch { toast.error("Não foi possível atualizar a tarefa."); } }} onDelete={async id => { try { await deleteTask.mutateAsync(id); toast.success("Tarefa eliminada."); } catch { toast.error("Não foi possível eliminar a tarefa."); } }} />
    <AlertDialog open={stopOpen} onOpenChange={open => { if (!busy) setStopOpen(open); }}><AlertDialogContent className="w-[calc(100vw-2rem)] sm:max-w-md"><AlertDialogHeader><AlertDialogTitle>Parar a sequência para esta lead?</AlertDialogTitle><AlertDialogDescription>Não será possível retomá-la.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={busy} className="min-h-11">Cancelar</AlertDialogCancel><AlertDialogAction disabled={busy} onClick={confirmStop} className="min-h-11">Parar</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </>;
}