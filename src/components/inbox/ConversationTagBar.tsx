import { useEffect, useRef, useState } from "react";
import { Tag as TagIcon } from "lucide-react";
import { toast } from "sonner";
import { InlineHeaderTags } from "@/components/entity/InlineHeaderTags";
import { useUpdateConversationTags } from "@/hooks/useAutoTags";
import { conversationTags, mergeTags } from "@/lib/inbox/conversationTags";

interface ConversationTagBarProps {
  conversationId: string;
  /** Etiquetas guardadas no servidor (`conversations.user_tags`). */
  serverTags: unknown;
}

/**
 * Barra de etiquetas da conversa. Mostra logo o que o utilizador escolheu e grava
 * as alterações uma de cada vez, pela ordem em que foram feitas, para duas edições
 * rápidas nunca se anularem uma à outra.
 */
export function ConversationTagBar({ conversationId, serverTags }: ConversationTagBarProps) {
  const updateTags = useUpdateConversationTags();
  const saved = conversationTags({ user_tags: serverTags });
  const savedKey = saved.join("\u0001");
  const [tags, setTags] = useState<string[]>(saved);
  const pendingSaves = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  // Acompanha o servidor (outro utilizador, etiquetas em massa) quando não há gravações em curso.
  useEffect(() => {
    if (pendingSaves.current === 0) setTags(savedKey ? savedKey.split("\u0001") : []);
  }, [savedKey]);

  const handleChange = (next: string[]) => {
    const clean = mergeTags([], next);
    setTags(clean);
    pendingSaves.current += 1;
    queue.current = queue.current
      .then(() => updateTags.mutateAsync({ conversationId, tags: clean, isUserOverride: true }))
      .catch(() => {
        toast.error("Não foi possível guardar as etiquetas");
      })
      .finally(() => {
        pendingSaves.current -= 1;
      });
  };

  return (
    <div className="flex items-center gap-2 border-b border-border bg-card px-3 py-1.5">
      <TagIcon className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
      <InlineHeaderTags tags={tags} onTagsChange={handleChange} />
    </div>
  );
}
