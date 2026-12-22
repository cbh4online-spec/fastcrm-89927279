/**
 * API de conversões da Meta para as lojas: usada por store-capi-event (eventos do browser),
 * create-store-checkout (consentimento da encomenda) e storeOrderPaid (compra paga).
 * Nunca envia nada sem pixel e token da própria loja nem sem consentimento de marketing.
 */
export const META_GRAPH_VERSION = "v23.0";

type Row = Record<string, unknown>;
type Input<K extends string> = Partial<Record<K, unknown>>;

/** Mesmo identificador no browser e no servidor: a Meta conta a compra uma só vez. */
export const purchaseEventId = (orderId: string) => `purchase_${orderId}`;

export async function sha256Hex(value: string): Promise<string> {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Só algarismos, com indicativo; um número português de 9 algarismos recebe o 351. */
export function normalizeMetaPhone(value: string): string {
  const digits = value.replace(/\D/g, "").replace(/^00/, "");
  return /^[239]\d{8}$/.test(digits) ? `351${digits}` : digits;
}

const matching = (value: unknown, re: RegExp): string | null =>
  typeof value === "string" && re.test(value) ? value : null;
export const parseFbp = (v: unknown) =>
  matching(v, /^fb\.\d\.\d{1,20}\.\d{1,20}$/);
export const parseFbc = (v: unknown) =>
  matching(v, /^fb\.\d\.\d{1,20}\.[\w.-]{1,500}$/);

export function parseSourceUrl(value: unknown): string | null {
  try {
    const url = new URL(String(value));
    if (url.protocol !== "https:") return null;
    // Sem parâmetros: podem trazer dados do cliente ou da encomenda.
    return `${url.origin}${url.pathname}`.slice(0, 500);
  } catch {
    return null;
  }
}

export interface OrderMetaSignals {
  fbp: string | null;
  fbc: string | null;
  user_agent: string | null;
  source_url: string | null;
}

/** Sinais enviados pelo checkout; null sem consentimento explícito de marketing. */
export function parseCheckoutMetaSignals(
  input: unknown,
  userAgent: string | null,
): OrderMetaSignals | null {
  const raw = (input && typeof input === "object" ? input : {}) as Input<
    "marketingConsent" | "fbp" | "fbc" | "sourceUrl"
  >;
  if (raw.marketingConsent !== true) return null;
  return {
    fbp: parseFbp(raw.fbp),
    fbc: parseFbc(raw.fbc),
    user_agent: userAgent?.slice(0, 500) || null,
    source_url: parseSourceUrl(raw.sourceUrl),
  };
}

/** Guarda os sinais da encomenda. Nunca impede a encomenda (nem com a migração por aplicar). */
export async function saveOrderMetaSignals(
  supabase: any,
  args: {
    orderId: string | null | undefined;
    workspaceId: string;
    input: unknown;
    userAgent: string | null;
  },
): Promise<void> {
  try {
    const signals = parseCheckoutMetaSignals(args.input, args.userAgent);
    if (!signals || !args.orderId) return;
    const { error } = await supabase
      .from("store_order_meta_signals")
      .insert({
        order_id: args.orderId,
        workspace_id: args.workspaceId,
        ...signals,
      });
    if (error) console.error("[STORE-META] signals not saved", error.message);
  } catch (e) {
    console.error("[STORE-META] signals not saved", (e as Error).message);
  }
}

export interface StoreMetaTarget {
  pixelId: string;
  token: string;
}

/** Pixel e token da loja; null se faltar um deles. */
export async function loadStoreMetaTarget(
  supabase: any,
  workspaceId: string,
): Promise<StoreMetaTarget | null> {
  const [settings, credentials] = await Promise.all([
    supabase
      .from("store_settings")
      .select("facebook_pixel_id")
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
    supabase
      .from("store_meta_credentials")
      .select("capi_token")
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
  ]);
  const pixelId = String(settings.data?.facebook_pixel_id ?? "").trim();
  const token = String(credentials.data?.capi_token ?? "").trim();
  return /^\d{10,20}$/.test(pixelId) && token ? { pixelId, token } : null;
}

export async function sendMetaEvent(
  target: StoreMetaTarget,
  event: Row,
  fetcher: typeof fetch = fetch,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetcher(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${target.pixelId}/events`,
      {
        method: "POST",
        // O token vai no cabeçalho, não no endereço, para não ficar em registos.
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${target.token}`,
        },
        body: JSON.stringify({ data: [event] }),
        signal: AbortSignal.timeout(8000),
      },
    );
    if (res.ok) return { ok: true };
    const body = await res.json().catch(() => null);
    return {
      ok: false,
      error: String(body?.error?.message ?? `HTTP ${res.status}`).slice(0, 300),
    };
  } catch (e) {
    return { ok: false, error: (e as Error).message.slice(0, 300) };
  }
}

export interface PaidOrderForMeta {
  id: string;
  total: number | string | null;
  currency: string | null;
  paid_at: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  items: Array<{
    product_id?: string;
    quantity?: number;
    unit_price?: number;
    sku?: string | null;
  }> | null;
}

/** Evento Purchase; `skuById` tem o SKU do produto (o id do catálogo), não o da variante. */
export async function buildPurchaseEvent(
  order: PaidOrderForMeta,
  signals: OrderMetaSignals,
  skuById: Map<string, string>,
): Promise<Row> {
  const user: Input<"em" | "ph" | "fbp" | "fbc" | "client_user_agent"> = {};
  const email = order.customer_email?.trim().toLowerCase();
  if (email) user.em = [await sha256Hex(email)];
  const phone = normalizeMetaPhone(order.customer_phone ?? "");
  if (phone) user.ph = [await sha256Hex(phone)];
  if (signals.fbp) user.fbp = signals.fbp;
  if (signals.fbc) user.fbc = signals.fbc;
  if (signals.user_agent) user.client_user_agent = signals.user_agent;

  const contents = (Array.isArray(order.items) ? order.items : [])
    .filter((i) => i.product_id)
    .map((i) => ({
      id: skuById.get(i.product_id!) || i.product_id!,
      quantity: Number(i.quantity) || 1,
      item_price: Number(i.unit_price) || 0,
    }));

  return {
    event_name: "Purchase",
    event_id: purchaseEventId(order.id),
    event_time: Math.floor(
      (order.paid_at ? Date.parse(order.paid_at) : Date.now()) / 1000,
    ),
    action_source: "website",
    ...(signals.source_url ? { event_source_url: signals.source_url } : {}),
    user_data: user,
    custom_data: {
      value: Number(order.total) || 0,
      currency: (order.currency || "EUR").toUpperCase(),
      content_type: "product",
      content_ids: contents.map((c) => c.id),
      contents,
      num_items: contents.reduce((sum, c) => sum + c.quantity, 0),
      order_id: order.id,
    },
  };
}

/** Envia a compra de uma encomenda paga, uma única vez. Nunca lança erro. */
export async function sendStorePurchaseToMeta(
  supabase: any,
  workspaceId: string,
  order: PaidOrderForMeta,
  fetcher: typeof fetch = fetch,
): Promise<"sent" | "skipped" | "failed"> {
  try {
    const target = await loadStoreMetaTarget(supabase, workspaceId);
    if (!target) return "skipped";
    // Sem linha = sem consentimento. O sent_at reserva o envio, para nunca sair duas vezes.
    const { data: claimed } = await supabase
      .from("store_order_meta_signals")
      .update({ sent_at: new Date().toISOString() })
      .eq("order_id", order.id)
      .eq("workspace_id", workspaceId)
      .is("sent_at", null)
      .select("fbp, fbc, user_agent, source_url");
    const signals = claimed?.[0] as OrderMetaSignals | undefined;
    if (!signals) return "skipped";

    const ids = [
      ...new Set((order.items ?? []).map((i) => i.product_id).filter(Boolean)),
    ];
    const { data: products } = ids.length
      ? await supabase
          .from("products")
          .select("id, sku")
          .eq("workspace_id", workspaceId)
          .in("id", ids)
      : { data: [] };
    const skuById = new Map<string, string>(
      (products ?? [])
        .filter((p: any) => p.sku?.trim())
        .map((p: any) => [p.id, p.sku.trim()]),
    );

    const result = await sendMetaEvent(
      target,
      await buildPurchaseEvent(order, signals, skuById),
      fetcher,
    );
    if (result.ok) return "sent";
    console.error("[STORE-META] purchase not accepted", {
      orderId: order.id,
      error: result.error,
    });
    await supabase
      .from("store_order_meta_signals")
      .update({ error: result.error })
      .eq("order_id", order.id);
    return "failed";
  } catch (e) {
    console.error("[STORE-META] purchase failed", {
      orderId: order.id,
      error: (e as Error).message,
    });
    return "failed";
  }
}

/** A compra não entra por aqui: só o servidor a envia, a partir da encomenda paga. */
const BROWSER_EVENTS = new Set([
  "ViewContent",
  "AddToCart",
  "InitiateCheckout",
]);

/** Valida o corpo recebido do browser; null = recusado. */
export function buildBrowserEvent(
  body: unknown,
  request: { userAgent: string | null; ip: string | null },
): { workspaceId: string; event: Row } | null {
  const raw = (body && typeof body === "object" ? body : {}) as Input<
    | "workspace_id"
    | "marketing_consent"
    | "event_name"
    | "event_id"
    | "event_source_url"
    | "fbp"
    | "fbc"
    | "custom_data"
  >;
  const workspaceId = matching(raw.workspace_id, /^[0-9a-f-]{36}$/i);
  const eventId = matching(raw.event_id, /^[\w-]{8,80}$/);
  if (
    raw.marketing_consent !== true ||
    !workspaceId ||
    !eventId ||
    !BROWSER_EVENTS.has(String(raw.event_name))
  )
    return null;

  const custom = (
    raw.custom_data && typeof raw.custom_data === "object"
      ? raw.custom_data
      : {}
  ) as Input<"value" | "currency" | "content_ids" | "num_items">;
  const fbp = parseFbp(raw.fbp);
  const fbc = parseFbc(raw.fbc);
  const sourceUrl = parseSourceUrl(raw.event_source_url);
  return {
    workspaceId,
    event: {
      event_name: raw.event_name,
      event_id: eventId,
      event_time: Math.floor(Date.now() / 1000),
      action_source: "website",
      ...(sourceUrl ? { event_source_url: sourceUrl } : {}),
      user_data: {
        ...(fbp ? { fbp } : {}),
        ...(fbc ? { fbc } : {}),
        ...(request.userAgent
          ? { client_user_agent: request.userAgent.slice(0, 500) }
          : {}),
        ...(request.ip ? { client_ip_address: request.ip } : {}),
      },
      custom_data: {
        value: Number(custom.value) || 0,
        currency: matching(custom.currency, /^[A-Z]{3}$/) ?? "EUR",
        content_type: "product",
        content_ids: (Array.isArray(custom.content_ids)
          ? custom.content_ids
          : []
        )
          .slice(0, 100)
          .map((id) => String(id).slice(0, 100)),
        ...(Number(custom.num_items) > 0
          ? { num_items: Number(custom.num_items) }
          : {}),
      },
    },
  };
}
