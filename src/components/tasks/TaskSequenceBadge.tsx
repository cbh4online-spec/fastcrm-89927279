import { Workflow } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/router-compat";
import { cn } from "@/lib/utils";
import { useTaskSequencesData } from "@/hooks/useTaskSequences";
import { sequenceLeadPath, taskSequenceBadge, type SequenceTaskLike } from "@/lib/tasks/taskSequence";

interface Props {
  task: SequenceTaskLike;
  className?: string | undefined;
}

/** «Nome da sequência · Passo 2 de 4». Nada enquanto as sequências carregam ou sem sequência. */
export function TaskSequenceBadge({ task, className }: Props) {
  const { data } = useTaskSequencesData();
  const info = taskSequenceBadge(task, data);
  if (!info) return null;
  const path = sequenceLeadPath(task);
  if (path) return <Button variant="ghost" asChild className={cn("h-auto min-h-11 max-w-full justify-start whitespace-normal px-0 py-1 text-left text-xs font-normal", className)}><Link to={path} onClick={e => e.stopPropagation()}><Workflow className="mr-1 h-3 w-3 shrink-0" aria-hidden /><span className="break-words">{info.text}</span></Link></Button>;
  return (
    <Badge
      variant="outline"
      title={info.text}
      className={cn(
        "max-w-full gap-1 text-xs font-normal",
        info.stopped ? "text-muted-foreground bg-muted/50" : "text-foreground/80",
        className,
      )}
    >
      <Workflow className="h-3 w-3 shrink-0" aria-hidden />
      <span className="truncate">{info.text}</span>
    </Badge>
  );
}
