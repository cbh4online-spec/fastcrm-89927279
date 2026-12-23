import { useMemo, useState } from "react";
import { useSearchParams } from "@/lib/router-compat";
import { toast } from "sonner";
import {
  Ban, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, ExternalLink, Facebook, FileText, Instagram, List,
  Loader2, Pencil, Plus, RefreshCw, RotateCcw, Trash2, XCircle,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useSocialMediaUrls, useSocialPosts, useSocialPublishingActions, useSocialPublishingStatus,
  type SocialNetworkStatus, type SocialPost, type SocialPostStatus, type SocialPublishingPage,
} from "@/hooks/useSocialPublishing";
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";
import { formatLisbonDateTime, isoToLisbonHm, isoToLisbonYmd, type SocialTarget } from "@/lib/social/postRules";
import { cn } from "@/lib/utils";
import { MediaThumb, SocialPostComposerDialog } from "./SocialPostComposerDialog";

type BoardTab = "agendadas" | "publicadas" | "rascunhos" | "erro";

const TABS: { id: BoardTab; label: string; statuses: SocialPostStatus[]; empty: string }[] = [
  { id: "agendadas", label: "Agendadas", statuses: ["scheduled", "publishing"], empty: "Não há publicações agendadas. Crie uma publicação e escolha «Agendar»." },
  { id: "publicadas", label: "Publicadas", statuses: ["published"], empty: "Ainda não há publicações feitas a partir do FastCRM." },
  { id: "rascunhos", label: "Rascunhos", statuses: ["draft", "cancelled"], empty: "Não há rascunhos. Use «Guardar rascunho» para acabar uma publicação mais tarde." },
  { id: "erro", label: "Com erro", statuses: ["failed", "partial"], empty: "Não há publicações com erro." },
];

const STATUS_LABELS: Record<SocialPostStatus, string> = {
  draft: "Rascunho", scheduled: "Agendada", publishing: "A publicar", published: "Publicada",
  partial: "Publicada em parte", failed: "Falhou", cancelled: "Cancelada",
};

const WEEKDAYS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** Momento que conta para ordenar e para o calendário: agendamento, senão publicação. */
function postMoment(post: SocialPost): string | null {
  if (post.status === "published" || post.status === "partial") return post.published_at ?? post.scheduled_at;
  return post.scheduled_at ?? post.published_at;
}

function postDateLabel(post: SocialPost): string {
  switch (post.status) {
    case "scheduled": return `Agendada para ${formatLisbonDateTime(post.scheduled_at)}`;
    case "publishing": return "A publicar agora";
    case "published":
    case "partial": return `Publicada a ${formatLisbonDateTime(post.published_at ?? post.updated_at)}`;
    case "failed": return post.scheduled_at ? `Devia sair a ${formatLisbonDateTime(post.scheduled_at)}` : `Tentativa de ${formatLisbonDateTime(post.updated_at)}`;
    case "cancelled": return `Cancelada a ${formatLisbonDateTime(post.updated_at)}`;
    default: return `Guardado a ${formatLisbonDateTime(post.updated_at)}`;
  }
}

function isValidMonth(value: string | null): value is string {
  return !!value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function shiftMonth(month: string, delta: number): string {
  const [year, index] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year!, index! - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Semanas (segunda a domingo) de um mês; null nas células fora do mês. */
function monthWeeks(month: string): (string | null)[][] {
  const [year, index] = month.split("-").map(Number);
  const days = new Date(Date.UTC(year!, index, 0)).getUTCDate();
  const firstWeekday = (new Date(Date.UTC(year!, index! - 1, 1)).getUTCDay() + 6) % 7; // 0 = segunda
  const cells: (string | null)[] = Array.from({ length: firstWeekday }, () => null);
  for (let day = 1; day <= days; day += 1) cells.push(`${month}-${String(day).padStart(2, "0")}`);
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

type PendingAction = { kind: "cancel" | "delete"; post: SocialPost };

/** Publicações da organização: por estado (lista) ou por dia (calendário mensal), com as ações de cada uma. */
export function SocialPostsBoard() {
  const { data: status } = useSocialPublishingStatus();
  const { data: posts = [], isLoading, isError, error, refetch, isFetching } = useSocialPosts();
  const actions = useSocialPublishingActions();
  const [searchParams, setSearchParams] = useSearchParams();
  const [composer, setComposer] = useState<{ post: SocialPost | null; date: string | null } | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const manager = !!status?.manager;
  const pages = status?.pages ?? [];
  const today = lisbonTodayYmd();

  // Estado da vista no URL, para partilhar e para o botão «voltar» do browser.
  const tabParam = searchParams.get("estado");
  const tab: BoardTab = TABS.some((item) => item.id === tabParam) ? (tabParam as BoardTab) : "agendadas";
  const view: "lista" | "calendario" = searchParams.get("vista") === "calendario" ? "calendario" : "lista";
  const month = isValidMonth(searchParams.get("mes")) ? (searchParams.get("mes") as string) : today.slice(0, 7);
  const dayParam = searchParams.get("dia");
  const selectedDay = dayParam && dayParam.startsWith(month) && /^\d{4}-\d{2}-\d{2}$/.test(dayParam) ? dayParam : null;

  const setParams = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const byTab = useMemo(() => {
    const groups = {} as Record<BoardTab, SocialPost[]>;
    for (const item of TABS) {
      const list = posts.filter((post) => item.statuses.includes(post.status));
      const time = (post: SocialPost) => new Date(postMoment(post) ?? post.updated_at).getTime() || 0;
      // Agendadas: a próxima primeiro. Restantes: a mais recente primeiro.
      list.sort((a, b) => (item.id === "agendadas" ? time(a) - time(b) : time(b) - time(a)));
      groups[item.id] = list;
    }
    return groups;
  }, [posts]);

  const byDay = useMemo(() => {
    const map = new Map<string, SocialPost[]>();
    for (const post of posts) {
      if (post.status === "draft" || post.status === "cancelled") continue;
      const day = isoToLisbonYmd(postMoment(post));
      if (!day) continue;
      map.set(day, [...(map.get(day) ?? []), post]);
    }
    for (const list of map.values()) list.sort((a, b) => (postMoment(a) ?? "").localeCompare(postMoment(b) ?? ""));
    return map;
  }, [posts]);

  const visible = view === "lista" ? byTab[tab] : selectedDay ? byDay.get(selectedDay) ?? [] : [];
  const { data: urls = {} } = useSocialMediaUrls(visible.map((post) => post.media[0]?.path ?? "").filter(Boolean));
  const pageById = useMemo(() => new Map(pages.map((page) => [page.page_id, page])), [pages]);

  const openComposer = (post: SocialPost | null, date: string | null = null) => setComposer({ post, date });

  const retry = async (post: SocialPost) => {
    setRetryingId(post.id);
    try {
      const result = await actions.retry.mutateAsync(post.id);
      const state = result.post?.status;
      if (state === "published") toast.success("Publicação concluída.");
      else if (state === "publishing" || state === "scheduled") toast.success("Nova tentativa em curso.");
      else toast.error("Voltou a falhar.", { description: result.post?.fb_error ?? result.post?.ig_error ?? undefined });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setRetryingId(null);
    }
  };

  const confirmPending = async () => {
    if (!pending) return;
    try {
      if (pending.kind === "cancel") {
        await actions.cancel.mutateAsync(pending.post.id);
        toast.success("Agendamento cancelado. A publicação não vai sair.");
      } else {
        await actions.remove.mutateAsync(pending.post.id);
        toast.success("Publicação apagada.");
      }
      setPending(null);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };
  const pendingBusy = actions.cancel.isPending || actions.remove.isPending;

  const renderRow = (post: SocialPost) => (
    <SocialPostRow
      key={post.id}
      post={post}
      page={pageById.get(post.page_id) ?? null}
      thumbUrl={post.media[0] ? urls[post.media[0].path] : undefined}
      manager={manager}
      retrying={retryingId === post.id}
      onEdit={() => openComposer(post)}
      onCancel={() => setPending({ kind: "cancel", post })}
      onDelete={() => setPending({ kind: "delete", post })}
      onRetry={() => void retry(post)}
    />
  );

  return (
    <section className="space-y-4" aria-label="Publicações">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-md border p-0.5" role="group" aria-label="Vista">
          <Button variant={view === "lista" ? "secondary" : "ghost"} size="sm" aria-pressed={view === "lista"}
            onClick={() => setParams({ vista: null, dia: null })}>
            <List className="mr-2 h-4 w-4" />
            Lista
          </Button>
          <Button variant={view === "calendario" ? "secondary" : "ghost"} size="sm" aria-pressed={view === "calendario"}
            onClick={() => setParams({ vista: "calendario" })}>
            <CalendarDays className="mr-2 h-4 w-4" />
            Calendário
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" className="h-10 w-10 sm:h-9 sm:w-9" aria-label="Atualizar a lista" disabled={isFetching} onClick={() => refetch()}>
            <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
          </Button>
          {manager && (
            <Button size="sm" className="min-h-10 sm:min-h-0" disabled={pages.length === 0} onClick={() => openComposer(null)}>
              <Plus className="mr-2 h-4 w-4" />
              Nova publicação
            </Button>
          )}
        </div>
      </div>
      {manager && status && pages.length === 0 && (
        <p className="text-sm text-muted-foreground">Ligue primeiro uma Página, no cartão acima, para poder criar publicações.</p>
      )}
      {status && !manager && (
        <p className="text-sm text-muted-foreground">Está a ver as publicações em modo de leitura. Só os gestores da organização podem criar, agendar ou apagar.</p>
      )}

      {isError ? (
        <Alert variant="destructive">
          <AlertTitle>Não foi possível carregar as publicações</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{(error as Error)?.message ?? "Verifique a ligação à internet e tente de novo."}</span>
            <Button variant="outline" size="sm" onClick={() => refetch()}>Tentar de novo</Button>
          </AlertDescription>
        </Alert>
      ) : isLoading ? (
        <div className="space-y-2" aria-busy="true" aria-label="A carregar as publicações">
          {[0, 1, 2].map((index) => <Skeleton key={index} className="h-20 w-full" />)}
        </div>
      ) : view === "lista" ? (
        <>
          <div className="flex gap-1 overflow-x-auto border-b" role="tablist" aria-label="Estado das publicações">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`social-tab-${item.id}`}
                aria-selected={tab === item.id}
                aria-controls="social-posts-panel"
                onClick={() => setParams({ estado: item.id === "agendadas" ? null : item.id })}
                className={cn(
                  "flex min-h-11 items-center gap-2 whitespace-nowrap border-b-2 px-3 text-sm font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                  tab === item.id ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
                <Badge variant={item.id === "erro" && byTab[item.id].length > 0 ? "destructive" : "secondary"} className="px-1.5">
                  {byTab[item.id].length}
                </Badge>
              </button>
            ))}
          </div>
          <div id="social-posts-panel" role="tabpanel" aria-labelledby={`social-tab-${tab}`} className="space-y-2">
            {byTab[tab].length === 0 ? (
              <EmptyState
                text={posts.length === 0 ? "Ainda não há publicações. Crie a primeira para a publicar já ou agendar." : TABS.find((item) => item.id === tab)?.empty ?? ""}
                action={manager && pages.length > 0 && tab !== "erro" && tab !== "publicadas" ? () => openComposer(null) : undefined}
              />
            ) : (
              byTab[tab].map(renderRow)
            )}
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" className="h-10 w-10 sm:h-9 sm:w-9" aria-label="Mês anterior"
                onClick={() => setParams({ mes: shiftMonth(month, -1), dia: null })}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" className="min-h-10 sm:min-h-0" disabled={month === today.slice(0, 7) && selectedDay === today}
                onClick={() => setParams({ mes: null, dia: today })}>
                Hoje
              </Button>
              <Button variant="outline" size="icon" className="h-10 w-10 sm:h-9 sm:w-9" aria-label="Mês seguinte"
                onClick={() => setParams({ mes: shiftMonth(month, 1), dia: null })}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-sm font-medium capitalize" aria-live="polite">
              {MONTHS[Number(month.slice(5)) - 1]} de {month.slice(0, 4)}
            </p>
          </div>
          <div className="overflow-hidden rounded-md border">
            <div className="grid grid-cols-7 border-b bg-muted/50 text-center text-xs font-medium text-muted-foreground">
              {WEEKDAYS.map((weekday) => <div key={weekday} className="py-1.5">{weekday}</div>)}
            </div>
            {monthWeeks(month).map((week, weekIndex) => (
              <div key={weekIndex} className="grid grid-cols-7 border-b last:border-b-0">
                {week.map((day, dayIndex) => {
                  if (!day) return <div key={dayIndex} className="min-h-14 border-r bg-muted/20 last:border-r-0 sm:min-h-20" />;
                  const dayPosts = byDay.get(day) ?? [];
                  const canCreate = manager && pages.length > 0 && day >= today;
                  const hasError = dayPosts.some((post) => post.status === "failed" || post.status === "partial");
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={selectedDay === day}
                      aria-label={`${Number(day.slice(8))} de ${MONTHS[Number(day.slice(5, 7)) - 1]}: ${
                        dayPosts.length === 0 ? (canCreate ? "sem publicações, criar uma" : "sem publicações") : dayPosts.length === 1 ? "1 publicação" : `${dayPosts.length} publicações`
                      }`}
                      onClick={() => {
                        if (dayPosts.length === 0 && canCreate) openComposer(null, day);
                        else setParams({ dia: day });
                      }}
                      className={cn(
                        "flex min-h-14 flex-col items-start gap-1 border-r p-1 text-left transition-colors last:border-r-0 hover:bg-muted/50 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:min-h-20 sm:p-1.5",
                        selectedDay === day && "bg-primary/5",
                      )}
                    >
                      <span className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-full text-xs",
                        day === today ? "bg-primary font-semibold text-primary-foreground" : day < today ? "text-muted-foreground" : "text-foreground",
                      )}>
                        {Number(day.slice(8))}
                      </span>
                      {dayPosts.length > 0 && (
                        <>
                          <span className={cn("rounded-xs px-1 text-[11px] font-medium sm:hidden", hasError ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary")}>
                            {dayPosts.length}
                          </span>
                          <span className="hidden w-full space-y-0.5 sm:block">
                            {dayPosts.slice(0, 2).map((post) => (
                              <span key={post.id} className={cn(
                                "block truncate rounded-xs px-1 text-[11px]",
                                post.status === "failed" || post.status === "partial" ? "bg-destructive/10 text-destructive"
                                  : post.status === "published" ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary",
                              )}>
                                {isoToLisbonHm(postMoment(post))} {post.caption.trim() || "Sem legenda"}
                              </span>
                            ))}
                            {dayPosts.length > 2 && <span className="block px-1 text-[11px] text-muted-foreground">mais {dayPosts.length - 2}</span>}
                          </span>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Dias e horas em hora de Lisboa. {manager && pages.length > 0 ? "Toque num dia vazio para agendar uma publicação nesse dia." : ""}
          </p>
          {selectedDay && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-medium">
                  {Number(selectedDay.slice(8))} de {MONTHS[Number(selectedDay.slice(5, 7)) - 1]}
                </h3>
                {manager && pages.length > 0 && selectedDay >= today && (
                  <Button variant="outline" size="sm" onClick={() => openComposer(null, selectedDay)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Nova publicação neste dia
                  </Button>
                )}
              </div>
              {visible.length === 0 ? <EmptyState text="Sem publicações neste dia." /> : visible.map(renderRow)}
            </div>
          )}
        </>
      )}

      {manager && (
        <SocialPostComposerDialog
          open={!!composer}
          onOpenChange={(open) => !open && setComposer(null)}
          pages={pages}
          post={composer?.post ?? null}
          defaultDate={composer?.date ?? null}
        />
      )}

      <AlertDialog open={!!pending} onOpenChange={(open) => !open && !pendingBusy && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{pending?.kind === "cancel" ? "Cancelar o agendamento?" : "Apagar esta publicação?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.kind === "cancel"
                ? "A publicação não será publicada. Fica guardada como cancelada e pode apagá-la depois."
                : "A publicação e os ficheiros que carregou são apagados do FastCRM. Esta ação não pode ser desfeita."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pendingBusy}>Voltar</AlertDialogCancel>
            <AlertDialogAction
              disabled={pendingBusy}
              onClick={(event) => {
                event.preventDefault();
                void confirmPending();
              }}
            >
              {pendingBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {pending?.kind === "cancel" ? "Cancelar agendamento" : "Apagar publicação"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function EmptyState({ text, action }: { text: string; action?: (() => void) | undefined }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-md border border-dashed px-4 py-8 text-center">
      <FileText className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
      <p className="max-w-md text-sm text-muted-foreground">{text}</p>
      {action && (
        <Button size="sm" onClick={action}>
          <Plus className="mr-2 h-4 w-4" />
          Nova publicação
        </Button>
      )}
    </div>
  );
}

function NetworkState({ network, state, errorText, publishing }: {
  network: SocialTarget; state: SocialNetworkStatus | null; errorText: string | null; publishing: boolean;
}) {
  const Icon = network === "facebook" ? Facebook : Instagram;
  const name = network === "facebook" ? "Facebook" : "Instagram";
  const label = state === "published" ? "publicada" : state === "failed" ? "falhou" : publishing ? "a publicar" : null;
  return (
    <div className="flex min-w-0 items-start gap-1.5 text-xs">
      <Icon className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", network === "facebook" ? "text-[#1877F2]" : "text-[#E1306C]")} aria-hidden="true" />
      <span className="min-w-0">
        <span className="font-medium">{name}</span>
        {label && (
          <span className={cn("ml-1 inline-flex items-center gap-1", state === "published" ? "text-emerald-600 dark:text-emerald-400" : state === "failed" ? "text-destructive" : "text-muted-foreground")}>
            {state === "published" ? <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> : state === "failed" ? <XCircle className="h-3 w-3" aria-hidden="true" /> : <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
            {label}
          </span>
        )}
        {state === "failed" && (
          <span className="block break-words text-destructive">{errorText ?? "A rede recusou a publicação, sem indicar o motivo."}</span>
        )}
      </span>
    </div>
  );
}

function SocialPostRow({ post, page, thumbUrl, manager, retrying, onEdit, onCancel, onDelete, onRetry }: {
  post: SocialPost; page: SocialPublishingPage | null; thumbUrl?: string | undefined; manager: boolean; retrying: boolean;
  onEdit: () => void; onCancel: () => void; onDelete: () => void; onRetry: () => void;
}) {
  const publishing = post.status === "publishing";
  // Já saiu numa das redes (a outra está a ser repetida): não se edita nem cancela.
  const partlyOut = post.fb_status === "published" || post.ig_status === "published";
  const canEdit = manager && !partlyOut && (post.status === "draft" || post.status === "scheduled" || post.status === "failed");
  const canCancel = manager && !partlyOut && post.status === "scheduled";
  const canRetry = manager && (post.status === "failed" || post.status === "partial");
  const canDelete = manager && (post.status === "draft" || post.status === "cancelled" || post.status === "failed");
  const caption = post.caption.trim();
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-3 sm:flex-row sm:items-start">
        <div className="flex min-w-0 flex-1 gap-3">
          {post.media[0]
            ? <MediaThumb item={post.media[0]} url={thumbUrl} className="h-16 w-16" />
            : <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground" aria-hidden="true"><FileText className="h-5 w-5" /></div>}
          <div className="min-w-0 flex-1 space-y-1">
            <p className={cn("line-clamp-2 break-words text-sm", caption ? "font-medium" : "text-muted-foreground")}>
              {caption || (post.link_url ?? "Sem legenda")}
            </p>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <Badge variant={post.status === "failed" || post.status === "partial" ? "destructive" : post.status === "published" ? "default" : "secondary"}>
                {STATUS_LABELS[post.status] ?? post.status}
              </Badge>
              <span>{postDateLabel(post)}</span>
              <span className="truncate">{page?.page_name ?? "Página desligada"}</span>
              {post.media.length > 1 && <span>{post.media.length} ficheiros</span>}
            </p>
            <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-x-4">
              {post.targets.includes("facebook") && (
                <NetworkState network="facebook" state={post.fb_status} errorText={post.fb_error} publishing={publishing} />
              )}
              {post.targets.includes("instagram") && (
                <NetworkState network="instagram" state={post.ig_status} errorText={post.ig_error} publishing={publishing} />
              )}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1 sm:justify-end">
          {post.fb_post_id && (
            <Button variant="ghost" size="sm" className="min-h-10 sm:min-h-0" asChild>
              <a href={`https://www.facebook.com/${encodeURIComponent(post.fb_post_id)}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-1.5 h-4 w-4" />
                Abrir no Facebook
              </a>
            </Button>
          )}
          {post.ig_permalink && /^https:\/\//.test(post.ig_permalink) && (
            <Button variant="ghost" size="sm" className="min-h-10 sm:min-h-0" asChild>
              <a href={post.ig_permalink} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-1.5 h-4 w-4" />
                Abrir no Instagram
              </a>
            </Button>
          )}
          {canRetry && (
            <Button variant="outline" size="sm" className="min-h-10 sm:min-h-0" disabled={retrying} onClick={onRetry}>
              {retrying ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <RotateCcw className="mr-1.5 h-4 w-4" />}
              Tentar de novo
            </Button>
          )}
          {canEdit && (
            <Button variant="outline" size="sm" className="min-h-10 sm:min-h-0" onClick={onEdit}>
              <Pencil className="mr-1.5 h-4 w-4" />
              Editar
            </Button>
          )}
          {canCancel && (
            <Button variant="ghost" size="sm" className="min-h-10 sm:min-h-0" onClick={onCancel}>
              <Ban className="mr-1.5 h-4 w-4" />
              Cancelar
            </Button>
          )}
          {canDelete && (
            <Button variant="ghost" size="icon" className="h-10 w-10 sm:h-9 sm:w-9" aria-label="Apagar a publicação" onClick={onDelete}>
              <Trash2 className="h-4 w-4 text-muted-foreground" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
