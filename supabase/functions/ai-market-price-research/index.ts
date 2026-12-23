import { firecrawlFetch } from "../_shared/firecrawlV2Compat.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

import {
  canonicalKuantoKustaUrl,
  decideMarketPrice,
  evaluateKuantoKustaPage,
  evaluateSourcePage,
  excludedHostReason,
  hostOf,
  hasUsableReference,
  isKuantoKustaProductUrl,
  isKuantoKustaUrl,
  kuantoKustaProductLinks,
  kuantoKustaSearchUrl,
  textMentionsReference,
  type ReferenceTarget,
  type SourceVerdict,
} from "../_shared/marketPriceValidation.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const PARALLEL_GATEWAY = "https://connector-gateway.lovable.dev/parallel";

/** Margem mínima de segurança quando não existe regra configurada. */
const DEFAULT_MIN_MARGIN_PCT = 15;

/** Máximo de páginas lidas e validadas por artigo. */
const MAX_PAGES_TO_VALIDATE = 10;

/** Máximo de fichas do KuantoKusta lidas por artigo. */
const MAX_KUANTOKUSTA_PAGES = 3;

type Competitor = {
  name: string;
  price: number;
  url: string;
  vat_included: boolean;
  collected_at: string;
  reason: string;
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

type PageHit = { url: string; title?: string; excerpts: string[] };

/** Termos de setor para evitar decomposição semântica do código (ex. "Side"/"Cover"). */
const SECTOR_HINT = "loja online preço euros distribuidor";

/** Constrói queries com correspondência exata obrigatória do código do artigo. */
function buildQueries(
  sku: string | null,
  barcode: string | null,
  productName: string,
  brand: string | null
): string[] {
  const q: string[] = [];
  if (sku) {
    q.push(`"${sku}"`);
    q.push(`"${sku}" ${SECTOR_HINT}`);
    if (brand) q.push(`"${sku}" ${brand} comprar preço`);
  }
  if (barcode) q.push(`"${barcode}" preço`);
  if (!q.length) q.push(`"${productName}" ${brand ?? ""} preço Portugal`.trim());
  return q.slice(0, 4);
}

/** Descoberta de páginas de venda reais com o código do artigo (Parallel, modo rápido). */
async function searchCompetitorPages(
  sku: string | null,
  barcode: string | null,
  productName: string,
  brand: string | null
): Promise<PageHit[]> {
  const lovableKey = Deno.env.get("LOVABLE_API_KEY");
  const connectionKey = Deno.env.get("PARALLEL_API_KEY");
  if (!lovableKey || !connectionKey) return [];

  try {
    const resp = await fetch(`${PARALLEL_GATEWAY}/v1/search`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableKey}`,
        "X-Connection-Api-Key": connectionKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        objective:
          `Localizar páginas de lojas e distribuidores (Portugal, Espanha, UE) que vendam o artigo` +
          (sku ? ` com a referência exata "${sku}"` : ` "${productName}"`) +
          (barcode ? ` ou o código de barras ${barcode}` : "") +
          `, indicando o preço de venda em euros. Ignora páginas de artigos diferentes da referência.`,
        search_queries: buildQueries(sku, barcode, productName, brand),
        mode: "fast",
        advanced_settings: { max_results: 10 },
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (!resp.ok) {
      console.warn("[MARKET-RESEARCH] parallel search failed", resp.status, (await resp.text()).slice(0, 300));
      return [];
    }

    const data = await resp.json().catch(() => null) as any;
    const results: any[] = data?.results ?? data?.data ?? [];
    return results
      .map((r) => ({
        url: String(r?.url ?? ""),
        title: typeof r?.title === "string" ? r.title : undefined,
        excerpts: Array.isArray(r?.excerpts)
          ? r.excerpts.map((e: unknown) => String(e).slice(0, 1200))
          : [String(r?.content ?? r?.excerpt ?? "").slice(0, 1200)].filter(Boolean),
      }))
      .filter((r) => r.url.startsWith("http"));
  } catch (err) {
    console.warn("[MARKET-RESEARCH] parallel search error", (err as Error).message);
    return [];
  }
}

/** Pesquisa complementar de retalho (Firecrawl) — cobre lojas que o motor rápido não devolve. */
async function searchRetailPages(
  sku: string | null,
  barcode: string | null,
  productName: string
): Promise<PageHit[]> {
  const key = Deno.env.get("FIRECRAWL_API_KEY");
  if (!key) return [];
  const query = sku ? `"${sku}" preço` : barcode ? `"${barcode}" preço` : `${productName} preço`;

  try {
    const resp = await firecrawlFetch("/search", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ query, limit: 8 }),
      signal: AbortSignal.timeout(20000),
    });
    if (!resp.ok) {
      console.warn("[MARKET-RESEARCH] firecrawl search failed", resp.status);
      return [];
    }
    const data = await resp.json().catch(() => null) as any;
    const results: any[] = data?.data ?? [];
    return results
      .map((r) => ({
        url: String(r?.url ?? ""),
        title: typeof r?.title === "string" ? r.title : undefined,
        excerpts: [String(r?.description ?? r?.markdown ?? "").slice(0, 1200)].filter(Boolean),
      }))
      .filter((r) => r.url.startsWith("http") && !r.url.toLowerCase().endsWith(".pdf"));
  } catch (err) {
    console.warn("[MARKET-RESEARCH] firecrawl search error", (err as Error).message);
    return [];
  }
}

const FETCH_HEADERS = {
  "User-Agent": "Mozilla/5.0 (compatible; FastCRM/1.0)",
  "Accept-Language": "pt-PT,pt;q=0.9",
};

/** HTML de uma página; se o site recusar o pedido direto, tenta pelo Firecrawl (HTML original). */
async function fetchHtmlWithFallback(url: string): Promise<{ html: string; finalUrl: string } | { error: string }> {
  let error = "página não acessível";
  try {
    const resp = await fetch(url, { headers: FETCH_HEADERS, redirect: "follow", signal: AbortSignal.timeout(12000) });
    if (resp.ok && /html/i.test(resp.headers.get("content-type") ?? "")) {
      return { html: (await resp.text()).slice(0, 2_000_000), finalUrl: resp.url || url };
    }
    await resp.body?.cancel();
    error = `página não acessível (HTTP ${resp.status})`;
  } catch {
    error = "página não acessível (tempo esgotado ou bloqueio)";
  }
  const key = Deno.env.get("FIRECRAWL_API_KEY");
  if (!key) return { error };
  try {
    const resp = await firecrawlFetch("/scrape", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ url, formats: ["rawHtml"], onlyMainContent: false }),
      signal: AbortSignal.timeout(25000),
    });
    const data = (await resp.json().catch(() => null)) as { data?: { rawHtml?: string }; rawHtml?: string } | null;
    const html = String(data?.data?.rawHtml ?? data?.rawHtml ?? "");
    if (resp.ok && html.length > 500) return { html: html.slice(0, 2_000_000), finalUrl: url };
  } catch (err) {
    console.warn("[MARKET-RESEARCH] firecrawl scrape error", (err as Error).message);
  }
  return { error };
}

/**
 * KuantoKusta: é um comparador, não uma loja, mas lista as lojas que vendem o artigo e o preço de cada uma.
 * Procura a ficha pela referência (e pelo código de barras), junta as fichas já encontradas na pesquisa
 * e devolve uma fonte por loja listada, validada pelos mesmos critérios de referência exata.
 */
async function researchKuantoKusta(discoveredUrls: string[], target: ReferenceTarget): Promise<SourceVerdict[]> {
  const pages = new Set(discoveredUrls.filter(isKuantoKustaProductUrl).map(canonicalKuantoKustaUrl));
  const queries = [target.sku, target.barcode].filter((q): q is string => !!q && q.trim().length >= 4);
  for (const q of queries) {
    if (pages.size >= MAX_KUANTOKUSTA_PAGES) break;
    const res = await fetchHtmlWithFallback(kuantoKustaSearchUrl(q));
    if ("error" in res) {
      console.warn("[MARKET-RESEARCH] kuantokusta search", res.error);
      continue;
    }
    for (const link of kuantoKustaProductLinks(res.html, MAX_KUANTOKUSTA_PAGES)) pages.add(link);
  }

  const toRead = [...pages].slice(0, MAX_KUANTOKUSTA_PAGES);
  const results = await Promise.all(
    toRead.map(async (url): Promise<SourceVerdict[]> => {
      const res = await fetchHtmlWithFallback(url);
      if ("error" in res) {
        return [{ url, host: "kuantokusta.pt", via: "kuantokusta", status: "rejected", reason: `KuantoKusta: ${res.error}` }];
      }
      return evaluateKuantoKustaPage(res.finalUrl, res.html, target);
    }),
  );
  // Uma ficha que descreve outro artigo só interessa se nenhuma ficha corresponder.
  const flat = results.flat();
  const matched = flat.filter((v) => v.store_label);
  return matched.length ? matched : flat.slice(0, 2);
}

/**
 * Lê cada página candidata e valida-a no servidor (referência, oferta, moeda, IVA).
 * Nenhuma página sem a referência exata é usada como alternativa.
 * As páginas do KuantoKusta são tratadas à parte (researchKuantoKusta).
 */
async function validatePages(pages: PageHit[], target: ReferenceTarget): Promise<SourceVerdict[]> {
  const verdicts: SourceVerdict[] = [];
  const candidates: PageHit[] = [];
  for (const page of pages) {
    if (isKuantoKustaUrl(page.url)) continue;
    const excluded = excludedHostReason(page.url, target.ownHosts);
    if (excluded) {
      verdicts.push({ url: page.url, host: hostOf(page.url), status: "rejected", reason: excluded });
    } else {
      candidates.push(page);
    }
  }

  // Primeiro as páginas cujo resultado de pesquisa já mostra a referência exata.
  const mentions = (p: PageHit) => !!textMentionsReference(`${p.url} ${p.title ?? ""} ${p.excerpts.join(" ")}`, target);
  candidates.sort((a, b) => Number(mentions(b)) - Number(mentions(a)));

  const toRead = candidates.slice(0, MAX_PAGES_TO_VALIDATE);
  for (const page of candidates.slice(MAX_PAGES_TO_VALIDATE)) {
    verdicts.push({
      url: page.url,
      host: hostOf(page.url),
      status: "rejected",
      reason: `não analisada (limite de ${MAX_PAGES_TO_VALIDATE} páginas por artigo)`,
    });
  }

  const read = await Promise.all(
    toRead.map(async (page): Promise<SourceVerdict> => {
      const base = { url: page.url, host: hostOf(page.url) };
      try {
        const resp = await fetch(page.url, {
          headers: FETCH_HEADERS,
          redirect: "follow",
          signal: AbortSignal.timeout(12000),
        });
        if (!resp.ok) {
          await resp.body?.cancel();
          return { ...base, status: "rejected", reason: `página não acessível para validação (HTTP ${resp.status})` };
        }
        const type = resp.headers.get("content-type") ?? "";
        if (!/html/i.test(type)) {
          await resp.body?.cancel();
          return { ...base, status: "rejected", reason: "não é uma página web de loja" };
        }
        const html = (await resp.text()).slice(0, 1_500_000);
        // Valida pela página final: um redirecionamento para outra loja, comparador ou para a nossa loja conta como esse destino.
        const finalUrl = resp.url || page.url;
        const verdict = evaluateSourcePage(finalUrl, html, target);
        return finalUrl === page.url ? verdict : { ...verdict, reason: `${verdict.reason} (redirecionada de ${base.host})` };
      } catch {
        return { ...base, status: "rejected", reason: "página não acessível para validação (tempo esgotado ou bloqueio)" };
      }
    }),
  );
  return [...read, ...verdicts];
}

/** Débito autoritário de créditos no workspace do cliente. */
async function debitCredits(
  admin: any,
  workspaceId: string,
  userId: string,
  productId: string
): Promise<{ ok: boolean; message?: string; consumed?: number; balance?: number }> {
  const bucket = Math.floor(Date.now() / 60000);
  const { data, error } = await admin.rpc("consume_funnel_credits", {
    p_workspace_id: workspaceId,
    p_user_id: userId,
    p_action_key: "product_market_research",
    p_idempotency_key: `product-market-research:${workspaceId}:${productId}:${bucket}`,
    p_reference_type: "product_market_research",
    p_reference_id: productId,
    p_metadata: { source: "ai-market-price-research" },
  });
  if (error) {
    console.error("[MARKET-RESEARCH] consume_funnel_credits error:", error.message);
    return { ok: false, message: "Não foi possível validar os créditos." };
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.success) return { ok: false, message: row?.message || "Créditos insuficientes." };
  return { ok: true, consumed: row.credits_consumed, balance: row.balance_remaining };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader || "" } } }
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return json({ error: "Unauthorized" }, 401);

    const payload = await req.json().catch(() => ({}));
    const productName = typeof payload.product_name === "string" ? payload.product_name.trim().slice(0, 300) : "";
    const workspaceId = typeof payload.workspace_id === "string" ? payload.workspace_id : "";
    const productId = typeof payload.product_id === "string" ? payload.product_id : "";
    const sku = typeof payload.sku === "string" && payload.sku.trim() ? payload.sku.trim().slice(0, 80) : null;
    const barcode = typeof payload.barcode === "string" && payload.barcode.trim() ? payload.barcode.trim().slice(0, 40) : null;
    const brand = typeof payload.brand === "string" && payload.brand.trim() ? payload.brand.trim().slice(0, 80) : null;
    const costPrice = typeof payload.cost_price === "number" && payload.cost_price > 0 ? payload.cost_price : null;
    const minMarginPct = typeof payload.min_margin_pct === "number" && payload.min_margin_pct >= 0
      ? payload.min_margin_pct
      : DEFAULT_MIN_MARGIN_PCT;
    // Os preços das lojas online são PVP com IVA incluído; o custo é sempre líquido.
    const vatRate = typeof payload.vat_rate === "number" && payload.vat_rate >= 0 && payload.vat_rate < 100
      ? payload.vat_rate
      : 23;

    if (!productName || !workspaceId || !productId) {
      return json({ error: "product_name, workspace_id e product_id são obrigatórios" }, 400);
    }

    const { data: membership } = await supabase
      .from("workspace_members")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (!membership) return json({ error: "Not a workspace member" }, 403);

    // Sem SKU (4+ caracteres) ou código de barras válido não há forma de confirmar o artigo: não pesquisa nem cobra.
    const target: ReferenceTarget = { sku, barcode, productName };
    if (!hasUsableReference(target)) {
      return json({
        success: true,
        grounded: false,
        price_status: "not_confirmed",
        competitors: [],
        source_checks: [],
        market_summary:
          "Preço não confirmado: o artigo não tem uma referência (SKU) nem um código de barras suficientemente específicos para confirmar a loja certa.",
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Domínios próprios da loja do workspace: nunca contam como concorrentes.
    const { data: storeRows } = await admin
      .from("store_settings")
      .select("custom_domain")
      .eq("workspace_id", workspaceId);
    const ownHosts = ((storeRows ?? []) as Array<{ custom_domain: string | null }>)
      .map((r) => r.custom_domain ?? "")
      .filter(Boolean);
    target.ownHosts = ownHosts;

    // Créditos antes de qualquer chamada paga
    const debit = await debitCredits(admin, workspaceId, user.id, productId);
    if (!debit.ok) {
      return json({ error: debit.message, code: "insufficient_credits" }, 402);
    }

    // 1) Descoberta híbrida de páginas reais (motor rápido + pesquisa de retalho)
    const [fastPages, retailPages] = await Promise.all([
      searchCompetitorPages(sku, barcode, productName, brand),
      searchRetailPages(sku, barcode, productName),
    ]);

    const byUrl = new Map<string, PageHit>();
    for (const page of [...fastPages, ...retailPages]) {
      const existing = byUrl.get(page.url);
      if (existing) {
        existing.excerpts = [...new Set([...existing.excerpts, ...page.excerpts])];
      } else {
        byUrl.set(page.url, { ...page });
      }
    }
    const discovered = [...byUrl.values()];

    // 1b) KuantoKusta: lojas e preços listados no comparador (fichas encontradas + pesquisa própria)
    const kuantoKustaVerdicts = await researchKuantoKusta(discovered.map((p) => p.url), target);

    if (!discovered.length && !kuantoKustaVerdicts.length) {
      return json({
        success: true,
        grounded: false,
        price_status: "not_confirmed",
        competitors: [],
        source_checks: [],
        market_summary: sku
          ? `Preço não confirmado: nenhuma loja encontrada com a referência ${sku}. Não foi estimado nenhum preço.`
          : "Preço não confirmado: nenhuma loja encontrada para este artigo. Não foi estimado nenhum preço.",
        credits_consumed: debit.consumed,
        credits_balance: debit.balance,
      });
    }

    // 2) Validação no servidor de cada página: só preços comprovadamente do artigo certo
    const verdicts = [...(await validatePages(discovered, target)), ...kuantoKustaVerdicts];
    const decision = decideMarketPrice({ verdicts, costPrice, vatRate, minMarginPct });
    const sourceChecks = decision.verdicts;

    if (decision.status !== "confirmed" || !decision.market || !decision.suggestion) {
      return json({
        success: true,
        grounded: false,
        price_status: "not_confirmed",
        competitors: [],
        market_summary: decision.summary,
        source_checks: sourceChecks,
        sources: sourceChecks.map((v) => v.url),
        credits_consumed: debit.consumed,
        credits_balance: debit.balance,
      });
    }

    const now = new Date().toISOString();
    const competitors: Competitor[] = decision.accepted.map((v) => ({
      name: (v.host || "Loja").slice(0, 120),
      price: v.price!,
      url: v.url,
      vat_included: true,
      collected_at: now,
      reason: v.reason,
    }));
    const { min: marketMin, max: marketMax, avg: marketAvg } = decision.market;
    const s = decision.suggestion;

    await admin.from("product_market_research").insert({
      workspace_id: workspaceId,
      product_id: productId,
      market_avg_price: marketAvg,
      market_min_price: marketMin,
      market_max_price: marketMax,
      competitors_json: competitors,
      suggested_price: s.gross,
      suggested_margin_pct: s.marginPct,
      research_source: "validated_sources_v2",
      model_used: null,
    });

    return json({
      success: true,
      grounded: true,
      price_status: "confirmed",
      market_avg_price: marketAvg,
      market_min_price: marketMin,
      market_max_price: marketMax,
      suggested_price: s.gross,
      suggested_price_net: s.net,
      suggestion_rule: s.rule,
      vat_rate: vatRate,
      suggested_margin_pct: s.marginPct,
      margin_blocked: s.marginBlocked,
      min_margin_pct: minMarginPct,
      competitors,
      source_checks: sourceChecks,
      sources: sourceChecks.map((v) => v.url),
      market_summary: decision.summary,
      credits_consumed: debit.consumed,
      credits_balance: debit.balance,
    });
  } catch (e) {
    console.error("[MARKET-RESEARCH] Error:", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});
