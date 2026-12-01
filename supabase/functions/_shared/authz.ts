/**
 * Autorização de pedidos a edge functions que usam a service role.
 *
 * Dois tipos de chamador são aceites:
 *  - interno: outra edge function ou job que envia `Authorization: Bearer <service role key>`;
 *  - utilizador: JWT válido, membro do workspace alvo, com a capability pedida
 *    (ou super admin).
 *
 * O `workspaceId` passado a `authorizeRequest` deve vir de um registo lido da
 * base de dados sempre que possível, e não apenas do corpo do pedido.
 */
import { type Capability, requireCapability } from "./capabilities.ts";

export type AuthzResult =
  | { ok: true; internal: boolean; userId?: string; isSuperAdmin?: boolean }
  | { ok: false; status: number; error: string };

function bearerToken(req: Request): string {
  return (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
}

/** Comparação em tempo constante, para não revelar a chave por diferenças de tempo. */
function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

/** True quando o pedido traz a service role key (chamada entre funções ou de um job). */
export function isInternalCall(req: Request): boolean {
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const token = bearerToken(req);
  if (!serviceRoleKey || !token) return false;
  return timingSafeEqual(token, serviceRoleKey);
}

/** Aceita apenas chamadas internas. */
export function authorizeInternal(req: Request): AuthzResult {
  if (isInternalCall(req)) return { ok: true, internal: true };
  return { ok: false, status: 401, error: "service_role_required" };
}

/**
 * Aceita chamadas internas ou um utilizador com `cap` no workspace indicado.
 *
 * @param supabaseAdmin Cliente Supabase com service role.
 */
export async function authorizeRequest(
  // deno-lint-ignore no-explicit-any
  supabaseAdmin: any,
  req: Request,
  workspaceId: string | null | undefined,
  cap: Capability,
): Promise<AuthzResult> {
  if (isInternalCall(req)) return { ok: true, internal: true };

  const result = await requireCapability(supabaseAdmin, req, workspaceId, cap);
  if (!result.ok) {
    return { ok: false, status: result.status ?? 403, error: result.error ?? "forbidden" };
  }
  return {
    ok: true,
    internal: false,
    userId: result.userId,
    isSuperAdmin: result.isSuperAdmin,
  };
}

/** Resposta JSON de recusa, com os cabeçalhos CORS da função. */
export function denyResponse(
  result: { status: number; error: string },
  corsHeaders: Record<string, string>,
): Response {
  return new Response(JSON.stringify({ success: false, ok: false, error: result.error }), {
    status: result.status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
