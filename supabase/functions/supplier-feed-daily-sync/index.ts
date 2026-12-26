/**
 * supplier-feed-daily-sync — sincronização diária de um feed de fornecedor (Visiotech) com o catálogo.
 *
 * Chamadas (POST JSON):
 *  - agendador (pg_cron com cabeçalho x-cron-secret, ou o agendador gerido com a chave service role) `{ action: "tick" }`: corre os feeds com
 *    `auto_sync_enabled` que já passaram do intervalo (`sync_interval_hours`, 24 h por omissão);
 *  - gestor do workspace (sessão do utilizador) `{ feed_id, dry_run? }`: corre já; `dry_run` só calcula.
 *
 * Em cada corrida (regras em _shared/supplierFeedDailySync.ts):
 *  - stock_status de cada produto com o mesmo SKU (esgotado só se não houver stock próprio vendável);
 *  - direct_cost = custo do feed; base_price só SOBE, e só quando fica abaixo da margem mínima de 15%
 *    (produtos com `auto_price_excluded` nunca mudam de preço);
 *  - SKUs novos com stock entram como rascunho, nunca publicados (máx. 300 por corrida);
 *  - SKUs que estavam no feed e deixaram de estar ficam esgotados (a loja esconde-os) e vão para o resumo;
 *  - nada é publicado nem despublicado.
 * O resumo fica em supplier_feed_logs.summary (Fornecedores → feed → Histórico) e segue por email para
 * store_settings.notification_email.
 *
 * Segurança contra ficheiros cortados (a Visiotech corta às vezes a ligação): até 3 tentativas de
 * descarga, e a corrida é recusada se o feed trouxer menos de 80% dos artigos da corrida anterior.
 * O URL do feed pode conter credenciais do fornecedor: nunca é registado nem devolvido.
 */
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";
import { CsvStreamParser, detectDelimiter } from "../_shared/supplierImageRecovery.ts";
import { importedImageRows } from "../_shared/productImportImages.ts";
import { Resend } from "../_shared/resendGateway.ts";
import { resolveStoreEmailSender } from "../_shared/storeEmailSender.ts";
import {
  type CatalogProduct, type FeedItem, type ProductChange, type SyncSummary,
  draftProductName, emptySummary, isFeedDue, minimumPrice, planLeftFeed, planProductChange, pushDetail,
  recordPlanned, resolveFeedColumns, skuKey, summaryEmailHtml, summaryHeadline, toFeedItem,
} from "../_shared/supplierFeedDailySync.ts";

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const SECRET_KEY = "supplier_feed_sync_cron_secret";
const MAX_CHARS = 250 * 1024 * 1024;
const DOWNLOAD_TIMEOUT_MS = 180_000;
const MAX_NEW_PRODUCTS = 300;
const MIN_FEED_RATIO = 0.8;
const RUNNING_STALE_MS = 30 * 60_000;

type Feed = {
  id: string;
  workspace_id: string;
  feed_name: string | null;
  feed_url: string;
  csv_encoding: string | null;
  column_mapping: Record<string, string> | null;
  sync_interval_hours: number | null;
  last_sync_at: string | null;
};

const FEED_COLUMNS = "id, workspace_id, feed_name, feed_url, csv_encoding, column_mapping, sync_interval_hours, last_sync_at";
const PRODUCT_COLUMNS =
  "id, sku, name, status, base_price, direct_cost, tax_included, stock_status, store_published, track_stock, stock_quantity, stock_reserved, auto_price_excluded";

function decoderLabel(encoding: string | null | undefined): string {
  const value = (encoding || "utf-8").toLowerCase();
  return ["iso-8859-1", "latin1", "windows-1252"].includes(value) ? "windows-1252" : "utf-8";
}

/** Descarrega e lê o feed em streaming; só guarda as colunas usadas. */
async function readFeedOnce(feed: Feed): Promise<{ items: Map<string, FeedItem>; rows: number; unknownStock: number }> {
  if (!/^https?:\/\//i.test(feed.feed_url)) throw new Error("O endereço do feed não é válido.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS);
  try {
    const res = await fetch(feed.feed_url, { signal: controller.signal });
    if (!res.ok || !res.body) throw new Error(`O fornecedor respondeu ${res.status} ao pedir o catálogo.`);
    const stream = res.body.pipeThrough(new TextDecoderStream(decoderLabel(feed.csv_encoding)));

    const items = new Map<string, FeedItem>();
    let headers: string[] | null = null;
    let columns: ReturnType<typeof resolveFeedColumns> = null;
    let rows = 0;
    let unknownStock = 0;
    let parser: CsvStreamParser | null = null;
    let pending = "";
    let chars = 0;

    const onRow = (cells: string[]) => {
      if (!headers) {
        headers = cells.map((h) => h.replace(/^﻿/, "").trim());
        columns = resolveFeedColumns(feed.column_mapping, headers);
        if (!columns) throw new Error("Não encontrei a coluna da referência (SKU) no feed.");
        return;
      }
      rows++;
      const row: Record<string, string> = {};
      headers.forEach((h, i) => (row[h] = cells[i] ?? ""));
      const item = toFeedItem(row, columns!);
      if (!item) return;
      if (columns!.stock && !item.stockLevel && (row[columns!.stock] ?? "").trim()) unknownStock++;
      items.set(item.key, item);
    };

    for await (const text of stream) {
      chars += text.length;
      if (chars > MAX_CHARS) throw new Error("O catálogo excede 250 MB.");
      if (!parser) {
        pending += text;
        const nl = pending.indexOf("\n");
        if (nl < 0 && pending.length < 64 * 1024) continue;
        parser = new CsvStreamParser(detectDelimiter(pending.slice(0, nl < 0 ? undefined : nl)), onRow);
        parser.push(pending);
        pending = "";
      } else {
        parser.push(text);
      }
    }
    if (!parser && pending) {
      parser = new CsvStreamParser(detectDelimiter(pending), onRow);
      parser.push(pending);
    }
    parser?.end();
    if (!rows) throw new Error("O feed não tem linhas.");
    return { items, rows, unknownStock };
  } finally {
    clearTimeout(timer);
  }
}

async function readFeed(feed: Feed) {
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await readFeedOnce(feed);
    } catch (e) {
      lastError = e;
      console.warn(`[supplier-feed-daily-sync] descarga ${attempt}/3 falhou:`, e instanceof Error ? e.message : e);
      if (attempt < 3) await new Promise((r) => setTimeout(r, attempt * 5000));
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Não foi possível descarregar o feed.");
}

async function loadCatalog(admin: SupabaseClient, workspaceId: string): Promise<CatalogProduct[]> {
  const all: CatalogProduct[] = [];
  let lastId = "00000000-0000-0000-0000-000000000000";
  for (;;) {
    const { data, error } = await admin
      .from("products")
      .select(PRODUCT_COLUMNS)
      .eq("workspace_id", workspaceId)
      .gt("id", lastId)
      .order("id")
      .limit(1000);
    if (error) throw new Error("Não foi possível ler o catálogo: " + error.message);
    if (!data?.length) break;
    all.push(...(data as CatalogProduct[]));
    lastId = data[data.length - 1].id as string;
    if (data.length < 1000) break;
  }
  return all;
}

async function loadKnownItems(admin: SupabaseClient, feedId: string) {
  const known = new Map<string, { left_at: string | null }>();
  let last = "";
  for (;;) {
    const { data, error } = await admin
      .from("supplier_feed_items")
      .select("sku_key, left_at")
      .eq("feed_id", feedId)
      .gt("sku_key", last)
      .order("sku_key")
      .limit(1000);
    if (error) throw new Error("Não foi possível ler os artigos anteriores do feed: " + error.message);
    if (!data?.length) break;
    for (const r of data) known.set(r.sku_key as string, { left_at: r.left_at as string | null });
    last = data[data.length - 1].sku_key as string;
    if (data.length < 1000) break;
  }
  return known;
}

async function runFeed(admin: SupabaseClient, feed: Feed, opts: { dryRun: boolean; trigger: string }) {
  const startedAt = new Date().toISOString();
  const summary: SyncSummary = emptySummary(opts.dryRun);
  const { data: log, error: logError } = await admin
    .from("supplier_feed_logs")
    .insert({ feed_id: feed.id, workspace_id: feed.workspace_id, status: "running", trigger: opts.trigger, started_at: startedAt })
    .select("id")
    .single();
  if (logError) throw new Error("Não foi possível abrir o registo: " + logError.message);
  const logId = log.id as string;

  try {
    const { items, rows, unknownStock } = await readFeed(feed);
    summary.feed_rows = rows;
    summary.feed_skus = items.size;
    summary.unknown_stock_values = unknownStock;

    const known = await loadKnownItems(admin, feed.id);
    const previouslyActive = [...known.values()].filter((k) => !k.left_at).length;
    if (previouslyActive > 0 && items.size < previouslyActive * MIN_FEED_RATIO) {
      throw new Error(
        `O feed trouxe só ${items.size} artigos (na corrida anterior eram ${previouslyActive}). ` +
          "Parece incompleto; nada foi alterado.",
      );
    }

    const catalog = await loadCatalog(admin, feed.workspace_id);
    const byKey = new Map<string, CatalogProduct[]>();
    for (const p of catalog) {
      const key = skuKey(p.sku);
      if (!key) continue;
      const list = byKey.get(key);
      if (list) list.push(p);
      else byKey.set(key, [p]);
    }

    const changes: ProductChange[] = [];
    const newItems: FeedItem[] = [];
    for (const item of items.values()) {
      const products = byKey.get(item.key);
      if (!products) {
        if (item.stockLevel === "none" || !item.cost) summary.new_products_without_stock++;
        else newItems.push(item);
        continue;
      }
      for (const product of products) {
        if (product.status === "archived") {
          summary.archived_skipped++;
          continue;
        }
        summary.matched_products++;
        const planned = planProductChange(product, item);
        if (!planned.change) continue;
        changes.push(planned.change);
        recordPlanned(summary, product, planned);
      }
    }

    // Saíram do feed desde a corrida anterior (a primeira corrida só regista o que existe).
    const leftKeys = [...known.entries()].filter(([key, k]) => !k.left_at && !items.has(key)).map(([key]) => key);
    for (const key of leftKeys) {
      for (const product of byKey.get(key) ?? []) {
        if (product.status === "archived") continue;
        summary.left_feed++;
        if (product.store_published) summary.left_feed_published++;
        pushDetail(summary.details.left_feed, {
          sku: product.sku ?? key,
          name: product.name,
          published: product.store_published === true,
          note: product.store_published ? "fica esgotado e escondido na loja" : "fica esgotado",
        });
        const change = planLeftFeed(product);
        if (change) changes.push(change);
      }
    }

    const toCreate = newItems.slice(0, MAX_NEW_PRODUCTS);
    summary.new_products_not_created = newItems.length - toCreate.length;
    for (const item of toCreate) {
      pushDetail(summary.details.new_products, {
        sku: item.sku,
        name: draftProductName(item),
        published: false,
        note: `custo ${item.cost!.toFixed(2).replace(".", ",")} € · preço ${minimumPrice(item.cost!, true).toFixed(2).replace(".", ",")} €`,
      });
    }
    summary.new_products = toCreate.length;

    let updated = 0;
    if (!opts.dryRun) {
      for (let i = 0; i < changes.length; i += 500) {
        const { data, error } = await admin.rpc("supplier_feed_apply_product_changes", {
          p_workspace_id: feed.workspace_id,
          p_changes: changes.slice(i, i + 500),
        });
        if (error) {
          summary.errors++;
          console.error("[supplier-feed-daily-sync] gravar alterações:", error.message);
        } else updated += Number(data ?? 0);
      }

      for (let i = 0; i < toCreate.length; i += 100) {
        const batch = toCreate.slice(i, i + 100);
        const { data: created, error } = await admin
          .from("products")
          .insert(batch.map((item) => ({
            workspace_id: feed.workspace_id,
            name: draftProductName(item),
            sku: item.sku,
            mpn: item.sku,
            gtin: item.ean,
            barcode: item.ean,
            brand: item.brand,
            short_description: item.shortDescription,
            base_price: minimumPrice(item.cost!, true),
            direct_cost: item.cost,
            tax_included: true,
            status: "draft",
            store_published: false,
            stock_status: item.stockLevel === "high" ? "available" : "limited",
          })))
          .select("id, sku");
        if (error) {
          summary.errors += batch.length;
          console.error("[supplier-feed-daily-sync] criar produtos:", error.message);
          continue;
        }
        const imageRows = (created ?? []).flatMap((p) => {
          const item = items.get(skuKey(p.sku as string));
          return item?.image ? importedImageRows(feed.workspace_id, { id: p.id as string }, [item.image]) : [];
        });
        if (imageRows.length) {
          const { error: imgError } = await admin
            .from("product_images")
            .upsert(imageRows, { onConflict: "product_id,url", ignoreDuplicates: true });
          if (imgError) console.error("[supplier-feed-daily-sync] imagens:", imgError.message);
        }
      }

      // Artigos vistos nesta corrida (base para saber, amanhã, o que saiu do feed).
      const now = new Date().toISOString();
      const seen = [...items.values()].map((item) => ({
        feed_id: feed.id,
        workspace_id: feed.workspace_id,
        sku_key: item.key,
        sku: item.sku,
        stock_level: item.stockLevel,
        cost: item.cost,
        last_seen_at: now,
        left_at: null,
      }));
      for (let i = 0; i < seen.length; i += 1000) {
        const { error } = await admin
          .from("supplier_feed_items")
          .upsert(seen.slice(i, i + 1000), { onConflict: "feed_id,sku_key" });
        if (error) throw new Error("Não foi possível guardar os artigos do feed: " + error.message);
      }
      for (let i = 0; i < leftKeys.length; i += 500) {
        await admin
          .from("supplier_feed_items")
          .update({ left_at: now })
          .eq("feed_id", feed.id)
          .in("sku_key", leftKeys.slice(i, i + 500));
      }
    }

    const completedAt = new Date().toISOString();
    await admin.from("supplier_feed_logs").update({
      status: "completed",
      completed_at: completedAt,
      total_rows: rows,
      created_count: opts.dryRun ? 0 : summary.new_products,
      updated_count: opts.dryRun ? 0 : updated,
      skipped_count: summary.new_products_not_created + summary.new_products_without_stock,
      error_count: summary.errors,
      summary,
    }).eq("id", logId);
    if (!opts.dryRun) {
      await admin.from("supplier_feeds").update({
        last_sync_at: completedAt,
        last_sync_status: summary.errors ? "completed_with_errors" : "completed",
        last_sync_rows: rows,
      }).eq("id", feed.id);
    }
    await sendSummary(admin, feed, summary);
    return { log_id: logId, summary: summaryHeadline(summary) };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await admin.from("supplier_feed_logs").update({
      status: "failed",
      completed_at: new Date().toISOString(),
      error_message: message.slice(0, 1000),
      summary,
    }).eq("id", logId);
    if (!opts.dryRun) {
      await admin.from("supplier_feeds").update({ last_sync_at: new Date().toISOString(), last_sync_status: "failed" }).eq("id", feed.id);
    }
    await sendFailure(admin, feed, message);
    throw e;
  }
}

async function notificationEmail(admin: SupabaseClient, workspaceId: string): Promise<string | null> {
  const { data } = await admin.from("store_settings").select("notification_email").eq("workspace_id", workspaceId).maybeSingle();
  return (data?.notification_email as string | null) ?? null;
}

async function sendSummary(admin: SupabaseClient, feed: Feed, summary: SyncSummary) {
  try {
    const to = await notificationEmail(admin, feed.workspace_id);
    if (!to) return;
    const name = feed.feed_name || "Fornecedor";
    const date = new Date().toLocaleDateString("pt-PT", { timeZone: "Europe/Lisbon" });
    const { error } = await new Resend().emails.send({
      from: await resolveStoreEmailSender(admin, feed.workspace_id, null),
      to: [to],
      subject: `${summary.dry_run ? "[Simulação] " : ""}Sincronização ${name} ${date}: ${summary.stock_changes} stock, ${summary.cost_changes} custos, ${summary.price_raises} preços, ${summary.new_products} novos, ${summary.left_feed} saíram`,
      html: summaryEmailHtml(name, summary),
    });
    if (error) console.error("[supplier-feed-daily-sync] email:", error.message);
  } catch (e) {
    console.error("[supplier-feed-daily-sync] email:", e instanceof Error ? e.message : e);
  }
}

async function sendFailure(admin: SupabaseClient, feed: Feed, message: string) {
  try {
    const to = await notificationEmail(admin, feed.workspace_id);
    if (!to) return;
    const safe = message.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]!));
    await new Resend().emails.send({
      from: await resolveStoreEmailSender(admin, feed.workspace_id, null),
      to: [to],
      subject: `Sincronização ${feed.feed_name || "do fornecedor"} falhou`,
      html: `<div style="font-family:sans-serif"><p>A sincronização de hoje não foi feita.</p><p><strong>Motivo:</strong> ${safe}</p><p>O catálogo ficou como estava. A próxima tentativa é automática.</p></div>`,
    });
  } catch (e) {
    console.error("[supplier-feed-daily-sync] email:", e instanceof Error ? e.message : e);
  }
}

async function isRunning(admin: SupabaseClient, feedId: string): Promise<boolean> {
  const { data } = await admin
    .from("supplier_feed_logs")
    .select("id")
    .eq("feed_id", feedId)
    .eq("status", "running")
    .gt("started_at", new Date(Date.now() - RUNNING_STALE_MS).toISOString())
    .limit(1);
  return !!data?.length;
}

function background(work: Promise<unknown>) {
  const guarded = work.catch((e) => console.error("[supplier-feed-daily-sync]", e instanceof Error ? e.message : e));
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(guarded);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ success: false, error: "method_not_allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  let body: { action?: string; feed_id?: string; dry_run?: boolean };
  try {
    body = await req.json();
  } catch {
    return json({ success: false, error: "Pedido inválido" }, 400);
  }

  // Agendador interno: corre os feeds automáticos em atraso, um de cada vez.
  // Aceita o segredo em _cron_config (pg_cron) ou a chave service role (agendador gerido da plataforma),
  // como a supplier-stock-sync.
  const cronSecret = req.headers.get("x-cron-secret") ?? "";
  const bearer = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const byServiceKey = body.action === "tick" && !!serviceKey && bearer === serviceKey;
  if (cronSecret || byServiceKey) {
    if (!byServiceKey) {
      const { data: cfg } = await admin.from("_cron_config").select("value").eq("key", SECRET_KEY).maybeSingle();
      if (!cfg?.value || cfg.value !== cronSecret) return json({ success: false, error: "forbidden" }, 403);
    }
    const { data: feeds } = await admin
      .from("supplier_feeds")
      .select(FEED_COLUMNS)
      .eq("auto_sync_enabled", true)
      .eq("is_active", true);
    const now = new Date();
    const due: Feed[] = [];
    for (const feed of (feeds ?? []) as Feed[]) {
      if (isFeedDue(feed.last_sync_at, feed.sync_interval_hours, now) && !(await isRunning(admin, feed.id))) due.push(feed);
    }
    background((async () => {
      for (const feed of due) {
        await runFeed(admin, feed, { dryRun: false, trigger: "auto" }).catch((e) =>
          console.error(`[supplier-feed-daily-sync] feed ${feed.id}:`, e instanceof Error ? e.message : e));
      }
    })());
    return json({ success: true, started: due.length });
  }

  // Gestor do workspace: corrida manual (ou simulação).
  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return json({ success: false, error: "Unauthorized" }, 401);
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: claims } = await asUser.auth.getClaims(authHeader.slice(7));
  if (!claims?.claims?.sub) return json({ success: false, error: "Unauthorized" }, 401);
  if (!body.feed_id || !/^[0-9a-f-]{36}$/i.test(body.feed_id)) return json({ success: false, error: "feed_id em falta" }, 400);

  const { data: feed } = await admin.from("supplier_feeds").select(FEED_COLUMNS).eq("id", body.feed_id).maybeSingle();
  if (!feed) return json({ success: false, error: "Fornecedor não encontrado" }, 404);
  const { error: denied } = await asUser.rpc("sir_assert_manager", { _workspace_id: feed.workspace_id });
  if (denied) return json({ success: false, error: "Sem permissão para gerir o catálogo deste workspace" }, 403);
  if (await isRunning(admin, feed.id)) return json({ success: false, error: "Já há uma sincronização deste feed a correr." }, 409);

  const dryRun = body.dry_run === true;
  background(runFeed(admin, feed as Feed, { dryRun, trigger: dryRun ? "manual_dry_run" : "manual" }));
  return json({ success: true, started: true, dry_run: dryRun });
});
