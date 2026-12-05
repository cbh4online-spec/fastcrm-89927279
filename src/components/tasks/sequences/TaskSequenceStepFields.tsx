import { useRef } from "react";
import { ArrowDown, ArrowUp, GripVertical, UserRound, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SEQUENCE_TIME_OPTIONS, type SequenceStepDraft, type SequenceChannel } from "@/lib/tasks/taskSequenceEditor";
import { TASK_PRIORITY_COLORS, TASK_PRIORITY_LABELS, type TaskPriority } from "@/types/taskTemplate";
import { SEQUENCE_CHANNEL_LABELS } from "./SequenceChannelIcon";

interface Props {
  step: SequenceStepDraft; index: number; count: number; errors: Record<string, string>; disabled: boolean;
  onChange: (patch: Partial<SequenceStepDraft>) => void;
  onMove: (from: number, to: number) => void;
  onRemove: () => void;
}
export function TaskSequenceStepFields({ step, index, count, errors, disabled, onChange, onMove, onRemove }: Props) {
  const titleRef = useRef<HTMLInputElement>(null);
  const prefix = `step-${step.key}`;
  const error = (name: string) => errors[`steps.${index}.${name}`];
  const errorLine = (name: string) => error(name) ? <p id={`${prefix}-${name}-error`} className="text-xs text-destructive" role="alert">{error(name)}</p> : null;
  const insertName = () => {
    const input = titleRef.current;
    const start = input?.selectionStart ?? step.title_template.length;
    const end = input?.selectionEnd ?? start;
    onChange({ title_template: step.title_template.slice(0, start) + "{{nome}}" + step.title_template.slice(end) });
    requestAnimationFrame(() => { input?.focus(); input?.setSelectionRange(start + 8, start + 8); });
  };
  return (
    <Card className="rounded-lg p-4 space-y-4" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
      event.preventDefault();
      const from = Number(event.dataTransfer.getData("application/task-sequence-step"));
      if (!disabled && event.dataTransfer.types.includes("application/task-sequence-step") && Number.isInteger(from)) onMove(from, index);
    }}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-sm">Passo {index + 1}</h3>
        <div className="flex gap-1">
          <Button type="button" variant="ghost" size="icon" className="hidden md:inline-flex h-11 w-11 cursor-grab" title="Arrastar passo" aria-label={`Arrastar passo ${index + 1}`} disabled={disabled} draggable={!disabled} onDragStart={(event) => event.dataTransfer.setData("application/task-sequence-step", String(index))}><GripVertical className="h-4 w-4" /></Button>
          <Button type="button" variant="ghost" size="icon" className="h-11 w-11" title="Mover para cima" aria-label={`Mover passo ${index + 1} para cima`} disabled={disabled || index === 0} onClick={() => onMove(index, index - 1)}><ArrowUp className="h-4 w-4" /></Button>
          <Button type="button" variant="ghost" size="icon" className="h-11 w-11" title="Mover para baixo" aria-label={`Mover passo ${index + 1} para baixo`} disabled={disabled || index === count - 1} onClick={() => onMove(index, index + 1)}><ArrowDown className="h-4 w-4" /></Button>
          <Button type="button" variant="ghost" size="icon" className="h-11 w-11 text-destructive" title="Remover passo" aria-label={`Remover passo ${index + 1}`} disabled={disabled} onClick={onRemove}><X className="h-4 w-4" /></Button>
        </div>
      </div>
      <div className="space-y-2">
        <label htmlFor={`${prefix}-channel`} className="text-sm font-medium">Canal</label>
        <Select value={step.channel} disabled={disabled} onValueChange={(channel: SequenceChannel) => onChange({ channel })}><SelectTrigger id={`${prefix}-channel`} className="min-h-11"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(SEQUENCE_CHANNEL_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select>
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2"><label htmlFor={`${prefix}-title_template`} className="text-sm font-medium">Título da tarefa</label><Button type="button" variant="ghost" size="sm" className="min-h-11 gap-1" disabled={disabled} onClick={insertName}><UserRound className="h-4 w-4" />Inserir nome</Button></div>
        <Input id={`${prefix}-title_template`} ref={titleRef} maxLength={500} value={step.title_template} disabled={disabled} className="min-h-11" aria-invalid={Boolean(error("title_template"))} aria-describedby={error("title_template") ? `${prefix}-title_template-error` : `${prefix}-name-help`} onChange={(event) => onChange({ title_template: event.target.value })} />
        {errorLine("title_template")}
        <p id={`${prefix}-name-help`} className="text-xs text-muted-foreground">{"{{nome}} é substituído pelo nome da lead."}</p>
      </div>
      <div className="space-y-2"><label htmlFor={`${prefix}-description_template`} className="text-sm font-medium">Descrição</label><Textarea id={`${prefix}-description_template`} rows={2} maxLength={5000} value={step.description_template} disabled={disabled} onChange={(event) => onChange({ description_template: event.target.value })} />{errorLine("description_template")}</div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-2">
          {index === 0 ? <p className="text-sm text-muted-foreground pt-2">Data escolhida ao iniciar a sequência</p> : <><label htmlFor={`${prefix}-delay_days`} className="text-sm font-medium">Dias após o passo anterior</label><Input id={`${prefix}-delay_days`} type="number" min={0} max={2147483647} step={1} value={Number.isNaN(step.delay_days) ? "" : step.delay_days} disabled={disabled} className="min-h-11" aria-invalid={Boolean(error("delay_days"))} aria-describedby={`${prefix}-delay_days-error`} onChange={(event) => onChange({ delay_days: event.target.value === "" ? NaN : Number(event.target.value) })} />{errorLine("delay_days")}</>}
        </div>
        <div className="space-y-2"><label htmlFor={`${prefix}-due_time`} className="text-sm font-medium">Hora</label><Select value={step.due_time} disabled={disabled} onValueChange={(due_time) => onChange({ due_time })}><SelectTrigger id={`${prefix}-due_time`} className="min-h-11" aria-invalid={Boolean(error("due_time"))}><SelectValue /></SelectTrigger><SelectContent>{SEQUENCE_TIME_OPTIONS.map((time) => <SelectItem value={time} key={time}>{time}</SelectItem>)}</SelectContent></Select>{errorLine("due_time")}</div>
        <div className="space-y-2"><label htmlFor={`${prefix}-priority`} className="text-sm font-medium">Prioridade</label><Select value={step.priority} disabled={disabled} onValueChange={(priority: TaskPriority) => onChange({ priority })}><SelectTrigger id={`${prefix}-priority`} className={`min-h-11 ${TASK_PRIORITY_COLORS[step.priority]}`}><SelectValue /></SelectTrigger><SelectContent>{Object.entries(TASK_PRIORITY_LABELS).map(([value, label]) => <SelectItem value={value} key={value}>{label}</SelectItem>)}</SelectContent></Select></div>
      </div>
    </Card>
  );
}