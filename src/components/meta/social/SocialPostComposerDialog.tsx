import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle, ArrowDown, ArrowUp, CalendarClock, Facebook, Film, ImagePlus, Instagram, Loader2, Send, Trash2,
} from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import {
  discardSocialMedia, uploadSocialMedia, useSocialMediaUrls, useSocialPublishingActions,
  type SocialPost, type SocialPublishingPage,
} from "@/hooks/useSocialPublishing";
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";
import {
  CAPTION_MAX_LENGTH, INSTAGRAM_MAX_HASHTAGS, MEDIA_ALLOWED_MIMES, MEDIA_MAX_FILES, SOCIAL_TARGET_LABELS,
  blockingIssues, captionLength, countHashtags, formatLisbonDateTime, isoToLisbonHm, isoToLisbonYmd,
  lisbonDateTimeToIso, validatePostDraft, validateSchedule,
  type SocialMediaItem, type SocialPostMode, type SocialTarget,
} from "@/lib/social/postRules";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pages: SocialPublishingPage[];
  /** Rascunho, publicação agendada ou falhada a editar; sem ele, cria uma publicação nova. */
  post?: SocialPost | null | undefined;
  /** Dia de Lisboa ("YYYY-MM-DD") proposto para o agendamento (clique num dia do calendário). */
  defaultDate?: string | null | undefined;
};

/** Compositor de publicações: Página, destinos, legenda, ficheiros ou link, pré-visualização e as três ações. */
export function SocialPostComposerDialog({ open, onOpenChange, pages, post, defaultDate }: Props) {
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const workspaceId = currentWorkspace?.id ?? null;
  const actions = useSocialPublishingActions();

  const [pageId, setPageId] = useState("");
  const [targets, setTargets] = useState<SocialTarget[]>([]);
  const [caption, setCaption] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [media, setMedia] = useState<SocialMediaItem[]>([]);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [upload, setUpload] = useState<{ done: number; total: number; name: string } | null>(null);
  const [confirmNow, setConfirmNow] = useState(false);
  const [pendingMode, setPendingMode] = useState<SocialPostMode | null>(null);
  const [touched, setTouched] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  /** Ficheiros carregados nesta sessão do diálogo; os que não forem guardados são apagados ao fechar. */
  const sessionUploads = useRef<Set<string>>(new Set());
  const savedPaths = useRef<Set<string>>(new Set());

  // Ao abrir: carrega a publicação a editar ou prepara uma nova.
  useEffect(() => {
    if (!open) return;
    sessionUploads.current = new Set();
    savedPaths.current = new Set((post?.media ?? []).map((item) => item.path));
    setTouched(false);
    setUpload(null);
    setPendingMode(null);
    setConfirmNow(false);
    if (post) {
      setPageId(post.page_id);
      setTargets(post.targets);
      setCaption(post.caption ?? "");
      setLinkUrl(post.link_url ?? "");
      setMedia(post.media);
      setDate(isoToLisbonYmd(post.scheduled_at) ?? "");
      setTime(isoToLisbonHm(post.scheduled_at) ?? "");
      return;
    }
    const first = pages[0];
    setPageId(first?.page_id ?? "");
    setTargets(first ? (first.ig_user_id ? ["facebook", "instagram"] : ["facebook"]) : []);
    setCaption("");
    setLinkUrl("");
    setMedia([]);
    setDate(defaultDate ?? "");
    setTime(defaultDate ? "10:00" : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, post?.id]);

  const page = pages.find((item) => item.page_id === pageId) ?? null;
  const pageHasInstagram = !!page?.ig_user_id;
  const toFacebook = targets.includes("facebook");
  const toInstagram = targets.includes("instagram");
  const busy = !!pendingMode || !!upload;

  const issues = useMemo(
    () => validatePostDraft({ targets, caption, linkUrl, media, pageHasInstagram, workspaceId }),
    [targets, caption, linkUrl, media, pageHasInstagram, workspaceId],
  );
  const scheduledAt = date && time ? lisbonDateTimeToIso(date, time) : null;
  const scheduleError = date || time ? validateSchedule(scheduledAt) : null;
  const pageMissing = !page;
  const draftBlocked = pageMissing || blockingIssues(issues, "draft").length > 0;
  const publishBlocked = pageMissing || issues.length > 0;
  const scheduleBlocked = publishBlocked || !scheduledAt || !!validateSchedule(scheduledAt);

  const { data: urls = {} } = useSocialMediaUrls(open ? media.map((item) => item.path) : []);
  const hashtags = countHashtags(caption);
  const length = captionLength(caption);
  const linkAllowed = toFacebook && media.length === 0;

  const choosePage = (id: string) => {
    setPageId(id);
    setTouched(true);
    const next = pages.find((item) => item.page_id === id);
    if (!next?.ig_user_id) setTargets((prev) => prev.filter((target) => target !== "instagram"));
  };

  const toggleTarget = (target: SocialTarget, checked: boolean) => {
    setTouched(true);
    setTargets((prev) => (checked ? [...prev.filter((item) => item !== target), target] : prev.filter((item) => item !== target)));
  };

  const addFiles = async (files: FileList | null) => {
    if (!files?.length || !workspaceId || !user?.id) return;
    const room = MEDIA_MAX_FILES - media.length;
    const chosen = Array.from(files);
    if (chosen.length > room) {
      toast.error(`Só é possível juntar ${MEDIA_MAX_FILES} ficheiros por publicação. ${room > 0 ? `Foram carregados os primeiros ${room}.` : ""}`.trim());
    }
    const queue = chosen.slice(0, Math.max(room, 0));
    if (!queue.length) return;
    setTouched(true);
    for (let index = 0; index < queue.length; index += 1) {
      const file = queue[index];
      setUpload({ done: index, total: queue.length, name: file!.name });
      try {
        const item = await uploadSocialMedia(workspaceId, user.id, file!);
        sessionUploads.current.add(item.path);
        setMedia((prev) => [...prev, item]);
      } catch (err) {
        toast.error((err as Error).message);
      }
    }
    setUpload(null);
    if (fileInput.current) fileInput.current.value = "";
  };

  const removeMedia = (path: string) => {
    setTouched(true);
    setMedia((prev) => prev.filter((item) => item.path !== path));
    // Só se apaga já o que foi carregado agora; os ficheiros de uma publicação guardada ficam até se guardar.
    if (sessionUploads.current.has(path) && !savedPaths.current.has(path)) {
      sessionUploads.current.delete(path);
      void discardSocialMedia([path]);
    }
  };

  const moveMedia = (index: number, delta: -1 | 1) => {
    setTouched(true);
    setMedia((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target]!, next[index]!];
      return next;
    });
  };

  // Uma gravação que falhou pode ter chegado ao servidor (resposta perdida): nesse caso os ficheiros
  // desta sessão ficam no bucket, porque a publicação guardada pode estar a usá-los.
  const saveUncertain = useRef(false);

  const close = () => {
    if (saveUncertain.current) {
      saveUncertain.current = false;
      sessionUploads.current = new Set();
      onOpenChange(false);
      return;
    }
    const orphans = Array.from(sessionUploads.current).filter((path) => !savedPaths.current.has(path));
    sessionUploads.current = new Set();
    void discardSocialMedia(orphans);
    onOpenChange(false);
  };

  const submit = async (mode: SocialPostMode) => {
    if (!page || busy) return;
    setPendingMode(mode);
    try {
      const result = await actions.save.mutateAsync({
        ...(post ? { id: post.id } : {}),
        pageId: page.page_id,
        targets,
        caption,
        linkUrl: linkUrl.trim() || null,
        media,
        mode,
        scheduledAt: mode === "schedule" ? scheduledAt : null,
      });
      // Ficheiros que a publicação guardada deixou de usar já não fazem falta no bucket.
      const kept = new Set(media.map((item) => item.path));
      void discardSocialMedia(Array.from(savedPaths.current).filter((path) => !kept.has(path)));
      savedPaths.current = kept;
      const saved = result.post;
      if (mode === "draft") toast.success("Rascunho guardado.");
      else if (mode === "schedule") toast.success(`Publicação agendada para ${formatLisbonDateTime(saved?.scheduled_at ?? scheduledAt)} (hora de Lisboa).`);
      else if (saved?.status === "published") toast.success("Publicação feita.");
      else if (saved?.status === "publishing") toast.success("A publicar. O vídeo está a ser processado e a publicação fica concluída dentro de momentos.");
      else if (saved?.status === "partial") {
        toast.warning("Publicada só numa das redes.", { description: saved.fb_error ?? saved.ig_error ?? "Veja o motivo no separador «Com erro»." });
      } else if (saved?.status === "failed") {
        toast.error("Não foi possível publicar.", { description: saved.fb_error ?? saved.ig_error ?? "Veja o motivo no separador «Com erro»." });
      } else if (saved?.status === "scheduled") {
        toast.info("A Meta não respondeu. A publicação é tentada de novo automaticamente dentro de um minuto.");
      } else toast.success("Publicação enviada.");
      sessionUploads.current = new Set();
      saveUncertain.current = false;
      onOpenChange(false);
    } catch (err) {
      saveUncertain.current = true;
      toast.error((err as Error).message);
    } finally {
      setPendingMode(null);
      setConfirmNow(false);
    }
  };

  const title = !post ? "Nova publicação" : post.status === "scheduled" ? "Editar publicação agendada" : post.status === "failed" ? "Corrigir publicação com erro" : "Editar rascunho";
  const networksLabel = targets.map((target) => SOCIAL_TARGET_LABELS[target]).join(" e ");

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : !busy && close())}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              Escolha a Página e as redes, escreva a legenda e decida se publica já, agenda ou guarda para mais tarde.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_260px]">
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="social-post-page">Página</Label>
                <Select value={pageId} onValueChange={choosePage} disabled={busy}>
                  <SelectTrigger id="social-post-page">
                    <SelectValue placeholder="Escolha a Página" />
                  </SelectTrigger>
                  <SelectContent>
                    {pages.map((item) => (
                      <SelectItem key={item.page_id} value={item.page_id}>
                        {item.page_name ?? item.page_id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {post && pageMissing && (
                  <p className="text-xs text-destructive">A Página desta publicação já não está ligada. Escolha outra Página.</p>
                )}
                {page?.last_error && <p className="text-xs text-destructive">{page.last_error}</p>}
              </div>

              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">Publicar em</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border p-3">
                    <Checkbox checked={toFacebook} disabled={busy} onCheckedChange={(checked) => toggleTarget("facebook", checked === true)} />
                    <Facebook className="h-4 w-4 text-[#1877F2]" aria-hidden="true" />
                    <span className="text-sm">Facebook</span>
                  </label>
                  <label className={cn("flex min-h-11 items-center gap-3 rounded-md border p-3", pageHasInstagram ? "cursor-pointer" : "opacity-60")}>
                    <Checkbox
                      checked={toInstagram}
                      disabled={busy || !pageHasInstagram}
                      aria-describedby={pageHasInstagram ? undefined : "social-post-ig-help"}
                      onCheckedChange={(checked) => toggleTarget("instagram", checked === true)}
                    />
                    <Instagram className="h-4 w-4 text-[#E1306C]" aria-hidden="true" />
                    <span className="min-w-0 truncate text-sm">
                      Instagram{page?.ig_username ? ` (@${page.ig_username})` : ""}
                    </span>
                  </label>
                </div>
                {page && !pageHasInstagram && (
                  <p id="social-post-ig-help" className="text-xs text-muted-foreground">
                    Esta Página não tem uma conta profissional de Instagram ligada. Ligue-a nas definições da Página no Facebook e volte a ligar a Página aqui.
                  </p>
                )}
              </fieldset>

              <div className="space-y-1.5">
                <Label htmlFor="social-post-caption">Legenda</Label>
                <Textarea
                  id="social-post-caption"
                  value={caption}
                  rows={6}
                  disabled={busy}
                  placeholder="O que quer partilhar?"
                  aria-describedby="social-post-caption-count"
                  onChange={(event) => {
                    setCaption(event.target.value);
                    setTouched(true);
                  }}
                />
                <p id="social-post-caption-count" className="flex flex-wrap justify-between gap-x-4 text-xs text-muted-foreground" aria-live="polite">
                  <span className={cn(toInstagram && hashtags > INSTAGRAM_MAX_HASHTAGS && "text-destructive")}>
                    {hashtags} {hashtags === 1 ? "hashtag" : "hashtags"}{toInstagram ? ` de ${INSTAGRAM_MAX_HASHTAGS}` : ""}
                  </span>
                  <span className={cn(length > CAPTION_MAX_LENGTH && "text-destructive")}>
                    {length} / {CAPTION_MAX_LENGTH}
                  </span>
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="social-post-files">Imagens ou vídeo</Label>
                  <span className="text-xs text-muted-foreground">{media.length} de {MEDIA_MAX_FILES}</span>
                </div>
                <input
                  ref={fileInput}
                  id="social-post-files"
                  type="file"
                  multiple
                  accept={MEDIA_ALLOWED_MIMES.join(",")}
                  className="sr-only"
                  disabled={busy || media.length >= MEDIA_MAX_FILES}
                  onChange={(event) => void addFiles(event.target.files)}
                />
                {media.length > 0 && (
                  <ul className="space-y-2">
                    {media.map((item, index) => (
                      <li key={item.path} className="flex items-center gap-3 rounded-md border p-2">
                        <MediaThumb item={item} url={urls[item.path]} className="h-14 w-14" />
                        <div className="min-w-0 flex-1 text-xs text-muted-foreground">
                          <p className="text-sm font-medium text-foreground">{item.type === "video" ? "Vídeo" : "Imagem"} {index + 1}</p>
                          <p>{item.mime.replace("image/", "").replace("video/", "").replace("quicktime", "mov").toUpperCase()}</p>
                        </div>
                        <div className="flex shrink-0 items-center">
                          <Button variant="ghost" size="icon" className="h-10 w-10" disabled={busy || index === 0}
                            aria-label={`Subir o ficheiro ${index + 1}`} onClick={() => moveMedia(index, -1)}>
                            <ArrowUp className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-10 w-10" disabled={busy || index === media.length - 1}
                            aria-label={`Descer o ficheiro ${index + 1}`} onClick={() => moveMedia(index, 1)}>
                            <ArrowDown className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-10 w-10" disabled={busy}
                            aria-label={`Remover o ficheiro ${index + 1}`} onClick={() => removeMedia(item.path)}>
                            <Trash2 className="h-4 w-4 text-muted-foreground" />
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {upload && (
                  <div className="space-y-1" role="status" aria-live="polite">
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span className="min-w-0 truncate">A carregar {upload.done + 1} de {upload.total}: {upload.name}</span>
                    </p>
                    <Progress value={Math.round((upload.done / upload.total) * 100)} className="h-2" aria-label="Progresso do carregamento" />
                  </div>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy || media.length >= MEDIA_MAX_FILES || !workspaceId || !user?.id}
                  onClick={() => fileInput.current?.click()}
                >
                  <ImagePlus className="mr-2 h-4 w-4" />
                  {media.length ? "Juntar mais ficheiros" : "Carregar imagens ou vídeo"}
                </Button>
                <p className="text-xs text-muted-foreground">
                  JPEG ou PNG (o Instagram só aceita JPEG), MP4 ou MOV, até 100 MB cada. Um só vídeo por publicação.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="social-post-link">Link (só Facebook)</Label>
                <Input
                  id="social-post-link"
                  type="url"
                  inputMode="url"
                  value={linkUrl}
                  disabled={busy || (!linkAllowed && !linkUrl)}
                  placeholder="https://"
                  aria-describedby="social-post-link-help"
                  onChange={(event) => {
                    setLinkUrl(event.target.value);
                    setTouched(true);
                  }}
                />
                <p id="social-post-link-help" className="text-xs text-muted-foreground">
                  {linkAllowed
                    ? "O Facebook mostra a pré-visualização do link por baixo do texto."
                    : !toFacebook
                      ? "O link só está disponível quando o Facebook é um dos destinos."
                      : "O link só está disponível em publicações sem imagens nem vídeo."}
                </p>
              </div>

              <fieldset className="space-y-2 rounded-md border p-3">
                <legend className="px-1 text-sm font-medium">Agendamento (hora de Lisboa)</legend>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="social-post-date">Data</Label>
                    <Input id="social-post-date" type="date" value={date} min={lisbonTodayYmd()} disabled={busy}
                      onChange={(event) => setDate(event.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="social-post-time">Hora</Label>
                    <Input id="social-post-time" type="time" value={time} disabled={busy}
                      onChange={(event) => setTime(event.target.value)} />
                  </div>
                </div>
                <p className={cn("text-xs", scheduleError ? "text-destructive" : "text-muted-foreground")} aria-live="polite">
                  {scheduleError
                    ?? (scheduledAt
                      ? `Sai a ${formatLisbonDateTime(scheduledAt)}, hora de Lisboa.`
                      : "Preencha a data e a hora para agendar. Pode agendar de 2 minutos a 75 dias a partir de agora.")}
                </p>
              </fieldset>
            </div>

            <aside className="space-y-3" aria-label="Pré-visualização">
              <p className="text-sm font-medium">Pré-visualização</p>
              {targets.length === 0 && <p className="text-xs text-muted-foreground">Escolha um destino para ver como fica.</p>}
              {toFacebook && (
                <PostPreview network="facebook" name={page?.page_name ?? "Página"} caption={caption} media={media} urls={urls} linkUrl={linkAllowed ? linkUrl.trim() : ""} />
              )}
              {toInstagram && (
                <PostPreview network="instagram" name={page?.ig_username ? `@${page.ig_username}` : "Instagram"} caption={caption} media={media} urls={urls} linkUrl="" />
              )}
              <p className="text-xs text-muted-foreground">Imagem aproximada: o corte e o tipo de letra finais são os de cada rede.</p>
            </aside>
          </div>

          {(touched || !!post) && issues.length > 0 && (
            <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3" role="alert">
              <p className="flex items-center gap-2 text-sm font-medium text-destructive">
                <AlertTriangle className="h-4 w-4" />
                Antes de publicar ou agendar
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-6 text-sm">
                {issues.map((issue) => <li key={issue.code}>{issue.message}</li>)}
              </ul>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" className="min-h-11 sm:min-h-0" disabled={busy || draftBlocked} onClick={() => void submit("draft")}>
              {pendingMode === "draft" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar rascunho
            </Button>
            <Button variant="secondary" className="min-h-11 sm:min-h-0" disabled={busy || scheduleBlocked} onClick={() => void submit("schedule")}>
              {pendingMode === "schedule" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CalendarClock className="mr-2 h-4 w-4" />}
              Agendar
            </Button>
            <Button className="min-h-11 sm:min-h-0" disabled={busy || publishBlocked} onClick={() => setConfirmNow(true)}>
              {pendingMode === "now" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
              Publicar agora
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmNow} onOpenChange={(next) => !pendingMode && setConfirmNow(next)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publicar agora?</AlertDialogTitle>
            <AlertDialogDescription>
              A publicação sai de imediato em {networksLabel || "nenhuma rede"}, na Página {page?.page_name ?? ""}. Depois de publicada, só pode ser alterada ou apagada na própria rede.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!pendingMode}>Rever primeiro</AlertDialogCancel>
            <AlertDialogAction
              disabled={!!pendingMode}
              onClick={(event) => {
                event.preventDefault();
                void submit("now");
              }}
            >
              {pendingMode === "now" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Publicar agora
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** Miniatura de um ficheiro do bucket privado (link assinado); vídeos mostram o primeiro fotograma. */
export function MediaThumb({ item, url, className }: { item: SocialMediaItem | null | undefined; url?: string | undefined; className?: string | undefined }) {
  const box = cn("flex shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground", className);
  if (!item) return <div className={box} aria-hidden="true" />;
  if (!url) return <div className={box} aria-hidden="true">{item.type === "video" ? <Film className="h-5 w-5" /> : <ImagePlus className="h-5 w-5" />}</div>;
  if (item.type === "video") {
    return (
      <div className={cn(box, "relative")}>
        <video src={url} muted playsInline preload="metadata" className="h-full w-full object-cover" aria-label="Vídeo da publicação" />
        <Film className="absolute bottom-1 right-1 h-3.5 w-3.5 text-white drop-shadow-sm" aria-hidden="true" />
      </div>
    );
  }
  return <div className={box}><img src={url} alt="Imagem da publicação" loading="lazy" className="h-full w-full object-cover" /></div>;
}

function PostPreview({ network, name, caption, media, urls, linkUrl }: {
  network: SocialTarget; name: string; caption: string; media: SocialMediaItem[]; urls: Record<string, string>; linkUrl: string;
}) {
  const Icon = network === "facebook" ? Facebook : Instagram;
  const first = media[0];
  const text = caption.trim()
    ? <p className="line-clamp-6 whitespace-pre-wrap break-words px-3 py-2 text-xs">{caption}</p>
    : <p className="px-3 py-2 text-xs text-muted-foreground">Sem legenda.</p>;
  const visual = first ? (
    <div className="relative">
      <MediaThumb item={first} url={urls[first.path]} className={cn("w-full rounded-none", network === "instagram" ? "aspect-square" : "aspect-video")} />
      {media.length > 1 && (
        <span className="absolute right-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[11px] text-white">1 / {media.length}</span>
      )}
    </div>
  ) : null;
  return (
    <div className="overflow-hidden rounded-md border bg-card">
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <Icon className={cn("h-4 w-4", network === "facebook" ? "text-[#1877F2]" : "text-[#E1306C]")} aria-hidden="true" />
        <span className="min-w-0 truncate text-xs font-medium">{name}</span>
        <span className="ml-auto text-[11px] text-muted-foreground">{SOCIAL_TARGET_LABELS[network]}</span>
      </div>
      {network === "facebook" ? <>{text}{visual}</> : <>{visual}{text}</>}
      {network === "instagram" && !first && (
        <p className="px-3 pb-2 text-xs text-muted-foreground">O Instagram precisa de uma imagem ou de um vídeo.</p>
      )}
      {linkUrl && (
        <p className="truncate border-t bg-muted/50 px-3 py-2 text-xs text-muted-foreground">{linkUrl}</p>
      )}
    </div>
  );
}
