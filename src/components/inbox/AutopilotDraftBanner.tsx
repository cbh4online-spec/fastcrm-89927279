import { useState } from "react";
import { Bot, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { usePendingReplyDraft, useReviewReplyDraft } from "@/hooks/useReplyDraft";
import { DRAFT_SOURCE_LABEL, type DraftTarget } from "@/lib/autopilot/replyDrafts";

interface Props {
  target: DraftTarget | null;
  /** Põe o texto no compositor. A pessoa revê, edita e envia ela própria. */
  onUse: (text: string) => void;
}

/**
 * Rascunho pendente do Auto-Pilot por cima do compositor. Nada aqui envia mensagens: «Rever no
 * compositor» só copia o texto para o compositor.
 */
export function AutopilotDraftBanner({ target, onUse }: Props) {
  const { data: draft } = usePendingReplyDraft(target);
  const review = useReviewReplyDraft(target);
  const [choice, setChoice] = useState(0);
  if (!draft) return null;
  const options = [draft.body, ...draft.alternatives];
  const text = options[Math.min(choice, options.length - 1)];

  const mark = (status: "used" | "discarded") =>
    review.mutate({ id: draft.id, status }, {
      onError: () => toast.error("Não foi possível atualizar o rascunho"),
    });

  return (
    <div className="border-t bg-muted/40 px-4 py-3" role="region" aria-label="Rascunho do Auto-Pilot">
      <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
        <Bot className="h-3.5 w-3.5" aria-hidden />
        <span>{DRAFT_SOURCE_LABEL[draft.source]} · ainda não enviada</span>
        <Button
          variant="ghost" size="icon" className="ml-auto h-6 w-6"
          aria-label="Descartar rascunho" disabled={review.isPending}
          onClick={() => mark("discarded")}
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
      <p className="whitespace-pre-wrap rounded-xs bg-background p-2 text-sm">{text}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {options.length > 1 && options.map((_, i) => (
          <Button key={i} size="sm" variant={i === choice ? "secondary" : "ghost"} onClick={() => setChoice(i)}>
            Opção {i + 1}
          </Button>
        ))}
        <Button
          size="sm" className="ml-auto" disabled={review.isPending}
          onClick={() => { onUse(text!); mark("used"); }}
        >
          Rever no compositor
        </Button>
      </div>
    </div>
  );
}
