import { cn } from "@/lib/utils";

/** Mensagem citada: barra à esquerda, autor e excerto (lê-se sem depender da cor). */
export function QuotedMessage({ author, preview, className }: { author: string; preview: string; className?: string | undefined }) {
  return (
    <div className={cn("border-l-2 border-primary/60 pl-2 text-xs min-w-0", className)}>
      <p className="font-medium text-foreground truncate">{author}</p>
      <p className="text-muted-foreground line-clamp-2 break-words">{preview}</p>
    </div>
  );
}
