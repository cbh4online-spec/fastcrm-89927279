/**
 * Morada de entrega pedida no checkout da loja, partilhada entre o browser e a
 * create-store-checkout. Com a morada pedida na loja, o Stripe recebe-a num
 * Customer e não volta a pedi-la (só pede o pagamento).
 */
import { isValidPtPostalCode } from "./storeShipping.ts";

export const MAX_ADDRESS_LINE = 120;
export const MAX_ADDRESS_CITY = 80;

export interface StoreShippingAddressInput {
  line1?: unknown;
  line2?: unknown;
  city?: unknown;
}

export interface StoreShippingAddress {
  name: string;
  line1: string;
  line2: string | null;
  city: string;
  postal_code: string;
  country: string;
}

function clean(v: unknown, max: number): string {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "";
}

/** Código postal PT sempre no formato NNNN-NNN. */
export function formatPostalCode(postalCode: string, country: string): string {
  const pc = postalCode.trim().toUpperCase();
  if (country === "PT") {
    const digits = pc.replace(/\D/g, "");
    if (digits.length === 7) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return pc;
}

export type ShippingAddressField = "line1" | "city" | "postal_code";

/** Campos em falta ou inválidos da morada (vazio = morada completa). */
export function shippingAddressProblems(
  input: StoreShippingAddressInput,
  postalCode: string,
  country: string,
): ShippingAddressField[] {
  const problems: ShippingAddressField[] = [];
  if (clean(input.line1, MAX_ADDRESS_LINE).length < 3) problems.push("line1");
  if (clean(input.city, MAX_ADDRESS_CITY).length < 2) problems.push("city");
  const pc = postalCode.trim();
  const pcOk = country === "PT" ? isValidPtPostalCode(pc) : pc.length >= 3;
  if (!pcOk) problems.push("postal_code");
  return problems;
}

/**
 * Morada a guardar na encomenda e a enviar ao Stripe. null = morada incompleta
 * (o servidor volta então a deixar o Stripe pedi-la, como antes).
 */
export function shippingAddressFromInput(
  input: StoreShippingAddressInput | null | undefined,
  name: string,
  postalCode: string | null | undefined,
  country: string | null | undefined,
): StoreShippingAddress | null {
  if (!input || typeof input !== "object" || !country || !postalCode) return null;
  if (shippingAddressProblems(input, postalCode, country).length > 0) return null;
  const line2 = clean(input.line2, MAX_ADDRESS_LINE);
  return {
    name: clean(name, 120),
    line1: clean(input.line1, MAX_ADDRESS_LINE),
    line2: line2 || null,
    city: clean(input.city, MAX_ADDRESS_CITY),
    postal_code: formatPostalCode(postalCode, country),
    country,
  };
}
