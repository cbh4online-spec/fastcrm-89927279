import { createClient } from "@supabase/supabase-js";
import { requireAuth, requireWorkspaceMembership } from "../_shared/security.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-workspace-id, x-api-key",
};

const SCORE_WEIGHTS: Record<string, number> = {
  signup: 20,
  activation: 30,
  feature_used: 5,
  trial_started: 15,
  trial_expired: -10,
  upgrade: 50,
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

type SignalBody = {
  email: string;
  event_type: string;
  event_data?: unknown;
  source?: string;
};

export interface IngestDeps {
  /** Valida a sessão; devolve o id do utilizador ou null. */
  authenticate: (req: Request) => Promise<string | null>;
  /** true só quando o utilizador é membro do workspace. */
  isMember: (userId: string, workspaceId: string) => Promise<boolean>;
  /** Lê e escreve dados; só é chamado depois de o acesso estar confirmado. */
  ingest: (workspaceId: string, body: SignalBody) => Promise<Record<string, unknown>>;
}

const defaultDeps: IngestDeps = {
  authenticate: async (req) => {
    try {
      return (await requireAuth(req)).userId || null;
    } catch {
      return null;
    }
  },
  isMember: async (userId, workspaceId) => {
    try {
      await requireWorkspaceMembership(userId, workspaceId);
      return true;
    } catch {
      return false; // falha de leitura também recusa (fail-closed)
    }
  },
  ingest: ingestSignal,
};

/**
 * Acesso: só sessão (JWT) de um membro do workspace indicado.
 * O modo X-Api-Key é sempre recusado: o projeto não tem chaves de API por
 * workspace, e antes qualquer valor era aceite. Só voltar a abrir este modo
 * com uma verificação real de chave ativa e do próprio workspace.
 */
export async function handleRequest(req: Request, deps: IngestDeps = defaultDeps): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });

  try {
    if (req.headers.get("x-api-key") !== null) {
      console.warn("[ingest-product-signal] refused: api key mode disabled");
      return json(401, { error: "Unauthorized" });
    }

    const userId = await deps.authenticate(req);
    if (!userId) return json(401, { error: "Unauthorized" });

    const workspaceId = req.headers.get("x-workspace-id") ?? "";
    if (!UUID_RE.test(workspaceId)) return json(400, { error: "Missing or invalid X-Workspace-Id" });

    if (!(await deps.isMember(userId, workspaceId))) {
      console.warn("[ingest-product-signal] refused: not a workspace member");
      return json(403, { error: "Forbidden" });
    }

    let raw: unknown;
    try {
      raw = await req.json();
    } catch {
      return json(400, { error: "Invalid JSON body" });
    }
    const b = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    const email = typeof b.email === "string" ? b.email.trim() : "";
    const eventType = typeof b.event_type === "string" ? b.event_type.trim() : "";
    if (!email || !eventType || email.length > 320 || !email.includes("@") || eventType.length > 100) {
      return json(400, { error: "email and event_type are required" });
    }
    const source = typeof b.source === "string" ? b.source.slice(0, 100) : undefined;

    const result = await deps.ingest(workspaceId, {
      email,
      event_type: eventType,
      event_data: b.event_data,
      source,
    });
    return json(200, result);
  } catch (err) {
    console.error(
      "[ingest-product-signal] internal error:",
      err instanceof Error ? err.name : "unknown",
    );
    return json(500, { error: "Internal server error" });
  }
}

async function ingestSignal(workspaceId: string, body: SignalBody): Promise<Record<string, unknown>> {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );
    const { email, event_type, event_data, source } = body;

    const scoreImpact = SCORE_WEIGHTS[event_type] ?? 0;

    // Match to existing lead by email
    const { data: existingLead } = await supabaseAdmin
      .from("leads")
      .select("id, lead_score")
      .eq("workspace_id", workspaceId)
      .eq("email", email)
      .single();

    // Match to existing contact by email
    const { data: existingContact } = await supabaseAdmin
      .from("contacts")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("email", email)
      .single();

    let leadId = existingLead?.id ?? null;
    let contactId = existingContact?.id ?? null;

    // If no lead exists, create one
    if (!leadId) {
      const { data: newLead } = await supabaseAdmin
        .from("leads")
        .insert({
          workspace_id: workspaceId,
          email,
          name: email.split("@")[0],
          source: source || "product_signal",
          status: "new",
          lead_score: Math.max(0, scoreImpact),
          created_by: "00000000-0000-0000-0000-000000000000",
        })
        .select("id")
        .single();
      leadId = newLead?.id ?? null;
    } else {
      // Update existing lead score
      const currentScore = existingLead?.lead_score ?? 0;
      const newScore = Math.max(0, Math.min(100, currentScore + scoreImpact));
      await supabaseAdmin
        .from("leads")
        .update({ lead_score: newScore })
        .eq("id", leadId);
    }

    // Apply routing rules
    let routingAction: string | null = null;
    let routingDetails: Record<string, unknown> | null = null;

    const { data: leadData } = await supabaseAdmin
      .from("leads")
      .select("lead_score")
      .eq("id", leadId)
      .single();

    const currentScore = leadData?.lead_score ?? 0;

    const { data: rules } = await supabaseAdmin
      .from("lead_routing_rules")
      .select("*")
      .eq("workspace_id", workspaceId)
      .eq("is_active", true)
      .order("priority", { ascending: false });

    if (rules && rules.length > 0) {
      for (const rule of rules) {
        if (currentScore >= rule.score_min && currentScore <= rule.score_max) {
          routingAction = rule.action_type;
          routingDetails = {
            rule_id: rule.id,
            rule_name: rule.name,
            action_config: rule.action_config,
          };

          // Execute routing action
          if (rule.action_type === "create_task" && leadId) {
            const config = rule.action_config as Record<string, unknown>;
            await supabaseAdmin.from("tasks").insert({
              workspace_id: workspaceId,
              title: (config?.title as string) || `Follow up: ${email}`,
              related_type: "lead",
              related_id: leadId,
              status: "pending",
              priority: "high",
              created_by: "00000000-0000-0000-0000-000000000000",
            });
          }
          break;
        }
      }
    }

    // Insert product signal
    const { data: signal, error: insertError } = await supabaseAdmin
      .from("product_signals")
      .insert({
        workspace_id: workspaceId,
        lead_id: leadId,
        contact_id: contactId,
        email,
        event_type,
        event_data: event_data || {},
        source: source || "api",
        score_impact: scoreImpact,
        routing_action: routingAction,
        routing_details: routingDetails,
        processed: true,
      })
      .select("id")
      .single();

    if (insertError) {
      throw insertError;
    }

    return {
      success: true,
      signal_id: signal?.id,
      lead_id: leadId,
      contact_id: contactId,
      score_impact: scoreImpact,
      routing_action: routingAction,
    };
}

Deno.serve((req) => handleRequest(req));
