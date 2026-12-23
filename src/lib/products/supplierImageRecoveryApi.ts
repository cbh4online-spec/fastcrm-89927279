import { supabase } from "@/integrations/supabase/client";
import {
  createCatalogueReader, type ImageMapping, type SnapshotRowPayload,
} from "../../../supabase/functions/_shared/supplierImageRecovery";
import type { RecoveryBatchResult, RecoveryReportItem } from "@/lib/products/imageRecoveryRunner";

// As tabelas e RPCs da recuperação de imagens ainda não estão nos tipos gerados.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

export type RecoveryMode = "missing" | "complete_gallery";

export interface CataloguePreview {
  delimiter: string;
  headers: string[];
  samples: Record<string, string>[];
  saved_mapping: Partial<ImageMapping>;
  suggested_mapping: ImageMapping;
}

export interface SnapshotInfo {
  snapshot_id: string;
  reused?: boolean | undefined;
  status?: string | undefined;
  row_count?: number | undefined;
  ready_at?: string | null | undefined;
  stats?: Record<string, number> | undefined;
  error?: string | null | undefined;
}

export interface RecoverySummary {
  job_id?: string | undefined;
  status: string;
  mode: RecoveryMode;
  eligible: number;
  matched: number;
  pending: number;
  done: number;
  failed: number;
  skipped: number;
  no_match: number;
  ambiguous: number;
  by_field: Record<string, number>;
  planned_covers: number;
  planned_gallery: number;
  inserted_images: number;
  started_at: string | null;
  finished_at: string | null;
}

export interface RecoveryJob {
  id: string;
  snapshot_id: string | null;
  mode: RecoveryMode;
  status: string;
  created_at: string;
}

async function invokeSnapshot<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("supplier-image-snapshot", { body });
  if (error) {
    // A função devolve a mensagem no corpo também em erro.
    const context = (error as { context?: Response | undefined }).context;
    const detail = context && typeof context.json === "function" ? await context.json().catch(() => null) : null;
    throw new Error(detail?.error ?? error.message);
  }
  if (data && data.success === false) throw new Error(data.error ?? "Não foi possível ler o catálogo.");
  return data as T;
}

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.rpc(name, args);
  if (error) throw new Error(error.message);
  return data as T;
}

export const supplierImageRecovery = {
  preview(feedId: string) {
    return invokeSnapshot<CataloguePreview>({ action: "preview", feed_id: feedId });
  },

  /** Lê o catálogo no servidor (uma vez; reutiliza um carregamento com menos de 24 h). */
  loadFromFeed(feedId: string, mapping: ImageMapping, force = false) {
    return invokeSnapshot<SnapshotInfo>({ action: "load", feed_id: feedId, mapping, force });
  },

  /** Alternativa: lê no browser um ficheiro descarregado do fornecedor e envia só referências e links. */
  async loadFromFile(
    feedId: string, file: File, mapping: ImageMapping, encoding = "utf-8",
    onProgress?: (fraction: number) => void,
  ): Promise<SnapshotInfo> {
    const begun = await rpc<SnapshotInfo>("supplier_image_snapshot_begin", {
      _feed_id: feedId, _mapping: mapping, _source: "upload", _max_age_hours: 0,
    });
    const snapshotId = begun.snapshot_id;
    const queue: SnapshotRowPayload[][] = [];
    const reader = createCatalogueReader({ mapping, onBatch: rows => queue.push(rows) });
    const drain = async () => {
      while (queue.length) {
        await rpc("supplier_image_snapshot_add_rows", { _snapshot_id: snapshotId, _rows: queue.shift() });
      }
    };
    try {
      const label = ["iso-8859-1", "latin1", "windows-1252"].includes(encoding.toLowerCase()) ? "windows-1252" : "utf-8";
      const stream = file.stream().pipeThrough(new TextDecoderStream(label));
      const it = stream.getReader();
      let read = 0;
      for (;;) {
        const { value, done } = await it.read();
        if (done) break;
        reader.push(value);
        read += value.length;
        onProgress?.(Math.min(read / Math.max(file.size, 1), 1));
        await drain();
      }
      const stats = reader.end();
      await drain();
      return await rpc<SnapshotInfo>("supplier_image_snapshot_finish", {
        _snapshot_id: snapshotId, _ok: true, _stats: stats,
      });
    } catch (error) {
      await rpc("supplier_image_snapshot_finish", {
        _snapshot_id: snapshotId, _ok: false, _stats: reader.stats, _error: (error as Error).message,
      }).catch(() => undefined);
      throw error;
    }
  },

  simulate(snapshotId: string, mode: RecoveryMode, productFields: string[]) {
    return rpc<RecoverySummary>("supplier_image_recovery_simulate", {
      _snapshot_id: snapshotId, _mode: mode, _product_fields: productFields,
    });
  },

  summary(jobId: string) {
    return rpc<RecoverySummary>("supplier_image_recovery_summary", { _job_id: jobId });
  },

  runBatch(jobId: string, batchSize: number) {
    return rpc<RecoveryBatchResult>("supplier_image_recovery_run_batch", { _job_id: jobId, _batch_size: batchSize });
  },

  retryFailed(jobId: string) {
    return rpc<number>("supplier_image_recovery_retry_failed", { _job_id: jobId });
  },

  cancel(jobId: string) {
    return rpc<void>("supplier_image_recovery_cancel", { _job_id: jobId });
  },

  /** Última execução por concluir deste fornecedor (para retomar). */
  async activeJob(feedId: string): Promise<RecoveryJob | null> {
    const { data, error } = await db
      .from("supplier_image_recovery_jobs")
      .select("id, snapshot_id, mode, status, created_at")
      .eq("feed_id", feedId)
      .in("status", ["simulated", "running"])
      .order("created_at", { ascending: false })
      .limit(1);
    if (error) throw new Error(error.message);
    return (data?.[0] as RecoveryJob | undefined) ?? null;
  },

  /** Registo por produto, paginado (o API devolve no máximo 1000 linhas por pedido). */
  async items(jobId: string, statuses?: string[], limit = 20_000): Promise<RecoveryReportItem[]> {
    const out: RecoveryReportItem[] = [];
    for (let from = 0; from < limit; from += 1000) {
      let query = db
        .from("supplier_image_recovery_items")
        .select("status, match_field, match_kind, match_value, supplier_ref, cover_url, gallery_urls, inserted_count, message, products(name, sku)")
        .eq("job_id", jobId)
        .order("id", { ascending: true })
        .range(from, Math.min(from + 999, limit - 1));
      if (statuses?.length) query = query.in("status", statuses);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      for (const row of data ?? []) {
        out.push({ ...row, product_name: row.products?.name ?? null, product_sku: row.products?.sku ?? null });
      }
      if (!data || data.length < 1000) break;
    }
    return out;
  },
};
