/**
 * Remetente dos emails da loja: nome da loja (sem caracteres que partem o cabeçalho)
 * e o domínio de envio dessa loja (marketing_settings.sender_domain), que tem de estar
 * verificado no Resend. Sem domínio próprio usa o endereço da plataforma.
 */
export const PLATFORM_STORE_SENDER = "noreply@updates.fastcrm.pt";
const STORE_SENDER_PREFIX = "encomendas";
const DOMAIN_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;

export function storeEmailSender(storeName: unknown, senderDomain?: unknown): string {
  const name = typeof storeName === "string" ? storeName.replace(/[<>"\r\n,;]/g, "").trim().slice(0, 60) : "";
  const domain = typeof senderDomain === "string" ? senderDomain.trim().toLowerCase() : "";
  const address = DOMAIN_RE.test(domain) ? `${STORE_SENDER_PREFIX}@${domain}` : PLATFORM_STORE_SENDER;
  return `${name || "Loja"} <${address}>`;
}

/** Lê o domínio da loja; uma falha de leitura nunca impede o envio. */
// deno-lint-ignore no-explicit-any
export async function resolveStoreEmailSender(supabase: any, workspaceId: string, storeName: unknown): Promise<string> {
  try {
    const { data } = await supabase
      .from("marketing_settings")
      .select("sender_domain")
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    return storeEmailSender(storeName, data?.sender_domain);
  } catch {
    return storeEmailSender(storeName);
  }
}
