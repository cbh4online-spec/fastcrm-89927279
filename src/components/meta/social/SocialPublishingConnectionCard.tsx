import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "@/lib/router-compat";
import { toast } from "sonner";
import { Facebook, Loader2, Unplug } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import {
  readSocialPublishingReturn, startSocialPublishingLogin, useSocialPublishingActions, useSocialPublishingStatus,
  type SocialPageChoice, type SocialPublishingPage,
} from "@/hooks/useSocialPublishing";

/**
 * Páginas do Facebook (e contas de Instagram) em que esta organização pode publicar: ligar por um login
 * próprio, só para publicações, ver o estado de cada Página e desligar. Trata também o regresso do login.
 */
export function SocialPublishingConnectionCard() {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = currentWorkspace?.id;
  const { data: status, isLoading, isError, error, refetch } = useSocialPublishingStatus();
  const actions = useSocialPublishingActions();
  const [searchParams, setSearchParams] = useSearchParams();
  const [ticket, setTicket] = useState<string | null>(null);
  const [exchanging, setExchanging] = useState(false);
  const [toDisconnect, setToDisconnect] = useState<SocialPublishingPage | null>(null);
  const handledReturn = useRef(false);
  const { oauth: exchangeCode } = actions;

  // Regresso do ecrã de autorização da Meta: valida o `state`, limpa a URL e troca o código por um bilhete.
  useEffect(() => {
    if (!workspaceId || handledReturn.current) return;
    if (!searchParams.has("code") && !searchParams.has("error")) return;
    handledReturn.current = true;
    const result = readSocialPublishingReturn(searchParams, workspaceId);
    const cleaned = new URLSearchParams(searchParams);
    for (const key of ["code", "state", "error", "error_code", "error_reason", "error_description", "error_message"]) cleaned.delete(key);
    setSearchParams(cleaned, { replace: true });
    if (!result) return;
    if (result.ok === false) {
      toast.error(result.message);
      return;
    }
    setExchanging(true);
    exchangeCode(result.code, result.redirectUri)
      .then((response) => setTicket(response.ticket))
      .catch((err) => toast.error((err as Error).message))
      .finally(() => setExchanging(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  const pages = status?.pages ?? [];
  const canEdit = !!status?.manager;

  const confirmDisconnect = async () => {
    if (!toDisconnect) return;
    const name = toDisconnect.page_name ?? toDisconnect.page_id;
    try {
      await actions.disconnect.mutateAsync(toDisconnect.page_id);
      toast.success(`${name} desligada das publicações.`);
      setToDisconnect(null);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Facebook className="h-4 w-4 text-[#1877F2]" />
          Páginas para publicar
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          {pages.length
            ? "O FastCRM publica nestas Páginas do Facebook e nas contas de Instagram que lhes estão ligadas."
            : "Ligue uma Página do Facebook para publicar e agendar publicações no Facebook e no Instagram."}
        </p>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading && (
          <div className="space-y-2" aria-busy="true" aria-label="A carregar as Páginas ligadas">
            <Skeleton className="h-12 w-full" />
          </div>
        )}
        {isError && (
          <Alert variant="destructive">
            <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
              <span>{(error as Error)?.message ?? "Não foi possível verificar a ligação."}</span>
              <Button variant="outline" size="sm" onClick={() => refetch()}>Tentar de novo</Button>
            </AlertDescription>
          </Alert>
        )}
        {exchanging && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <Loader2 className="h-4 w-4 animate-spin" />
            A concluir a ligação ao Facebook…
          </p>
        )}
        {pages.map((page) => (
          <div key={page.page_id} className="flex items-center justify-between gap-2 rounded-md border p-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{page.page_name ?? page.page_id}</p>
              <p className="truncate text-xs text-muted-foreground">
                {page.ig_username ? `Instagram: @${page.ig_username}` : page.ig_user_id ? "Instagram ligado" : "Sem Instagram ligado"}
              </p>
              {page.last_error && <p className="text-xs text-destructive">{page.last_error}</p>}
            </div>
            {canEdit && (
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10 shrink-0 sm:h-8 sm:w-8"
                aria-label={`Desligar a Página ${page.page_name ?? page.page_id}`}
                onClick={() => setToDisconnect(page)}
              >
                <Unplug className="h-4 w-4 text-muted-foreground" />
              </Button>
            )}
          </div>
        ))}
        {status && !status.oauth && (
          <Alert>
            <AlertDescription>A ligação para publicar ainda não está disponível nesta instalação.</AlertDescription>
          </Alert>
        )}
        {status && canEdit && status.oauth && (
          <>
            <Button
              variant={pages.length ? "ghost" : "default"}
              size="sm"
              disabled={!workspaceId || exchanging}
              onClick={() => status.oauth && workspaceId && startSocialPublishingLogin(status.oauth, workspaceId)}
            >
              <Facebook className="mr-2 h-4 w-4" />
              {pages.length ? "Ligar outra Página para publicar" : "Ligar Página para publicar"}
            </Button>
            <p className="text-xs text-muted-foreground">
              Abre o Facebook só para autorizar as publicações (não mexe nos leads nem nas mensagens). No fim, escolha as Páginas desta organização.
            </p>
          </>
        )}
        {status && !canEdit && (
          <p className="text-xs text-muted-foreground">
            Só os gestores da organização podem ligar ou desligar Páginas.
          </p>
        )}
      </CardContent>

      <SocialPagesDialog ticket={ticket} onClose={() => setTicket(null)} />

      <AlertDialog open={!!toDisconnect} onOpenChange={(open) => !open && setToDisconnect(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desligar {toDisconnect?.page_name ?? "esta Página"}?</AlertDialogTitle>
            <AlertDialogDescription>
              O FastCRM deixa de poder publicar nesta Página e na conta de Instagram que lhe está ligada. As publicações
              agendadas para esta Página não serão publicadas. Os leads e as mensagens não são afetados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actions.disconnect.isPending}>Manter ligada</AlertDialogCancel>
            <AlertDialogAction
              disabled={actions.disconnect.isPending}
              onClick={(event) => {
                event.preventDefault();
                void confirmDisconnect();
              }}
            >
              {actions.disconnect.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Desligar Página
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

/** Depois do login: escolher as Páginas desta organização. Cada Página publica por uma só organização. */
function SocialPagesDialog({ ticket, onClose }: { ticket: string | null; onClose: () => void }) {
  const actions = useSocialPublishingActions();
  const [pages, setPages] = useState<SocialPageChoice[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { listPages } = actions;

  useEffect(() => {
    if (!ticket) return;
    let active = true;
    setPages(null);
    setError(null);
    setNotice(null);
    setSelected([]);
    listPages(ticket)
      .then((result) => {
        if (!active) return;
        setPages(result.pages);
        setNotice(result.notice ?? null);
        setSelected(result.pages.filter((page) => page.linkedHere && !page.linkedElsewhere).map((page) => page.id));
      })
      .catch((err) => active && setError((err as Error).message));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticket]);

  const submit = async () => {
    if (!ticket || !selected.length) return;
    try {
      const result = await actions.connectPages.mutateAsync({ ticket, pageIds: selected });
      for (const item of result.results) {
        const name = item.name ?? item.id;
        if (item.ok) toast.success(`${name} ligada`, { description: item.message ?? "Já pode publicar e agendar nesta Página." });
        else toast.error(`${name}: não foi possível ligar`, { description: item.message });
      }
      onClose();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <Dialog open={!!ticket} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Páginas desta organização</DialogTitle>
          <DialogDescription>
            Escolha as Páginas em que o FastCRM pode publicar. Cada Página só pode publicar por uma organização.
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <p className="text-sm text-destructive" role="alert">{error}</p>
        ) : !pages ? (
          <div className="flex items-center justify-center gap-2 py-4 text-sm text-muted-foreground" role="status">
            <Loader2 className="h-5 w-5 animate-spin" />
            A procurar as suas Páginas…
          </div>
        ) : pages.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {notice ?? "A conta do Facebook usada não gere nenhuma Página, ou não autorizou nenhuma. Repita a ligação e escolha as Páginas no ecrã do Facebook."}
          </p>
        ) : (
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {notice && <p className="text-xs text-muted-foreground">{notice}</p>}
            {pages.map((page) => (
              <label
                key={page.id}
                className={`flex items-center gap-3 rounded-md border p-3 ${page.linkedElsewhere ? "opacity-60" : "cursor-pointer"}`}
              >
                <Checkbox
                  checked={selected.includes(page.id)}
                  disabled={page.linkedElsewhere}
                  onCheckedChange={(checked) =>
                    setSelected((prev) => (checked ? [...prev.filter((id) => id !== page.id), page.id] : prev.filter((id) => id !== page.id)))
                  }
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{page.name ?? page.id}</p>
                  <p className="text-xs text-muted-foreground">
                    {page.igUsername ? `Instagram: @${page.igUsername}` : "Sem Instagram ligado"}
                    {page.linkedHere && !page.linkedElsewhere ? " · já ligada aqui" : ""}
                  </p>
                  {page.linkedElsewhere && (
                    <p className="text-xs text-muted-foreground">
                      Já está ligada a outra organização. Desligue-a lá primeiro para a usar aqui.
                    </p>
                  )}
                </div>
              </label>
            ))}
          </div>
        )}
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose}>Agora não</Button>
          <Button disabled={!selected.length || actions.connectPages.isPending || !!error} onClick={submit}>
            {actions.connectPages.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {selected.length === 0 ? "Ligar Páginas" : selected.length === 1 ? "Ligar 1 Página" : `Ligar ${selected.length} Páginas`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
