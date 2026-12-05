import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Archive, Loader2, Pencil, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { useTaskSequences, type TaskSequence } from "@/hooks/useTaskSequences";
import { sequenceDuration, type SequenceDraft, type SequenceChannel } from "@/lib/tasks/taskSequenceEditor";
import type { TaskPriority } from "@/types/taskTemplate";
import { TaskSequenceEditor, newSequenceStep, type SequenceLeaveGuard } from "./TaskSequenceEditor";
import { SequenceChannelIcon } from "./SequenceChannelIcon";

type SequenceState = "ativas" | "inativas" | "arquivadas";
export function TaskSequencesPanel({ registerLeaveGuard }: { registerLeaveGuard: (guard: SequenceLeaveGuard | null) => void }) {
  const [params, setParams] = useSearchParams();
  const routeId = params.get("sequencia");
  const [editorId, setEditorId] = useState(routeId);
  const [archiveTarget, setArchiveTarget] = useState<TaskSequence | null>(null);
  const editorGuard = useRef<SequenceLeaveGuard | null>(null);
  const { data, isLoading, isError, refetch, changeState, save, workspaceId } = useTaskSequences();
  const [editorDraft, setEditorDraft] = useState<SequenceDraft | null>(null);
  const previousWorkspace = useRef(workspaceId);
  const stateParam = params.get("estado");
  const state: SequenceState = stateParam === "inativas" || stateParam === "arquivadas" ? stateParam : "ativas";
  const sequences = data?.sequences ?? [];
  const stateOf = (sequence: TaskSequence): SequenceState => sequence.archived_at ? "arquivadas" : sequence.is_active ? "ativas" : "inativas";
  const counts = { ativas: 0, inativas: 0, arquivadas: 0 };
  sequences.forEach((s) => { counts[stateOf(s)] += 1; });
  const updateEditorUrl = (id: string | null, replace = false) => {
    const next = new URLSearchParams(params);
    if (id) next.set("sequencia", id); else next.delete("sequencia");
    setParams(next, { replace });
  };
  const registerGuard = (guard: SequenceLeaveGuard | null) => { editorGuard.current = guard; registerLeaveGuard(guard); };
  useEffect(() => {
    if (routeId === editorId) return;
    const leave = () => { setEditorId(routeId); setEditorDraft(null); };
    if (editorGuard.current) editorGuard.current(leave, () => updateEditorUrl(editorId, true)); else leave();
  }, [routeId, editorId]);
  useEffect(() => {
    if (previousWorkspace.current !== workspaceId) {
      previousWorkspace.current = workspaceId;
      setEditorId(null); setEditorDraft(null); setArchiveTarget(null); updateEditorUrl(null, true);
    }
  }, [workspaceId]);
  useEffect(() => {
    if (!editorId || editorDraft || isLoading || !data) return;
    if (editorId === "nova") { setEditorDraft({ name: "", description: "", steps: [newSequenceStep(true)] }); return; }
    const sequence = data.sequences.find((s) => s.id === editorId);
    if (sequence) setEditorDraft({ id: sequence.id, name: sequence.name, description: sequence.description ?? "", steps: data.steps.filter((s) => s.sequence_id === sequence.id).sort((a, b) => a.position - b.position).map((s) => ({ ...s, key: s.id, channel: s.channel as SequenceChannel, description_template: s.description_template ?? "", due_time: s.due_time.slice(0, 5), priority: s.priority as TaskPriority })) });
  }, [editorId, editorDraft, data, isLoading]);
  useEffect(() => () => registerLeaveGuard(null), [registerLeaveGuard]);
  const closeEditor = () => { registerGuard(null); setEditorDraft(null); setEditorId(null); updateEditorUrl(null); };
  const visible = sequences.filter((s) => stateOf(s) === state);

  return <section className="space-y-5 min-w-0">
    <div><h2 className="text-lg font-semibold">Sequências de tarefas</h2><p className="text-sm text-muted-foreground mt-1">Ao concluir uma tarefa de uma sequência, o FastCRM cria sozinho a tarefa do passo seguinte.</p></div>
    <Tabs value={state} onValueChange={(value) => { const next = new URLSearchParams(params); next.set("estado", value); setParams(next); }}><TabsList className="w-full sm:w-auto h-auto grid grid-cols-3"><TabsTrigger value="ativas" className="min-h-11 gap-2 px-2 sm:px-4">Ativas <span className="tabular-nums">{counts.ativas}</span></TabsTrigger><TabsTrigger value="inativas" className="min-h-11 gap-2 px-2 sm:px-4">Inativas <span className="tabular-nums">{counts.inativas}</span></TabsTrigger><TabsTrigger value="arquivadas" className="min-h-11 gap-2 px-2 sm:px-4">Arquivadas <span className="tabular-nums">{counts.arquivadas}</span></TabsTrigger></TabsList></Tabs>
    {isLoading ? <div className="space-y-3" aria-label="A carregar sequências">{[1, 2, 3].map((i) => <div key={i} className="h-28 rounded-lg bg-muted animate-pulse" />)}</div> : isError ? <div className="py-8 space-y-3"><p role="alert">Não foi possível carregar as sequências.</p><Button variant="outline" onClick={() => refetch()}>Tentar novamente</Button></div> : visible.length === 0 ? <div className="py-10 text-center space-y-4"><p className="text-sm text-muted-foreground">{state === "ativas" ? sequences.length === 0 ? "Ainda não tem sequências de tarefas. Crie a primeira para o FastCRM marcar sozinho o passo seguinte sempre que concluir uma tarefa." : "Não há sequências ativas." : state === "inativas" ? "Não há sequências inativas." : "Não há sequências arquivadas."}</p>{sequences.length === 0 && state === "ativas" && <Button className="min-h-11 gap-2" onClick={() => updateEditorUrl("nova")}><Plus className="h-4 w-4" />Criar sequência</Button>}</div> : <div className="space-y-3">{visible.map((sequence) => {
      const steps = (data?.steps ?? []).filter((s) => s.sequence_id === sequence.id).sort((a, b) => a.position - b.position);
      const duration = sequenceDuration(steps);
      return <Card key={sequence.id} className="rounded-lg p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-4">
        <div className="flex-1 min-w-0 space-y-2"><h3 className="font-semibold break-words">{sequence.name}</h3>{sequence.description && <p className="text-sm text-muted-foreground truncate" title={sequence.description}>{sequence.description}</p>}<div className="flex flex-wrap items-center gap-3"><Badge variant="secondary">{steps.length} {steps.length === 1 ? "passo" : "passos"}</Badge><span className="text-xs text-muted-foreground">Duração: {duration} dias</span><div className="flex flex-wrap gap-2">{steps.map((s) => <SequenceChannelIcon key={s.id} channel={s.channel} />)}</div></div></div>
        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          {!sequence.archived_at && <label className="flex items-center gap-2 min-h-11 pr-2 text-sm" title="Uma sequência inativa não pode ser iniciada em novas leads."><Switch aria-label={`Ativa — ${sequence.name}`} checked={sequence.is_active} disabled={changeState.isPending || save.isPending} onCheckedChange={(is_active) => changeState.mutate({ id: sequence.id, updates: { is_active } })} />Ativa</label>}
          <Button variant="outline" size="sm" className="min-h-11 gap-2" disabled={changeState.isPending || save.isPending} onClick={() => updateEditorUrl(sequence.id)}><Pencil className="h-4 w-4" />Editar</Button>
          {sequence.archived_at ? <Button variant="ghost" size="sm" className="min-h-11 gap-2" disabled={changeState.isPending || save.isPending} onClick={() => changeState.mutate({ id: sequence.id, updates: { archived_at: null, is_active: false } })}><RotateCcw className="h-4 w-4" />Repor</Button> : <Button variant="ghost" size="sm" className="min-h-11 gap-2" disabled={changeState.isPending || save.isPending} onClick={() => setArchiveTarget(sequence)}><Archive className="h-4 w-4" />Arquivar</Button>}
        </div>
        {!sequence.archived_at && !sequence.is_active && <p className="text-xs text-muted-foreground lg:max-w-48">Uma sequência inativa não pode ser iniciada em novas leads.</p>}
      </Card>;
    })}</div>}
    {editorId && editorDraft && <TaskSequenceEditor key={`${workspaceId}-${editorId}`} initialDraft={editorDraft} saving={save.isPending} onSave={(draft) => save.mutateAsync(draft)} onClose={closeEditor} registerGuard={registerGuard} />}
    {editorId && !editorDraft && !isLoading && !isError && editorId !== "nova" && <div role="alert" className="space-y-3"><p>Não foi possível encontrar a sequência.</p><Button variant="outline" onClick={closeEditor}>Voltar às sequências</Button></div>}
    <AlertDialog open={Boolean(archiveTarget)} onOpenChange={(open) => { if (!open) setArchiveTarget(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Arquivar a sequência «{archiveTarget?.name}»?</AlertDialogTitle><AlertDialogDescription>A sequência deixa de poder ser iniciada. Nada é apagado e pode repô-la mais tarde.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction disabled={changeState.isPending} onClick={() => { if (archiveTarget) changeState.mutate({ id: archiveTarget.id, updates: { archived_at: new Date().toISOString(), is_active: false } }); setArchiveTarget(null); }}>{changeState.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Arquivar</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </section>;
}