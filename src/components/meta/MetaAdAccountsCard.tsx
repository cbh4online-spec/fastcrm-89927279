import { toast } from "sonner";
import { Facebook, Loader2, RefreshCw, Unplug } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { startMetaAdsLogin, useMetaAdAccounts, useMetaAdAccountsAction, useMetaAdsOAuth } from "@/hooks/useMetaAdAccounts";

/**
 * Contas de anúncios da Meta desta organização: ligar (login só para a leitura de anúncios),
 * ver a última leitura, atualizar agora e desligar. Usado em Meta → Formulários e em Leads → Anúncios.
 */
export function MetaAdAccountsCard({ canEdit }: { canEdit: boolean }) {
  const { currentWorkspace } = useWorkspace();
  const { data: accounts = [], isLoading } = useMetaAdAccounts();
  const { data: adsLogin } = useMetaAdsOAuth();
  const actions = useMetaAdAccountsAction();
  const lastSync = accounts.map((account) => account.last_synced_at).filter(Boolean).sort().pop() ?? null;
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Facebook className="h-4 w-4 text-[#1877F2]" />
            Investimento automático (Meta Ads)
          </CardTitle>
          {accounts.length > 0 && canEdit && (
            <Button
              variant="outline"
              size="sm"
              disabled={actions.sync.isPending}
              onClick={() =>
                actions.sync.mutateAsync()
                  .then((result) => result.failed ? toast.error("Uma das contas não respondeu. Veja a mensagem na conta.") : toast.success("Investimento atualizado."))
                  .catch((error) => toast.error((error as Error).message))
              }
            >
              {actions.sync.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
              Atualizar agora
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {accounts.length
            ? `O gasto e as leads de cada campanha entram sozinhos de hora a hora${lastSync ? ` (última leitura: ${new Date(lastSync).toLocaleString("pt-PT", { timeZone: "Europe/Lisbon", dateStyle: "short", timeStyle: "short" })})` : ""}. A formação vem do nome da campanha.`
            : "Ligue a conta de anúncios para o investimento entrar sozinho, sem escrever valores."}
        </p>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
        {accounts.map((account) => (
          <div key={account.ad_account_id} className="flex items-center justify-between gap-2 rounded-md border p-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{account.name ?? `act_${account.ad_account_id}`}</p>
              <p className={`text-xs ${account.last_error ? "text-destructive" : "text-muted-foreground"}`}>
                {account.last_error ?? `act_${account.ad_account_id}${account.currency ? ` · ${account.currency}` : ""}`}
              </p>
            </div>
            {canEdit && (
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Desligar conta de anúncios"
                onClick={() => actions.disconnect.mutate(account.ad_account_id)}>
                <Unplug className="h-4 w-4 text-muted-foreground" />
              </Button>
            )}
          </div>
        ))}
        {canEdit && (
          <Button
            variant={accounts.length ? "ghost" : "default"}
            size="sm"
            disabled={!adsLogin?.oauth || !currentWorkspace}
            onClick={() => adsLogin?.oauth && currentWorkspace && startMetaAdsLogin(adsLogin.oauth, currentWorkspace.id)}
          >
            <Facebook className="mr-2 h-4 w-4" />
            {accounts.length ? "Ligar outra conta de anúncios" : "Ligar conta de anúncios"}
          </Button>
        )}
        {canEdit && (
          <p className="text-xs text-muted-foreground">
            Abre o Facebook só para autorizar a leitura dos anúncios (não mexe nas Páginas nem nos leads). No fim, escolha as contas desta organização.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
