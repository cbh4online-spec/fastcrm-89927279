import { openWhatsAppChat } from "@/lib/whatsapp/openWhatsAppChat";
import { ApprovedTemplateButton } from "@/components/whatsapp-pro/meta-templates/ApprovedTemplateButton";
import { normalizeSearchTerm } from "@/lib/search/normalize";
import { useState, useMemo } from "react";
import { Phone, Send, Loader2, Search, Users, User, RefreshCw, AlertCircle, CheckCircle2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  useSendWhatsAppZapi,
  useWhatsAppZapiGroups,
  useSyncWhatsAppZapiGroups,
  type WhatsAppZapiGroup,
} from "@/hooks/useWhatsAppZapi";
import { useWhatsAppZapiConnection } from "@/hooks/useWhatsAppZapiConnection";
import { useWhatsAppProviderInstance } from "@/hooks/useWhatsAppPro";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { supabase } from "@/integrations/supabase/client";

interface QuickWhatsAppZapiDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Chamado com a conversa da mensagem enviada, para o ecrã a abrir. */
  onConversationStarted?: ((conversationId: string) => void) | undefined;
}

function normalizePhone(input: string): string {
  return input.replace(/\D/g, "");
}

/** Grupos de que a instância saiu não podem ser escolhidos (o servidor recusa-os de qualquer forma). */
export function isZapiGroupSelectable(status: string | null | undefined): boolean {
  return !["LEFT", "REMOVED", "INACTIVE"].includes(String(status ?? "").toUpperCase());
}

export function describeZapiError(lastError: string | null, hasInstance: boolean): string {
  if (!hasInstance) return "WhatsApp ainda não foi configurado neste espaço de trabalho.";
  const e = (lastError ?? "").toLowerCase();
  if (e.includes("renew") || e.includes("subscription")) return "A subscrição do serviço WhatsApp expirou e precisa de ser renovada.";
  if (e.includes("client-token") || e.includes("token")) return "O token do serviço WhatsApp é inválido.";
  return "WhatsApp não está ligado.";
}

export function QuickWhatsAppZapiDialog({ open, onOpenChange, onConversationStarted }: QuickWhatsAppZapiDialogProps) {
  const { currentWorkspace } = useWorkspace();
  const { data: connection } = useWhatsAppZapiConnection();
  const { data: groups, isLoading: groupsLoading } = useWhatsAppZapiGroups();
  const sendMutation = useSendWhatsAppZapi();
  const syncMutation = useSyncWhatsAppZapiGroups();

  const [tab, setTab] = useState<"dm" | "group">("dm");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [groupSearch, setGroupSearch] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<WhatsAppZapiGroup | null>(null);

  const { data: providerInstance } = useWhatsAppProviderInstance();
  const isOfficialLine = providerInstance?.provider_name === "meta_cloud_api" && providerInstance.active;
  const isConnected = isOfficialLine || connection?.status === "connected";
  const disconnectReason = describeZapiError(connection?.last_error ?? null, !!connection);

  const openWhatsAppWeb = () => {
    const normalized = normalizePhone(phone);
    if (normalized.length < 8) {
      toast.error("Número inválido (incluir indicativo, ex: 351912345678)");
      return;
    }
    openWhatsAppChat(normalized, message.trim());
  };

  const filteredGroups = useMemo(() => {
    if (!groups) return [];
    if (!groupSearch) return groups;
    const q = groupSearch.toLowerCase();
    return groups.filter((g) =>
      (g.name ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(q)) || g.group_id.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(normalizeSearchTerm(q)),
    );
  }, [groups, groupSearch]);

  const reset = () => {
    setPhone("");
    setMessage("");
    setGroupSearch("");
    setSelectedGroup(null);
    setTab("dm");
  };

  const handleClose = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const handleSend = async () => {
    if (!message.trim()) {
      toast.error("Escreva uma mensagem");
      return;
    }
    if (tab === "dm") {
      const normalized = normalizePhone(phone);
      if (normalized.length < 8) {
        toast.error("Número inválido (incluir indicativo, ex: 351912345678)");
        return;
      }
      await sendMutation.mutateAsync({ phone: normalized, message: message.trim() });
      toast.success("Mensagem enviada");
      handleClose(false);
      // O envio não devolve a conversa: procura-se a deste número para a abrir.
      if (onConversationStarted && currentWorkspace?.id) {
        const { data: found } = await supabase
          .from("conversations")
          .select("id")
          .eq("workspace_id", currentWorkspace.id)
          .eq("channel", "whatsapp")
          .in("external_thread_id", [`+${normalized}`, normalized])
          .order("last_message_at", { ascending: false })
          .limit(1);
        if (found?.[0]?.id) onConversationStarted(found[0].id);
      }
    } else {
      if (!selectedGroup) {
        toast.error("Escolha um grupo");
        return;
      }
      await sendMutation.mutateAsync({ groupId: selectedGroup.group_id, message: message.trim() });
      toast.success(`Mensagem enviada ao grupo ${selectedGroup.name ?? ""}`.trim());
      handleClose(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5 text-green-500" />
            WhatsApp — Nova Mensagem
          </DialogTitle>
        </DialogHeader>

        {isOfficialLine && (
          <p className="text-sm text-muted-foreground">
            Envio pela linha oficial {String(providerInstance?.metadata?.["display_phone_number"] ?? "")}. Fora das 24 h após a última mensagem do cliente, a Meta só aceita modelos aprovados.
          </p>
        )}

        {!isConnected && (
          <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-sm text-amber-700 dark:text-amber-400 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p>
                {disconnectReason} Configure em <strong>Definições → Canais → WhatsApp</strong>.
              </p>
              {tab === "dm" && (
                <p>Enquanto isso, pode usar «Abrir no WhatsApp Web» e enviar manualmente.</p>
              )}
            </div>
          </div>
        )}

        <Tabs value={tab} onValueChange={(v) => setTab(v as "dm" | "group")} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="dm" className="gap-2">
              <User className="h-4 w-4" /> Contacto
            </TabsTrigger>
            <TabsTrigger value="group" className="gap-2">
              <Users className="h-4 w-4" /> Grupo
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dm" className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="zapi-phone">Número de telefone *</Label>
              <Input
                id="zapi-phone"
                placeholder="351912345678 (com indicativo)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                inputMode="tel"
              />
              <p className="text-xs text-muted-foreground">
                Apenas dígitos. Inclua o indicativo do país (ex: 351 para Portugal).
              </p>
            </div>
          </TabsContent>

          <TabsContent value="group" className="space-y-4 pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Pesquisar grupo..."
                  value={groupSearch}
                  onChange={(e) => setGroupSearch(e.target.value)}
                  className="pl-8"
                />
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => syncMutation.mutate()}
                disabled={syncMutation.isPending || !isConnected}
                className="gap-2 shrink-0"
              >
                {syncMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Sincronizar
              </Button>
            </div>

            <div className="border rounded-md">
              <ScrollArea className="h-[220px]">
                {groupsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : filteredGroups.length === 0 ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">
                    {groups && groups.length === 0
                      ? "Nenhum grupo. Clique em Sincronizar para importar."
                      : "Nenhum grupo encontrado."}
                  </div>
                ) : (
                  <div className="p-1">
                    {filteredGroups.map((g) => {
                      const active = selectedGroup?.id === g.id;
                      const unavailable = !isZapiGroupSelectable(g.status);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          disabled={unavailable}
                          title={unavailable ? "A instância WhatsApp já não está neste grupo." : undefined}
                          onClick={() => setSelectedGroup(g)}
                          className={cn(
                            "w-full flex items-center gap-3 px-3 py-2 text-left rounded-md transition-colors",
                            active ? "bg-primary/10" : "hover:bg-muted/50",
                            unavailable && "opacity-50 cursor-not-allowed hover:bg-transparent",
                          )}
                        >
                          <div className="h-8 w-8 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center shrink-0">
                            <Users className="h-4 w-4" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-medium truncate">
                              {g.name ?? g.group_id}
                            </div>
                            <div className="text-xs text-muted-foreground truncate">
                              {g.participants_count} participantes
                            </div>
                          </div>
                          {unavailable ? (
                            <Badge variant="outline" className="text-[10px] shrink-0">
                              Indisponível
                            </Badge>
                          ) : g.is_admin && (
                            <Badge variant="secondary" className="text-[10px] shrink-0">
                              Admin
                            </Badge>
                          )}
                          {active && (
                            <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
            </div>
          </TabsContent>
        </Tabs>

        <div className="space-y-2">
          <Label htmlFor="zapi-message">Mensagem *</Label>
          <Textarea
            id="zapi-message"
            placeholder="Escreva a sua mensagem..."
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleClose(false)}>
            Cancelar
          </Button>
          {!isConnected && tab === "dm" && (
            <Button
              variant="outline"
              onClick={openWhatsAppWeb}
              disabled={phone.trim().length === 0}
            >
              Abrir no WhatsApp Web
            </Button>
          )}
          {isOfficialLine && tab === "dm" && <ApprovedTemplateButton phone={phone} />}
          <Button
            onClick={handleSend}
            disabled={
              sendMutation.isPending ||
              !isConnected ||
              !message.trim() ||
              (tab === "dm" ? phone.trim().length === 0 : !selectedGroup)
            }
            className="gap-2 bg-green-500 hover:bg-green-600"
          >
            {sendMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Enviar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
