import { AlertCircle, CheckCircle2, FileText, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { PendingAttachment } from "@/lib/whatsapp/attachmentSend";

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

function Thumb({ item }: { item: PendingAttachment }) {
  if (item.kind === "image" && item.previewUrl) {
    return <img src={item.previewUrl} alt="" className="h-10 w-10 rounded-xs object-cover shrink-0" />;
  }
  if (item.kind === "video" && item.previewUrl) {
    return <video src={item.previewUrl} muted preload="metadata" className="h-10 w-10 rounded-xs object-cover shrink-0 bg-muted" />;
  }
  return (
    <div className="h-10 w-10 rounded-xs bg-muted flex items-center justify-center shrink-0">
      <FileText className="h-5 w-5 text-muted-foreground" />
    </div>
  );
}

function StatusLine({ item }: { item: PendingAttachment }) {
  switch (item.status) {
    case "uploading":
      return (
        <div className="flex items-center gap-1.5">
          <Progress value={item.progress} className="h-1.5 w-20" aria-label={`A carregar ${item.file.name}`} />
          <span className="text-[10px] text-muted-foreground">{item.progress}%</span>
        </div>
      );
    case "sending":
      return (
        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
          <Loader2 className="h-3 w-3 animate-spin" /> A enviar…
        </span>
      );
    case "sent":
      return (
        <span className="text-[10px] text-green-600 flex items-center gap-1">
          <CheckCircle2 className="h-3 w-3" /> Enviado
        </span>
      );
    case "failed":
      return (
        <span className="text-[10px] text-destructive flex items-start gap-1" role="alert">
          <AlertCircle className="h-3 w-3 mt-px shrink-0" /> {item.error || "Falhou"}
        </span>
      );
    default:
      return <span className="text-[10px] text-muted-foreground">{formatSize(item.file.size)}</span>;
  }
}

/** Anexos escolhidos para a próxima mensagem de WhatsApp, com pré-visualização, estado e remoção. */
export function WhatsAppAttachmentTray({
  items,
  onRemove,
}: {
  items: PendingAttachment[];
  onRemove: (id: string) => void;
}) {
  if (!items.length) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Anexos a enviar">
      {items.map((item) => {
        const busy = item.status === "uploading" || item.status === "sending";
        return (
          <li
            key={item.id}
            className={cn(
              "flex items-center gap-2 rounded-lg border bg-background p-1.5 pr-1 max-w-[260px]",
              item.status === "failed" && "border-destructive/50",
            )}
          >
            <Thumb item={item} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium truncate" title={item.file.name}>{item.file.name}</p>
              <StatusLine item={item} />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-6 w-6 shrink-0"
              onClick={() => onRemove(item.id)}
              disabled={busy}
              aria-label={`Remover ${item.file.name}`}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
