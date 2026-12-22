import { RENEWAL_EVENT_LABELS, type RenewalEvent } from "@/types/renewal";

const METHOD: Record<string, string> = {
  stripe: "Stripe",
  revolut: "Revolut",
  mbway: "MB WAY",
};
const CHANNEL: Record<string, string> = {
  whatsapp: "WhatsApp",
  email: "email",
  copy: "copiado",
};
const SOURCE: Record<string, string> = {
  stripe_sync: "Lido no Stripe",
  stripe_import: "Importado do Stripe",
  proposal: "A partir de uma proposta",
  order: "A partir de uma encomenda",
  opportunity: "A partir de uma oportunidade",
  manual: "Criado à mão",
};
const day = (ymd: string) => ymd.split("T")[0]!.split("-").reverse().join("/");

/** Texto de um evento do histórico, em português e sem dados técnicos. */
export function describeRenewalEvent(
  event: Pick<RenewalEvent, "event_type" | "payload_json">,
  currency = "EUR",
): { title: string; detail: string } {
  const p = (event.payload_json || {}) as Record<
    string,
    string | number | null | undefined
  >;
  const money = (v: unknown) =>
    new Intl.NumberFormat("pt-PT", { style: "currency", currency }).format(
      Number(v || 0),
    );
  if (p["kind"] === "payment_request") {
    return {
      title: "Pedido de pagamento enviado",
      detail: [
        METHOD[String(p["method"])] ?? p["method"],
        CHANNEL[String(p["channel"])] ?? p["channel"],
        money(p["amount"]),
      ]
        .filter(Boolean)
        .join(" · "),
    };
  }
  const days = typeof p["days_until"] === "number" ? p["days_until"] : null;
  const detail = [
    p["item_name"],
    days !== null &&
      (days < 0
        ? `${-days} dias de atraso`
        : days === 0
          ? "vence hoje"
          : `faltam ${days} dias`),
    p["amount"] != null && money(p["amount"]),
    p["method_label"],
    p["reference"] && `ref. ${p["reference"]}`,
    p["invoice_number"] && `fatura ${p["invoice_number"]}`,
    p["next_renewal_date"] && `renova a ${day(String(p["next_renewal_date"]))}`,
    p["remaining"] != null &&
      p["included"] != null &&
      `${p["remaining"]}h de ${p["included"]}h`,
    p["recipient_type"] &&
      `email ao ${p["recipient_type"] === "client" ? "cliente" : "responsável"}`,
    SOURCE[String(p["source"] ?? p["source_type"])],
  ]
    .filter(Boolean)
    .join(" · ");
  return { title: RENEWAL_EVENT_LABELS[event.event_type] ?? "Evento", detail };
}
