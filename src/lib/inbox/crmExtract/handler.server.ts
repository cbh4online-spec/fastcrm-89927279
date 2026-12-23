// Rota de servidor /api/public/crm-message-extract (o projeto já não aceita edge functions novas).
// Propõe registos CRM (empresa, contacto, oportunidade, tarefa) a partir de mensagens de WhatsApp,
// incluindo grupos, e grava-os só quando uma pessoa aceita.
//
// Ações (sempre com o JWT de uma pessoa com crm.write no workspace da conversa):
//   analyze  { conversationId, messageId }        → sugestões pendentes (nada é escrito no CRM)
//   decide   { suggestionId, decision, edits? }    → accept: escreve com o JWT da pessoa (RLS dela)
//                                                    reject: marca rejeitada, nada é escrito
//
// O modelo é chamado só pela porta única (_shared/llm-gateway.ts): quota atómica, dados pessoais
// tirados, custo e versão do prompt registados. Nunca envia mensagens. Não regista conteúdo.

import { createClient } from "@supabase/supabase-js";
import { requireCapability } from "../../../../supabase/functions/_shared/capabilities";
import {
  AIQuotaDeniedError,
  LLMProviderError,
  LLMRefusalError,
  LLMValidationError,
  runLLMTask,
} from "../../../../supabase/functions/_shared/llm-gateway";
import { phoneOptOutVariants } from "../../../../supabase/functions/_shared/phoneVariants";
import { CRM_EXTRACT_SPEC, validateExtractOutput } from "./prompt";
import {
  buildExtractInput,
  buildSuggestions,
  checkAllowed,
  describeSenders,
  isGroupConversation,
  normalizeSettings,
  planApply,
  searchTerm,
  selectWindow,
  type ConversationInfo,
  type ExistingRecord,
  type MessageRow,
  type StoredSuggestion,
} from "./logic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

function gatewayError(e: unknown) {
  if (e instanceof AIQuotaDeniedError) {
    return e.denied.reason === "token_budget"
      ? json({
          error: "budget",
          message: "Orçamento mensal de IA do workspace atingido.",
        })
      : json({
          error: "quota_exceeded",
          reason: e.denied.reason,
          message: "Limite de pedidos de IA do plano atingido.",
        });
  }
  if (e instanceof LLMRefusalError)
    return json({
      error: "ai_refused",
      message:
        "A IA recusou analisar esta mensagem. Não conta para a quota do plano.",
    });
  if (e instanceof LLMValidationError)
    return json({
      error: "invalid_ai_output",
      message:
        "A IA devolveu uma análise que não pôde ser usada. Tente novamente.",
    });
  const status = e instanceof LLMProviderError ? e.status : null;
  if (status === 429)
    return json(
      {
        error: "rate_limited",
        message: "Serviço de IA ocupado. Tente dentro de alguns minutos.",
      },
      429,
    );
  if (status === 402)
    return json(
      { error: "credits", message: "Créditos de IA insuficientes." },
      402,
    );
  return json({
    error: "ai_failed",
    message: "Não foi possível analisar a mensagem agora.",
  });
}

// Tabelas novas (0309) ainda fora dos tipos gerados.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Db = any;

async function loadExisting(
  admin: Db,
  workspaceId: string,
  names: string[],
  phones: string[],
): Promise<ExistingRecord[]> {
  const out: ExistingRecord[] = [];
  const terms = [
    ...new Set(names.map(searchTerm).filter((t): t is string => !!t)),
  ].slice(0, 6);
  for (const t of terms) {
    const like = `%${t.replace(/[%_,()]/g, " ")}%`;
    const [co, ct] = await Promise.all([
      admin
        .from("companies")
        .select("id, name, industry, city, website, notes")
        .eq("workspace_id", workspaceId)
        .is("deleted_at", null)
        .ilike("name", like)
        .limit(20),
      admin
        .from("contacts")
        .select("id, name, job_title, city, phone")
        .eq("workspace_id", workspaceId)
        .is("deleted_at", null)
        .ilike("name", like)
        .limit(20),
    ]);
    for (const r of co.data ?? [])
      out.push({ kind: "company", id: r.id, name: r.name, values: r });
    for (const r of ct.data ?? [])
      out.push({
        kind: "contact",
        id: r.id,
        name: r.name,
        values: r,
        phones: r.phone ? [r.phone] : [],
      });
  }
  const variants = [
    ...new Set(phones.flatMap((p) => phoneOptOutVariants(p))),
  ].slice(0, 40);
  if (variants.length) {
    const { data } = await admin
      .from("contacts")
      .select("id, name, job_title, city, phone")
      .eq("workspace_id", workspaceId)
      .is("deleted_at", null)
      .in("phone", variants)
      .limit(10);
    for (const r of data ?? [])
      if (!out.some((e) => e.id === r.id))
        out.push({
          kind: "contact",
          id: r.id,
          name: r.name,
          values: r,
          phones: [r.phone],
        });
  }
  return out;
}

async function analyze(admin: Db, req: Request, body: Record<string, unknown>) {
  const conversationId = String(body["conversationId"] ?? "");
  const messageId = String(body["messageId"] ?? "");
  if (!UUID.test(conversationId) || !UUID.test(messageId))
    return json(
      { error: "invalid_input", message: "Conversa ou mensagem inválida." },
      400,
    );

  // O workspace vem da conversa lida na base, nunca do pedido.
  const { data: conv } = await admin
    .from("conversations")
    .select(
      "id, workspace_id, channel, external_thread_id, channel_metadata, contact_id, company_id, lead_id",
    )
    .eq("id", conversationId)
    .maybeSingle();
  if (!conv)
    return json(
      { error: "not_found", message: "Conversa não encontrada." },
      404,
    );

  const auth = await requireCapability(
    admin,
    req,
    conv.workspace_id,
    "crm.write",
  );
  if (!auth.ok || !auth.userId)
    return json(
      {
        error: "forbidden",
        message: "Sem permissão para criar registos neste workspace.",
      },
      auth.status ?? 403,
    );

  const { data: settingsRow } = await admin
    .from("crm_extraction_settings")
    .select("*")
    .eq("workspace_id", conv.workspace_id)
    .maybeSingle();
  const settings = normalizeSettings(settingsRow);
  const blocked = checkAllowed(settings, conv as ConversationInfo);
  if (blocked)
    return json({ error: blocked.code, message: blocked.message }, 409);

  // Mensagens da conversa até à mensagem em foco (inclusive).
  const { data: focus } = await admin
    .from("messages")
    .select("id, sent_at")
    .eq("id", messageId)
    .eq("conversation_id", conversationId)
    .eq("workspace_id", conv.workspace_id)
    .maybeSingle();
  if (!focus)
    return json(
      {
        error: "not_found",
        message: "Mensagem não encontrada nesta conversa.",
      },
      404,
    );
  const { data: msgs } = await admin
    .from("messages")
    .select("id, sent_at, direction, content, metadata")
    .eq("conversation_id", conversationId)
    .eq("workspace_id", conv.workspace_id)
    .lte("sent_at", focus.sent_at)
    .order("sent_at", { ascending: false })
    .limit(40);
  const rows = ((msgs ?? []) as MessageRow[]).reverse();
  const window = selectWindow(rows, messageId);
  if (!window.length || !(window.at(-1)?.content ?? "").trim()) {
    return json(
      {
        error: "no_text",
        message: "Esta mensagem não tem texto para analisar.",
      },
      400,
    );
  }

  const isGroup = isGroupConversation(conv);
  let dmName: string | null = null;
  let dmPhone: string | null = null;
  if (!isGroup) {
    const meta = (conv.channel_metadata ?? {}) as Record<string, unknown>;
    dmPhone = typeof meta["phone"] === "string" ? meta["phone"] : null;
    dmName = typeof meta["push_name"] === "string" ? meta["push_name"] : null;
  }
  const senders = describeSenders(window, isGroup, dmName, dmPhone);
  const { data: ws } = await admin
    .from("workspaces")
    .select("name")
    .eq("id", conv.workspace_id)
    .maybeSingle();
  const input = buildExtractInput({
    businessName: ws?.name ?? "",
    conversation: conv,
    window,
    senders,
    kinds: settings.entity_types,
    focusId: messageId,
  });

  let result;
  try {
    result = await runLLMTask(
      CRM_EXTRACT_SPEC,
      input,
      (raw) => validateExtractOutput(raw, window.length),
      {
        workspaceId: conv.workspace_id,
        userId: auth.userId,
        entityType: "conversation",
        entityId: conversationId,
      },
      { db: admin, fetch: fetch as never, env: (k) => process.env[k] },
    );
  } catch (e) {
    console.warn(
      "[crm-message-extract] gateway",
      e instanceof Error ? e.name : "error",
    );
    return gatewayError(e);
  }

  const names = result.output.candidates
    .filter((c) => c.kind === "company" || c.kind === "contact")
    .map((c) => String(c.fields["name"]?.value ?? ""));
  const phones = senders.map((s) => s.phone).filter((p): p is string => !!p);
  const existing = await loadExisting(admin, conv.workspace_id, names, phones);
  const { data: pending } = await admin
    .from("crm_extraction_suggestions")
    .select("dedupe_key")
    .eq("conversation_id", conversationId)
    .eq("status", "pending");

  const { rows: suggestions, discarded } = buildSuggestions(result.output, {
    workspaceId: conv.workspace_id,
    conversation: conv,
    window,
    senders,
    settings,
    existing,
    pendingKeys: new Set(
      (pending ?? []).map((p: { dedupe_key: string }) => p.dedupe_key),
    ),
    model: result.model,
    promptVersion: result.promptVersion,
    userId: auth.userId,
    newId: () => crypto.randomUUID(),
  });

  if (suggestions.length) {
    const { error } = await admin
      .from("crm_extraction_suggestions")
      .insert(suggestions);
    if (error) {
      console.error("[crm-message-extract] insert failed", error.code ?? "");
      return json(
        {
          error: "save_failed",
          message: "Não foi possível guardar as sugestões.",
        },
        500,
      );
    }
  }
  console.log(
    `[crm-message-extract] analyzed ws=${conv.workspace_id} group=${isGroup} suggestions=${suggestions.length} discarded=${discarded.length}`,
  );
  return json({
    ok: true,
    suggestions,
    discarded,
    reviewRequired: true,
    model: result.model,
    promptVersion: result.promptVersion,
  });
}

async function decide(
  admin: Db,
  req: Request,
  body: Record<string, unknown>,
  authHeader: string,
) {
  const suggestionId = String(body["suggestionId"] ?? "");
  const decision = body["decision"];
  if (
    !UUID.test(suggestionId) ||
    (decision !== "accept" && decision !== "reject")
  ) {
    return json({ error: "invalid_input", message: "Pedido inválido." }, 400);
  }
  const { data: s } = await admin
    .from("crm_extraction_suggestions")
    .select("*")
    .eq("id", suggestionId)
    .maybeSingle();
  if (!s)
    return json(
      { error: "not_found", message: "Sugestão não encontrada." },
      404,
    );

  const auth = await requireCapability(admin, req, s.workspace_id, "crm.write");
  if (!auth.ok || !auth.userId)
    return json(
      {
        error: "forbidden",
        message: "Sem permissão para criar registos neste workspace.",
      },
      auth.status ?? 403,
    );
  if (s.status !== "pending")
    return json(
      { error: "already_decided", message: "Esta sugestão já foi decidida." },
      409,
    );

  const decidedAt = new Date().toISOString();
  if (decision === "reject") {
    const { data: upd } = await admin
      .from("crm_extraction_suggestions")
      .update({
        status: "rejected",
        decided_by: auth.userId,
        decided_at: decidedAt,
      })
      .eq("id", suggestionId)
      .eq("status", "pending")
      .select("id");
    if (!upd?.length)
      return json(
        { error: "already_decided", message: "Esta sugestão já foi decidida." },
        409,
      );
    return json({ ok: true, status: "rejected" });
  }

  // A escrita no CRM usa o JWT da pessoa: as políticas RLS e as permissões dela aplicam-se.
  const userDb = createClient(
    process.env["SUPABASE_URL"]!,
    (process.env["SUPABASE_PUBLISHABLE_KEY"] ??
      process.env["SUPABASE_ANON_KEY"])!,
    {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
  const sug = s as StoredSuggestion;

  // Sugestões ligadas: registo aceite antes ou correspondência existente, do mesmo workspace.
  const linked: Record<string, string | null> = {};
  for (const k of ["company", "contact", "opportunity"] as const) {
    const ref = sug.link_refs?.[k];
    if (!ref) continue;
    const { data: l } = await admin
      .from("crm_extraction_suggestions")
      .select("workspace_id, status, applied_record_id, target_id")
      .eq("id", ref)
      .maybeSingle();
    if (l && l.workspace_id === sug.workspace_id)
      linked[k] =
        l.status === "accepted" ? l.applied_record_id : (l.target_id ?? null);
  }
  // Numa conversa 1:1, a empresa/contacto já associados à conversa servem de ligação.
  const { data: conv } = await admin
    .from("conversations")
    .select("contact_id, company_id, workspace_id")
    .eq("id", sug.conversation_id)
    .maybeSingle();
  if (conv && conv.workspace_id === sug.workspace_id) {
    linked["contact"] ??= conv.contact_id ?? null;
    linked["company"] ??= conv.company_id ?? null;
  }

  let currentTarget: Record<string, unknown> | null = null;
  if (sug.action === "update" && sug.target_id) {
    const table = sug.kind === "company" ? "companies" : "contacts";
    const cols =
      sug.kind === "company"
        ? "id, industry, city, website, notes"
        : "id, job_title, city, phone";
    const { data } = await userDb
      .from(table)
      .select(cols)
      .eq("id", sug.target_id)
      .eq("workspace_id", sug.workspace_id)
      .maybeSingle();
    if (!data)
      return json(
        {
          error: "target_unavailable",
          message: "O registo existente já não está acessível.",
        },
        409,
      );
    currentTarget = data as unknown as Record<string, unknown>;
  }

  let defaultStageId: string | null = null;
  if (sug.kind === "opportunity") {
    const { data: pipes } = await userDb
      .from("pipelines")
      .select("id, is_default")
      .eq("workspace_id", sug.workspace_id)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(1);
    let q = userDb
      .from("pipeline_stages")
      .select("id")
      .eq("workspace_id", sug.workspace_id)
      .order("position", { ascending: true })
      .limit(1);
    if (pipes?.[0]?.id) q = q.eq("pipeline_id", pipes[0].id);
    const { data: st } = await q;
    defaultStageId = st?.[0]?.id ?? null;
  }

  const edits =
    body["edits"] && typeof body["edits"] === "object"
      ? (body["edits"] as Record<string, string | number | null>)
      : undefined;
  const plan = planApply(sug, {
    userId: auth.userId,
    now: new Date(),
    edits,
    currentTarget,
    linked,
    defaultStageId,
  });
  if (!plan.ok) return json({ error: plan.code, message: plan.message }, 409);

  // Reserva a decisão antes de escrever: duas pessoas a aceitar ao mesmo tempo não criam dois registos.
  const { data: claimed } = await admin
    .from("crm_extraction_suggestions")
    .update({
      status: "accepted",
      decided_by: auth.userId,
      decided_at: decidedAt,
      edited: plan.edited,
    })
    .eq("id", suggestionId)
    .eq("status", "pending")
    .select("id");
  if (!claimed?.length)
    return json(
      { error: "already_decided", message: "Esta sugestão já foi decidida." },
      409,
    );
  const release = () =>
    admin
      .from("crm_extraction_suggestions")
      .update({
        status: "pending",
        decided_by: null,
        decided_at: null,
        edited: false,
      })
      .eq("id", suggestionId);

  let recordId: string;
  if (plan.op === "insert") {
    const { data, error } = await userDb
      .from(plan.table)
      .insert(plan.values)
      .select("id")
      .single();
    if (error || !data) {
      await release();
      console.warn(
        "[crm-message-extract] insert denied",
        plan.table,
        error?.code ?? "",
      );
      return json(
        {
          error: "write_failed",
          message: "Não foi possível gravar no CRM com as suas permissões.",
        },
        403,
      );
    }
    recordId = data.id;
  } else if (plan.op === "update") {
    if (Object.keys(plan.values).length) {
      const { error } = await userDb
        .from(plan.table)
        .update(plan.values)
        .eq("id", plan.id)
        .eq("workspace_id", sug.workspace_id);
      if (error) {
        await release();
        return json(
          {
            error: "write_failed",
            message:
              "Não foi possível atualizar o registo com as suas permissões.",
          },
          403,
        );
      }
    }
    recordId = plan.id;
  } else {
    recordId = plan.id;
  }

  await admin
    .from("crm_extraction_suggestions")
    .update({ applied_record_id: recordId })
    .eq("id", suggestionId);
  return json({
    ok: true,
    status: "accepted",
    table: plan.table,
    recordId,
    skipped: plan.op === "update" ? plan.skipped : [],
  });
}

export async function handleCrmExtractRequest(
  req: Request,
  getAdmin: () => Promise<Db>,
): Promise<Response> {
  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer "))
    return json({ error: "Unauthorized" }, 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid_input", message: "Pedido inválido." }, 400);
  }
  try {
    const admin = await getAdmin();
    if (body["action"] === "analyze") return await analyze(admin, req, body);
    if (body["action"] === "decide")
      return await decide(admin, req, body, authHeader);
    return json({ error: "invalid_action", message: "Ação inválida." }, 400);
  } catch (e) {
    console.error(
      "[crm-message-extract] error",
      e instanceof Error ? e.name : "unknown",
    );
    return json({ error: "internal_error", message: "Erro interno." }, 500);
  }
}
