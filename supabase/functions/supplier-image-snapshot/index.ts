/**
 * supplier-image-snapshot — lê o catálogo de um fornecedor UMA vez para a recuperação de imagens.
 *
 * Ações (POST JSON):
 *  - `preview` { feed_id }: lê só o início do ficheiro e devolve cabeçalhos, 5 linhas e o mapeamento sugerido.
 *  - `load` { feed_id, mapping, force? }: descarrega o catálogo em streaming (nunca inteiro em memória),
 *    extrai referência + capa + galeria (sem `_thumb`, sem repetidos) e grava-o em
 *    `supplier_image_snapshots` pelas RPCs `supplier_image_snapshot_*`. Um carregamento pronto há menos
 *    de 24 h com o mesmo mapeamento é reutilizado, por isso os lotes e as simulações seguintes não voltam
 *    a descarregar o ficheiro de ~50 MB.
 *
 * A autorização é feita na base de dados com a sessão do utilizador (`supplier_image_snapshot_begin`
 * exige gestor do workspace do feed); a service role só acrescenta linhas a um carregamento já autorizado.
 * O URL do feed pode conter credenciais do fornecedor: nunca é registado nem devolvido.
 */
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  createCatalogueReader, mappingProblems, normalizeImageMapping, previewCatalogue, suggestImageMapping,
  type SnapshotRowPayload,
} from "../_shared/supplierImageRecovery.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const MAX_BYTES = 250 * 1024 * 1024;
const DOWNLOAD_TIMEOUT_MS = 120_000;
const PREVIEW_BYTES = 512 * 1024;

function decoderLabel(encoding: string | null | undefined): string {
  const value = (encoding || "utf-8").toLowerCase();
  return ["iso-8859-1", "latin1", "windows-1252"].includes(value) ? "windows-1252" : "utf-8";
}

async function openFeed(url: string, signal: AbortSignal) {
  if (!/^https?:\/\//i.test(url)) throw new Error("O endereço do feed não é válido.");
  const res = await fetch(url, { signal });
  if (!res.ok || !res.body) throw new Error(`O fornecedor respondeu ${res.status} ao pedir o catálogo.`);
  return res.body;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ success: false, error: "method_not_allowed" }, 405);

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return json({ success: false, error: "Unauthorized" }, 401);
  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: claims } = await asUser.auth.getClaims(authHeader.slice(7));
  if (!claims?.claims?.sub) return json({ success: false, error: "Unauthorized" }, 401);

  let body: { action?: string; feed_id?: string; mapping?: unknown; force?: boolean };
  try {
    body = await req.json();
  } catch {
    return json({ success: false, error: "Pedido inválido" }, 400);
  }
  if (!body.feed_id || !/^[0-9a-f-]{36}$/i.test(body.feed_id)) return json({ success: false, error: "feed_id em falta" }, 400);

  const { data: feed } = await admin
    .from("supplier_feeds")
    .select("id, workspace_id, feed_url, csv_encoding, image_mapping")
    .eq("id", body.feed_id)
    .maybeSingle();
  if (!feed) return json({ success: false, error: "Fornecedor não encontrado" }, 404);

  // Mesma verificação de gestor que as RPCs, com a sessão do utilizador.
  const { error: denied } = await asUser.rpc("sir_assert_manager", { _workspace_id: feed.workspace_id });
  if (denied) return json({ success: false, error: "Sem permissão para gerir o catálogo deste workspace" }, 403);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
  try {
    if (body.action === "preview") {
      const stream = (await openFeed(feed.feed_url, controller.signal))
        .pipeThrough(new TextDecoderStream(decoderLabel(feed.csv_encoding)));
      const reader = stream.getReader();
      let text = "";
      while (text.length < PREVIEW_BYTES) {
        const { value, done } = await reader.read();
        if (done) break;
        text += value;
        if ((text.match(/\n/g)?.length ?? 0) > 50) break;
      }
      await reader.cancel().catch(() => {});
      const preview = previewCatalogue(text);
      const samples = preview.samples.map(row =>
        Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v.length > 400 ? v.slice(0, 400) + "…" : v])));
      return json({
        success: true,
        delimiter: preview.delimiter,
        headers: preview.headers,
        samples,
        saved_mapping: feed.image_mapping ?? {},
        suggested_mapping: suggestImageMapping(preview.headers, preview.samples, normalizeImageMapping(feed.image_mapping)),
      });
    }

    if (body.action !== "load") return json({ success: false, error: "Ação desconhecida" }, 400);

    const mapping = normalizeImageMapping(body.mapping ?? feed.image_mapping);
    const problems = mappingProblems(mapping);
    if (problems.length) return json({ success: false, error: problems.join(" ") }, 400);

    const { data: begun, error: beginError } = await asUser.rpc("supplier_image_snapshot_begin", {
      _feed_id: feed.id, _mapping: mapping, _source: "feed", _max_age_hours: body.force ? 0 : 24,
    });
    if (beginError) return json({ success: false, error: beginError.message }, 403);
    if (begun.reused) return json({ success: true, ...begun });
    const snapshotId = begun.snapshot_id as string;

    const queue: SnapshotRowPayload[][] = [];
    const catalogue = createCatalogueReader({ mapping, batchSize: 1000, onBatch: rows => queue.push(rows) });
    const drain = async () => {
      while (queue.length) {
        const rows = queue.shift()!;
        const { error } = await admin.rpc("supplier_image_snapshot_add_rows", { _snapshot_id: snapshotId, _rows: rows });
        if (error) throw new Error("Não foi possível gravar o catálogo: " + error.message);
      }
    };

    try {
      const stream = (await openFeed(feed.feed_url, controller.signal))
        .pipeThrough(new TextDecoderStream(decoderLabel(feed.csv_encoding)));
      let chars = 0;
      for await (const text of stream) {
        chars += text.length;
        if (chars > MAX_BYTES) throw new Error("O catálogo excede 250 MB.");
        catalogue.push(text);
        await drain();
      }
      const stats = catalogue.end();
      await drain();
      const { data: finished, error } = await admin.rpc("supplier_image_snapshot_finish", {
        _snapshot_id: snapshotId, _ok: true, _stats: { ...stats, chars },
      });
      if (error) throw new Error(error.message);
      return json({ success: finished.status === "ready", reused: false, ...finished });
    } catch (error) {
      const message = controller.signal.aborted
        ? "O fornecedor demorou demasiado a enviar o catálogo."
        : (error as Error).message;
      await admin.rpc("supplier_image_snapshot_finish", {
        _snapshot_id: snapshotId, _ok: false, _stats: catalogue.stats, _error: message,
      });
      return json({ success: false, snapshot_id: snapshotId, error: message }, 502);
    }
  } catch (error) {
    const message = controller.signal.aborted ? "O fornecedor demorou demasiado a responder." : (error as Error).message;
    return json({ success: false, error: message }, 502);
  } finally {
    clearTimeout(timer);
  }
});
