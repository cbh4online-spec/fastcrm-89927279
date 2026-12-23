import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "@/lib/router-compat";
import { Archive, Pencil, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { useTaskSequences, type TaskSequence } from "@/hooks/useTaskSequences";
import { useSequenceEnrollmentCounts } from "@/hooks/useTaskSequenceEditorResources";
import { sequenceDisplayState, type SequenceDraft, type SequenceChannel, type SequenceFilter } from "@/lib/tasks/taskSequenceEditor";
import type { TaskPriority } from "@/types/taskTemplate";
import { TaskSequenceEditor, type SequenceLeaveGuard } from "./TaskSequenceEditor";
import { SequenceChannelIcon } from "./SequenceChannelIcon";
import { SequenceActivationControl } from "./SequenceActivationControl";

export function TaskSequencesPanel({ registerLeaveGuard }: { registerLeaveGuard: (guard: SequenceLeaveGuard | null) => void }) {
  const [params, setParams] = useSearchParams();
  const routeId = params.get("sequencia");
  const [editorId, setEditorId] = useState(routeId);
  const [editorDraft, setEditorDraft] = useState<SequenceDraft | null>(null);
  const [liveDraft, setLiveDraft] = useState<SequenceDraft | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<TaskSequence | null>(null);
  const editorGuard = useRef<SequenceLeaveGuard | null>(null);
  const { data, isLoading, isError, refetch, changeState, save, workspaceId } = useTaskSequences();
  const enrollments = useSequenceEnrollmentCounts();
  const previousWorkspace = useRef(workspaceId);
  const stateParam = params.get("estado");
  const state: SequenceFilter = stateParam === "ativas" || stateParam === "inativas" || stateParam === "rascunhos" ? stateParam : "todas";
  const sequences = data?.sequences ?? [];
  const stepsOf = (sequence: TaskSequence) => liveDraft?.id === sequence.id ? liveDraft.steps : (data?.steps ?? []).filter((step) => step.sequence_id === sequence.id);
  const counts = { todas: sequences.length, ativas: 0, inativas: 0, rascunhos: 0 };
  sequences.forEach((sequence) => { counts[sequenceDisplayState(sequence, stepsOf(sequence))] += 1; });
  const updateEditorUrl = (id: string | null, replace = false) => {
    setParams((previous) => { const next = new URLSearchParams(previous); if (id) next.set("sequencia", id); else { next.delete("sequencia"); next.delete("passo"); } return next; }, { replace });
  };
  const registerGuard = useCallback((guard: SequenceLeaveGuard | null) => { editorGuard.current = guard; registerLeaveGuard(guard); }, [registerLeaveGuard]);
  const onDraftChange = useCallback((draft: SequenceDraft) => setLiveDraft(draft), []);
  useEffect(() => {
    if (stateParam && ["todas", "ativas", "inativas", "rascunhos"].includes(stateParam)) return;
    setParams((previous) => { const next = new URLSearchParams(previous); next.set("estado", "todas"); return next; }, { replace: true });
  }, [stateParam, setParams]);
  useEffect(() => {
    if (routeId === editorId) return;
    const leave = () => { setEditorId(routeId); setEditorDraft(null); setLiveDraft(null); };
    if (editorGuard.current) editorGuard.current(leave, () => updateEditorUrl(editorId, true)); else leave();
  }, [routeId, editorId]);
  useEffect(() => {
    if (previousWorkspace.current !== workspaceId) { previousWorkspace.current = workspaceId; setEditorId(null); setEditorDraft(null); setLiveDraft(null); setArchiveTarget(null); updateEditorUrl(null, true); }
  }, [workspaceId]);
  useEffect(() => {
    if (!editorId || editorDraft || isLoading || !data) return;
    if (editorId === "nova") { setEditorDraft({ name: "", description: "", steps: [] }); return; }
    const sequence = data.sequences.find((row) => row.id === editorId);
    if (sequence) setEditorDraft({ id: sequence.id, name: sequence.name, description: sequence.description ?? "", steps: data.steps.filter((step) => step.sequence_id === sequence.id).sort((a, b) => a.position - b.position).map((step) => ({ ...step, key: step.id, channel: step.channel as SequenceChannel, description_template: step.description_template ?? "", message_subject: step.message_subject ?? "", message_body: step.message_body ?? "", message_variants: step.message_variants ?? [], whatsapp_template_name: step.whatsapp_template_name ?? "", whatsapp_template_language: step.whatsapp_template_language ?? "pt_PT", due_time: step.due_time.slice(0, 5), priority: step.priority as TaskPriority })) });
  }, [editorId, editorDraft, data, isLoading]);
  useEffect(() => () => registerLeaveGuard(null), [registerLeaveGuard]);
  const closeEditor = () => { registerGuard(null); setEditorDraft(null); setLiveDraft(null); setEditorId(null); updateEditorUrl(null); };
  const visible = sequences.filter((sequence) => state === "todas" || sequenceDisplayState(sequence, stepsOf(sequence)) === state);
  const selectedSequence = sequences.find((sequence) => sequence.id === editorId) ?? null;
  const stateDisabled = changeState.isPending || save.isPending || enrollments.isPending || enrollments.isError;
  return <section className="space-y-5 min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">Sequências de tarefas</h2><Button className="min-h-11 gap-2" onClick={() => updateEditorUrl("nova")}><Plus className="h-4 w-4" />Nova sequência</Button></div>
    <Tabs value={state} onValueChange={(value) => setParams((previous) => { const next = new URLSearchParams(previous); next.set("estado", value); return next; })}><TabsList className="w-full sm:w-auto h-auto grid grid-cols-4">{([["todas", "Todas"], ["ativas", "Ativas"], ["inativas", "Inativas"], ["rascunhos", "Rascunhos"]] as const).map(([value, label]) => <TabsTrigger key={value} value={value} className="min-h-11 px-2 sm:px-4 gap-1 sm:gap-2 text-xs sm:text-sm">{label}<span className="tabular-nums">{counts[value]}</span></TabsTrigger>)}</TabsList></Tabs>
    {enrollments.isError && <div className="text-sm space-y-2"><p role="alert">Não foi possível carregar o número de leads inscritas.</p><Button variant="outline" onClick={() => enrollments.refetch()}>Tentar novamente</Button></div>}
    {isLoading ? <div className="space-y-3" aria-label="A carregar sequências">{[1, 2, 3].map((i) => <div key={i} className="h-28 rounded-lg bg-muted animate-pulse" />)}</div> : isError ? <div className="py-8 space-y-3"><p role="alert">Não foi possível carregar as sequências.</p><Button variant="outline" onClick={() => refetch()}>Tentar novamente</Button></div> : visible.length === 0 ? <div className="py-10 text-center space-y-4"><p className="text-sm text-muted-foreground">{sequences.length === 0 ? "Ainda não tem sequências. Crie a primeira para automatizar o seguimento das suas leads." : "Não há sequências neste estado."}</p>{sequences.length === 0 ? <Button className="min-h-11 gap-2" onClick={() => updateEditorUrl("nova")}><Plus className="h-4 w-4" />Nova sequência</Button> : <Button variant="link" onClick={() => setParams((previous) => { const next = new URLSearchParams(previous); next.set("estado", "todas"); return next; })}>Ver todas</Button>}</div> : <div className="space-y-3">{visible.map((sequence) => {
      const steps = stepsOf(sequence);
      const channels = [...new Set(steps.map((step) => step.channel))];
      return <Card key={sequence.id} className="rounded-lg p-4 flex flex-col lg:flex-row lg:items-center gap-4"><div className="flex-1 min-w-0 space-y-2"><h3 className="font-semibold break-words">{liveDraft?.id === sequence.id ? liveDraft.name : sequence.name}</h3><div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground"><span>{steps.length} {steps.length === 1 ? "passo" : "passos"}</span><span>{enrollments.isPending ? "…" : enrollments.isError ? "—" : enrollments.data?.[sequence.id] ?? 0} leads inscritas</span><div className="flex gap-2">{channels.map((channel) => <SequenceChannelIcon key={channel} channel={channel} />)}</div></div></div><div className="flex flex-wrap items-center gap-2"><SequenceActivationControl sequence={sequence} steps={steps} enrolled={enrollments.data?.[sequence.id] ?? 0} disabled={stateDisabled} onChange={(is_active) => changeState.mutate({ id: sequence.id, updates: { is_active } })} /><Button variant="outline" className="min-h-11 gap-2" onClick={() => updateEditorUrl(sequence.id)}><Pencil className="h-4 w-4" />Editar</Button>{sequence.archived_at ? <Button variant="ghost" className="min-h-11 gap-2" disabled={stateDisabled} onClick={() => changeState.mutate({ id: sequence.id, updates: { archived_at: null, is_active: false } })}><RotateCcw className="h-4 w-4" />Repor</Button> : <Button variant="ghost" size="icon" className="h-11 w-11" title="Arquivar sequência" aria-label={`Arquivar — ${sequence.name}`} disabled={stateDisabled} onClick={() => setArchiveTarget(sequence)}><Archive className="h-4 w-4" /></Button>}</div></Card>;
    })}</div>}
    {editorId && editorDraft && <TaskSequenceEditor key={workspaceId} initialDraft={editorDraft} sequence={selectedSequence} enrolled={enrollments.data?.[editorId] ?? 0} stateDisabled={stateDisabled} saving={save.isPending} onSave={async (draft) => { const result = await save.mutateAsync(draft); if (result.id && editorId === "nova") { setEditorId(result.id); setEditorDraft(result); updateEditorUrl(result.id, true); } return result; }} onStateChange={(is_active) => { if (editorId && editorId !== "nova") changeState.mutate({ id: editorId, updates: { is_active } }); }} onDraftChange={onDraftChange} onClose={closeEditor} registerGuard={registerGuard} />}
    {editorId && !editorDraft && isLoading && <div className="h-96 bg-muted animate-pulse rounded-md" aria-label="A carregar editor" />}
    {editorId && !editorDraft && !isLoading && !isError && editorId !== "nova" && <div role="alert" className="space-y-3"><p>Não foi possível encontrar a sequência.</p><Button variant="outline" onClick={closeEditor}>Voltar às sequências</Button></div>}
    <AlertDialog open={Boolean(archiveTarget)} onOpenChange={(open) => { if (!open) setArchiveTarget(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Arquivar a sequência «{archiveTarget?.name}»?</AlertDialogTitle><AlertDialogDescription>A sequência deixa de poder ser iniciada. Nada é apagado e pode repô-la mais tarde.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => { if (archiveTarget) changeState.mutate({ id: archiveTarget.id, updates: { archived_at: new Date().toISOString(), is_active: false } }); setArchiveTarget(null); }}>Arquivar</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </section>;
}
