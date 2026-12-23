import { useRef, useState } from "react";
import { Check, ClipboardCopy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { buildBriefing, type R360EntityType, type R360Score } from "@/lib/r360/model";

/**
 * Copia texto com a API da área de transferência e, se o browser a bloquear
 * (janela embutida, sem permissão, contexto não seguro), com seleção + execCommand.
 */
export async function copyText(text: string, fallbackEl?: HTMLTextAreaElement | null): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // segue para o método alternativo
  }
  try {
    const el = fallbackEl ?? Object.assign(document.createElement("textarea"), { value: text });
    const temporary = !fallbackEl;
    if (temporary) {
      el.setAttribute("readonly", "");
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
    }
    el.focus();
    el.select();
    const ok = document.execCommand("copy");
    if (temporary) document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

/** Briefing para a chamada ou visita: mostrado no ecrã e pronto a copiar. */
export function R360BriefingDialog({ type, name, score }: { type: R360EntityType; name: string; score: R360Score }) {
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const text = buildBriefing(type, name, score);

  return (
    <Dialog onOpenChange={() => setCopied(false)}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" aria-label="Ver e copiar o briefing para a chamada ou visita">
          <ClipboardCopy className="mr-1 h-4 w-4" /> Briefing
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Briefing — {name}</DialogTitle>
          <DialogDescription>Para levar para a chamada ou visita. Só factos já calculados na ficha.</DialogDescription>
        </DialogHeader>
        <Textarea ref={ref} readOnly value={text} rows={Math.min(16, text.split("\n").length + 1)}
          className="font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
        <div className="flex justify-end">
          <Button onClick={async () => {
            const ok = await copyText(text, ref.current);
            setCopied(ok);
            if (ok) toast.success("Briefing copiado");
            else toast.error("O browser não deixou copiar. Selecione o texto e use Ctrl+C (ou Cmd+C).");
          }}>
            {copied ? <Check className="mr-1 h-4 w-4" /> : <ClipboardCopy className="mr-1 h-4 w-4" />}
            {copied ? "Copiado" : "Copiar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
