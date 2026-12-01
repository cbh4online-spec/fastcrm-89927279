/**
 * `state` assinado para fluxos OAuth.
 *
 * A função que inicia o fluxo autentica o utilizador e assina o state; o
 * callback só aceita um state com assinatura válida e dentro do prazo. Assim o
 * workspace e o utilizador a que a ligação fica associada não podem ser
 * escolhidos por quem abre o URL de callback.
 *
 * A chave de assinatura deriva da service role key, que já existe em todas as
 * edge functions, pelo que não é preciso configurar um segredo novo.
 */

const STATE_TTL_SECONDS = 15 * 60;
const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function signingKey(): Promise<CryptoKey> {
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret) throw new Error("SUPABASE_SERVICE_ROLE_KEY not configured");
  return await crypto.subtle.importKey(
    "raw",
    encoder.encode(`oauth-state:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

/** Devolve um state opaco e seguro para URL: `<payload>.<assinatura>`. */
export async function signOAuthState(payload: Record<string, unknown>): Promise<string> {
  const body = toBase64Url(
    encoder.encode(
      JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + STATE_TTL_SECONDS }),
    ),
  );
  const signature = await crypto.subtle.sign("HMAC", await signingKey(), encoder.encode(body));
  return `${body}.${toBase64Url(new Uint8Array(signature))}`;
}

/** Devolve o payload se a assinatura for válida e o state não tiver expirado; caso contrário null. */
export async function verifyOAuthState<T extends Record<string, unknown>>(
  state: string | null | undefined,
): Promise<T | null> {
  if (!state) return null;
  const [body, signature, ...rest] = state.split(".");
  if (!body || !signature || rest.length > 0) return null;

  try {
    const valid = await crypto.subtle.verify(
      "HMAC",
      await signingKey(),
      fromBase64Url(signature),
      encoder.encode(body),
    );
    if (!valid) return null;

    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(body)));
    if (typeof payload?.exp !== "number" || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload as T;
  } catch {
    return null;
  }
}
