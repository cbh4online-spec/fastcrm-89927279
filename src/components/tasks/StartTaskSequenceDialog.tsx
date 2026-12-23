import { useEffect, useMemo, useState } from "react";
import { Link } from "@/lib/router-compat";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarIcon, Loader2, Workflow } from "lucide-react";
import { format } from "date-fns";
import { pt } from "date-fns/locale";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { useCapability } from "@/hooks/useCapability";
import { useTaskSequencesData } from "@/hooks/useTaskSequences";
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";
import { formatYmdShort } from "@/lib/tasks/taskDue";
import { chunk, invalidateTaskQueries, isPermissionError, isFutureSequenceStart, lisbonWallTimeToIso, nextSequenceStart, parseSequenceDateInput } from "@/lib/tasks/taskSequence";
import { isSequenceAutomaticHourValid } from "@/lib/tasks/taskSequenceEditor";

const BATCH = 200;
interface Props { open: boolean; onOpenChange: (open: boolean) => void; leads: { id: string; name: string }[]; onFinished?: (() => void) | undefined }
interface Summary { created: number; skipped: number; otherSkipped: number; failed: boolean; permission: boolean }

export function StartTaskSequenceDialog({ open, onOpenChange, leads, onFinished }: Props) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient, isLoading: instanceLoading, error: instanceError } = useWorkspaceInstance();
  const queryClient = useQueryClient();
  const canManage = useCapability("workspace.manage");
  const sequences = useTaskSequencesData();
  const active = useMemo(() => (sequences.data?.sequences ?? []).filter(s => s.is_active && !s.archived_at), [sequences.data]);
  const windowQuery = useQuery({
    queryKey: ["sequence-enrollment-window", currentWorkspace?.id],
    enabled: open && Boolean(currentWorkspace?.id) && !instanceLoading,
    queryFn: async () => {
      if (!currentWorkspace?.id || instanceError) throw new Error("Workspace indisponível");
      const r = await workspaceClient.from("workspace_send_windows").select("window_start,window_end,timezone").eq("workspace_id", currentWorkspace.id).limit(1).maybeSingle();
      if (r.error) throw r.error;
      return r.data ?? { window_start: "08:00", window_end: "22:00", timezone: "Europe/Lisbon" };
    },
  });
  const startTime = windowQuery.data?.window_start.slice(0, 5) ?? "08:00";
  const endTime = windowQuery.data?.window_end.slice(0, 5) ?? "22:00";
  const [sequenceId, setSequenceId] = useState("");
  const [ymd, setYmd] = useState(lisbonTodayYmd());
  const [dateText, setDateText] = useState(formatYmdShort(lisbonTodayYmd()));
  const [time, setTime] = useState("09:00");
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    if (!open) return;
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const initial = nextSequenceStart(new Date(), startTime, endTime);
    setSummary(null); setYmd(initial.ymd); setDateText(formatYmdShort(initial.ymd)); setTime(initial.time); setNow(new Date());
  }, [open, startTime, endTime]);
  useEffect(() => {
    if (open) setSequenceId(id => active.some(s => s.id === id) ? id : active[0]?.id ?? "");
  }, [open, active]);
  const dateValid = isFutureSequenceStart(ymd, time, now);
  const timeValid = isSequenceAutomaticHourValid(time, startTime, endTime);
  const loading = sequences.isPending || windowQuery.isPending;
  const error = sequences.isError || windowQuery.isError;
  const selected = active.find(s => s.id === sequenceId);
  const count = new Set(leads.map(l => l.id)).size;
  const close = (next: boolean) => { if (!running) onOpenChange(next); };
  const summaryText = (s: Summary) => `${s.created} leads inscritas.${s.skipped ? ` ${s.skipped} ignoradas por já estarem nesta sequência.` : ""}`;
  const start = async () => {
    if (running || !currentWorkspace?.id || !selected || !isFutureSequenceStart(ymd, time) || !timeValid || !count || loading || error) return;
    setRunning(true);
    let created = 0, skipped = 0, otherSkipped = 0;
    const finish = (failed: boolean, permission = false) => {
      const s = { created, skipped, otherSkipped, failed, permission };
      setSummary(s); invalidateTaskQueries(queryClient, currentWorkspace.id);
      if (!failed) { toast.success(summaryText(s)); onFinished?.(); }
    };
    try {
      for (const ids of chunk([...new Set(leads.map(l => l.id))], BATCH)) {
        // Count actual duplicate enrollments separately from other eligibility/permission skips.
        const before = await workspaceClient.from("task_sequence_enrollments").select("lead_id").eq("workspace_id", currentWorkspace.id).eq("sequence_id", sequenceId).in("lead_id", ids).in("status", ["active", "paused"]).limit(BATCH);
        if (before.error) throw before.error;
        const existing = new Set((before.data ?? []).map(e => e.lead_id));
        skipped += ids.filter(id => existing.has(id)).length;
        const wanted = ids.filter(id => !existing.has(id));
        if (!wanted.length) continue;
        const r = await workspaceClient.rpc("task_sequence_enroll", { p_workspace_id: currentWorkspace.id, p_sequence_id: sequenceId, p_related_type: "lead", p_related_ids: wanted, p_first_due_at: lisbonWallTimeToIso(ymd, time) });
        if (r.error) throw r.error;
        const result = (r.data ?? {}) as { created?: number | undefined; skipped?: number | undefined; created_task_ids?: string[] | undefined; skipped_related_ids?: string[] | undefined };
        created += Number(result.created ?? 0);
        otherSkipped += Number(result.skipped ?? 0);
        invalidateTaskQueries(queryClient, currentWorkspace.id);
      }
      finish(false);
    } catch (e) { finish(true, isPermissionError(e)); }
    finally { setRunning(false); }
  };
  return <Dialog open={open} onOpenChange={close}>
    <DialogContent className="flex max-h-[90dvh] w-full max-w-full flex-col max-sm:bottom-0 max-sm:left-0 max-sm:top-auto max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none sm:max-w-md">
      <DialogHeader><DialogTitle className="flex items-center gap-2"><Workflow className="h-5 w-5" />Inscrever em sequência</DialogTitle></DialogHeader>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-2">
        {summary ? <div className="space-y-2 text-sm" role="status"><p>{summaryText(summary)}</p>{summary.otherSkipped > 0 && <p className="text-muted-foreground">{summary.otherSkipped} não puderam ser incluídas. Confirme o estado e as permissões dessas leads.</p>}{summary.failed && <p className="text-destructive">{summary.permission ? "Não tem permissão para esta ação." : "Não foi possível inscrever as restantes leads. Tente novamente."}</p>}</div>
        : loading ? <div className="space-y-3"><Skeleton className="h-11" /><Skeleton className="h-11" /><Skeleton className="h-14" /></div>
        : error ? <><p className="text-sm text-destructive">Não foi possível carregar as sequências.</p><Button variant="outline" className="min-h-11" onClick={() => { sequences.refetch(); windowQuery.refetch(); }}>Tentar novamente</Button></>
        : !active.length ? <p className="text-sm text-muted-foreground">Não há sequências ativas. Ative uma sequência em Sequências de tarefas.{canManage && <> <Link to="/dashboard/tasks?vista=sequencias" className="text-primary underline" onClick={() => close(false)}>Abrir Sequências de tarefas</Link></>}</p>
        : <>
          <div className="space-y-1.5"><Label htmlFor="start-seq">Sequência</Label><Select value={sequenceId} onValueChange={setSequenceId} disabled={running}><SelectTrigger id="start-seq" className="min-h-11"><SelectValue placeholder="Escolher sequência" /></SelectTrigger><SelectContent>{active.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0 space-y-1.5"><Label htmlFor="start-seq-date">Data do primeiro passo</Label><div className="relative"><Input id="start-seq-date" inputMode="numeric" placeholder="dd/mm/aaaa" maxLength={10} value={dateText} onChange={e => { setDateText(e.target.value); setYmd(parseSequenceDateInput(e.target.value)); }} disabled={running} className="min-h-11 min-w-0 pr-11 text-sm" aria-invalid={!dateValid} /><Popover><PopoverTrigger asChild><Button variant="ghost" size="icon" disabled={running} aria-label="Escolher data do primeiro passo" className="absolute right-0 top-0 h-11 w-11"><CalendarIcon className="h-4 w-4" /></Button></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" locale={pt} weekStartsOn={1} selected={ymd ? new Date(`${ymd}T12:00:00`) : undefined} onSelect={date => { if (!date) return; const day = format(date, "yyyy-MM-dd"); setYmd(day); setDateText(formatYmdShort(day)); }} /></PopoverContent></Popover></div></div>
            <div className="min-w-0 space-y-1.5"><Label htmlFor="start-seq-time">Hora</Label><Input id="start-seq-time" inputMode="numeric" placeholder="10h00" maxLength={5} value={time.replace(":", "h")} onChange={e => setTime(e.target.value.replace(/[hH]/, ":"))} disabled={running} className="min-h-11 min-w-0" aria-invalid={!timeValid} /></div>
          </div>
          {!dateValid && <p className="text-xs text-destructive">Escolha uma data e hora futuras.</p>}
          {!timeValid && <p className="text-xs text-destructive">Esta hora está fora da janela de envio ({startTime.replace(":", "h")}–{endTime.replace(":", "h")}).</p>}
          {selected && <p className="text-sm break-words">Inscrever {count} leads em «{selected.name}». Primeiro passo: {ymd ? formatYmdShort(ymd) : "—"} às {time} (hora de Lisboa).</p>}
        </>}
      </div>
      <DialogFooter className="gap-2">{summary ? <Button className="min-h-11" onClick={() => close(false)}>Fechar</Button> : <><Button variant="outline" className="min-h-11" onClick={() => close(false)} disabled={running}>Cancelar</Button><Button className="min-h-11" onClick={start} disabled={running || !selected || !dateValid || !timeValid || !count || loading || error}>{running && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{running ? "A inscrever…" : "Inscrever"}</Button></>}</DialogFooter>
    </DialogContent>
  </Dialog>;
}
