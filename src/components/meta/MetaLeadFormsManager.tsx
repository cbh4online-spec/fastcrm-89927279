import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Download, Facebook, KeyRound, Link2, Loader2, RefreshCw, ShieldCheck, Unplug } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { MetaAdAccountsDialog } from "@/components/meta/MetaAdAccountsDialog";
import { useMetaAdAccountsAction } from "@/hooks/useMetaAdAccounts";
import {
  type MetaLeadAdsStatus,
  type MetaLeadForm,
  type MetaLeadPage,
  useMetaLeadAdsAction,
  useMetaLeadAdsStatus,
  useMetaLeadsReconcile,
  type MetaAccessWarning,
} from "@/hooks/useMetaLeadAds";

type PageChoice = { id: string; name: string | null };
type ConnectResult = {
  ok?: boolean | undefined;
  needsSelection?: boolean | undefined;
  pages?: PageChoice[] | undefined;
  ticket?: string | undefined;
  results?: { pageId: string; name: string | null; ok: boolean; message?: string | undefined; forms?: number | undefined }[] | undefined;
  /** Páginas (desta ou de outras organizações do utilizador) que ficaram sem acesso depois desta autorização. */
  accessWarnings?: MetaAccessWarning[] | undefined;
  /** Avisos do servidor (ex.: Página reservada a outro workspace), mostrados tal como chegam. */
  notices?: string[] | undefined;
};
type ImportResult = { imported: number; duplicates: number; ignored: number; failed: number; followups?: number | undefined };

const parseTags = (value: string) =>
  [...new Set(value.split(",").map((tag) => tag.trim()).filter(Boolean))].slice(0, 10);

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon", dateStyle: "short", timeStyle: "short" }) : "—";

/** Campo de etiquetas separado por vírgulas; guarda ao sair do campo se tiver mudado. */
function TagsInput({ value, disabled, onSave, label }: { value: string[]; disabled: boolean; onSave: (tags: string[]) => void; label: string }) {
  const [draft, setDraft] = useState(value.join(", "));
  return (
    <Input
      aria-label={label}
      value={draft}
      disabled={disabled}
      placeholder="ex.: myMIA, Free"
      className="h-8 min-w-[160px]"
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        const tags = parseTags(draft);
        if (tags.join("|") !== value.join("|")) onSave(tags);
      }}
    />
  );
}

const OAUTH_STATE_KEY = "meta-lead-ads-oauth";
const OAUTH_RETURN_PATH = "/dashboard/meta/lead-forms";

/** Aviso que fica no ecrã até ser fechado: as Páginas desmarcadas no Facebook deixam de enviar leads. */
function showAccessWarnings(warnings: MetaAccessWarning[] | undefined) {
  if (!warnings?.length) return;
  const list = warnings.map((item) => `${item.name ?? item.pageId}${item.workspace ? ` (${item.workspace})` : ""}`).join(", ");
  toast.error(`Atenção: ${warnings.length === 1 ? "esta Página ficou" : "estas Páginas ficaram"} sem acesso e os leads deixam de entrar: ${list}`, {
    description: "No ecrã do Facebook ficaram desmarcadas. Volte a «Ligar com o Facebook», carregue em «Editar definições» e selecione também estas Páginas.",
    duration: Infinity,
  });
}

/** Avisos do servidor que não impedem a ligação (ex.: a Página ENSI só pode ser ligada no PHARLISS). */
function showNotices(notices: string[] | undefined) {
  for (const notice of notices ?? []) toast.warning(notice, { duration: 15000 });
}

function showConnectResults(result: ConnectResult) {
  showAccessWarnings(result.accessWarnings);
  showNotices(result.notices);
  for (const item of result.results ?? []) {
    const name = item.name ?? item.pageId;
    if (item.ok) toast.success(`${name} ligada`, { description: item.message ?? `${item.forms ?? 0} formulário(s) encontrados.` });
    else toast.error(`${name}: não foi possível ligar`, { description: item.message });
  }
}

/** Abre o ecrã de autorização da Meta; o `state` fica neste browser para validar o regresso. */
function startFacebookLogin(oauth: NonNullable<MetaLeadAdsStatus["oauth"]>, workspaceId: string) {
  const state = crypto.randomUUID();
  // localStorage (não sessionStorage): o Facebook pode devolver noutro separador (passkey, 2FA, app).
  // Expira em 15 minutos e é apagado no regresso.
  localStorage.setItem(OAUTH_STATE_KEY, JSON.stringify({ state, workspaceId, at: Date.now() }));
  const url = new URL(`https://www.facebook.com/${oauth.graphVersion}/dialog/oauth`);
  url.searchParams.set("client_id", oauth.appId);
  url.searchParams.set("redirect_uri", `${window.location.origin}${OAUTH_RETURN_PATH}`);
  url.searchParams.set("state", state);
  url.searchParams.set("response_type", "code");
  if (oauth.configId) url.searchParams.set("config_id", oauth.configId);
  else url.searchParams.set("scope", oauth.scopes.join(","));
  window.location.assign(url.toString());
}

type OAuthSelection = { ticket: string; pages: PageChoice[] };

function ConnectDialog({ open, onOpenChange, selection }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Autorização «Ligar com o Facebook» com várias Páginas, à espera da escolha. */
  selection: OAuthSelection | null;
}) {
  const connect = useMetaLeadAdsAction<ConnectResult>();
  const [token, setToken] = useState("");
  const [tokenChoices, setTokenChoices] = useState<PageChoice[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const choices = selection?.pages ?? tokenChoices;

  const close = () => {
    setToken("");
    setTokenChoices(null);
    setSelected([]);
    onOpenChange(false);
  };

  const submit = async (pageIds?: string[]) => {
    try {
      const result = await connect.mutateAsync(
        selection ? { action: "connect", ticket: selection.ticket, pageIds } : { action: "connect", token: token.trim(), pageIds },
      );
      if (result.needsSelection && result.pages) {
        showNotices(result.notices);
        setTokenChoices(result.pages);
        setSelected([]);
        return;
      }
      showConnectResults(result);
      if (result.ok) close();
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{selection ? "Escolher Páginas" : "Ligar Página com token"}</DialogTitle>
          <DialogDescription className={selection ? "sr-only" : undefined}>
            Cole um token de acesso da Meta com as permissões <code>leads_retrieval</code>, <code>pages_manage_metadata</code>,{" "}
            <code>pages_show_list</code> e <code>pages_read_engagement</code>. O token fica guardado no servidor e nunca volta a ser mostrado.
          </DialogDescription>
        </DialogHeader>

        {choices ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Tem acesso a várias Páginas. Escolha as que quer ligar a esta organização:</p>
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {choices.map((page) => (
                <label key={page.id} className="flex cursor-pointer items-center gap-3 rounded-md border p-3 text-sm">
                  <Checkbox
                    checked={selected.includes(page.id)}
                    onCheckedChange={(checked) =>
                      setSelected((current) => (checked ? [...current, page.id] : current.filter((id) => id !== page.id)))}
                  />
                  <span className="font-medium">{page.name ?? page.id}</span>
                  <span className="ml-auto text-xs text-muted-foreground">{page.id}</span>
                </label>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="meta-lead-token">Token de acesso</Label>
            <Input
              id="meta-lead-token"
              type="password"
              autoComplete="off"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="EAA…"
            />
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={close}>Cancelar</Button>
          {choices ? (
            <Button disabled={!selected.length || connect.isPending} onClick={() => submit(selected)}>
              {connect.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Ligar {selected.length || ""} Página{selected.length === 1 ? "" : "s"}
            </Button>
          ) : (
            <Button disabled={token.trim().length < 20 || connect.isPending} onClick={() => submit()}>
              {connect.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Continuar
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PageCard({ page, forms, manager }: { page: MetaLeadPage; forms: MetaLeadForm[]; manager: boolean }) {
  const action = useMetaLeadAdsAction();
  const importLeads = useMetaLeadAdsAction<ImportResult>();
  const [importing, setImporting] = useState<string | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);
  const expiresSoon = page.token_expires_at && new Date(page.token_expires_at).getTime() - Date.now() < 7 * 86_400_000;

  const run = (input: Parameters<typeof action.mutate>[0], success: string) =>
    action.mutate(input, {
      onSuccess: () => toast.success(success),
      onError: (error) => toast.error((error as Error).message),
    });

  const runImport = (form: MetaLeadForm) => {
    setImporting(form.form_id);
    importLeads.mutate({ action: "import_leads", formId: form.form_id }, {
      onSuccess: (result) =>
        toast.success(`${result.imported} lead(s) importados`, {
          description: `${result.duplicates} já existiam, ${result.ignored} sem contacto válido${result.failed ? `, ${result.failed} falharam` : ""}.`
            + (result.followups ? ` Seguimento em falta criado para ${result.followups} lead(s).` : ""),
        }),
      onError: (error) => toast.error((error as Error).message),
      onSettled: () => setImporting(null),
    });
  };

  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base">{page.page_name ?? `Página ${page.page_id}`}</CardTitle>
            <CardDescription>ID {page.page_id} · ligada em {formatDate(page.subscribed_at ?? page.created_at)}</CardDescription>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge variant="secondary">Leads dos anúncios</Badge>
              {page.messaging_enabled ? (
                <>
                  <Badge variant="secondary">Mensagens do Messenger</Badge>
                  {page.instagram_username && <Badge variant="secondary">Mensagens do Instagram @{page.instagram_username}</Badge>}
                </>
              ) : (
                <Badge variant="outline">Mensagens por ligar — volte a «Ligar com o Facebook»</Badge>
              )}
            </div>
          </div>
          {manager && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={action.isPending}
                onClick={() => run({ action: "sync_forms", pageId: page.page_id }, "Formulários atualizados")}>
                <RefreshCw className="mr-2 h-4 w-4" />Atualizar formulários
              </Button>
              <Button variant="outline" size="sm" onClick={() => setConfirmDisconnect(true)}>
                <Unplug className="mr-2 h-4 w-4" />Desligar
              </Button>
            </div>
          )}
        </div>
        {expiresSoon && (
          <Alert variant="destructive">
            <AlertTitle>O acesso a esta Página expira em {formatDate(page.token_expires_at)}</AlertTitle>
            <AlertDescription>Volte a ligar a Página com um token novo para os leads continuarem a entrar.</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-md border bg-muted/30 p-3">
          <label className="flex items-center gap-3 text-sm">
            <Switch
              checked={page.accept_all_forms}
              disabled={!manager || action.isPending}
              onCheckedChange={(checked) =>
                run({ action: "update_page", pageId: page.page_id, acceptAllForms: checked },
                  checked ? "Formulários novos passam a entrar automaticamente" : "Formulários novos ficam à espera de ativação")}
            />
            Receber automaticamente os formulários novos desta Página
          </label>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Etiquetas em todos os leads:</span>
            <TagsInput
              label="Etiquetas da Página"
              value={page.default_tags ?? []}
              disabled={!manager}
              onSave={(tags) => run({ action: "update_page", pageId: page.page_id, defaultTags: tags }, "Etiquetas guardadas")}
            />
          </div>
        </div>
        <div className="space-y-3 rounded-md border bg-muted/30 p-3">
          <p className="text-sm font-medium">Quando chega um lead</p>
          <label className="flex flex-wrap items-center gap-3 text-sm">
            <Switch
              checked={page.create_task ?? true}
              disabled={!manager || action.isPending}
              onCheckedChange={(checked) =>
                run({ action: "update_page", pageId: page.page_id, createTask: checked },
                  checked ? "Passa a criar uma tarefa por lead" : "Deixa de criar tarefas")}
            />
            Criar tarefa «Responder ao lead» para o responsável, com prazo de
            <select
              aria-label="Prazo da tarefa"
              className="h-8 rounded-md border bg-background px-2 text-sm"
              value={page.task_due_hours ?? 1}
              disabled={!manager || action.isPending || !(page.create_task ?? true)}
              onChange={(event) =>
                run({ action: "update_page", pageId: page.page_id, taskDueHours: Number(event.target.value) }, "Prazo guardado")}
            >
              {[1, 2, 4, 24, 48].map((hours) => (
                <option key={hours} value={hours}>{hours === 1 ? "1 hora" : `${hours} horas`}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-3 text-sm">
            <Switch
              checked={page.check_contacts ?? true}
              disabled={!manager || action.isPending}
              onCheckedChange={(checked) =>
                run({ action: "update_page", pageId: page.page_id, checkContacts: checked },
                  checked ? "Passa a assinalar quem já é contacto" : "Deixa de verificar os contactos")}
            />
            Assinalar no lead quando a pessoa já existe nos Contactos
          </label>
          <label className="flex items-center gap-3 text-sm">
            <Switch
              checked={page.create_opportunity ?? false}
              disabled={!manager || action.isPending}
              onCheckedChange={(checked) =>
                run({ action: "update_page", pageId: page.page_id, createOpportunity: checked },
                  checked ? "Passa a criar uma oportunidade por lead" : "Deixa de criar oportunidades")}
            />
            Criar oportunidade na primeira etapa do funil predefinido
          </label>
        </div>
      </CardHeader>
      <CardContent>
        {forms.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Esta Página ainda não tem formulários. Assim que criar um anúncio com formulário, ele aparece aqui.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Formulário</th>
                  <th className="py-2 pr-4 font-medium">Recebe leads</th>
                  <th className="py-2 pr-4 font-medium">Etiquetas</th>
                  <th className="py-2 pr-4 font-medium">Leads</th>
                  <th className="py-2 pr-4 font-medium">Último lead</th>
                  <th className="py-2 font-medium" />
                </tr>
              </thead>
              <tbody>
                {forms.map((form) => (
                  <tr key={form.form_id} className="border-b last:border-0">
                    <td className="py-2 pr-4">
                      <div className="font-medium">{form.form_name ?? `Formulário ${form.form_id}`}</div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {form.form_id}
                        {form.form_status && form.form_status !== "ACTIVE" && <Badge variant="secondary">{form.form_status}</Badge>}
                      </div>
                    </td>
                    <td className="py-2 pr-4">
                      <Switch
                        aria-label={`Receber leads de ${form.form_name ?? form.form_id}`}
                        checked={form.enabled}
                        disabled={!manager || action.isPending}
                        onCheckedChange={(checked) =>
                          run({ action: "update_form", formId: form.form_id, enabled: checked }, checked ? "Formulário ativado" : "Formulário desativado")}
                      />
                    </td>
                    <td className="py-2 pr-4">
                      <TagsInput
                        label={`Etiquetas de ${form.form_name ?? form.form_id}`}
                        value={form.tags ?? []}
                        disabled={!manager}
                        onSave={(tags) => run({ action: "update_form", formId: form.form_id, tags }, "Etiquetas guardadas")}
                      />
                    </td>
                    <td className="py-2 pr-4 tabular-nums">{form.leads_count}</td>
                    <td className="py-2 pr-4 whitespace-nowrap">{formatDate(form.last_lead_at)}</td>
                    <td className="py-2 text-right">
                      {manager && (
                        <Button variant="ghost" size="sm" disabled={!form.enabled || importing !== null} onClick={() => runImport(form)}>
                          {importing === form.form_id
                            ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            : <Download className="mr-2 h-4 w-4" />}
                          Importar leads anteriores
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      <Dialog open={confirmDisconnect} onOpenChange={setConfirmDisconnect}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Desligar {page.page_name ?? "esta Página"}?</DialogTitle>
            <DialogDescription>
              Os leads dos anúncios desta Página deixam de entrar no CRM. Os leads já recebidos ficam como estão.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDisconnect(false)}>Cancelar</Button>
            <Button variant="destructive" disabled={action.isPending}
              onClick={() => action.mutate({ action: "disconnect", pageId: page.page_id }, {
                onSuccess: () => { toast.success("Página desligada"); setConfirmDisconnect(false); },
                onError: (error) => toast.error((error as Error).message),
              })}>
              Desligar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export function MetaLeadFormsManager() {
  const { data, isLoading, error } = useMetaLeadAdsStatus();
  const [connectOpen, setConnectOpen] = useState(false);
  const [selection, setSelection] = useState<OAuthSelection | null>(null);
  const [adsTicket, setAdsTicket] = useState<string | null>(null);
  const adsActions = useMetaAdAccountsAction();
  const { currentWorkspace } = useWorkspace();
  const oauthConnect = useMetaLeadAdsAction<ConnectResult>();
  const reconcile = useMetaLeadsReconcile();
  const handledReturn = useRef(false);
  const workspaceId = currentWorkspace?.id;
  const { mutateAsync: finishOAuth } = oauthConnect;

  // Regresso do ecrã de autorização da Meta: valida o `state` deste browser e conclui a ligação.
  useEffect(() => {
    if (!workspaceId || handledReturn.current) return;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const denied = params.get("error");
    if (!code && !denied) return;
    handledReturn.current = true;
    let saved: { state?: string | undefined; workspaceId?: string | undefined; at?: number | undefined; purpose?: string | undefined } = {};
    try {
      saved = JSON.parse(localStorage.getItem(OAUTH_STATE_KEY) ?? sessionStorage.getItem(OAUTH_STATE_KEY) ?? "{}");
      localStorage.removeItem(OAUTH_STATE_KEY);
      sessionStorage.removeItem(OAUTH_STATE_KEY);
      if (typeof saved.at === "number" && Date.now() - saved.at > 15 * 60 * 1000) saved = {};
    } catch {
      // sem estado guardado: o pedido é recusado abaixo
    }
    window.history.replaceState(null, "", OAUTH_RETURN_PATH);
    if (denied || !code) {
      toast.error("A ligação ao Facebook foi cancelada.");
      return;
    }
    if (!saved.state || saved.state !== params.get("state")) {
      toast.error("Não foi possível validar o regresso do Facebook. Tente ligar de novo.");
      return;
    }
    if (saved.workspaceId !== workspaceId) {
      toast.error("A organização mudou durante a ligação. Escolha a organização certa e ligue de novo.");
      return;
    }
    // Login só dos anúncios: troca o código e abre a escolha das contas de anúncios.
    if (saved.purpose === "ads") {
      adsActions.oauthAds(code, `${window.location.origin}${OAUTH_RETURN_PATH}`)
        .then((result) => setAdsTicket(result.ticket))
        .catch((error) => toast.error((error as Error).message));
      return;
    }
    finishOAuth({ action: "oauth_connect", code, redirectUri: `${window.location.origin}${OAUTH_RETURN_PATH}` })
      .then((result) => {
        if (result.needsSelection && result.pages && result.ticket) {
          showAccessWarnings(result.accessWarnings);
          showNotices(result.notices);
          setSelection({ ticket: result.ticket, pages: result.pages });
          setConnectOpen(true);
          return;
        }
        showConnectResults(result);
      })
      .catch((error) => toast.error((error as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, finishOAuth]);

  // Sem organização escolhida (ou sem sessão) não há pedido ao servidor: não é um erro de carregamento.
  if (!currentWorkspace) {
    return (
      <Alert>
        <AlertTitle>Escolha uma organização</AlertTitle>
        <AlertDescription>Inicie sessão e escolha a organização onde quer receber os leads dos anúncios.</AlertDescription>
      </Alert>
    );
  }
  if (isLoading) return <Skeleton className="h-64 w-full" />;
  if (error || !data) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Não foi possível carregar os formulários</AlertTitle>
        <AlertDescription>{(error as Error | null)?.message ?? "Tente de novo dentro de momentos."}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Formulários de anúncios (Lead Ads)</h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Ligue uma Página uma vez. A partir daí, quem preencher um formulário dos seus anúncios entra logo como lead no CRM,
            com as respostas nas notas. Anúncios novos na mesma Página não precisam de configuração.
          </p>
        </div>
        {data.manager && (
          <div className="flex flex-wrap gap-2">
            {data.oauth && (
              <Button disabled={oauthConnect.isPending} onClick={() => startFacebookLogin(data.oauth!, currentWorkspace.id)}>
                {oauthConnect.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Facebook className="mr-2 h-4 w-4" />}
                Ligar com o Facebook
              </Button>
            )}
            <Button variant="outline" onClick={() => { setSelection(null); setConnectOpen(true); }}>
              <KeyRound className="mr-2 h-4 w-4" />Ligar com token
            </Button>
            {data.pages.length > 0 && (
              <Button variant="outline" disabled={reconcile.isPending}
                onClick={() => reconcile.mutate(undefined, {
                  onSuccess: (result) => {
                    const recovered = (result.pages ?? []).reduce((total, page) => total + (page.counts?.recovered ?? 0), 0) + (result.ensi?.counts?.recovered ?? 0);
                    const broken = (result.pages ?? []).filter((page) => !page.ok).length + (result.ensi && !result.ensi.ok ? 1 : 0);
                    if (broken) toast.error(`${broken} Página(s) sem acesso à Meta`, { description: "Veja o aviso no topo desta página." });
                    else toast.success("Ligação à Meta verificada", { description: recovered ? `${recovered} lead(s) em falta foram recuperados.` : "Não faltava nenhum lead." });
                  },
                  onError: (error) => toast.error((error as Error).message),
                })}>
                {reconcile.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
                Verificar agora
              </Button>
            )}
          </div>
        )}
      </div>


      {data.manager && data.oauth && (
        <p className="text-xs text-muted-foreground max-w-3xl">
          No ecrã do Facebook, em «Editar definições», mantenha selecionadas <strong>todas</strong> as Páginas que já usa no FastCRM,
          incluindo as de outras organizações. As Páginas que ficarem desmarcadas deixam de enviar leads.
          O FastCRM verifica o acesso a cada 30 minutos e recupera sozinho os leads que tenham ficado para trás.
        </p>
      )}

      {(data.health ?? []).filter((item) => item.status === "error").map((item) => (
        <Alert key={item.page_id} variant="destructive">
          <AlertTitle>Os leads da Página {item.page_name ?? item.page_id} não estão a entrar</AlertTitle>
          <AlertDescription>
            A app FastCRM perdeu o acesso a esta Página no Facebook{item.failing_since ? ` (desde ${formatDate(item.failing_since)})` : ""}.
            Volte a «Ligar com o Facebook», carregue em «Editar definições» e selecione esta Página. Os leads em falta são recuperados automaticamente.
          </AlertDescription>
        </Alert>
      ))}

      {!data.configured && (
        <Alert variant="destructive">
          <AlertTitle>A ligação à Meta ainda não está configurada no servidor</AlertTitle>
          <AlertDescription>Fale com o administrador do FastCRM antes de ligar Páginas.</AlertDescription>
        </Alert>
      )}

      {data.pages.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <Link2 className="h-8 w-8 text-muted-foreground" />
            <p className="font-medium">Ainda não há Páginas ligadas</p>
            <p className="max-w-md text-sm text-muted-foreground">
              {data.manager
                ? "Ligue a Página do Facebook onde correm os seus anúncios para os leads começarem a entrar."
                : "Peça a um gestor desta organização para ligar a Página do Facebook."}
            </p>
          </CardContent>
        </Card>
      ) : (
        data.pages.map((page) => (
          <PageCard key={page.page_id} page={page} manager={data.manager}
            forms={data.forms.filter((form) => form.page_id === page.page_id)} />
        ))
      )}

      <ConnectDialog
        open={connectOpen}
        selection={selection}
        onOpenChange={(next) => { setConnectOpen(next); if (!next) setSelection(null); }}
      />
      <MetaAdAccountsDialog ticket={adsTicket} onClose={() => setAdsTicket(null)} />
    </div>
  );
}
