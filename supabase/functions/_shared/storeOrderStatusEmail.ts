/**
 * Email ao cliente quando a encomenda da loja muda de estado.
 * O conteúdo vem sempre da encomenda gravada, nunca do pedido. Cada envio aceite fica no
 * histórico da encomenda (store_order_events, «customer_email») e serve para não repetir o
 * mesmo aviso; um número de rastreio novo volta a avisar.
 */
import { resolveStoreEmailSender } from "./storeEmailSender.ts";

export const CUSTOMER_EMAIL_EVENT = "customer_email";

export interface StoreStatusOrder {
  id: string;
  workspace_id: string;
  status: string;
  order_number: string | null;
  customer_name: string | null;
  customer_email: string | null;
  items: Array<{ name: string; quantity: number; unit_price: number }> | null;
  total: number | null;
  tracking_number: string | null;
  tracking_carrier: string | null;
  tracking_url: string | null;
}

export type StatusEmailResult =
  | { sent: true; status: string }
  | { sent: false; reason: "no_email" | "status_mismatch" | "already_sent" | "refused" };

const STATUS_LABELS: Record<string, string> = {
  pending: "Pendente",
  paid: "Pago",
  confirmed: "Confirmada",
  processing: "Em Processamento",
  shipped: "Enviada",
  delivered: "Entregue",
  completed: "Concluída",
  cancelled: "Cancelada",
  refunded: "Reembolsada",
};

const STATUS_MESSAGES: Record<string, { subject: string; heading: string; body: string }> = {
  paid: {
    subject: "Pagamento confirmado",
    heading: "Pagamento recebido!",
    body: "O pagamento da sua encomenda foi confirmado com sucesso. Vamos iniciar o processamento em breve.",
  },
  confirmed: {
    subject: "Encomenda confirmada",
    heading: "Encomenda confirmada!",
    body: "A sua encomenda foi confirmada e será processada em breve.",
  },
  processing: {
    subject: "Encomenda em processamento",
    heading: "Estamos a preparar a sua encomenda!",
    body: "A sua encomenda está a ser preparada para envio. Receberá uma notificação quando for expedida.",
  },
  shipped: {
    subject: "Encomenda enviada! 📦",
    heading: "A sua encomenda foi enviada!",
    body: "Temos boas notícias — a sua encomenda está a caminho!",
  },
  delivered: {
    subject: "Encomenda entregue ✅",
    heading: "Encomenda entregue!",
    body: "A sua encomenda foi entregue com sucesso. Esperamos que esteja satisfeito com a sua compra!",
  },
  completed: {
    subject: "Encomenda concluída",
    heading: "Encomenda concluída!",
    body: "A sua encomenda foi concluída. Obrigado pela sua compra!",
  },
  cancelled: {
    subject: "Encomenda cancelada",
    heading: "Encomenda cancelada",
    body: "A sua encomenda foi cancelada. Se não solicitou este cancelamento, por favor contacte-nos.",
  },
  refunded: {
    subject: "Reembolso processado",
    heading: "Reembolso efetuado",
    body: "O reembolso da sua encomenda foi processado. O valor será devolvido ao método de pagamento original.",
  },
};

const BADGE_COLORS: Record<string, string> = {
  paid: "#16a34a",
  confirmed: "#2563eb",
  processing: "#d97706",
  shipped: "#7c3aed",
  delivered: "#16a34a",
  completed: "#16a34a",
  cancelled: "#dc2626",
  refunded: "#6b7280",
};

const CARRIER_LABELS: Record<string, string> = {
  ctt: "CTT", dpd: "DPD", gls: "GLS", ups: "UPS", fedex: "FedEx", dhl: "DHL",
};

const escapeHtml = (v: unknown) =>
  String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

function trackingBlock(order: StoreStatusOrder): string {
  if (order.status !== "shipped" || !order.tracking_number) return "";
  const carrier = order.tracking_carrier && order.tracking_carrier !== "other"
    ? CARRIER_LABELS[order.tracking_carrier] ?? order.tracking_carrier
    : "";
  const url = /^https?:\/\//i.test(order.tracking_url ?? "") ? order.tracking_url : "";
  return `
        <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;padding:16px;margin:20px 0">
          <p style="margin:0 0 8px;font-weight:600;color:#0369a1">📦 Informação de rastreio</p>
          ${carrier ? `<p style="margin:0 0 4px"><strong>Transportadora:</strong> ${escapeHtml(carrier)}</p>` : ""}
          <p style="margin:0"><strong>Número de rastreio:</strong> <code style="background:#e0f2fe;padding:2px 6px;border-radius:4px">${escapeHtml(order.tracking_number)}</code></p>
          ${url ? `<p style="margin:12px 0 0"><a href="${escapeHtml(url)}" style="background:#0284c7;color:white;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:600;display:inline-block">Rastrear encomenda</a></p>` : ""}
        </div>`;
}

export function buildStoreStatusEmail(order: StoreStatusOrder): { subject: string; html: string } {
  const label = STATUS_LABELS[order.status] || order.status;
  const info = STATUS_MESSAGES[order.status] || {
    subject: "Atualização da encomenda",
    heading: "Atualização da sua encomenda",
    body: `O estado da sua encomenda foi atualizado para: ${escapeHtml(label)}.`,
  };
  const orderRef = order.order_number ? ` #${order.order_number}` : "";
  const itemsHtml = (order.items ?? []).map((i) =>
    `<tr><td style="padding:8px;border-bottom:1px solid #eee">${escapeHtml(i.name)}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:center">${Number(i.quantity)}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right">€${(Number(i.unit_price) * Number(i.quantity)).toFixed(2)}</td></tr>`
  ).join("");

  return {
    subject: `${info.subject}${orderRef}`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:20px">
        <h1 style="color:#333;margin-bottom:8px">${info.heading}</h1>
        <p>Olá ${escapeHtml(order.customer_name)},</p>
        <p>${info.body}</p>
        <div style="background:#f9fafb;border-radius:8px;padding:16px;margin:20px 0">
          <p style="margin:0 0 8px"><strong>Encomenda:</strong>${escapeHtml(orderRef)}</p>
          <p style="margin:0 0 8px"><strong>Estado:</strong> <span style="background:${BADGE_COLORS[order.status] || "#6b7280"};color:white;padding:3px 10px;border-radius:12px;font-size:13px">${escapeHtml(label)}</span></p>
          <p style="margin:0"><strong>Total:</strong> €${Number(order.total ?? 0).toFixed(2)}</p>
        </div>
        ${trackingBlock(order)}
        <table style="width:100%;border-collapse:collapse;margin:20px 0">
          <thead><tr style="background:#f5f5f5"><th style="padding:8px;text-align:left">Produto</th><th style="padding:8px;text-align:center">Qtd</th><th style="padding:8px;text-align:right">Total</th></tr></thead>
          <tbody>${itemsHtml}</tbody>
        </table>
        <p style="color:#999;font-size:12px;margin-top:32px;border-top:1px solid #eee;padding-top:16px">Se tiver alguma questão, não hesite em contactar-nos.</p>
      </div>`,
  };
}

interface Mailer {
  emails: {
    send: (payload: Record<string, unknown>) => Promise<{ error: { statusCode?: number } | null }>;
  };
}

export async function sendStoreStatusEmail(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  resend: Mailer,
  order: StoreStatusOrder,
  requestedStatus: string,
): Promise<StatusEmailResult> {
  if (order.status !== requestedStatus) return { sent: false, reason: "status_mismatch" };
  if (!order.customer_email) return { sent: false, reason: "no_email" };

  const trackingNumber = order.status === "shipped" ? order.tracking_number || null : null;
  const { data: previous, error: previousError } = await supabase
    .from("store_order_events")
    .select("metadata")
    .eq("order_id", order.id)
    .eq("event_type", CUSTOMER_EMAIL_EVENT);
  if (previousError) throw new Error(`Order history unavailable: ${previousError.message}`);
  const alreadySent = ((previous ?? []) as Array<{ metadata: { status?: string; tracking_number?: string | null } | null }>).some(({ metadata }) =>
    metadata?.status === order.status && (!trackingNumber || metadata?.tracking_number === trackingNumber)
  );
  if (alreadySent) return { sent: false, reason: "already_sent" };

  const { data: settings } = await supabase
    .from("store_settings")
    .select("notification_email, store_name")
    .eq("workspace_id", order.workspace_id)
    .maybeSingle();

  const mail = await resend.emails.send({
    from: await resolveStoreEmailSender(supabase, order.workspace_id, settings?.store_name),
    ...(settings?.notification_email ? { reply_to: settings.notification_email } : {}),
    to: [order.customer_email],
    ...buildStoreStatusEmail(order),
  });
  if (mail.error) {
    console.error(`[ORDER-STATUS-EMAIL] Refused by the provider (${mail.error.statusCode ?? "network"}) for order ${order.id}`);
    return { sent: false, reason: "refused" };
  }

  const { error: eventError } = await supabase.from("store_order_events").insert({
    order_id: order.id,
    workspace_id: order.workspace_id,
    event_type: CUSTOMER_EMAIL_EVENT,
    description: `Email enviado ao cliente: ${STATUS_LABELS[order.status] || order.status}`,
    metadata: { status: order.status, tracking_number: trackingNumber },
  });
  if (eventError) console.error(`[ORDER-STATUS-EMAIL] Email sent but not recorded: ${eventError.message}`);
  return { sent: true, status: order.status };
}
