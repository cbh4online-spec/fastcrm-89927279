// Bilhete partilhado com meta-lead-ads-manage: token de utilizador cifrado (AES-GCM), preso a quem
// autorizou e à organização, válido 10 minutos. A chave deriva do segredo da app, por isso um bilhete
// emitido no «Ligar com o Facebook» abre aqui sem o token passar em claro pelo browser.
type TicketConfig = { appSecret: string };

async function ticketKey(config: TicketConfig) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`meta-lead-ads-ticket:${config.appSecret}`));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}

const toBase64Url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromBase64Url = (text: string) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));

export async function openMetaTicket(config: TicketConfig, ticket: string, userId: string, workspaceId: string): Promise<string | null> {
  try {
    const bytes = fromBase64Url(ticket);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(0, 12) }, await ticketKey(config), bytes.slice(12));
    const data = JSON.parse(new TextDecoder().decode(plain)) as { t?: unknown; u?: unknown; w?: unknown; e?: unknown };
    if (typeof data.t !== "string" || data.u !== userId || data.w !== workspaceId || typeof data.e !== "number" || data.e < Date.now()) return null;
    return data.t;
  } catch {
    return null;
  }
}

export async function sealMetaTicket(config: TicketConfig, token: string, userId: string, workspaceId: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify({ t: token, u: userId, w: workspaceId, e: Date.now() + 10 * 60_000 }));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await ticketKey(config), plain));
  const out = new Uint8Array(iv.length + cipher.length);
  out.set(iv);
  out.set(cipher, iv.length);
  return toBase64Url(out);
}
