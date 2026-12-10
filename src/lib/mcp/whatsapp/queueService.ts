/**
 * Fila de WhatsApp do conector (MCP): guarda a mensagem para o FastCRM enviar na sessão do
 * utilizador. O conector nunca chama o fornecedor de WhatsApp.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { phoneOptOutVariants } from "../../whatsapp/phoneVariants";
import type { WhatsAppMcpGateway } from "./gateway";
import { assertCapability, McpWhatsAppError, MCP_WHATSAPP_WRITE_CAPABILITY, type TargetInput } from "./policy";
import { resolveTarget } from "./service";
import {
  nextQueueSlot,
  QUEUE_DISPATCH,
  QUEUE_SOURCE,
  QUEUE_TZ,
  samePhoneTail,
  validateQueueMessage,
} from "./browserQueue";

export interface QueuedRow {
  id: string;
  to_phone: string;
  body: string;
  scheduled_at: string;
  status: string;
  sent_at: string | null;
  last_error: string | null;
  lead_id: string | null;
  contact_id: string | null;
  metadata: Record<string, unknown> | null;
}

export interface QueueTask {
  id: string;
  status: string;
  related_type: string | null;
  related_id: string | null;
}

/** Acesso a dados da fila, isolado para os testes correrem sem rede. */
export interface QueueStore {
  /** Mensagens do conector deste utilizador, pendentes ou enviadas, a partir de `sinceIso`. */
  listMine(workspaceId: string, sinceIso: string): Promise<QueuedRow[]>;
  getLimits(workspaceId: string): Promise<{ gapSeconds: number | null; dailyLimit: number | null }>;
  /** Oposição ou consentimento retirado. Lança em caso de erro: quem chama não põe em fila. */
  isStopped(workspaceId: string, phone: string): Promise<boolean>;
  getTask(workspaceId: string, taskId: string): Promise<QueueTask | null>;
  insert(row: Record<string, unknown>): Promise<{ id: string }>;
}

export interface QueueParams extends TargetInput {
  workspace_id: string;
  message: string;
  send_at?: string;
  task_id?: string;
}

const isPendingInQueue = (row: QueuedRow) =>
  row.status === "pending" && !(row.metadata && typeof row.metadata.browser_state === "string");

export async function queueWhatsAppMessage(
  gateway: WhatsAppMcpGateway,
  store: QueueStore,
  params: QueueParams,
  now: Date = new Date(),
) {
  const workspaceId = params.workspace_id;
  const { role, isSuperAdmin } = await gateway.getMembership(workspaceId);
  assertCapability(role, MCP_WHATSAPP_WRITE_CAPABILITY, isSuperAdmin);

  const message = validateQueueMessage(params.message);
  if (message.ok === false) throw new McpWhatsAppError("send_failed", message.error);

  const target = await resolveTarget(gateway, workspaceId, params);
  const entity = target.lead ?? target.contact;
  if (!entity) {
    throw new McpWhatsAppError(
      "target_not_found",
      "Este número não pertence a nenhuma lead ou contacto do workspace. Indique lead_id ou contact_id.",
    );
  }

  if (await store.isStopped(workspaceId, target.phone)) {
    throw new McpWhatsAppError("opted_out", "A pessoa pediu para não ser contactada por WhatsApp. Nada foi posto em fila.");
  }

  let taskId: string | null = null;
  if (params.task_id) {
    const task = await store.getTask(workspaceId, params.task_id);
    if (!task) throw new McpWhatsAppError("target_not_found", "Tarefa não encontrada neste workspace.");
    if (task.status !== "pending") throw new McpWhatsAppError("send_failed", "A tarefa indicada já não está pendente.");
    if (task.related_id !== entity.id) {
      throw new McpWhatsAppError("target_ambiguous", "A tarefa indicada pertence a outro registo.");
    }
    taskId = task.id;
  }

  // Três dias para trás chegam para o intervalo e para o máximo diário de hoje.
  const mine = await store.listMine(workspaceId, new Date(now.getTime() - 3 * 24 * 60 * 60_000).toISOString());
  const waiting = mine.find((row) => isPendingInQueue(row) && samePhoneTail(row.to_phone, target.phone));
  if (waiting) {
    return {
      status: "already_queued" as const,
      queued_message_id: waiting.id,
      scheduled_at: waiting.scheduled_at,
      phone: target.phone,
      note: "Já existe uma mensagem em fila para este número. Cancele-a primeiro se quiser trocar o texto.",
    };
  }

  const limits = await store.getLimits(workspaceId);
  const slot = nextQueueSlot({
    now,
    requestedAt: params.send_at ?? null,
    taken: mine.filter((row) => row.status === "pending" || row.status === "sent").map((row) => row.sent_at ?? row.scheduled_at),
    gapSeconds: limits.gapSeconds,
    dailyLimit: limits.dailyLimit,
  });
  if (slot.ok === false) throw new McpWhatsAppError("schedule_invalid", slot.error);

  const conversationId = await gateway.findConversationId(workspaceId, target.phone);
  const { id } = await store.insert({
    workspace_id: workspaceId,
    created_by: gateway.getUserId(),
    to_phone: target.phone,
    body: message.text,
    scheduled_at: slot.scheduledAt,
    timezone: QUEUE_TZ,
    status: "pending",
    conversation_id: conversationId,
    contact_id: entity.kind === "contact" ? entity.id : null,
    lead_id: entity.kind === "lead" ? entity.id : null,
    metadata: {
      dispatch: QUEUE_DISPATCH,
      source: QUEUE_SOURCE,
      entity_type: entity.kind,
      entity_id: entity.id,
      entity_name: entity.name,
      template_name: null,
      ...(taskId ? { task_id: taskId } : {}),
    },
  });

  return {
    status: "queued" as const,
    queued_message_id: id,
    scheduled_at: slot.scheduledAt,
    delayed: slot.delayed,
    phone: target.phone,
    lead_id: target.lead?.id ?? null,
    contact_id: target.contact?.id ?? null,
    completes_task_id: taskId,
    note: "A mensagem sai pelo FastCRM aberto na sessão do utilizador, à hora indicada ou logo que o abrir (até um dia depois).",
  };
}

/** Só as colunas e os dados de que o conector precisa; nunca credenciais. */
export function publicQueuedRow(row: QueuedRow) {
  const meta = row.metadata ?? {};
  const state = typeof meta.browser_state === "string" ? meta.browser_state : null;
  return {
    id: row.id,
    phone: row.to_phone,
    name: typeof meta.entity_name === "string" ? meta.entity_name : null,
    lead_id: row.lead_id,
    contact_id: row.contact_id,
    message: row.body,
    scheduled_at: row.scheduled_at,
    status: state === "sending" ? "sending" : row.status,
    sent_at: row.sent_at,
    error: row.last_error,
    task_id: typeof meta.task_id === "string" ? meta.task_id : null,
  };
}

const QUEUE_COLUMNS = "id,to_phone,body,scheduled_at,status,sent_at,last_error,lead_id,contact_id,metadata";

export function createSupabaseQueueStore(supabase: SupabaseClient, userId: string): QueueStore {
  // A tabela ainda não está nos tipos gerados.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as any;
  return {
    async listMine(workspaceId, sinceIso) {
      const { data, error } = await db
        .from("whatsapp_scheduled_messages")
        .select(QUEUE_COLUMNS)
        .eq("workspace_id", workspaceId)
        .eq("created_by", userId)
        .eq("metadata->>dispatch", QUEUE_DISPATCH)
        .eq("metadata->>source", QUEUE_SOURCE)
        .gte("scheduled_at", sinceIso)
        .order("scheduled_at", { ascending: true })
        .limit(1000);
      if (error) throw new Error("Não foi possível ler a fila de envio.");
      return (data ?? []) as QueuedRow[];
    },

    async getLimits(workspaceId) {
      const { data } = await db
        .from("workspace_send_windows")
        .select("auto_daily_limit,auto_min_gap_seconds")
        .eq("workspace_id", workspaceId)
        .limit(1)
        .maybeSingle();
      return {
        gapSeconds: typeof data?.auto_min_gap_seconds === "number" ? data.auto_min_gap_seconds : null,
        dailyLimit: typeof data?.auto_daily_limit === "number" ? data.auto_daily_limit : null,
      };
    },

    async isStopped(workspaceId, phone) {
      const variants = phoneOptOutVariants(phone);
      if (variants.length === 0) return true;
      const [opt, cons] = await Promise.all([
        db.from("whatsapp_optouts").select("id").eq("workspace_id", workspaceId).in("phone", variants).limit(1),
        db.from("whatsapp_consents").select("status,updated_at").eq("workspace_id", workspaceId).in("phone", variants)
          .order("updated_at", { ascending: false }).limit(1),
      ]);
      if (opt.error || cons.error) throw new Error("Não foi possível confirmar a oposição do contacto.");
      return (opt.data ?? []).length > 0 || cons.data?.[0]?.status === "revoked";
    },

    async getTask(workspaceId, taskId) {
      const { data } = await db
        .from("tasks")
        .select("id,status,related_type,related_id")
        .eq("workspace_id", workspaceId)
        .eq("id", taskId)
        .maybeSingle();
      return (data as QueueTask | null) ?? null;
    },

    async insert(row) {
      const { data, error } = await db.from("whatsapp_scheduled_messages").insert(row).select("id").single();
      if (error) throw new Error("Não foi possível guardar a mensagem na fila.");
      return { id: data.id as string };
    },
  };
}
