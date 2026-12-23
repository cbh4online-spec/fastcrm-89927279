// Quota de IA com reserva atómica (migração drizzle 0242).
//
// Uso: reservar antes de chamar o modelo, confirmar depois de uma resposta válida e devolver
// se a chamada falhar. `withAIQuota` faz os três passos. Ainda não substitui o aiGate em
// nenhuma função: o piloto entra com a porta única para LLMs (bgi-insights).

export type AIQuotaTier = "micro" | "light" | "medium" | "heavy" | "agent";

export type AIQuotaDenyReason = "no_plan" | "plan_free" | "tier_not_in_plan" | "quota_exhausted" | "token_budget" | "error";

export interface AIQuotaReservation {
  allowed: true;
  reservationId: string;
  isOverage: boolean;
  overagePrice: number | null;
}

export interface AIQuotaDenied {
  allowed: false;
  reason: AIQuotaDenyReason;
  detail?: Record<string, unknown>;
}

// Só o que precisamos do cliente Supabase (service role), para poder testar sem Deno.
export interface RpcClient {
  rpc(fn: string, args: Record<string, unknown>): PromiseLike<{ data: unknown; error: { message: string } | null }>;
}

export class AIQuotaDeniedError extends Error {
  constructor(public readonly denied: AIQuotaDenied) {
    super(`Quota de IA indisponível: ${denied.reason}`);
    this.name = "AIQuotaDeniedError";
  }
}

export async function reserveAIQuota(
  supabase: RpcClient,
  params: {
    workspaceId: string;
    tier: AIQuotaTier;
    edgeFunction: string;
    userId?: string | null;
    estimatedTokens?: number;
    ttlSeconds?: number;
  },
): Promise<AIQuotaReservation | AIQuotaDenied> {
  const { data, error } = await supabase.rpc("ai_quota_reserve", {
    p_workspace_id: params.workspaceId,
    p_tier: params.tier,
    p_edge_function: params.edgeFunction,
    p_user_id: params.userId ?? null,
    p_estimated_tokens: Math.max(0, Math.ceil(params.estimatedTokens ?? 0)),
    p_ttl_seconds: params.ttlSeconds ?? 600,
  });
  // Falha fechada: sem resposta da base não há chamada ao modelo.
  if (error || !data || typeof data !== "object") {
    return { allowed: false, reason: "error", detail: { message: error?.message ?? "sem resposta" } };
  }
  const r = data as Record<string, unknown>;
  if (r["allowed"] === true && typeof r["reservation_id"] === "string") {
    return {
      allowed: true,
      reservationId: r["reservation_id"],
      isOverage: r["is_overage"] === true,
      overagePrice: typeof r["overage_price"] === "number" ? r["overage_price"] : null,
    };
  }
  const { allowed: _a, reason, ...detail } = r;
  return { allowed: false, reason: (reason as AIQuotaDenyReason) ?? "error", detail };
}

export async function commitAIQuota(
  supabase: RpcClient,
  reservationId: string,
  tokens?: { input?: number | undefined; output?: number | undefined },
): Promise<boolean> {
  const { data, error } = await supabase.rpc("ai_quota_commit", {
    p_reservation_id: reservationId,
    p_tokens_input: tokens?.input ?? null,
    p_tokens_output: tokens?.output ?? null,
  });
  if (error) console.error("[AI-QUOTA] commit error:", error.message);
  const r = data as { ok?: boolean; reason?: string; status?: string } | null;
  // Já confirmada (p.ex. segunda tentativa depois de uma resposta perdida) conta como sucesso.
  return !error && (r?.ok === true || (r?.reason === "already_settled" && r?.status === "committed"));
}

export async function releaseAIQuota(supabase: RpcClient, reservationId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("ai_quota_release", { p_reservation_id: reservationId });
  if (error) console.error("[AI-QUOTA] release error:", error.message);
  return !error && (data as { ok?: boolean } | null)?.ok === true;
}

// Reserva, corre `fn` e confirma; se `fn` falhar, devolve a reserva e volta a lançar o erro.
// Se a quota for recusada lança AIQuotaDeniedError sem chamar `fn`.
export async function withAIQuota<T>(
  supabase: RpcClient,
  params: Parameters<typeof reserveAIQuota>[1],
  fn: (reservation: AIQuotaReservation) => Promise<{ result: T; tokensInput?: number; tokensOutput?: number }>,
): Promise<T> {
  const reservation = await reserveAIQuota(supabase, params);
  if (reservation.allowed === false) throw new AIQuotaDeniedError(reservation);

  let out: Awaited<ReturnType<typeof fn>>;
  try {
    out = await fn(reservation);
  } catch (e) {
    await releaseAIQuota(supabase, reservation.reservationId);
    throw e;
  }
  const tokens = { input: out.tokensInput, output: out.tokensOutput };
  // A chamada já foi feita e a resposta é válida: não se transforma em erro para o utilizador.
  // Tenta confirmar duas vezes; se falhar, a reserva expira e um commit posterior (mesmo id)
  // ainda a conta (expired -> committed), por isso o id fica no registo de erro.
  if (!(await commitAIQuota(supabase, reservation.reservationId, tokens))
    && !(await commitAIQuota(supabase, reservation.reservationId, tokens))) {
    console.error("[AI-QUOTA] commit falhou duas vezes; reserva por confirmar:", reservation.reservationId);
  }
  return out.result;
}
