/**
 * «Completar fichas» de todo o catálogo no servidor.
 *
 * Cria uma tarefa (ai_commerce_bulk_start) que a função ai-commerce-bulk-worker
 * processa de minuto a minuto, com o mesmo resultado do botão «Preencher com IA»;
 * não depende deste separador nem do computador ligado. Aqui só se inicia, para
 * e acompanha o progresso (ai_commerce_bulk_status).
 */
import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Server } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { getPublicBaseUrl } from "@/utils/getPublicDomain";
import { toast } from "sonner";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

interface BulkJob {
  id: string;
  status: "running" | "stopped" | "done";
  processed: number;
  failed: number;
  last_error: string | null;
  started_at: string;
  last_tick_at: string | null;
  finished_at: string | null;
}

interface BulkStatus {
  job: BulkJob | null;
  pending: number;
  given_up: number;
}

const fmt = (n: number) => n.toLocaleString("pt-PT");

/**
 * Tempo restante: pelo ritmo real da tarefa em curso, ou cerca de 30 produtos por
 * minuto antes de começar (estimativa para mostrar ao utilizador).
 */
function etaText(pending: number, job?: BulkJob | null): string {
  let perMinute = 30;
  if (job?.status === "running" && job.processed >= 20) {
    const elapsed = (Date.now() - new Date(job.started_at).getTime()) / 60_000;
    if (elapsed > 2) perMinute = Math.max(1, job.processed / elapsed);
  }
  const minutes = Math.max(1, Math.ceil(pending / perMinute));
  if (minutes < 60) return `cerca de ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `cerca de ${hours} h ${rest} min` : `cerca de ${hours} h`;
}

export function ServerBulkEnrichCard({ open }: { open: boolean }) {
  const qc = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const wsId = currentWorkspace?.id;
  const key = ["ai-commerce-bulk-server", wsId];

  const { data, isLoading, error, dataUpdatedAt } = useQuery({
    queryKey: key,
    enabled: open && !!wsId,
    refetchInterval: (q) => ((q.state.data as BulkStatus | undefined)?.job?.status === "running" ? 15_000 : false),
    queryFn: async (): Promise<BulkStatus> => {
      const { data: status, error: rpcError } = await db.rpc("ai_commerce_bulk_status", { p_workspace: wsId });
      if (rpcError) throw new Error(rpcError.message);
      return status as BulkStatus;
    },
  });

  // O servidor grava produtos enquanto esta janela está aberta: quando o contador
  // avança ou a tarefa termina, as listas e o estado do catálogo voltam a ser lidos.
  const progressKey = data?.job ? `${data.job.id}:${data.job.processed}:${data.job.status}` : "";
  const lastProgress = useRef(progressKey);
  useEffect(() => {
    if (!progressKey || progressKey === lastProgress.current) return;
    lastProgress.current = progressKey;
    for (const queryKey of [
      ["ai-commerce-products"],
      ["ai-commerce-catalog-pending"],
      ["ai-commerce-enriched-status"],
      ["products"],
      ["store-admin-products"],
    ]) {
      qc.invalidateQueries({ queryKey });
    }
  }, [progressKey, qc]);

  // Se o agendador do servidor não tratou a tarefa há mais de 2 minutos (por exemplo,
  // logo a seguir a arrancar), pede um avanço à função (só a tarefa em curso deste workspace).
  const kickedAt = useRef(0);
  const kick = () => {
    if (!wsId || Date.now() - kickedAt.current < 60_000) return;
    kickedAt.current = Date.now();
    void supabase.functions.invoke("ai-commerce-bulk-worker", { body: { action: "kick", workspaceId: wsId } });
  };
  const runningJob = data?.job?.status === "running" ? data.job : null;
  const lastTick = runningJob ? new Date(runningJob.last_tick_at ?? runningJob.started_at).getTime() : 0;
  // dataUpdatedAt avança a cada leitura (de 15 em 15 s), mesmo quando o estado não muda,
  // por isso o tempo desde a última execução é reavaliado em cada leitura.
  useEffect(() => {
    if (!runningJob) return;
    if (Date.now() - lastTick > 120_000) kick();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runningJob?.id, lastTick, dataUpdatedAt]);

  const start = useMutation({
    mutationFn: async () => {
      const { error: rpcError } = await db.rpc("ai_commerce_bulk_start", {
        p_workspace: wsId,
        p_base_url: getPublicBaseUrl(),
      });
      if (rpcError) throw new Error(rpcError.message);
    },
    onSuccess: () => {
      toast.success("Começou no servidor. Pode fechar esta janela e desligar o computador.");
      kick();
      qc.invalidateQueries({ queryKey: key });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const stop = useMutation({
    mutationFn: async () => {
      const { error: rpcError } = await db.rpc("ai_commerce_bulk_stop", { p_workspace: wsId });
      if (rpcError) throw new Error(rpcError.message);
    },
    onSuccess: () => {
      toast.success("Parado. Os produtos já tratados ficam gravados.");
      qc.invalidateQueries({ queryKey: key });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Sem a migração aplicada (ou sem acesso), não mostra nada: o caminho no browser continua.
  if (!wsId || error) return null;

  const job = data?.job ?? null;
  const pending = data?.pending ?? 0;
  const running = job?.status === "running";
  const total = running && job ? job.processed + pending : 0;
  const progress = total > 0 && job ? Math.round((job.processed / total) * 100) : 0;

  return (
    <div className="space-y-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
      <div className="flex items-start gap-3">
        <Server className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-medium">Completar todo o catálogo no servidor</p>
          {isLoading ? (
            <p className="text-xs text-muted-foreground">A verificar…</p>
          ) : running && job ? (
            <p className="text-xs text-muted-foreground">
              Em curso: {fmt(job.processed)} feitos, {fmt(pending)} por fazer ({etaText(pending, job)})
              {job.failed > 0 ? `, ${fmt(job.failed)} tentativas falhadas` : ""}. Não precisa de manter esta janela
              nem o computador ligados.
            </p>
          ) : pending > 0 ? (
            <p className="text-xs text-muted-foreground">
              {fmt(pending)} produtos sem ficha AI Commerce em todo o catálogo ({etaText(pending)}). Corre no servidor,
              mesmo com o computador desligado, com o mesmo resultado do botão «Preencher com IA».
              {job?.status === "done" && data?.given_up
                ? ` Na última tarefa, ${fmt(data.given_up)} falharam 3 vezes; ao recomeçar, voltam a ser tentados.`
                : ""}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">Todo o catálogo já tem ficha AI Commerce.</p>
          )}
          {running && job?.last_error && (
            <p className="text-xs text-muted-foreground">Último erro: {job.last_error}</p>
          )}
        </div>
      </div>

      {running && total > 0 && <Progress value={progress} className="h-2" />}

      <div className="flex justify-end">
        {running ? (
          <Button variant="outline" size="sm" disabled={stop.isPending} onClick={() => stop.mutate()}>
            {stop.isPending && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" aria-hidden />}
            Parar no servidor
          </Button>
        ) : (
          pending > 0 && (
            <Button size="sm" className="gap-2" disabled={start.isPending} onClick={() => start.mutate()}>
              {start.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              ) : (
                <Server className="h-3.5 w-3.5" aria-hidden />
              )}
              {`Completar os ${fmt(pending)} no servidor`}
            </Button>
          )
        )}
      </div>
    </div>
  );
}
