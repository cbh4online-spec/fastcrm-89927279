/**
 * Email ao cliente com os dados para pagar uma encomenda da loja por Ifthenpay
 * (referência Multibanco ou pedido MB WAY). Função pura: sem rede nem Deno,
 * para poder ser testada no vitest. Os valores vêm do servidor (pagamento
 * guardado em ifthenpay_payments), nunca do browser.
 */

export type IfthenpayEmailPayment = {
  method: string;
  amount: number;
  currency?: string | null;
  entity?: string | null;
  reference?: string | null;
  phone_hint?: string | null;
  expires_at?: string | null;
};

export type IfthenpayEmailInput = {
  orderNumber: string;
  customerName?: string | null;
  storeName?: string | null;
  payment: IfthenpayEmailPayment;
};

const escapeHtml = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** Referência Multibanco em grupos de 3 («123 456 789»), como aparece no multibanco. */
export function formatMbReference(ref: string): string {
  const digits = String(ref).replace(/\D/g, "");
  return digits.replace(/(\d{3})(?=\d)/g, "$1 ");
}

export function formatEuro(amount: number, currency = "EUR"): string {
  const n = Number(amount);
  const txt = n.toFixed(2).replace(".", ",");
  return currency === "EUR" ? `${txt} €` : `${txt} ${currency}`;
}

/** Data/hora de Lisboa, por extenso curto: «17/12/2026, 10:05». */
export function formatLisbonDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("pt-PT", {
    timeZone: "Europe/Lisbon",
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(d);
}

/**
 * Devolve null quando não há dados suficientes para o cliente pagar
 * (ex.: Multibanco sem entidade/referência) — nesse caso não se envia nada.
 */
export function buildIfthenpayPaymentEmail(input: IfthenpayEmailInput): { subject: string; html: string; text: string } | null {
  const { payment } = input;
  const store = (input.storeName || "").trim() || "Loja";
  const name = (input.customerName || "").trim();
  const amount = formatEuro(payment.amount, payment.currency || "EUR");
  const until = payment.expires_at ? formatLisbonDateTime(payment.expires_at) : "";
  const hello = name ? `Olá ${name},` : "Olá,";
  const order = input.orderNumber;

  if (payment.method === "multibanco") {
    if (!payment.entity || !payment.reference) return null;
    const ref = formatMbReference(payment.reference);
    const subject = `Referência Multibanco da encomenda #${order} — ${store}`;
    const text = [
      hello,
      "",
      `A sua encomenda #${order} fica reservada até recebermos o pagamento.`,
      "Pague por Multibanco ou no homebanking com estes dados:",
      `Entidade: ${payment.entity}`,
      `Referência: ${ref}`,
      `Valor: ${amount}`,
      until ? `Pagar até: ${until} (hora de Lisboa)` : "",
      "",
      "Depois de pago, receberá a confirmação da encomenda por email.",
      until ? "Se não for paga até essa data, a encomenda é cancelada automaticamente." : "",
      "",
      store,
    ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
    const row = (k: string, v: string) =>
      `<tr><td style="padding:6px 12px;color:#555">${escapeHtml(k)}</td><td style="padding:6px 12px;font-weight:bold;font-family:monospace;font-size:16px">${escapeHtml(v)}</td></tr>`;
    const html = `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#222">
        <h1 style="font-size:20px">Pagamento da encomenda #${escapeHtml(order)}</h1>
        <p>${escapeHtml(hello)}</p>
        <p>A sua encomenda fica reservada até recebermos o pagamento. Pague por Multibanco ou no homebanking com estes dados:</p>
        <table style="border-collapse:collapse;margin:16px 0;background:#f6f6f6;border-radius:8px">
          ${row("Entidade", String(payment.entity))}
          ${row("Referência", ref)}
          ${row("Valor", amount)}
          ${until ? row("Pagar até", `${until} (hora de Lisboa)`) : ""}
        </table>
        <p>Depois de pago, receberá a confirmação da encomenda por email.</p>
        ${until ? `<p style="color:#666;font-size:14px">Se não for paga até essa data, a encomenda é cancelada automaticamente.</p>` : ""}
        <p style="color:#666;font-size:14px">${escapeHtml(store)}</p>
      </div>`;
    return { subject, html, text };
  }

  if (payment.method === "mbway") {
    const phone = payment.phone_hint ? ` (${payment.phone_hint})` : "";
    const subject = `Confirme o pagamento MB WAY da encomenda #${order} — ${store}`;
    const text = [
      hello,
      "",
      `Enviámos um pedido de pagamento MB WAY de ${amount} para o seu telemóvel${phone}.`,
      `Abra a app MB WAY e aceite o pagamento${until ? ` até ${until} (hora de Lisboa)` : ""}.`,
      "Se o pedido expirar, volte à loja e faça a encomenda de novo.",
      "",
      "Depois de pago, receberá a confirmação da encomenda por email.",
      "",
      store,
    ].join("\n");
    const html = `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto;color:#222">
        <h1 style="font-size:20px">Pagamento MB WAY da encomenda #${escapeHtml(order)}</h1>
        <p>${escapeHtml(hello)}</p>
        <p>Enviámos um pedido de pagamento MB WAY de <strong>${escapeHtml(amount)}</strong> para o seu telemóvel${escapeHtml(phone)}.</p>
        <p>Abra a app MB WAY e aceite o pagamento${until ? ` até <strong>${escapeHtml(until)}</strong> (hora de Lisboa)` : ""}.</p>
        <p style="color:#666;font-size:14px">Se o pedido expirar, volte à loja e faça a encomenda de novo. Depois de pago, receberá a confirmação da encomenda por email.</p>
        <p style="color:#666;font-size:14px">${escapeHtml(store)}</p>
      </div>`;
    return { subject, html, text };
  }

  return null;
}
