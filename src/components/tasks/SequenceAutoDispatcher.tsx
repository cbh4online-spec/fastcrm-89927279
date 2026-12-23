import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { sendWhatsAppMessageNow } from "@/hooks/useWhatsAppMessage";
import { invalidateTaskQueries } from "@/lib/tasks/taskSequence";
import { buildSequenceAutoMessage, callSequenceRpcWithRetry, isMissingSequenceAutoRpc, parseSequenceAutoClaim } from "@/lib/tasks/sequenceAutoSend";
import { isWhatsAppStopped } from "@/lib/whatsapp/stopCheck";
import { SendControlRefusedError, refusalRetryAt } from "@/lib/whatsapp/sendControlRefusal";

const CHECK_EVERY_MS = 60_000;
const PAUSE_AFTER_FAILURE_MS = 15 * 60_000;
const PAUSE_WITHOUT_RPC_MS = 60 * 60_000;
const RECONCILE_EVERY_MS = 5 * 60_000;

type RpcResult = { data: unknown; error: { code?: string | undefined; message?: string | undefined } | null };

/**
 * Envia os passos WhatsApp automáticos das sequências de tarefas enquanto o utilizador tem o FastCRM
 * aberto: usa a sessão dele e o mesmo caminho de um envio feito à mão. O servidor decide o que pode
 * sair (janela de envio, limite diário, intervalo entre envios, resposta da pessoa, oposição) e
 * reserva uma mensagem de cada vez. O resultado de um envio é registado com até 3 repetições se a
 * rede falhar; uma reserva que fique sem resultado mais de 15 minutos é reconciliada no servidor
 * (`sequence_auto_reconcile`): fechada como enviada se a mensagem está na conversa, libertada se
 * não está. Uma mensagem que já saiu nunca é reenviada.
 */
export function SequenceAutoDispatcher() {
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient, isLoading, error: instanceError } = useWorkspaceInstance();
  const queryClient = useQueryClient();
  const running = useRef(false);
  const pausedUntil = useRef(0);
  const reconciledAt = useRef(0);
  const userId = user?.id ?? null;
  const workspaceId = currentWorkspace?.id ?? null;

  useEffect(() => {
    if (!userId || !workspaceId || isLoading || instanceError) return;
    let stopped = false;
    // As funções novas ainda não estão nos tipos gerados.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rpc = (name: string, args: Record<string, unknown>): Promise<RpcResult> => (workspaceClient as any).rpc(name, args);
    const refresh = () => {
      invalidateTaskQueries(queryClient, workspaceId);
      ["entity-activities", "entity-timeline", "conversations", "messages"]
        .forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
    };

    const tick = async () => {
      if (running.current || stopped || Date.now() < pausedUntil.current) return;
      running.current = true;
      try {
        if (Date.now() - reconciledAt.current >= RECONCILE_EVERY_MS) {
          reconciledAt.current = Date.now();
          // Falhar aqui não impede os envios: volta a tentar daqui a 5 minutos.
          const reconciled = await rpc("sequence_auto_reconcile", { p_workspace_id: workspaceId }).then((r) => r, () => null);
          const summary = reconciled?.data as { closed?: number | undefined; released?: number | undefined; failed?: number | undefined } | null | undefined;
          if (summary && ((summary.closed ?? 0) > 0 || (summary.released ?? 0) > 0 || (summary.failed ?? 0) > 0)) refresh();
        }
        const claimed = await rpc("sequence_auto_claim_next", { p_workspace_id: workspaceId });
        if (claimed.error) {
          if (isMissingSequenceAutoRpc(claimed.error)) pausedUntil.current = Date.now() + PAUSE_WITHOUT_RPC_MS;
          return;
        }
        const claim = parseSequenceAutoClaim(claimed.data);
        if (!claim) {
          const state = (claimed.data as { state?: string | undefined } | null)?.state;
          if (state === "skipped") refresh();
          // Ligação com modelos (API oficial): este emissor não envia; volta a ver daqui a uma hora.
          if (state === "unsupported_provider") pausedUntil.current = Date.now() + PAUSE_WITHOUT_RPC_MS;
          return;
        }
        const name = claim.name?.trim() || claim.phone;
        const fail = async (reason: string, pause: boolean) => {
          await rpc("sequence_auto_finish", { p_log_id: claim.log_id, p_sent: false, p_error: reason.slice(0, 300) });
          if (pause) pausedUntil.current = Date.now() + PAUSE_AFTER_FAILURE_MS;
          toast.error(`Mensagem da sequência para ${name} não foi enviada`, { description: `${reason} A tarefa continua aberta.` });
        };

        const message = buildSequenceAutoMessage(claim);
        if (message.ok === false) { await fail(message.reason, false); refresh(); return; }

        let providerMessageId: string | null = null;
        try {
          if (await isWhatsAppStopped(workspaceId, claim.phone)) {
            await fail("O contacto pediu para não ser contactado por WhatsApp.", false);
            refresh();
            return;
          }
          const result = await sendWhatsAppMessageNow(
            { channel: "pro", message: message.text, phone: claim.phone, entityType: claim.entity_type, entityId: claim.entity_id, entityName: claim.name },
            { workspaceId, userId, source: "task_sequence" },
          );
          providerMessageId = result.providerMessageId;
        } catch (err) {
          if (err instanceof SendControlRefusedError && err.state !== "opted_out" && err.state !== "invalid_target") {
            // O número recusou antes de falar com a Z-API (pausa, limite, intervalo, contacto recente):
            // o servidor confirma que nada saiu e devolve a mensagem à fila; se não confirmar, fica em erro.
            const released = await rpc("sequence_auto_release", { p_log_id: claim.log_id }).then((r) => r, () => null);
            if ((released?.data as { state?: string | undefined } | null | undefined)?.state === "released") {
              if (err.numberWide) {
                pausedUntil.current = new Date(refusalRetryAt(err.retryAt)).getTime();
                toast.warning("Mensagens da sequência à espera", { description: err.message });
              }
              refresh();
              return;
            }
          }
          // Não repete sozinha: uma falha depois de o pedido sair podia enviar a mensagem duas vezes.
          await fail(err instanceof Error ? err.message : "Erro desconhecido.", true);
          refresh();
          return;
        }

        // A mensagem já saiu: daqui em diante nunca é tratada como falha de envio.
        // O registo é idempotente no servidor, por isso repetir depois de uma falha de rede é seguro.
        const finished = await callSequenceRpcWithRetry(() => rpc("sequence_auto_finish", { p_log_id: claim.log_id, p_sent: true, p_provider_message_id: providerMessageId, p_body: message.text }));
        if (finished.error) toast.warning(`Mensagem enviada a ${name}, mas a sequência não ficou atualizada`, { description: "Conclua a tarefa à mão para a sequência avançar." });
        else toast.success(`Mensagem da sequência enviada a ${name}`);
        refresh();
      } catch {
        /* sem rede ou sessão: tenta de novo no próximo minuto */
      } finally {
        running.current = false;
      }
    };

    const first = window.setTimeout(tick, 15_000);
    const timer = window.setInterval(tick, CHECK_EVERY_MS);
    return () => {
      stopped = true;
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [userId, workspaceId, isLoading, instanceError, workspaceClient, queryClient]);

  return null;
}
