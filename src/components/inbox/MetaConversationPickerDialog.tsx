import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@/lib/router-compat";
import { Facebook, Instagram, Loader2, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { latestInboundByConversation, metaReplyWindow, metaReplyWindowLabel } from "@/lib/inbox/metaReplyWindow";
import { normalizeSearchTerm } from "@/lib/search/normalize";

export type MetaPickerChannel = "instagram" | "messenger";

const CHANNELS: Record<MetaPickerChannel, { label: string; dbChannels: string[]; icon: typeof Instagram }> = {
  instagram: { label: "Instagram", dbChannels: ["instagram"], icon: Instagram },
  // Conversas antigas podem ter ficado com o canal «facebook».
  messenger: { label: "Messenger", dbChannels: ["messenger", "facebook"], icon: Facebook },
};

type Row = {
  id: string;
  channel: string;
  last_message_at: string | null;
  last_message_preview: string | null;
  channel_metadata: Record<string, unknown> | null;
  lead: { name: string | null } | { name: string | null }[] | null;
  contact: { name: string | null } | { name: string | null }[] | null;
};

const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? v[0] ?? null : v);

function rowName(row: Row): string {
  const meta = row.channel_metadata ?? {};
  const username = typeof meta["instagram_username"] === "string" ? `@${meta["instagram_username"]}` : null;
  return (
    one(row.contact)?.name ||
    one(row.lead)?.name ||
    (typeof meta["from_name"] === "string" ? meta["from_name"] : null) ||
    (typeof meta["contact_name"] === "string" ? meta["contact_name"] : null) ||
    username ||
    "Sem nome"
  );
}

/**
 * A Meta não deixa iniciar DMs novas: o «Nova Mensagem» do Instagram e do Messenger abre aqui as
 * conversas desse canal, com as que ainda estão dentro das 24 horas em primeiro lugar.
 */
export function MetaConversationPickerDialog({
  channel,
  connected,
  onOpenChange,
  onPick,
}: {
  channel: MetaPickerChannel | null;
  connected: boolean;
  onOpenChange: (open: boolean) => void;
  onPick?: ((conversationId: string) => void) | undefined;
}) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const [search, setSearch] = useState("");
  const config = channel ? CHANNELS[channel] : null;

  const { data, isLoading, error } = useQuery({
    queryKey: ["conversations", currentWorkspace?.id, "meta-picker", channel],
    enabled: !!currentWorkspace && !!config,
    queryFn: async () => {
      const { data: rows, error: convError } = await workspaceClient
        .from("conversations")
        .select("id, channel, last_message_at, last_message_preview, channel_metadata, lead:leads(name), contact:contacts(name)")
        .eq("workspace_id", currentWorkspace!.id)
        .in("channel", config!.dbChannels)
        .order("last_message_at", { ascending: false, nullsFirst: false })
        .limit(60);
      if (convError) throw convError;
      const conversations = (rows ?? []) as unknown as Row[];
      if (!conversations.length) return [];

      // Só as mensagens recebidas das últimas 24 h decidem a janela; o resto fica «mais de 24 h».
      const since = new Date(Date.now() - 24 * 3_600_000).toISOString();
      const { data: inbound } = await workspaceClient
        .from("messages")
        .select("conversation_id, sent_at")
        .in("conversation_id", conversations.map((c) => c.id))
        .eq("direction", "inbound")
        .gte("sent_at", since)
        .order("sent_at", { ascending: false })
        .limit(500);
      const latest = latestInboundByConversation((inbound ?? []) as Array<{ conversation_id: string; sent_at: string | null }>);
      const now = new Date();
      return conversations
        .map((row) => {
          const lastInbound = latest.get(row.id) ?? null;
          const window = lastInbound ? metaReplyWindow(lastInbound, now) : ({ open: false, reason: "expired" } as const);
          return { row, name: rowName(row), window };
        })
        .sort((a, b) => Number(b.window.open) - Number(a.window.open));
    },
  });

  const filtered = useMemo(() => {
    const term = normalizeSearchTerm(search.trim().toLowerCase());
    if (!term) return data ?? [];
    return (data ?? []).filter((item) =>
      normalizeSearchTerm(`${item.name} ${item.row.last_message_preview ?? ""}`.toLowerCase()).includes(term),
    );
  }, [data, search]);

  const openCount = (data ?? []).filter((item) => item.window.open).length;
  const Icon = config?.icon ?? Instagram;

  return (
    <Dialog open={!!channel} onOpenChange={(open) => { if (!open) setSearch(""); onOpenChange(open); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon className="h-5 w-5" /> Responder no {config?.label}
          </DialogTitle>
          <DialogDescription>
            A Meta não deixa começar conversas novas por mensagem direta. Só pode responder a quem lhe escreveu,
            até 24 horas depois da última mensagem dessa pessoa. Escolha a conversa a abrir.
          </DialogDescription>
        </DialogHeader>

        {!connected && (
          <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
            Nenhuma Página com mensagens do {config?.label} está ligada neste workspace, por isso as respostas não
            vão sair.{" "}
            <Button asChild variant="link" className="h-auto p-0">
              <Link to="/dashboard/meta/lead-forms" onClick={() => onOpenChange(false)}>Ligar em Meta → Formulários</Link>
            </Button>
          </div>
        )}

        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-8" placeholder="Procurar por nome ou mensagem" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {!isLoading && !error && (
          <p className="text-xs text-muted-foreground">
            {openCount === 1 ? "1 conversa ainda aceita resposta." : `${openCount} conversas ainda aceitam resposta.`}
          </p>
        )}

        <ScrollArea className="max-h-[360px]">
          {isLoading ? (
            <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
          ) : error ? (
            <p className="py-6 text-center text-sm text-destructive">Não foi possível carregar as conversas. Tente de novo.</p>
          ) : filtered.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {search ? "Nenhuma conversa encontrada." : `Ainda não há conversas do ${config?.label}.`}
            </p>
          ) : (
            <div className="space-y-1 pr-2">
              {filtered.map(({ row, name, window }) => (
                <button
                  key={row.id}
                  type="button"
                  className="flex w-full items-start gap-3 rounded-md px-2 py-2 text-left hover:bg-muted/60"
                  onClick={() => { onPick?.(row.id); onOpenChange(false); }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{name}</div>
                    <div className="truncate text-xs text-muted-foreground">{row.last_message_preview || "—"}</div>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn("shrink-0 text-[10px]", window.open ? "border-green-500/40 text-green-600" : "text-muted-foreground")}
                  >
                    {metaReplyWindowLabel(window)}
                  </Badge>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
