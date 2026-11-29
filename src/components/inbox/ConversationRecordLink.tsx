import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link2, Search, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { useLinkConversationLead } from "@/hooks/useConversations";

type RecordMatch = { kind: "lead" | "contact"; id: string; name: string; detail: string | null };

/** Tira os caracteres com significado especial nos filtros do PostgREST e nos padrões ILIKE. */
const safeTerm = (value: string) => value.replace(/[%_,()*\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);

function useRecordSearch(term: string, mode: "exact" | "contains", enabled: boolean) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const clean = safeTerm(term);
  return useQuery({
    queryKey: ["conversation-record-search", currentWorkspace?.id, mode, clean],
    enabled: enabled && !!currentWorkspace?.id && clean.length >= 2,
    staleTime: 30_000,
    queryFn: async (): Promise<RecordMatch[]> => {
      const pattern = mode === "exact" ? clean : `%${clean}%`;
      const filter = mode === "exact" ? `name.ilike.${pattern}` : `name.ilike.${pattern},email.ilike.${pattern},phone.ilike.${pattern}`;
      const [leads, contacts] = await Promise.all([
        workspaceClient.from("leads").select("id, name, email, phone").eq("workspace_id", currentWorkspace!.id).is("archived_at", null).or(filter).limit(6),
        workspaceClient.from("contacts").select("id, name, email, phone").eq("workspace_id", currentWorkspace!.id).is("archived_at", null).or(filter).limit(6),
      ]);
      const map = (kind: RecordMatch["kind"]) => (row: any): RecordMatch => ({ kind, id: row.id, name: row.name || "Sem nome", detail: row.email || row.phone || null });
      return [...(contacts.data ?? []).map(map("contact")), ...(leads.data ?? []).map(map("lead"))];
    },
  });
}

/**
 * Conversa sem ficha: sugere quem tem o mesmo nome no CRM («Será a Ana Silva?») e deixa procurar
 * um lead/contacto existente para ligar. A ligação fica guardada para as conversas seguintes da pessoa.
 */
export function ConversationRecordLink({ conversationId, personName }: { conversationId: string; personName: string | null }) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const link = useLinkConversationLead();
  const suggestions = useRecordSearch(personName ?? "", "exact", !!personName);
  const results = useRecordSearch(term, "contains", open);

  const connect = (match: RecordMatch) => {
    link.mutate(
      { conversationId, ...(match.kind === "lead" ? { leadId: match.id } : { contactId: match.id }) },
      {
        onSuccess: () => { toast.success(`Conversa ligada a ${match.name}`); setOpen(false); },
        onError: () => toast.error("Não foi possível ligar a conversa a esta ficha"),
      },
    );
  };
  // Só sugere quando há uma única pessoa com este nome; com várias, a escolha faz-se na pesquisa.
  const suggestion = suggestions.data?.length === 1 ? suggestions.data[0] : null;

  return (
    <>
      {suggestion && (
        <Button variant="outline" size="sm" className="h-5 text-[10px] px-2 gap-1 border-primary/40" disabled={link.isPending}
          onClick={() => connect(suggestion)} title={`Ligar esta conversa ${suggestion.kind === "lead" ? "ao lead" : "ao contacto"} ${suggestion.name}`}>
          <UserCheck className="w-3 h-3" />
          Será {suggestion.name}? Ligar
        </Button>
      )}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="h-5 text-[10px] px-2 gap-1">
            <Link2 className="w-3 h-3" />
            Ligar a existente
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 p-3 space-y-2">
          <div className="relative">
            <Search className="absolute left-2 top-2.5 w-4 h-4 text-muted-foreground" />
            <Input autoFocus value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Nome, email ou telefone" className="pl-8 h-9" />
          </div>
          <div className="max-h-64 overflow-y-auto space-y-1">
            {safeTerm(term).length < 2 ? (
              <p className="text-xs text-muted-foreground px-1 py-2">Escreva pelo menos 2 letras para procurar um lead ou contacto.</p>
            ) : results.isLoading ? (
              <p className="text-xs text-muted-foreground px-1 py-2">A procurar…</p>
            ) : !results.data?.length ? (
              <p className="text-xs text-muted-foreground px-1 py-2">Nenhum lead ou contacto encontrado. Use «Criar Lead».</p>
            ) : results.data.map((match) => (
              <button key={`${match.kind}-${match.id}`} type="button" disabled={link.isPending} onClick={() => connect(match)}
                className="w-full text-left rounded-md px-2 py-1.5 hover:bg-muted disabled:opacity-50">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium truncate">{match.name}</span>
                  <span className="text-[10px] text-muted-foreground flex-shrink-0">{match.kind === "lead" ? "Lead" : "Contacto"}</span>
                </div>
                {match.detail && <div className="text-xs text-muted-foreground truncate">{match.detail}</div>}
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
}
