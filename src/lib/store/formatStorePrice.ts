/**
 * Preço mostrado ao cliente em toda a loja: formato português («345,00 €», «1 244 758,30 €»).
 * Nunca escrever «€» + toFixed(2) na loja.
 */
const formatters = new Map<string, Intl.NumberFormat>();

function formatterFor(currency: string): Intl.NumberFormat {
  let formatter = formatters.get(currency);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat("pt-PT", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
        // pt-PT só agrupa a partir de 5 dígitos por omissão; a loja agrupa sempre.
        useGrouping: "always",
      } as unknown as Intl.NumberFormatOptions);
    } catch {
      formatter = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
    }
    formatters.set(currency, formatter);
  }
  return formatter;
}

export function formatStorePrice(value: unknown, currency?: string | null): string {
  const amount = typeof value === "number" ? value : Number(value);
  const code = (currency || "EUR").toUpperCase();
  return formatterFor(/^[A-Z]{3}$/.test(code) ? code : "EUR").format(Number.isFinite(amount) ? amount : 0);
}
