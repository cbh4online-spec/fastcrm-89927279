import { useId, useRef, useState } from "react";
import { Link2, Film, Loader2, X, Download, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  describeShareUrl,
  formatBytes,
  PROSPECTING_VIDEO_MIME,
  validateShareUrl,
  validateVideoFile,
  isVideoLinkExpired,
  type OutreachMedia,
} from "@/lib/prospecting/outreachMedia";

interface Props {
  media: OutreachMedia | null;
  busy?: boolean | undefined;
  disabled?: boolean | undefined;
  title?: string | undefined;
  onSetUrl: (url: string) => Promise<unknown>;
  onUpload: (file: File) => Promise<unknown>;
  onRemove: () => Promise<unknown>;
  /** Estado da leitura do conteúdo guardado. */
  loadState?: "loading" | "error" | "ready" | undefined;
}

/** Associa um link https ou um MP4 (≤16 MB) a uma etapa. Só pré-visualização textual. */
export function OutreachMediaPicker({ media, busy, disabled, title = "Vídeo ou link a partilhar", onSetUrl, onUpload, onRemove, loadState = "ready" }: Props) {
  const id = useId();
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const showForm = !media || editing;

  const run = async (fn: () => Promise<unknown>) => {
    setError(null);
    try {
      await fn();
      setUrl("");
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível guardar");
    }
  };

  const submitUrl = () => {
    const valid = validateShareUrl(url);
    if (!valid.ok) return setError(valid.error ?? "Inválido");
    void run(() => onSetUrl(valid.url!));
  };

  const pickFile = (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    const valid = validateVideoFile(file);
    if (!valid.ok) return setError(valid.error ?? "Inválido");
    void run(() => onUpload(file));
  };

  return (
    <div className="space-y-2 rounded-md border border-border p-3">
      <p className="text-xs font-medium">{title}</p>
      {loadState === "loading" && <p role="status" className="text-xs text-muted-foreground">A carregar o conteúdo guardado… a ligação é confirmada antes de copiar/abrir.</p>}
      {loadState === "error" && <p role="alert" className="text-xs text-destructive">Não foi possível ler o conteúdo guardado. Copiar/abrir confirma-o de novo e pára se continuar a falhar.</p>}

      {media && !editing && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {media.kind === "video" ? <Film className="h-3.5 w-3.5" aria-hidden /> : <Link2 className="h-3.5 w-3.5" aria-hidden />}
          <span className="font-medium">
            {media.kind === "video" ? `${media.label ?? "Vídeo MP4"} ${formatBytes(media.size_bytes)}` : describeShareUrl(media.url)}
          </span>
          {media.kind === "video" && media.url_expires_at && (
            <span className={isVideoLinkExpired(media) ? "text-destructive" : "text-muted-foreground"}>
              {isVideoLinkExpired(media)
                ? "Ligação expirada — é renovada ao preparar a abordagem"
                : `Ligação válida até ${new Date(media.url_expires_at).toLocaleDateString("pt-PT")}`}
            </span>
          )}
          {!(media.kind === "video" && isVideoLinkExpired(media)) && <a href={media.url} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline inline-flex items-center gap-1">
            {media.kind === "video" ? <><Download className="h-3 w-3" aria-hidden /> Abrir/descarregar</> : "Abrir ligação"}
          </a>}
          <Button type="button" size="sm" variant="outline" className="h-7" disabled={disabled || busy} onClick={() => setEditing(true)}>
            Substituir
          </Button>
          <Button type="button" size="sm" variant="ghost" className="h-7" disabled={disabled || busy} onClick={() => run(onRemove)} aria-label="Remover conteúdo">
            <X className="h-3.5 w-3.5" /> Remover
          </Button>
        </div>
      )}

      {showForm && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <Label htmlFor={`${id}-url`} className="sr-only">Ligação https</Label>
            <Input
              id={`${id}-url`}
              value={url}
              onChange={(e) => { setUrl(e.target.value); setError(null); }}
              placeholder="https://www.instagram.com/reel/…"
              inputMode="url"
              maxLength={2048}
              disabled={disabled || busy}
              className="h-8 text-xs"
            />
            <Button type="button" size="sm" variant="outline" className="h-8" disabled={disabled || busy || !url.trim()} onClick={submitUrl}>
              Associar
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              id={`${id}-file`}
              type="file"
              accept={PROSPECTING_VIDEO_MIME}
              className="sr-only"
              onChange={(e) => pickFile(e.target.files?.[0])}
              disabled={disabled || busy}
            />
            <Button type="button" size="sm" variant="outline" className="h-8" disabled={disabled || busy} onClick={() => fileRef.current?.click()}>
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Film className="h-3.5 w-3.5" />} Carregar MP4 (até 16 MB)
            </Button>
            {editing && (
              <Button type="button" size="sm" variant="ghost" className="h-8" onClick={() => { setEditing(false); setError(null); }}>
                Cancelar
              </Button>
            )}
          </div>
        </div>
      )}

      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      <p className="flex items-start gap-1 text-[11px] text-muted-foreground">
        <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
        A ligação é acrescentada uma vez à mensagem. Qualquer pessoa com a ligação pode ver o vídeo carregado; cada ligação expira 90 dias depois de criada e é renovada ao preparar nova abordagem.
        Remover ou substituir só tira o conteúdo desta etapa: ligações já copiadas ou enviadas continuam válidas até expirarem e o ficheiro é mantido.
        O FastCRM não anexa nem envia o vídeo pelo Instagram ou WhatsApp: abra/descarregue o MP4 e anexe-o manualmente, se quiser.
      </p>
    </div>
  );
}
