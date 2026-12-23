/**
 * Fila de WhatsApp do conector (MCP): guarda a mensagem para o FastCRM enviar na sessão do
 * utilizador. O conector nunca chama o fornecedor de WhatsApp.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { phoneOptOutVariants } from "../../whatsapp/phoneVariants";
import { parseReplyTarget } from "../../../../supabase/functions/_shared/whatsappReplyTarget";
import type { ResolvedGroup, WhatsAppMcpGateway } from "./gateway";
import {
  assertCapability,
  assertSingleQueueTarget,
  isQueueGroupId,
  McpWhatsAppError,
  MCP_WHATSAPP_WRITE_CAPABILITY,
  type QueueTargetInput,
} from "./policy";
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
  target_type?: string | null | undefined;
  group_id?: string | null | undefined;
  reply_to_message_id?: string | null | undefined;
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

export interface QueueParams extends QueueTargetInput {
  workspace_id: string;
  message: string;
  send_at?: string | undefined;
  task_id?: string | undefined;
  /** messageId da Z-API da mensagem a citar; tem de existir na conversa do destino. */
  reply_to_message_id?: string | undefined;
}

const isPendingInQueue = (row: QueuedRow) =>
  row.status === "pending" && !(row.metadata && typeof row.metadata["browser_state"] === "string");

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

  const kind = assertSingleQueueTarget(params);
  const reply = parseReplyTarget(params.reply_to_message_id?.trim() || null);
  if (!reply.ok) throw new McpWhatsAppError("reply_not_found", "reply_to_message_id inválido: use o message_id devolvido pelas ferramentas de leitura.");
  const replyTo = reply.messageId;

  // Destino: um grupo do workspace, ou uma lead/contacto existente.
  let group: ResolvedGroup | null = null;
  let target: Awaited<ReturnType<typeof resolveTarget>> | null = null;
  if (kind === "group_id") {
    const groupId = params.group_id!.trim();
    if (!isQueueGroupId(groupId)) {
      throw new McpWhatsAppError("group_not_found", "group_id inválido: tem de terminar em \"-group\" (ver list_whatsapp_groups).");
    }
    if (params.task_id) {
      throw new McpWhatsAppError("target_ambiguous", "task_id só pode ser usado com uma lead ou um contacto, não com um grupo.");
    }
    group = await gateway.getGroup(workspaceId, groupId);
    if (!group) throw new McpWhatsAppError("group_not_found", "Grupo não encontrado neste workspace.");
  } else {
    target = await resolveTarget(gateway, workspaceId, params);
  }
  const entity = target ? target.lead ?? target.contact : null;
  if (target && !entity) {
    throw new McpWhatsAppError(
      "target_not_found",
      "Este número não pertence a nenhuma lead ou contacto do workspace. Indique lead_id ou contact_id.",
    );
  }

  // A oposição é de uma pessoa: não se aplica a um grupo.
  if (target && (await store.isStopped(workspaceId, target.phone))) {
    throw new McpWhatsAppError("opted_out", "A pessoa pediu para não ser contactada por WhatsApp. Nada foi posto em fila.");
  }

  // Resposta: a mensagem citada tem de existir na conversa deste mesmo destino.
  let replyConversationId: string | null = null;
  if (replyTo) {
    const conversations = await gateway.findMessageConversations(workspaceId, replyTo);
    const match = conversations.find((c) => {
      const thread = c.externalThreadId ?? "";
      if (group) return c.isGroup && thread === group.groupId;
      return !c.isGroup && !/-group$|@g\.us$|@lid$/.test(thread) && samePhoneTail(thread, target!.phone);
    });
    if (!match) {
      throw new McpWhatsAppError("reply_not_found", "A mensagem a que quer responder não foi encontrada nesta conversa.");
    }
    replyConversationId = match.id;
  }

  let taskId: string | null = null;
  if (params.task_id && entity) {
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
  // Uma pendente por pessoa; num grupo, uma pendente por mensagem citada (ou uma sem citação).
  const waiting = mine.find((row) => {
    if (!isPendingInQueue(row)) return false;
    if (group) return row.group_id === group.groupId && (row.reply_to_message_id ?? null) === replyTo;
    return row.target_type !== "group" && samePhoneTail(row.to_phone, target!.phone);
  });
  if (waiting) {
    return {
      status: "already_queued" as const,
      queued_message_id: waiting.id,
      scheduled_at: waiting.scheduled_at,
      phone: target?.phone ?? null,
      ...(group ? { target_type: "group" as const, group_id: group.groupId, group_name: group.name } : {}),
      note: group
        ? "Já existe uma mensagem igual em fila para este grupo. Cancele-a primeiro se quiser trocar o texto."
        : "Já existe uma mensagem em fila para este número. Cancele-a primeiro se quiser trocar o texto.",
    };
  }

  // As mensagens de grupo contam para o mesmo intervalo e para o mesmo máximo diário.
  const limits = await store.getLimits(workspaceId);
  const slot = nextQueueSlot({
    now,
    requestedAt: params.send_at ?? null,
    taken: mine.filter((row) => row.status === "pending" || row.status === "sent").map((row) => row.sent_at ?? row.scheduled_at),
    gapSeconds: limits.gapSeconds,
    dailyLimit: limits.dailyLimit,
  });
  if (slot.ok === false) throw new McpWhatsAppError("schedule_invalid", slot.error);

  const note = "A mensagem sai pelo FastCRM aberto na sessão do utilizador, à hora indicada ou logo que o abrir (até um dia depois).";
  const common = {
    workspace_id: workspaceId,
    created_by: gateway.getUserId(),
    body: message.text,
    scheduled_at: slot.scheduledAt,
    timezone: QUEUE_TZ,
    status: "pending",
    ...(replyTo ? { reply_to_message_id: replyTo } : {}),
  };

  if (group) {
    const { id } = await store.insert({
      ...common,
      to_phone: group.groupId,
      conversation_id: group.conversationId,
      contact_id: null,
      lead_id: null,
      target_type: "group",
      group_id: group.groupId,
      metadata: {
        dispatch: QUEUE_DISPATCH,
        source: QUEUE_SOURCE,
        is_group: true,
        group_id: group.groupId,
        group_name: group.name,
        entity_name: group.name,
        template_name: null,
      },
    });
    return {
      status: "queued" as const,
      queued_message_id: id,
      scheduled_at: slot.scheduledAt,
      delayed: slot.delayed,
      phone: null,
      target_type: "group" as const,
      group_id: group.groupId,
      group_name: group.name,
      reply_to_message_id: replyTo,
      lead_id: null,
      contact_id: null,
      completes_task_id: null,
      note,
    };
  }

  const person = entity!;
  const conversationId = replyConversationId ?? (await gateway.findConversationId(workspaceId, target!.phone));
  const { id } = await store.insert({
    ...common,
    to_phone: target!.phone,
    conversation_id: conversationId,
    contact_id: person.kind === "contact" ? person.id : null,
    lead_id: person.kind === "lead" ? person.id : null,
    target_type: person.kind,
    metadata: {
      dispatch: QUEUE_DISPATCH,
      source: QUEUE_SOURCE,
      entity_type: person.kind,
      entity_id: person.id,
      entity_name: person.name,
      template_name: null,
      ...(taskId ? { task_id: taskId } : {}),
    },
  });

  return {
    status: "queued" as const,
    queued_message_id: id,
    scheduled_at: slot.scheduledAt,
    delayed: slot.delayed,
    phone: target!.phone,
    target_type: person.kind,
    reply_to_message_id: replyTo,
    lead_id: target!.lead?.id ?? null,
    contact_id: target!.contact?.id ?? null,
    completes_task_id: taskId,
    note,
  };
}

/** Só as colunas e os dados de que o conector precisa; nunca credenciais. */
export function publicQueuedRow(row: QueuedRow) {
  const meta = row.metadata ?? {};
  const state = typeof meta["browser_state"] === "string" ? meta["browser_state"] : null;
  const isGroup = row.target_type === "group";
  const groupName = typeof meta["group_name"] === "string" ? meta["group_name"] : typeof meta["entity_name"] === "string" ? meta["entity_name"] : null;
  return {
    id: row.id,
    ...(isGroup
      ? { target_type: "group" as const, group_id: row.group_id ?? row.to_phone, group_name: groupName }
      : row.target_type ? { target_type: row.target_type } : {}),
    ...(row.reply_to_message_id ? { reply_to_message_id: row.reply_to_message_id } : {}),
    phone: isGroup ? null : row.to_phone,
    name: typeof meta["entity_name"] === "string" ? meta["entity_name"] : null,
    lead_id: row.lead_id,
    contact_id: row.contact_id,
    message: row.body,
    scheduled_at: row.scheduled_at,
    status: state === "sending" ? "sending" : row.status,
    sent_at: row.sent_at,
    error: row.last_error,
    task_id: typeof meta["task_id"] === "string" ? meta["task_id"] : null,
  };
}

const QUEUE_COLUMNS = "id,to_phone,body,scheduled_at,status,sent_at,last_error,lead_id,contact_id,metadata,target_type,group_id,reply_to_message_id";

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
      const { data, error } = await db.from("whatsapp_scheduled_messages").insert(row).select("id,status").single();
      if (error) throw new Error("Não foi possível guardar a mensagem na fila.");
      // A base de dados cancela na entrada as mensagens para leads em pausa de contacto.
      if (data.status === "cancelled") {
        throw new McpWhatsAppError("opted_out", "O destino está em pausa de contacto (sem interesse). A mensagem não ficou em fila.");
      }
      return { id: data.id as string };
    },
  };
}
