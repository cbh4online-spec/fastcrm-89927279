import { createClient } from "@supabase/supabase-js";
import { bookingLinkUrl, runHumanInboxReply, type InboxContext } from "./suggestion.ts";
import { checkDraftRequest, createReplyDraft, saveFlowDraft, type DraftDb, type DraftRequest } from "./draft.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type ReplyAction =
  | "suggest_reply"
  | "modify_reply"
  | "use_template"
  // Só servidor-a-servidor (Auto-Pilot): gera um rascunho, nunca envia.
  | "autopilot_draft";

interface Message {
  role: string;
  content: string;
  direction?: string;
}

interface LeadData {
  id?: string;
  name?: string;
  email?: string;
  phone?: string;
  status?: string;
  source?: string;
  tags?: string[];
}

interface OpportunityData {
  id?: string;
  title?: string;
  value?: number;
  stage?: string;
  status?: string;
}

interface TemplateData {
  id?: string;
  name?: string;
  content?: string;
  subject?: string;
  tone?: string;
  goal?: string;
}

interface KnowledgeEntry {
  id: string;
  title: string;
  question?: string;
  content: string;
  similarity: number;
}

interface InboxReplyRequest {
  action: ReplyAction;
  messages?: Message[];
  leadData?: LeadData;
  opportunityData?: OpportunityData;
  channel?: string;
  template?: TemplateData;
  currentReply?: string;
  modifyAction?: "shorten" | "direct" | "rewrite" | "formal" | "friendly" | "commercial";
  workspaceId?: string;
  workspaceName?: string;
  personaId?: string;
  useKnowledgeBase?: boolean;
  conversationId?: string;
  useConversationalFlows?: boolean;
  goalConfig?: GoalConfig;
  detectedIntent?: { intent: string; confidence: number } | null;
}

interface GoalConfig {
  primary_goal?: string;
  qualification_questions?: string[];
  conversion_action?: string;
  auto_handover_enabled?: boolean;
  handover_max_retries?: number;
  [key: string]: unknown;
}

interface FlowEngineResponse {
  hasActiveFlow: boolean;
  flowId?: string;
  flowName?: string;
  sessionId?: string;
  responses?: string[];
  sessionState?: "active" | "completed" | "handed_off";
  collectedVariables?: Record<string, unknown>;
  personaId?: string;
  knowledgeBaseIds?: string[];
}

// Páginas de agendamento ativas do workspace, para a sugestão poder dar a ligação de marcação.
// Opcional: qualquer falha devolve lista vazia e a sugestão segue sem ligações.
async function fetchBookingLinks(
  // deno-lint-ignore no-explicit-any
  admin: any,
  workspaceId: string,
  workspaceSlug: string | undefined,
  origin: string | null,
): Promise<NonNullable<InboxContext["bookingLinks"]>> {
  const base = (origin && /^https:\/\//.test(origin) ? origin : Deno.env.get("APP_URL")) ?? "";
  if (!base || !workspaceSlug) return [];
  try {
    const { data } = await admin
      .from("booking_pages")
      .select("title, slug, duration_minutes")
      .eq("workspace_id", workspaceId)
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .limit(3);
    return ((data ?? []) as Array<{ title?: string; slug?: string; duration_minutes?: number }>)
      .filter((p) => p.title && p.slug)
      .map((p) => ({ title: p.title!, url: bookingLinkUrl(base, workspaceSlug, p.slug!), durationMinutes: p.duration_minutes ?? null }));
  } catch (_e) {
    return [];
  }
}

// Fetch relevant knowledge entries using semantic search
async function fetchKnowledgeContext(
  query: string,
  workspaceId: string,
  personaId?: string
): Promise<{ entries: KnowledgeEntry[]; persona: any | null }> {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  let entries: KnowledgeEntry[] = [];
  let persona = null;

  // Fetch persona configuration
  if (personaId) {
    const { data: personaData } = await supabaseAdmin
      .from('ai_personas')
      .select('*')
      .eq('id', personaId)
      .eq('workspace_id', workspaceId)
      .maybeSingle();
    
    if (personaData) {
      persona = personaData;
      console.log(`[AI-PERSONAS] PERSONA_SELECTED id=${personaId} channel=inbox`);
    }
  }

  // Get knowledge base IDs: bot_knowledge_bases table (priority) > persona > all active
  let knowledgeBaseIds: string[] = [];
  let botId: string | null = null;
  
  // Try to find active bot for this query context (passed via options)
  if ((fetchKnowledgeContext as any).__botId) {
    botId = (fetchKnowledgeContext as any).__botId;
  }

  if (botId) {
    // Use bot_knowledge_bases table (new multi-KB system)
    const { data: botKbs } = await supabaseAdmin
      .from('bot_knowledge_bases')
      .select('knowledge_base_id')
      .eq('bot_id', botId)
      .eq('workspace_id', workspaceId)
      .order('priority', { ascending: false });
    
    if (botKbs && botKbs.length > 0) {
      knowledgeBaseIds = botKbs.map(bk => bk.knowledge_base_id);
      console.log(`[AI-INBOX-REPLY] Using ${knowledgeBaseIds.length} KBs from bot_knowledge_bases`);
    }
  }
  
  // Fallback: persona KBs
  if (knowledgeBaseIds.length === 0 && persona?.knowledge_base_ids?.length > 0) {
    knowledgeBaseIds = persona.knowledge_base_ids;
  }
  
  // Fallback: all active KBs
  if (knowledgeBaseIds.length === 0) {
    const { data: kbs } = await supabaseAdmin
      .from('knowledge_bases')
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('is_active', true);
    
    knowledgeBaseIds = (kbs || []).map(kb => kb.id);
  }

  if (knowledgeBaseIds.length === 0) {
    console.log("[AI-INBOX-REPLY] No knowledge bases found for workspace");
    return { entries: [], persona };
  }

  // Portuguese stopwords to filter out
  const stopwords = new Set([
    "tem", "ter", "de", "do", "da", "dos", "das", "em", "no", "na", "nos", "nas",
    "um", "uma", "uns", "umas", "que", "qual", "como", "para", "por", "com",
    "seu", "sua", "ele", "ela", "isso", "isto", "esse", "essa", "esses", "essas",
    "mais", "mas", "muito", "sim", "nao", "não", "ola", "olá", "bom", "boa",
    "dia", "tarde", "noite", "sobre", "pode", "quero", "queria", "gostaria",
    "preciso", "vou", "vai", "vamos", "esta", "está", "ser", "sao", "são",
    "temos", "voce", "você", "nos", "nós", "meu", "minha", "the", "and", "you"
  ]);

  // Extract meaningful keywords from query
  const keywords = query.toLowerCase()
    .replace(/[?!.,;:()]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !stopwords.has(w));

  console.log(`[AI-INBOX-REPLY] Search keywords extracted: [${keywords.join(', ')}] from query: "${query}"`);

  if (keywords.length === 0) {
    console.log("[AI-INBOX-REPLY] No meaningful keywords extracted from query");
    return { entries: [], persona };
  }

  // Build OR filter: each keyword searches across title, question, and content
  try {
    const orClauses = keywords.map(kw => {
      const pattern = `%${kw}%`;
      return `title.ilike.${pattern},question.ilike.${pattern},content.ilike.${pattern}`;
    }).join(',');

    const { data: textResults, error: textError } = await supabaseAdmin
      .from('knowledge_entries')
      .select('id, title, question, content')
      .eq('workspace_id', workspaceId)
      .eq('status', 'validated')
      .in('knowledge_base_id', knowledgeBaseIds)
      .or(orClauses)
      .limit(5);

    if (!textError && textResults && textResults.length > 0) {
      entries = textResults.map((r: any) => ({
        id: r.id,
        title: r.title,
        question: r.question,
        content: r.content,
        similarity: 0.8
      }));
      console.log(`[AI-INBOX-REPLY] Found ${entries.length} entries via keyword search`);
    } else {
      console.log(`[AI-INBOX-REPLY] No entries found via keyword search. Error: ${textError?.message || 'none'}`);
    }
  } catch (searchError) {
    console.error("[AI-INBOX-REPLY] Knowledge search failed:", searchError);
  }

  return { entries, persona };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate authorization - supports both user JWT and service role key
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    let supabase;
    let isServerCall = false;
    let userId: string | null = null;

    // Check if this is a server-to-server call using service role key
    if (token === serviceRoleKey) {
      console.log("[AI-INBOX-REPLY] Authenticated via service role key (server-to-server)");
      isServerCall = true;
      supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        serviceRoleKey
      );
    } else {
      // Try to validate as user JWT
      supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        { global: { headers: { Authorization: authHeader } } }
      );

      const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
      
      if (claimsError || !claimsData?.claims) {
        console.error("[AI-INBOX-REPLY] JWT validation failed:", claimsError);
        return new Response(
          JSON.stringify({ error: "Unauthorized" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      userId = claimsData.claims.sub as string;
      console.log("[AI-INBOX-REPLY] Authenticated via user JWT:", userId);
    }
    const rawBody: unknown = await req.json().catch(() => ({}));
    const { 
      action, 
      messages, 
      leadData, 
      opportunityData, 
      channel, 
      template,
      currentReply,
      modifyAction,
      workspaceId,
      workspaceName,
      personaId,
      useKnowledgeBase = true,
      conversationId,
      useConversationalFlows = true,
      goalConfig,
      detectedIntent: passedDetectedIntent
    }: InboxReplyRequest = rawBody as InboxReplyRequest;

    // ── Pedido de uma pessoa (JWT): sugestão pela porta única de LLMs ─────────────────
    // Só devolve texto para o compositor; a pessoa edita e envia. Nunca envia, nunca corre o
    // motor de fluxos. Pertença ao workspace verificada antes de ler qualquer contexto.
    if (!isServerCall) {
      const reply = (status: number, body: Record<string, unknown>) =>
        new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (!workspaceId || !/^[0-9a-f-]{36}$/i.test(workspaceId)) {
        return reply(400, { error: "invalid_input", message: "Workspace em falta" });
      }
      const admin = createClient(Deno.env.get("SUPABASE_URL")!, serviceRoleKey);
      const [{ data: isMember }, { data: isSuper }] = await Promise.all([
        admin.rpc("is_workspace_member", { _user_id: userId, _workspace_id: workspaceId }),
        admin.rpc("is_super_admin", { _user_id: userId }),
      ]);
      if (!isMember && !isSuper) {
        console.warn("[AI-INBOX-REPLY] denied: not a member");
        return reply(403, { error: "forbidden", message: "Sem acesso a este workspace" });
      }

      const ctx: InboxContext = { businessName: "", knowledge: [], persona: null, memories: [] };
      const { data: ws } = await admin.from("workspaces").select("name, slug").eq("id", workspaceId).maybeSingle();
      ctx.businessName = (ws?.name as string | undefined) ?? "";
      ctx.bookingLinks = await fetchBookingLinks(admin, workspaceId, ws?.slug as string | undefined, req.headers.get("origin"));
      const lastInbound = (messages ?? []).filter((m) => m.direction === "inbound").pop()?.content ?? "";
      if (useKnowledgeBase && lastInbound) {
        const kb = await fetchKnowledgeContext(lastInbound, workspaceId, personaId);
        ctx.knowledge = kb.entries;
        ctx.persona = kb.persona;
      } else if (personaId) {
        const { data: p } = await admin.from("ai_personas").select("*").eq("id", personaId).eq("workspace_id", workspaceId).maybeSingle();
        ctx.persona = p ?? null;
      }
      if (leadData?.id) {
        try {
          const { data: mems } = await admin.rpc("retrieve_entity_memories", {
            p_workspace_id: workspaceId, p_entity_id: leadData.id, p_entity_type: "lead", p_limit: 5,
          });
          ctx.memories = ((mems ?? []) as Array<{ content?: string }>).map((m) => m.content ?? "").filter(Boolean);
        } catch (_e) { /* memória é opcional */ }
      }

      const out = await runHumanInboxReply(
        { action, messages, leadData, opportunityData, channel, template, currentReply, modifyAction },
        ctx,
        { workspaceId, userId: userId!, conversationId },
        { db: admin, fetch: (u, init) => fetch(u, init), env: (k) => Deno.env.get(k) },
      );
      return reply(out.status, out.body);
    }

    // ── Chamadas servidor-a-servidor (Auto-Pilot WhatsApp, Telegram, seguimento) ───────
    // Só geram RASCUNHOS: o texto vai para ai_reply_drafts e uma pessoa revê e envia na
    // conversa. Esta função nunca envia. Geração pela porta única de LLMs (draft.ts).
    const body = rawBody as Record<string, unknown>;
    const reply = (status: number, b: Record<string, unknown>) =>
      new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    if (action !== "autopilot_draft") {
      return reply(400, { error: "invalid_input", message: "Chamadas de servidor só geram rascunhos (action=autopilot_draft)" });
    }
    if (!workspaceId || !/^[0-9a-f-]{36}$/i.test(workspaceId)) {
      return reply(400, { error: "invalid_input", message: "Workspace em falta" });
    }
    const draftReq = {
      kind: body.kind as DraftRequest["kind"],
      channel: body.channel as DraftRequest["channel"],
      source: body.source as DraftRequest["source"],
      conversationId: (body.conversationId as string | undefined) ?? null,
      groupId: (body.groupId as string | undefined) ?? null,
      leadId: (body.leadId as string | undefined) ?? leadData?.id ?? null,
      followupQueueId: (body.followupQueueId as string | undefined) ?? null,
      messages: (messages ?? []).map((m) => ({ direction: m.direction, content: m.content })),
      leadData: leadData ?? null,
    } satisfies DraftRequest;
    const invalid = checkDraftRequest(draftReq);
    if (invalid) return reply(400, { error: "invalid_input", message: invalid });

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, serviceRoleKey);
    const lastInbound = draftReq.messages.filter((m) => m.direction === "inbound").pop()?.content ?? "";

    // Fluxo conversacional ativo (texto fixo, sem IA): também fica em rascunho.
    if (useConversationalFlows && draftReq.conversationId && lastInbound && draftReq.source === "autopilot") {
      try {
        const flowResponse = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/flow-engine`, {
          method: "POST",
          headers: { Authorization: `Bearer ${serviceRoleKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "continue", workspaceId, conversationId: draftReq.conversationId,
            leadId: draftReq.leadId, userMessage: lastInbound, channel: draftReq.channel,
          }),
        });
        if (flowResponse.ok) {
          const flow: FlowEngineResponse = await flowResponse.json();
          if (flow.hasActiveFlow && flow.responses?.length) {
            const out = await saveFlowDraft(admin as unknown as DraftDb, workspaceId, draftReq, flow.responses, flow.flowName);
            return reply(200, { ...out, reviewRequired: true, flowUsed: true });
          }
        }
      } catch (_flowError) {
        console.warn("[AI-INBOX-REPLY] flow-engine indisponível; segue para a IA");
      }
    }

    const ctx: InboxContext = { businessName: "", knowledge: [], persona: null, memories: [] };
    const { data: ws } = await admin.from("workspaces").select("name, slug").eq("id", workspaceId).maybeSingle();
    ctx.businessName = (ws?.name as string | undefined) ?? "";
    // Chamada de servidor (Auto-Pilot): sem origem do browser, só há ligação com APP_URL definido.
    ctx.bookingLinks = await fetchBookingLinks(admin, workspaceId, ws?.slug as string | undefined, null);
    if (useKnowledgeBase && lastInbound) {
      const kb = await fetchKnowledgeContext(lastInbound, workspaceId, personaId);
      ctx.knowledge = kb.entries;
      ctx.persona = kb.persona;
    } else if (personaId) {
      const { data: p } = await admin.from("ai_personas").select("*").eq("id", personaId).eq("workspace_id", workspaceId).maybeSingle();
      ctx.persona = p ?? null;
    }
    if (draftReq.leadId) {
      try {
        const { data: mems } = await admin.rpc("retrieve_entity_memories", {
          p_workspace_id: workspaceId, p_entity_id: draftReq.leadId, p_entity_type: "lead", p_limit: 5,
        });
        ctx.memories = ((mems ?? []) as Array<{ content?: string }>).map((m) => m.content ?? "").filter(Boolean);
      } catch (_e) { /* memória é opcional */ }
    }

    try {
      const out = await createReplyDraft(draftReq, ctx, { workspaceId }, {
        db: admin as unknown as Parameters<typeof createReplyDraft>[3]["db"],
        fetch: (u, init) => fetch(u, init),
        env: (k) => Deno.env.get(k),
      });
      console.log("[AI-INBOX-REPLY] autopilot_draft", { status: out.status, channel: draftReq.channel, source: draftReq.source });
      return reply(200, { ...out, reviewRequired: true });
    } catch (e) {
      console.error("[AI-INBOX-REPLY] draft save failed", e instanceof Error ? e.message : "erro");
      return reply(500, { status: "failed", error: "draft_save_failed" });
    }
  } catch (error) {
    console.error("[AI-INBOX-REPLY] erro", error instanceof Error ? error.message : "erro");
    return new Response(
      JSON.stringify({ error: "ai_failed", message: "Não foi possível processar o pedido." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
