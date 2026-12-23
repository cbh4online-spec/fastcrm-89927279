/**
 * Execução da recuperação de imagens no browser: chama `supplier_image_recovery_run_batch` em lotes,
 * com um número limitado de pedidos em paralelo. Cada lote é uma transação na base de dados
 * (FOR UPDATE SKIP LOCKED), por isso fechar a janela ou perder a rede nunca deixa um produto a meio:
 * basta voltar a abrir e retomar.
 */
export interface RecoveryBatchResult {
  done: number;
  failed: number;
  skipped: number;
  images: number;
  remaining: number;
}

export type RecoveryRunOutcome = "completed" | "stopped" | "busy";

export interface RunImageRecoveryOptions {
  runBatch: () => Promise<RecoveryBatchResult>;
  /** Pedidos em paralelo (1–4). */
  concurrency?: number | undefined;
  signal?: AbortSignal | undefined;
  onBatch?: ((result: RecoveryBatchResult) => void) | undefined;
  /** Erros seguidos (rede, timeout) tolerados por pedido antes de desistir. */
  maxConsecutiveErrors?: number | undefined;
  wait?: ((ms: number) => Promise<void>) | undefined;
}

export const RECOVERY_BATCH_SIZE = 100;
export const RECOVERY_MAX_CONCURRENCY = 4;

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * Corre até não haver produtos por gravar, até ser interrompido, ou até um erro persistente.
 * Devolve «busy» quando ainda há produtos por gravar mas estão reservados por outra sessão.
 */
export async function runImageRecovery(options: RunImageRecoveryOptions): Promise<RecoveryRunOutcome> {
  const concurrency = Math.min(Math.max(Math.trunc(options.concurrency ?? 2), 1), RECOVERY_MAX_CONCURRENCY);
  const maxErrors = options.maxConsecutiveErrors ?? 3;
  const wait = options.wait ?? sleep;
  let remaining = Number.POSITIVE_INFINITY;
  let fatal: unknown = null;

  const worker = async () => {
    let errors = 0;
    while (!options.signal?.aborted && fatal === null) {
      let result: RecoveryBatchResult;
      try {
        result = await options.runBatch();
        errors = 0;
      } catch (error) {
        errors++;
        if (errors >= maxErrors) {
          fatal = error;
          return;
        }
        await wait(1000 * 2 ** (errors - 1));
        continue;
      }
      remaining = result.remaining;
      options.onBatch?.(result);
      const processed = result.done + result.failed + result.skipped;
      if (result.remaining === 0 || processed === 0) return;
    }
  };

  await Promise.all(Array.from({ length: concurrency }, worker));
  if (fatal !== null) throw fatal;
  if (options.signal?.aborted) return "stopped";
  return remaining === 0 ? "completed" : "busy";
}

export interface RecoveryReportItem {
  status: string;
  product_name?: string | null | undefined;
  product_sku?: string | null | undefined;
  match_field?: string | null | undefined;
  match_kind?: string | null | undefined;
  match_value?: string | null | undefined;
  supplier_ref?: string | null | undefined;
  cover_url?: string | null | undefined;
  gallery_urls?: string[] | null | undefined;
  inserted_count?: number | null | undefined;
  message?: string | null | undefined;
}

export const RECOVERY_STATUS_LABELS: Record<string, string> = {
  pending: "Por gravar",
  done: "Gravado",
  failed: "Falhou",
  skipped: "Ignorado",
  no_match: "Sem correspondência",
  ambiguous: "Ambíguo",
};

export const MATCH_FIELD_LABELS: Record<string, string> = {
  sku: "SKU",
  mpn: "MPN",
  supplier_sku: "Referência do fornecedor",
};

/** Relatório em CSV (separador «;», como o Excel em português espera). */
export function recoveryReportCsv(items: readonly RecoveryReportItem[]): string {
  const cell = (value: unknown) => {
    const text = value === null || value === undefined ? "" : String(value);
    return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const header = ["Estado", "Produto", "SKU", "Correspondência", "Valor comparado", "Referência do fornecedor",
    "Capa", "Imagens da galeria", "Imagens gravadas", "Observação"];
  const lines = items.map(item => [
    RECOVERY_STATUS_LABELS[item.status] ?? item.status,
    item.product_name,
    item.product_sku,
    item.match_field
      ? `${MATCH_FIELD_LABELS[item.match_field] ?? item.match_field}${item.match_kind === "compact" ? " (sem separadores)" : ""}`
      : "",
    item.match_value,
    item.supplier_ref,
    item.cover_url,
    (item.gallery_urls ?? []).join(" "),
    item.inserted_count ?? 0,
    item.message,
  ].map(cell).join(";"));
  return "﻿" + [header.join(";"), ...lines].join("\r\n");
}
