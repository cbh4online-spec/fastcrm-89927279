/**
 * Remetente dos emails da loja: nome da loja (sem caracteres que partem o cabeçalho)
 * e o endereço verificado da plataforma.
 */
export function storeEmailSender(storeName: unknown): string {
  const name = typeof storeName === "string" ? storeName.replace(/[<>"\r\n,;]/g, "").trim().slice(0, 60) : "";
  return `${name || "Loja"} <noreply@updates.fastcrm.pt>`;
}
