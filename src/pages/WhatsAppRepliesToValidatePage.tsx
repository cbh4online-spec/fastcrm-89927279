import { useState } from "react";
import { Link } from "@/lib/router-compat";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCheck, Loader2, Send, Sparkles } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useInboxAI } from "@/hooks/useInboxAI";
import type { Message } from "@/hooks/useMessages";
import { sendWhatsAppMessageNow } from "@/hooks/useWhatsAppMessage";
import { REPLIES_TO_VALIDATE_KEY, useRepliesToValidate, type ReplyToValidate } from "@/hooks/useRepliesToValidate";
import { isWhatsAppStopped } from "@/lib/whatsapp/stopCheck";
import { useLeadContactPause } from "@/hooks/useLeadContactPause";
import { useContactPauseConfirm } from "@/hooks/useContactPauseConfirm";
import { ContactPauseBadge } from "@/components/leads/ContactPauseBadge";
import { REPLY_KIND_LABEL, waitingLabel, type ReplyKind } from "@/lib/whatsapp/replyTriage";

const KIND_CLASS: Record<ReplyKind, string> = {
  wants_time: "bg-amber-500 hover:bg-amber-500",
  positive: "bg-emerald-600 hover:bg-emerald-600",
  question: "bg-sky-600 hover:bg-sky-600",
  optout: "bg-destructive hover:bg-destructive",
  not_interested: "bg-muted text-muted-foreground hover:bg-muted",
  auto_reply: "bg-muted text-muted-foreground hover:bg-muted",
  other: "bg-muted text-muted-foreground hover:bg-muted",
};

const KIND_HINT: Partial<Record<ReplyKind, string>> = {
  optout: "Não responda. Registe a oposição na ficha, para nenhuma sequência lhe voltar a escrever.",
  not_interested: "Registe «Sem interesse» na ficha, para parar a sequência.",
  auto_reply: "Mensagem automática do negócio. Normalmente não precisa de resposta.",
};

function ReplyRow({ item }: { item: ReplyToValidate }) {
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const queryClient = useQueryClient();
  const { suggestReplies, isLoading: suggesting } = useInboxAI();
  const [text, setText] = useState(item.draft?.body ?? "");
  const [sending, setSending] = useState(false);
  const workspaceId = currentWorkspace?.id ?? null;
  const { data: pause } = useLeadContactPause(item.entityType === "lead" ? item.entityId : null);
  const pauseConfirm = useContactPauseConfirm(pause);
  const canSend = !!workspaceId && !!item.entityType && !!item.entityId && !!item.phone;

  const suggest = async () => {
    const { data, error } = await supabase
      .from("messages")
      .select("id, direction, content, sent_at")
      .eq("conversation_id", item.conversationId)
      .order("sent_at", { ascending: false })
      .limit(12);
    if (error || !data?.length) {
      toast.error("Não foi possível ler a conversa");
      return;
    }
    const result = await suggestReplies([...data].reverse() as unknown as Message[], { id: item.entityId ?? undefined, name: item.name }, undefined, "whatsapp");
    const first = result?.suggestions?.[0]?.text;
    if (first) setText(first);
  };

  // O envio é o clique da pessoa nesta linha: mesmo caminho e mesmas guardas de um envio feito à mão.
  const approve = async () => {
    const message = text.trim();
    if (!canSend || !message || sending) return;
    if (!(await pauseConfirm.confirm())) return;
    setSending(true);
    try {
      if (await isWhatsAppStopped(workspaceId!, item.phone!)) {
        toast.warning(`${item.name} pediu para não ser contactado por WhatsApp. Nada foi enviado.`);
        return;
      }
      await sendWhatsAppMessageNow(
        { channel: "pro", message, phone: item.phone!, entityType: item.entityType!, entityId: item.entityId!, entityName: item.name, conversationId: item.conversationId },
        { workspaceId: workspaceId!, userId: user?.id ?? null, source: "replies_to_validate" },
      );
      if (item.draft) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase as any).from("ai_reply_drafts").update({ status: "used" }).eq("id", item.draft.id).eq("status", "pending");
      }
      toast.success(`Resposta enviada a ${item.name}`);
      [REPLIES_TO_VALIDATE_KEY, "conversations", "messages", "whatsapp-inbox", "entity-activities", "entity-timeline"]
        .forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
    } catch (e) {
      // Não repete sozinha: uma falha depois de o pedido sair podia enviar a mensagem duas vezes.
      toast.error(`A resposta a ${item.name} não foi enviada`, { description: e instanceof Error ? e.message : "Erro desconhecido" });
    } finally {
      setSending(false);
    }
  };

  const profile = item.entityType === "lead" && item.entityId ? `/dashboard/leads/${item.entityId}` : null;

  return (
    <Card>
      {pauseConfirm.dialog}
      <CardContent className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold break-words">{item.name}</span>
          <ContactPauseBadge pause={pause} />
          <Badge className={`text-[11px] ${KIND_CLASS[item.kind]}`}>{REPLY_KIND_LABEL[item.kind]}</Badge>
          <span className="text-xs text-muted-foreground">{waitingLabel(item.lastMessageAt)}</span>
          <div className="ml-auto flex gap-3 text-xs">
            {profile && <Link to={profile} className="underline">Abrir ficha</Link>}
            <Link to="/dashboard/whatsapp-pro/inbox" className="underline">Abrir caixa de entrada</Link>
          </div>
        </div>
        <p className="whitespace-pre-wrap rounded-xs bg-muted/50 p-3 text-sm">{item.preview || "(sem texto)"}</p>
        {KIND_HINT[item.kind] && <p className="text-xs text-muted-foreground">{KIND_HINT[item.kind]}</p>}
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          maxLength={1000}
          placeholder="Escreva a resposta ou peça uma sugestão."
          aria-label={`Resposta a ${item.name}`}
        />
        <div className="flex flex-wrap items-center gap-2">
          {item.draft && <span className="text-xs text-muted-foreground">Rascunho do Auto-Pilot, ainda não enviado.</span>}
          {!canSend && <span className="text-xs text-muted-foreground">Sem ficha ou telefone associado: responda na caixa de entrada.</span>}
          <Button variant="outline" size="sm" className="ml-auto gap-1.5" onClick={suggest} disabled={suggesting || sending}>
            {suggesting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Sugerir resposta
          </Button>
          <Button size="sm" className="gap-1.5" onClick={approve} disabled={!canSend || !text.trim() || sending}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Aprovar e enviar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function WhatsAppRepliesToValidatePage() {
  const { data: list, isLoading, isError } = useRepliesToValidate();

  return (
    <DashboardLayout>
      <div className="container mx-auto max-w-[1000px] space-y-6 p-4 md:p-6">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <CheckCheck className="h-6 w-6 text-primary" />
            Respostas para validar
          </h1>
          <p className="text-sm text-muted-foreground">
            Conversas WhatsApp dos últimos 7 dias em que a última mensagem é da pessoa. Nada é enviado sem carregar em «Aprovar e enviar».
          </p>
        </div>
        {isLoading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : isError ? (
          <p className="py-16 text-center text-sm text-muted-foreground">Não foi possível carregar as conversas. Recarregue a página.</p>
        ) : !list?.length ? (
          <p className="py-16 text-center text-sm text-muted-foreground">Não há respostas à espera. Está tudo respondido.</p>
        ) : (
          <div className="space-y-3">
            {list.map((item) => <ReplyRow key={`${item.conversationId}:${item.lastMessageAt}`} item={item} />)}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
