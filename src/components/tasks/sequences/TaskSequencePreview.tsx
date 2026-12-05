import { Input } from "@/components/ui/input";
import { sequenceDuration, sequencePreview, type SequenceStepDraft } from "@/lib/tasks/taskSequenceEditor";
import { formatYmdShort, formatYmdWeekday, isValidYmd } from "@/lib/tasks/taskDue";
import { SequenceChannelIcon } from "./SequenceChannelIcon";

export function TaskSequencePreview({ steps, startYmd, onStartChange }: { steps: SequenceStepDraft[]; startYmd: string; onStartChange: (value: string) => void }) {
  const rows = isValidYmd(startYmd) ? sequencePreview(steps, startYmd) : [];
  return <section className="space-y-4 border-t border-border pt-6" aria-label="Pré-visualização">
    <h3 className="font-semibold">Pré-visualização</h3>
    <div className="space-y-2 max-w-xs"><label className="text-sm font-medium" htmlFor="sequence-preview-start">Se começar a</label><Input id="sequence-preview-start" type="date" className="min-h-11 w-full" value={startYmd} onChange={(event) => onStartChange(event.target.value)} /></div>
    <p className="text-sm text-muted-foreground">Ana Martins</p>
    <ol className="divide-y divide-border">
      {rows.map((row, index) => <li key={row.key} className="py-3 flex items-start gap-3"><span className="text-xs font-medium text-muted-foreground w-5 pt-0.5 shrink-0">{index + 1}</span><div className="pt-0.5"><SequenceChannelIcon channel={row.channel} /></div><div className="min-w-0 flex-1 space-y-1"><p className="text-sm break-words">{row.title || "—"}</p><p className="text-xs text-muted-foreground">{formatYmdWeekday(row.ymd)} · {formatYmdShort(row.ymd)} · {row.time}</p></div></li>)}
    </ol>
    <p className="text-sm font-semibold">Duração total: {sequenceDuration(steps)} dias</p>
    <p className="text-xs text-muted-foreground">Datas indicativas: cada passo conta a partir do dia em que o anterior é concluído. Fins de semana e feriados não são saltados.</p>
  </section>;
}