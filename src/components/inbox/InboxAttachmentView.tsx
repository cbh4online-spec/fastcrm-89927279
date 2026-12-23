import { useQuery } from "@tanstack/react-query";
import { Download, ExternalLink, FileText, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { safeZapiUrl } from "../../../supabase/functions/_shared/zapiMessageContent";

export type InboxAttachmentData = {
  type: string;
  url?: string | null | undefined;
  name?: string | undefined;
  mime?: string | undefined;
  mimeType?: string | undefined;
  size?: number | undefined;
  storage_path?: string | undefined;
  ptt?: boolean | undefined;
};

const INBOX_MEDIA_BUCKET = "inbox-media";

/** Endereço para abrir o anexo: cópia guardada no FastCRM (endereço assinado, 1 h) ou o endereço original. */
function useAttachmentUrl(attachment: InboxAttachmentData) {
  const path = attachment.storage_path;
  const signed = useQuery({
    queryKey: ["inbox-media-url", path],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    gcTime: 55 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(INBOX_MEDIA_BUCKET).createSignedUrl(path!, 60 * 60);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  if (path) return { url: signed.data ?? null, loading: signed.isLoading, failed: signed.isError && !attachment.url, fallback: attachment.url ?? null };
  return { url: attachment.url ?? null, loading: false, failed: !attachment.url, fallback: null };
}

const kindOf = (attachment: InboxAttachmentData) => {
  const mime = (attachment.mime ?? attachment.mimeType ?? "").toLowerCase();
  if (attachment.type === "image" || attachment.type === "sticker" || mime.startsWith("image/")) return "image";
  if (attachment.type === "audio" || mime.startsWith("audio/")) return "audio";
  if (attachment.type === "video" || mime.startsWith("video/")) return "video";
  if (attachment.type === "link") return "link";
  return "file";
};

/** Um anexo de uma mensagem: imagem, leitor de áudio/vídeo, ligação ou ficheiro para descarregar. */
export function InboxAttachmentView({ attachment }: { attachment: InboxAttachmentData }) {
  const { url: resolved, loading, failed, fallback } = useAttachmentUrl(attachment);
  const url = safeZapiUrl(resolved ?? fallback);
  const kind = kindOf(attachment);

  if (loading) return <div className="h-24 w-40 rounded-lg bg-muted animate-pulse" aria-label="A carregar anexo" />;
  if (failed || !url) {
    return (
      <div className="text-xs text-muted-foreground flex items-center gap-1.5">
        <Paperclip className="w-3.5 h-3.5" />
        {attachment.name || "Anexo"} indisponível
      </div>
    );
  }

  if (kind === "image") {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="block">
        <img src={url} alt={attachment.name || "Imagem recebida"} loading="lazy"
          className="max-h-64 max-w-full w-auto rounded-lg border border-border/50 object-contain" />
      </a>
    );
  }
  if (kind === "audio") {
    return (
      <div className="flex items-center gap-2 w-full">
        <audio controls preload="metadata" src={url} className="w-full max-w-[260px] h-9">
          <track kind="captions" />
        </audio>
        {attachment.ptt && <span className="text-[10px] uppercase tracking-wide text-muted-foreground">PTT</span>}
      </div>
    );
  }
  if (kind === "video") {
    return (
      <video controls preload="metadata" src={url} className="max-h-72 max-w-full w-auto rounded-lg border border-border/50">
        <track kind="captions" />
      </video>
    );
  }
  if (kind === "link") {
    return (
      <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" asChild>
        <a href={url} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="w-3.5 h-3.5" />
          <span className="truncate max-w-[160px]">{attachment.name || "Abrir ligação"}</span>
        </a>
      </Button>
    );
  }
  return (
    <Button variant="outline" size="sm" className="h-8 text-xs gap-1.5" asChild>
      <a href={url} target="_blank" rel="noopener noreferrer">
        {(attachment.mime ?? attachment.type)?.includes("pdf") ? <FileText className="w-3.5 h-3.5" /> : <Paperclip className="w-3.5 h-3.5" />}
        <span className="truncate max-w-[120px]">{attachment.name || "Ficheiro"}</span>
        <Download className="w-3 h-3" />
      </a>
    </Button>
  );
}

/** Texto que o servidor põe quando a mensagem só tem anexos («[Imagem]», «[Áudio]», …): não se repete na bolha. */
export const isAttachmentPlaceholder = (text: string | null | undefined) =>
  /^\[(Imagem|Áudio|Vídeo|Ficheiro|Partilha|Anexo|anexo|Menção numa história)\]$/.test((text ?? "").trim());
