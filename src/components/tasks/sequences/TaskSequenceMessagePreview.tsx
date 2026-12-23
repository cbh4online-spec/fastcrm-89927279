import { useId, useState } from "react";
import { Mail, MessageCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useSequencePreviewLeads, type SequencePreviewLead } from "@/hooks/useTaskSequenceEditorResources";
import { nextSequenceExampleSchedule, renderSequenceMessage, type SequenceStepDraft } from "@/lib/tasks/taskSequenceEditor";

function PreviewText({ text }: { text: string }) {
  return <>{text.split(/(\[(?:primeiro nome|nome) em falta\])/g).map((part, index) => part.match(/^\[.*em falta\]$/) ? <mark key={index} className="bg-warning text-warning-foreground rounded-sm px-1">{part}</mark> : <span key={index}>{part}</span>)}</>;
}
export function TaskSequenceMessagePreview({ step }: { step: SequenceStepDraft }) {
  const leadSelectId = useId();
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<SequencePreviewLead | null>(null);
  const leads = useSequencePreviewLeads(search);
  const lead = picked ?? leads.data?.[0];
  const name = lead ? lead.name : "Maria Silva";
  const schedule = nextSequenceExampleSchedule();
  const options = picked && !leads.data?.some((row) => row.id === picked.id) ? [picked, ...(leads.data ?? [])] : leads.data ?? [];
  const body = renderSequenceMessage(step.message_body ?? "", name, schedule);
  return <section className="space-y-5 min-w-0" aria-label="Pré-visualização da mensagem"><div className="flex items-center gap-2"><h3 className="font-semibold">Pré-visualização</h3>{step.channel === "email" ? <Mail className="h-4 w-4 text-muted-foreground" /> : <MessageCircle className="h-4 w-4 text-muted-foreground" />}</div><div className="space-y-2"><label htmlFor={leadSelectId} className="text-sm font-medium">Pré-visualizar com a lead</label><Input aria-label="Pesquisar lead" value={search} onChange={(event) => setSearch(event.target.value)} maxLength={100} className="min-h-11" placeholder="Pesquisar por nome" />{leads.isPending ? <div className="h-11 bg-muted animate-pulse rounded-md" /> : leads.isError ? <div role="alert" className="space-y-2 text-sm text-destructive"><p>Não foi possível carregar as leads.</p><Button variant="outline" onClick={() => leads.refetch()}>Tentar novamente</Button></div> : options.length > 0 ? <Select value={lead?.id} onValueChange={(id) => { const row = options.find((option) => option.id === id); if (row) setPicked(row); }}><SelectTrigger id={leadSelectId} className="min-h-11"><SelectValue /></SelectTrigger><SelectContent>{options.map((row) => <SelectItem key={row.id} value={row.id}>{row.name || "[nome em falta]"}</SelectItem>)}</SelectContent></Select> : <p className="text-sm text-muted-foreground">{search.trim() ? "Não há leads com este nome." : "Não há leads para pré-visualizar. A pré-visualização usa dados de exemplo."}</p>}</div>
    {leads.isPending ? <div className="space-y-2"><div className="h-6 w-2/3 bg-muted animate-pulse rounded-xs" /><div className="h-32 bg-muted animate-pulse rounded-xs" /></div> : <div className={step.channel === "whatsapp" ? "border border-border bg-accent/50 rounded-lg p-4 space-y-3" : "border-y border-border py-4 space-y-3"}>{step.channel === "email" && <div className="border-b border-border pb-3 font-medium whitespace-pre-wrap break-words"><PreviewText text={renderSequenceMessage(step.message_subject ?? "", name, schedule) || "—"} /></div>}<p className="text-sm leading-6 whitespace-pre-wrap break-words"><PreviewText text={body || "—"} /></p></div>}
    <div className="space-y-2"><Badge variant="outline">exemplo</Badge><p className="text-xs text-muted-foreground break-words">{schedule}</p></div>
  </section>;
}