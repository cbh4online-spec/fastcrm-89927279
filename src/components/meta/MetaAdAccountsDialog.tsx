import { useEffect, useState } from "react";
import { useNavigate } from "@/lib/router-compat";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { type MetaAdAccountChoice, useMetaAdAccountsAction } from "@/hooks/useMetaAdAccounts";

/**
 * Depois do «Ligar com o Facebook»: escolher as contas de anúncios desta organização, para o
 * investimento e as leads de cada campanha entrarem sozinhos na página «Anúncios».
 * Cada conta fica numa só organização (como as Páginas).
 */
export function MetaAdAccountsDialog({ ticket, onClose }: { ticket: string | null; onClose: () => void }) {
  const actions = useMetaAdAccountsAction();
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState<MetaAdAccountChoice[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { list } = actions;

  useEffect(() => {
    if (!ticket) return;
    setAccounts(null);
    setError(null);
    list(ticket)
      .then((result) => {
        setAccounts(result.accounts);
        setSelected(result.accounts.filter((account) => account.linkedHere).map((account) => account.id));
      })
      .catch((err) => setError((err as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticket]);

  const submit = async () => {
    if (!ticket || !selected.length) return;
    try {
      const result = await actions.connect.mutateAsync({ ticket, accountIds: selected });
      for (const item of result.results) {
        const name = item.name ?? item.id;
        if (item.ok) toast.success(`${name} ligada`, { description: item.message ?? "O investimento e as leads das campanhas passam a entrar sozinhos." });
        else toast.error(`${name}: não foi possível ligar`, { description: item.message });
      }
      onClose();
      if (result.ok) navigate("/dashboard/meta/anuncios");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };


  return (
    <Dialog open={!!ticket} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Contas de anúncios desta organização</DialogTitle>
          <DialogDescription>
            Escolha as contas cujo investimento e resultados devem aparecer em Leads → Anúncios. O FastCRM lê-os sozinho de hora a hora.
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : accounts && accounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">A conta do Facebook usada não tem acesso a nenhuma conta de anúncios.</p>
        ) : !accounts ? (
          <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
        ) : (
          <div className="max-h-80 space-y-2 overflow-y-auto">
            {accounts.map((account) => (
              <label key={account.id} className={`flex items-center gap-3 rounded-md border p-2 ${account.linkedElsewhere ? "opacity-60" : "cursor-pointer"}`}>
                <Checkbox
                  checked={selected.includes(account.id)}
                  disabled={account.linkedElsewhere}
                  onCheckedChange={(checked) => setSelected((prev) => checked ? [...prev, account.id] : prev.filter((id) => id !== account.id))}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{account.name ?? account.id}</p>
                  <p className="text-xs text-muted-foreground">
                    act_{account.id}{account.currency ? ` · ${account.currency}` : ""}{!account.active ? " · inativa" : ""}
                    {account.linkedElsewhere ? " · já ligada a outra organização" : account.linkedHere ? " · já ligada aqui" : ""}
                  </p>
                </div>
              </label>
            ))}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Agora não</Button>
          <Button disabled={!selected.length || actions.connect.isPending || !!error} onClick={submit}>
            {actions.connect.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Ligar {selected.length || ""} {selected.length === 1 ? "conta" : "contas"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
