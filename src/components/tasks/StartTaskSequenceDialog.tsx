import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Workflow } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { useCapability } from "@/hooks/useCapability";
import { useTaskSequencesData } from "@/hooks/useTaskSequences";
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";
import { formatYmdShort, isValidYmd } from "@/lib/tasks/taskDue";
import {
  chunk,
  invalidateTaskQueries,
  isPermissionError,
  isTimeInWindow,
  lisbonWallTimeToIso,
  projectedStepDates,
  sequenceStepsOf,
  sequenceTotalDays,
} from "@/lib/tasks/taskSequence";

const BATCH = 200;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leads: { id: string; name: string }[];
  /** Chamado ao fechar depois de um resumo (por exemplo, para limpar a seleção). */
  onFinished?: () => void;
}

interface Summary { created: number; skipped: number; failed: boolean; permission: boolean }

export function StartTaskSequenceDialog({ open, onOpenChange, leads, onFinished }: Props) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const queryClient = useQueryClient();
  const canManage = useCapability("workspace.manage");
  const { data, isLoading, isError } = useTaskSequencesData();
  const today = lisbonTodayYmd();

  const active = useMemo(
    () => (data?.sequences ?? []).filter((s) => s.is_active && !s.archived_at),
    [data],
  );
  const [sequenceId, setSequenceId] = useState("");
  const [ymd, setYmd] = useState(today);
  const [time, setTime] = useState("09:00");
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);

  const steps = useMemo(() => (data && sequenceId ? sequenceStepsOf(data, sequenceId) : []), [data, sequenceId]);

  useEffect(() => {
    if (!open) return;
    setSummary(null);
    setProgress(null);
    setYmd(lisbonTodayYmd());
    setSequenceId((current) => (active.some((s) => s.id === current) ? current : active[0]?.id ?? ""));
  }, [open, active]);

  useEffect(() => {
    const first = steps[0]?.due_time?.slice(0, 5);
    setTime(first && isTimeInWindow(first) ? first : "09:00");
  }, [sequenceId, steps]);

  const dates = isValidYmd(ymd) ? projectedStepDates(steps, ymd) : [];
  const dateValid = isValidYmd(ymd) && ymd >= today;
  const timeValid = isTimeInWindow(time);
  const running = progress !== null && !summary;
  const count = leads.length;

  const close = (next: boolean) => {
    if (running) return;
    if (!next && summary) onFinished?.();
    onOpenChange(next);
  };

  const start = async () => {
    if (!currentWorkspace?.id || !sequenceId || !dateValid || !timeValid || count === 0) return;
    const firstDueAt = lisbonWallTimeToIso(ymd, time);
    const batches = chunk(leads.map((l) => l.id), BATCH);
    let created = 0;
    let skipped = 0;
    let doneCount = 0;
    setProgress({ done: 0, total: count });
    for (const ids of batches) {
      const { data: result, error } = await workspaceClient.rpc("task_sequence_enroll", {
        p_workspace_id: currentWorkspace.id,
        p_sequence_id: sequenceId,
        p_related_type: "lead",
        p_related_ids: ids,
        p_first_due_at: firstDueAt,
      });
      if (error) {
        setSummary({ created, skipped, failed: true, permission: isPermissionError(error) });
        return;
      }
      const r = (result ?? {}) as { created?: number; skipped?: number };
      created += Number(r.created ?? 0);
      skipped += Number(r.skipped ?? 0);
      doneCount += ids.length;
      setProgress({ done: doneCount, total: count });
      invalidateTaskQueries(queryClient, currentWorkspace.id);
    }
    setSummary({ created, skipped, failed: false, permission: false });
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="flex max-h-[100dvh] w-full max-w-full flex-col sm:max-h-[90vh] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Workflow className="h-5 w-5" />
            Iniciar sequência
          </DialogTitle>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-2">
          {summary ? (
            <div className="space-y-2 rounded bg-muted/50 p-3 text-sm" role="status">
              <p className="font-medium">{summary.created} iniciada(s) · {summary.skipped} ignorada(s)</p>
              {summary.skipped > 0 && (
                <p className="text-xs text-muted-foreground">As ignoradas já tinham esta sequência em curso ou não puderam ser incluídas.</p>
              )}
              {summary.failed && (
                <p className="text-xs text-destructive">
                  {summary.permission ? "Não tem permissão para esta ação." : "Não foi possível iniciar nas restantes. Tente novamente."}
                </p>
              )}
            </div>
          ) : isLoading ? (
            <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : isError ? (
            <p className="text-sm text-destructive">Não foi possível carregar as sequências. Tente novamente.</p>
          ) : active.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Não há sequências ativas. Crie ou ative uma em Tarefas &gt; Sequências.
              {canManage && (
                <> <Link className="font-medium text-primary underline" to="/dashboard/tasks?vista=sequencias" onClick={() => onOpenChange(false)}>Abrir Sequências</Link></>
              )}
            </p>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="start-seq">Sequência</Label>
                <Select value={sequenceId} onValueChange={setSequenceId} disabled={running}>
                  <SelectTrigger id="start-seq" className="min-h-11 sm:min-h-10"><SelectValue placeholder="Escolher sequência" /></SelectTrigger>
                  <SelectContent>
                    {active.map((s) => {
                      const st = data ? sequenceStepsOf(data, s.id) : [];
                      return (
                        <SelectItem key={s.id} value={s.id}>
                          {s.name} <span className="text-muted-foreground">· {st.length} passos · {sequenceTotalDays(st)} dias</span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="start-seq-date">Data do primeiro passo</Label>
                  <Input id="start-seq-date" type="date" min={today} value={ymd} onChange={(e) => setYmd(e.target.value)} disabled={running} className="min-h-11 sm:min-h-10" aria-invalid={!dateValid} />
                  {!dateValid && <p className="text-xs text-destructive">Escolha hoje ou um dia futuro.</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="start-seq-time">Hora</Label>
                  <Input id="start-seq-time" type="time" min="08:00" max="22:00" step={300} value={time} onChange={(e) => setTime(e.target.value)} disabled={running} className="min-h-11 sm:min-h-10" aria-invalid={!timeValid} />
                  {!timeValid && <p className="text-xs text-destructive">Entre 08:00 e 22:00.</p>}
                </div>
              </div>
              {steps.length > 0 && (
                <div className="space-y-1.5">
                  <ol className="space-y-1 text-xs">
                    {steps.map((step, index) => (
                      <li key={step.id} className="flex justify-between gap-2">
                        <span className="truncate">{index + 1}. {step.title_template.replace(/\{\{\s*nome\s*\}\}/gi, "…")}</span>
                        <span className="shrink-0 text-muted-foreground">{dates[index] ? formatYmdShort(dates[index]) : "—"}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="text-xs text-muted-foreground">Datas indicativas: cada passo conta a partir do dia em que o anterior é concluído.</p>
                </div>
              )}
              <div className="rounded bg-muted/50 p-2 text-xs text-muted-foreground">
                {running && progress
                  ? `A iniciar… ${progress.done} de ${progress.total}`
                  : <>A sequência será iniciada em <strong>{count}</strong> lead(s).</>}
              </div>
            </>
          )}
        </div>

        <DialogFooter className="gap-2">
          {summary ? (
            <Button className="min-h-11 sm:min-h-10" onClick={() => close(false)}>Fechar</Button>
          ) : (
            <>
              <Button variant="outline" className="min-h-11 sm:min-h-10" onClick={() => close(false)} disabled={running}>Cancelar</Button>
              <Button
                className="min-h-11 sm:min-h-10"
                onClick={start}
                disabled={running || !sequenceId || !dateValid || !timeValid || count === 0 || active.length === 0}
              >
                {running && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}
                Iniciar em {count} lead(s)
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
