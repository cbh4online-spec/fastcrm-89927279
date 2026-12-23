import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3.23.8";
import { AIQuotaDeniedError, LLMProviderError, LLMRefusalError, LLMValidationError, runLLMTask } from "../_shared/llm-gateway.ts";
import { BGI_INSIGHTS_PROMPT } from "./prompt.ts";
import { buildInsightsPayload, stableHash } from "./payload.ts";
import { sanitizeInsights } from "./schema.ts";
import { SUPPORTED_INDICATORS } from "./indicators.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const DAILY_LIMIT = 3;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const bodySchema = z.object({
  workspaceId: z.string().uuid(),
  period: z.enum(["month", "quarter", "year"]),
  anchor: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

function lisbonDayStartIso(): string {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Lisbon" }).format(new Date());
  // início do dia de Lisboa em UTC (aproximação via offset atual)
  const off = new Date().toLocaleString("en-US", { timeZone: "Europe/Lisbon", timeZoneName: "shortOffset" }).match(/GMT([+-]\d+)?/)?.[1] ?? "0";
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCHours(d.getUTCHours() - Number(off));
  return d.toISOString();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return json({ error: "unauthorized", message: "Sessão inválida" }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: authHeader } } });
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const { data: { user }, error: userErr } = await userClient.auth.getUser(authHeader.slice(7));
    if (userErr || !user) return json({ error: "unauthorized", message: "Sessão inválida" }, 401);

    const parsed = bodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "invalid_input", message: "Pedido inválido" }, 400);
    const { workspaceId, period, anchor } = parsed.data;

    const [{ data: canManage }, { data: isSuper }] = await Promise.all([
      admin.rpc("can_manage_workspace", { _user_id: user.id, _workspace_id: workspaceId }),
      admin.rpc("is_super_admin", { _user_id: user.id }),
    ]);
    if (!canManage && !isSuper) {
      console.warn("[BGI-INSIGHTS] denied: not manager", { workspaceId });
      return json({ error: "forbidden", message: "Só gestores podem gerar análises" }, 403);
    }

    // Valores calculados no servidor; a função valida pertença e módulo (fail-closed).
    const { data: values, error: valErr } = await userClient.rpc("bgi_compute_indicators", { _workspace_id: workspaceId, _period: period, ...(anchor ? { _anchor: anchor } : {}) });
    if (valErr || !values) return json({ error: "module_required", message: "Módulo Crescimento não ativo ou sem acesso" }, 403);
    const v = values as { current: Record<string, number | null>; previous: Record<string, number | null>; yoy: Record<string, number | null>; start: string; end: string };

    // Limite diário (dia de Lisboa)
    const { count } = await admin.from("bgi_ai_insights").select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId).gte("created_at", lisbonDayStartIso());
    if ((count ?? 0) >= DAILY_LIMIT) return json({ error: "daily_limit", message: `Limite de ${DAILY_LIMIT} análises por dia atingido. Tente amanhã.`, remaining: 0 }, 429);

    const { data: objectives } = await userClient.from("bgi_objectives").select("indicator_id, target_value, direction")
      .eq("workspace_id", workspaceId).eq("period_type", period).eq("period_start", v.start).is("archived_at", null);

    const payload = buildInsightsPayload(SUPPORTED_INDICATORS, v, (objectives ?? []).map((o) => ({ ...o, target_value: Number(o.target_value) })));
    if (payload.indicators.length === 0) return json({ error: "no_data", message: "Ainda não há dados suficientes neste período para analisar." }, 422);

    const input = { period, start: v.start, end: v.end, indicators: payload.indicators, objectives: payload.objectives };

    // Porta única: quota atómica (reserva → confirma/devolve), modelo com alternativa,
    // validação da resposta e registo de custo/latência/versão do prompt.
    let run;
    try {
      run = await runLLMTask(
        BGI_INSIGHTS_PROMPT,
        input,
        (raw) => sanitizeInsights(raw, payload.allowedIds),
        { workspaceId, userId: user.id, entityType: "workspace", entityId: workspaceId },
        { db: admin, fetch: (u, init) => fetch(u, init), env: (k) => Deno.env.get(k) },
      );
    } catch (e) {
      if (e instanceof AIQuotaDeniedError) {
        const reason = e.denied.reason;
        console.warn("[BGI-INSIGHTS] quota denied", { reason });
        if (reason === "token_budget") return json({ error: "budget", message: "Orçamento de IA atingido" }, 402);
        // Sem a 0242 (ou RPC em falha) o modelo não é chamado: erro claro, nada é gasto.
        if (reason === "error") return json({ fallback: true, error: "quota_unavailable", message: "A análise com IA está indisponível: não foi possível verificar a quota de IA. Nada foi gerado nem cobrado. Se persistir, contacte o suporte." }, 503);
        return json({ error: "plan", message: "O plano atual não inclui análises com IA ou a quota foi atingida." }, 402);
      }
      if (e instanceof LLMRefusalError) {
        console.warn("[BGI-INSIGHTS] model refusal", { model: e.model, signal: e.signal });
        return json({ fallback: true, error: "ai_refused", message: "A IA recusou gerar esta análise. Nada foi guardado e o pedido não conta para a quota do plano." });
      }
      if (e instanceof LLMValidationError) return json({ fallback: true, error: "invalid_ai_output", message: "A IA devolveu uma resposta inválida. Tente novamente mais tarde." });
      const status = e instanceof LLMProviderError ? e.status : null;
      console.error("[BGI-INSIGHTS] ai error", status ?? (e instanceof Error ? e.message : String(e)));
      if (status === 429) return json({ error: "rate_limited", message: "Serviço de IA ocupado. Tente dentro de alguns minutos." }, 429);
      if (status === 402) return json({ error: "credits", message: "Créditos de IA insuficientes." }, 402);
      return json({ fallback: true, error: "ai_failed", message: "Não foi possível gerar a análise agora." });
    }
    const content = run.output;
    // A análise é válida e foi paga; se o custo não entrou no orçamento mensal fica sinalizado
    // (ai_usage_logs.cost_counted = false e [LLM] COST_NOT_COUNTED) sem bloquear o utilizador.
    if (!run.costCounted) console.error("[BGI-INSIGHTS] cost_not_counted", { workspaceId, model: run.model });

    const { data: saved, error: saveErr } = await admin.from("bgi_ai_insights").insert({
      workspace_id: workspaceId, period_type: period, period_start: v.start, content,
      input_hash: stableHash({ prompt: `${run.promptId}@${run.promptVersion}`, input }), model: run.model, created_by: user.id,
    }).select("id, content, created_at, created_by, model").single();
    if (saveErr) { console.error("[BGI-INSIGHTS] save error", saveErr.message); return json({ fallback: true, error: "save_failed", message: "Análise gerada mas não guardada." }); }

    return json({ ok: true, insight: saved, remaining: Math.max(0, DAILY_LIMIT - (count ?? 0) - 1) });
  } catch (e) {
    console.error("[BGI-INSIGHTS] internal", e instanceof Error ? e.message : e);
    return json({ fallback: true, error: "internal_error", message: "Erro interno. Tente novamente." });
  }
});
