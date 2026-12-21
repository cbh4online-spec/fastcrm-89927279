import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Check, ChevronDown, CircleStop, Clock, Loader2, Phone, PhoneMissed, ThumbsDown, ThumbsUp, Workflow } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useCreateTask, useTasks, useUpdateTask } from "@/hooks/useTasks";
import { cn } from "@/lib/utils";
import {
  atHour,
  dueLabel,
  followUpAt,
  followUpFor,
  NOT_INTERESTED_REASONS,
  OUTCOME_LABEL,
  outcomeEffects,
  type ContactOutcome,
  type FollowUpKind,
  toDateTimeLocalValue,
  whenOptions,
} from "@/lib/leads/nextStep";
import { Input } from "@/components/ui/input";
import { TaskSequenceBadge } from "@/components/tasks/TaskSequenceBadge";
import { StartTaskSequenceDialog } from "@/components/tasks/StartTaskSequenceDialog";
import { StopTaskSequenceDialog, type StopSequenceTarget } from "@/components/tasks/StopTaskSequenceDialog";
import { useStopTaskSequence, useTaskSequencesData } from "@/hooks/useTaskSequences";
import { isRunningSequenceTask, runningSequencesFromTasks, taskSequenceBadge } from "@/lib/tasks/taskSequence";

interface Props {
  leadId: string;
  leadName: string;
  leadStatus: string | null | undefined;
  assignedTo: string | null | undefined;
  onStatusChange: (status: string) => Promise<unknown> | void;
}

const NEXT_STEP_OPTIONS: { kind: FollowUpKind; label: string }[] = [
  { kind: "call", label: "Ligar amanhã às 10:00" },
  { kind: "proposal", label: "Enviar proposta (amanhã)" },
  { kind: "meeting", label: "Marcar reunião (amanhã)" },
  { kind: "follow_up", label: "Seguimento daqui a 2 dias" },
];

/**
 * Faixa «Próximo passo»: a tarefa pendente mais urgente da lead, com Concluir/Adiar,
 * e o registo do resultado do contacto num toque (nota + estado + tarefa seguinte).
 */
export function LeadNextStepBar({ leadId, leadName, leadStatus, assignedTo, onStatusChange }: Props) {
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const qc = useQueryClient();
  const { data: tasks = [], isLoading } = useTasks({ related_type: "lead", related_id: leadId, status: "pending" });
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const [busy, setBusy] = useState(false);
  const [askNext, setAskNext] = useState(false);
  // «Não atendeu» / «Voltar a ligar»: o vendedor escolhe quando (nunca marcado sozinho).
  const [askWhen, setAskWhen] = useState<FollowUpKind | null>(null);
  const [customWhen, setCustomWhen] = useState("");
  const [startOpen, setStartOpen] = useState(false);
  const [stopTarget, setStopTarget] = useState<StopSequenceTarget | null>(null);
  const { data: sequencesData } = useTaskSequencesData();
  const stopSequence = useStopTaskSequence();
  const running = useMemo(() => runningSequencesFromTasks(tasks), [tasks]);
  const sequenceName = (id: string | null | undefined) => sequencesData?.sequences.find((s) => s.id === id)?.name ?? "";

  const task = useMemo(() => {
    const withDue = tasks.filter((t) => t.due_at).sort((a, b) => a.due_at!.localeCompare(b.due_at!));
    return withDue[0] ?? tasks[0] ?? null;
  }, [tasks]);
  const due = dueLabel(task?.due_at, new Date());
  const owner = assignedTo || user?.id || undefined;
  const closed = leadStatus === "completed";

  const addNote = async (content: string) => {
    if (!currentWorkspace?.id || !user?.id) return;
    const { error } = await supabase.from("entity_notes").insert([{
      workspace_id: currentWorkspace.id,
      entity_type: "lead",
      entity_id: leadId,
      content,
      note_type: "text",
      attachments: JSON.stringify([]),
      created_by: user.id,
    }]);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["entity-notes", "lead", leadId] });
  };

  const createFollowUp = async (kind: FollowUpKind) => {
    const f = followUpFor(kind, leadName, new Date());
    await createTask.mutateAsync({ related_type: "lead", related_id: leadId, title: f.title, due_at: f.dueAt.toISOString(), assigned_to: owner });
    return f;
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível registar");
    } finally {
      setBusy(false);
    }
  };

  const registerOutcome = (outcome: ContactOutcome, reason?: string) =>
    run(async () => {
      const fx = outcomeEffects(outcome, leadStatus);
      const inSequence = Boolean(task && isRunningSequenceTask(task));
      // «Sem interesse» e «Atendeu e quer avançar» numa sequência em curso: parar primeiro, para não nascer
      // um novo passo (por exemplo a última mensagem automática) para quem já respondeu.
      const stopsSequence = inSequence && (outcome === "not_interested" || outcome === "answered");
      if (stopsSequence && task?.sequence_id) {
        await stopSequence.mutateAsync({ relatedType: "lead", relatedId: leadId, sequenceId: task.sequence_id, sequenceName: sequenceName(task.sequence_id), silent: true });
      }
      // «Sem interesse» ativa a pausa de contacto (para sequências e cancela a fila WhatsApp).
      if (outcome === "not_interested") {
        const pause = await supabase.rpc("lead_apply_contact_pause", { p_lead_id: leadId, p_reason: "not_interested" });
        if (pause.error) throw new Error("Não foi possível ativar a pausa de contacto desta lead.");
      }
      await addNote(`Contacto: ${OUTCOME_LABEL[outcome]}${reason ? ` — ${reason}` : ""}`);
      const completed = task
        ? await updateTask.mutateAsync({ id: task.id, status: "done", suppressSequenceNotice: stopsSequence })
        : null;
      if (fx.newStatus) await onStatusChange(fx.newStatus);
      if (inSequence && outcome === "not_interested") {
        toast.success(`Registado. A sequência «${sequenceName(task?.sequence_id)}» foi parada.`);
        return;
      }
      if (inSequence && outcome === "answered") {
        setAskNext(true);
        toast.success(`Registado. A sequência «${sequenceName(task?.sequence_id)}» foi parada. Escolha o próximo passo.`);
        return;
      }
      // A sequência já marcou o passo seguinte; o aviso comum informa o utilizador.
      if (inSequence && completed?.sequenceResult?.successor) return;
      if (fx.askWhen) {
        setAskNext(false);
        setAskWhen(fx.askWhen);
        setCustomWhen(toDateTimeLocalValue(whenOptions(new Date())[0]!.at));
        toast.success(outcome === "no_answer" ? "Registado. Quando quer voltar a tentar?" : "Registado. Quando quer voltar a ligar?");
      } else if (fx.followUp) {
        const f = await createFollowUp(fx.followUp);
        toast.success(`Registado. Próximo passo: ${f.title}`);
      } else if (outcome === "answered") {
        setAskNext(true);
        toast.success("Registado. Escolha o próximo passo.");
      } else {
        toast.success("Registado.");
      }
    });

  const pickNext = (kind: FollowUpKind) =>
    run(async () => {
      const f = await createFollowUp(kind);
      setAskNext(false);
      toast.success(`Próximo passo marcado: ${f.title}`);
    });

  const scheduleAt = (when: Date) =>
    run(async () => {
      if (!askWhen) return;
      if (Number.isNaN(when.getTime())) throw new Error("Escolha um dia e uma hora válidos");
      const f = followUpAt(askWhen, leadName, when);
      await createTask.mutateAsync({ related_type: "lead", related_id: leadId, title: f.title, due_at: f.dueAt.toISOString(), assigned_to: owner });
      setAskWhen(null);
      const d = dueLabel(f.dueAt.toISOString(), new Date());
      toast.success(`Próximo passo marcado: ${f.title}${d ? ` (${d.text.replace(/ · .*/, "")})` : ""}`);
    });

  const complete = () =>
    run(async () => {
      if (!task) return;
      const completed = await updateTask.mutateAsync({ id: task.id, status: "done" });
      if (!completed.sequence_id) toast.success("Tarefa concluída");
    });

  const postpone = (date: Date) =>
    run(async () => {
      if (!task) return;
      await updateTask.mutateAsync({ id: task.id, due_at: date.toISOString() });
      toast.success("Tarefa adiada");
    });

  if (isLoading) return null;

  const nextStepMenu = (label: string, variant: "default" | "outline" = "outline") => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant={variant} className="gap-1.5" disabled={busy}>
          <CalendarClock className="h-4 w-4" />
          {label}
          <ChevronDown className="h-3.5 w-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {NEXT_STEP_OPTIONS.map((o) => (
          <DropdownMenuItem key={o.kind} onClick={() => pickNext(o.kind)}>{o.label}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div
      id="lead-next-step"
      className={cn(
        "rounded-xl border p-4 space-y-3 scroll-mt-24",
        due?.overdue ? "border-destructive/40 bg-destructive/5" : "border-primary/30 bg-primary/5",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Próximo passo</p>
          {task ? (
            <>
              <p className="truncate text-sm font-semibold">{task.title}</p>
              {task.sequence_id && (
                <div className="mt-0.5 flex min-w-0">
                  <TaskSequenceBadge task={task} />
                </div>
              )}
              {due && (
                <p className={cn("flex items-center gap-1 text-xs", due.overdue ? "text-destructive font-medium" : "text-muted-foreground")}>
                  <Clock className="h-3.5 w-3.5" />
                  {due.text}
                </p>
              )}
            </>
          ) : (
            <p className="text-sm font-semibold">{closed ? "Lead fechada" : "Sem próximo passo marcado"}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {busy && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          {task ? (
            <>
              <Button size="sm" variant="outline" className="gap-1.5" onClick={complete} disabled={busy}>
                <Check className="h-4 w-4" />
                Concluir
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant="ghost" className="gap-1" disabled={busy}>
                    Adiar
                    <ChevronDown className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => postpone(new Date(Date.now() + 3_600_000))}>1 hora</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => postpone(atHour(new Date(), 1, 9))}>Amanhã às 9:00</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => postpone(atHour(new Date(), 3, 9))}>Daqui a 3 dias</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            !closed && nextStepMenu("Marcar próximo passo", "default")
          )}
          {!closed && (
            <Button size="sm" variant="ghost" className="gap-1.5" onClick={() => setStartOpen(true)} disabled={busy}>
              <Workflow className="h-4 w-4" />
              Iniciar sequência
            </Button>
          )}
        </div>
      </div>

      {running.length > 0 && sequencesData && (
        <div className="space-y-1.5 border-t pt-3">
          {running.map((t) => {
            const info = taskSequenceBadge(t, sequencesData);
            if (!info) return null;
            return (
              <div key={t.sequence_id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 truncate text-xs text-muted-foreground" title={info.text}>
                  Em sequência: {info.sequenceName}{info.stepNumber ? ` · Passo ${info.stepNumber} de ${info.total}` : ""}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 gap-1"
                  disabled={busy}
                  onClick={() => setStopTarget({ relatedType: "lead", relatedId: leadId, sequenceId: t.sequence_id as string, sequenceName: info.sequenceName, recordName: leadName })}
                >
                  <CircleStop className="h-4 w-4" />
                  Parar sequência
                </Button>
              </div>
            );
          })}
        </div>
      )}

      {askWhen ? (
        <div className="space-y-2 border-t pt-3">
          <span className="text-xs text-muted-foreground">
            {askWhen === "retry" ? "Quando quer voltar a tentar o contacto?" : "Quando quer voltar a ligar?"}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {whenOptions(new Date()).map((o) => (
              <Button key={o.id} size="sm" variant="outline" disabled={busy} onClick={() => scheduleAt(o.at)}>
                {o.label}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="datetime-local"
              className="h-8 w-auto"
              value={customWhen}
              onChange={(e) => setCustomWhen(e.target.value)}
              aria-label="Dia e hora da próxima tentativa"
            />
            <Button size="sm" disabled={busy || !customWhen} onClick={() => scheduleAt(new Date(customWhen))}>
              <CalendarClock className="h-4 w-4 mr-1.5" />
              Marcar
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => setAskWhen(null)}>Sem nova tarefa</Button>
          </div>
        </div>
      ) : askNext ? (
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className="text-xs text-muted-foreground">Qual é o próximo passo?</span>
          {NEXT_STEP_OPTIONS.slice(0, 3).map((o) => (
            <Button key={o.kind} size="sm" variant="outline" disabled={busy} onClick={() => pickNext(o.kind)}>
              {o.label.replace(/ \(amanhã\)| amanhã às 10:00/, "")}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={() => setAskNext(false)}>Agora não</Button>
        </div>
      ) : (
        !closed && (
          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <span className="text-xs text-muted-foreground">Registar contacto:</span>
            <Button size="sm" variant="outline" className="gap-1.5" disabled={busy} onClick={() => registerOutcome("answered")}>
              <ThumbsUp className="h-4 w-4" />
              {OUTCOME_LABEL.answered}
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" disabled={busy} onClick={() => registerOutcome("no_answer")}>
              <PhoneMissed className="h-4 w-4" />
              {OUTCOME_LABEL.no_answer}
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" disabled={busy} onClick={() => registerOutcome("call_back")}>
              <Phone className="h-4 w-4" />
              {OUTCOME_LABEL.call_back}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="ghost" className="gap-1.5" disabled={busy}>
                  <ThumbsDown className="h-4 w-4" />
                  {OUTCOME_LABEL.not_interested}
                  <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>Motivo</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {NOT_INTERESTED_REASONS.map((r) => (
                  <DropdownMenuItem key={r} onClick={() => registerOutcome("not_interested", r)}>{r}</DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )
      )}
      <StartTaskSequenceDialog open={startOpen} onOpenChange={setStartOpen} leads={[{ id: leadId, name: leadName }]} />
      <StopTaskSequenceDialog target={stopTarget} onOpenChange={(open) => { if (!open) setStopTarget(null); }} />
    </div>
  );
}
