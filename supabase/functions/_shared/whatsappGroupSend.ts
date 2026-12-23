/**
 * Envio de WhatsApp para grupos pela Z-API: regras partilhadas para o
 * servidor (whatsapp-zapi-send) e para os testes (vitest).
 *
 * - Um grupo nunca é confundido com um contacto: o destino de grupo só aceita
 *   identificadores de grupo (`<id>-group`, `<criador>-<timestamp>` ou `<id>@g.us`)
 *   e um telefone nunca é aceite como grupo, nem um grupo como telefone.
 * - Uma conversa indicada tem de ser do mesmo tipo e do mesmo destino.
 * - Antes de enviar, o grupo tem de estar disponível na instância Z-API ligada
 *   ao workspace: a cópia local (whatsapp_zapi_groups) recusa grupos que a
 *   instância deixou e grupos só de administradores; a confirmação final é uma
 *   leitura à própria instância (GET /light-group-metadata/{id}), sem publicar nada.
 */

import { normalizeZapiInstancePhone } from './zapiInstancePhone.ts';

const GROUP_JID_SUFFIX = "@g.us";

export type GroupSendErrorCode =
  | "INVALID_GROUP_ID"
  | "INVALID_RECIPIENT"
  | "CONVERSATION_TARGET_MISMATCH"
  | "GROUP_NOT_AVAILABLE"
  | "GROUP_ADMIN_ONLY"
  | "GROUP_CHECK_FAILED";

export const GROUP_SEND_MESSAGES: Record<GroupSendErrorCode, string> = {
  INVALID_GROUP_ID: "O identificador do grupo não é válido. Escolha um grupo da lista sincronizada.",
  INVALID_RECIPIENT: "Este destino é um grupo. Envie como grupo, não como contacto individual.",
  CONVERSATION_TARGET_MISMATCH: "O destino não corresponde à conversa aberta (grupo e contacto não se misturam).",
  GROUP_NOT_AVAILABLE: "Este grupo não está disponível na instância WhatsApp ligada a este workspace.",
  GROUP_ADMIN_ONLY: "Neste grupo só os administradores podem enviar mensagens.",
  GROUP_CHECK_FAILED: "Não foi possível confirmar o grupo na instância WhatsApp. Tente novamente.",
};

function clean(raw: unknown): string {
  return typeof raw === "string" ? raw.trim() : typeof raw === "number" ? String(raw) : "";
}

/**
 * Identificador de grupo no formato que a Z-API aceita no campo `phone`
 * (`120363019502650977-group` ou o legado `5511999999999-1623281429`).
 * `<id>@g.us` é convertido para `<id>-group`. Devolve `null` para tudo o resto,
 * incluindo telefones (só dígitos, `+`, `@c.us`, `@lid`).
 */
export function zapiGroupRecipient(raw: unknown): string | null {
  const s = clean(raw);
  if (!s) return null;
  if (s.toLowerCase().endsWith(GROUP_JID_SUFFIX)) {
    const base = s.slice(0, -GROUP_JID_SUFFIX.length);
    if (/^\d{5,}$/.test(base)) return `${base}-group`;
    if (/^\d{5,}-\d{5,}$/.test(base) || /^\d{5,}-group$/.test(base)) return base;
    return null;
  }
  if (/^\d{5,}-group$/.test(s)) return s;
  if (/^\d{5,}-\d{5,}$/.test(s)) return s;
  return null;
}

/** `true` quando o texto é um identificador de grupo (nunca para um telefone). */
export function looksLikeGroupId(raw: unknown): boolean {
  return zapiGroupRecipient(raw) !== null;
}

/** Formas equivalentes do mesmo grupo, para procurar na base (o webhook e a sincronização guardam sem `@g.us`). */
export function groupLookupKeys(raw: unknown): string[] {
  const id = zapiGroupRecipient(raw);
  if (!id) return [];
  if (id.endsWith("-group")) {
    const base = id.slice(0, -"-group".length);
    return [id, base, `${base}${GROUP_JID_SUFFIX}`];
  }
  return [id, `${id}${GROUP_JID_SUFFIX}`];
}

export function sameGroup(a: unknown, b: unknown): boolean {
  const ka = zapiGroupRecipient(a);
  const kb = zapiGroupRecipient(b);
  return !!ka && ka === kb;
}

export interface ConversationTarget {
  external_thread_id?: string | null;
  channel_metadata?: Record<string, unknown> | null;
}

export type ResolvedTarget =
  | { ok: true; kind: "group"; groupId: string }
  | { ok: true; kind: "phone"; phone: string }
  | { ok: false; code: GroupSendErrorCode | "NO_DESTINATION" };

function conversationGroupId(conv: ConversationTarget): string | null {
  const meta = conv.channel_metadata ?? {};
  if (meta.is_group !== true) return null;
  return zapiGroupRecipient(meta.group_id) ?? zapiGroupRecipient(conv.external_thread_id) ?? "";
}

/**
 * Decide o destino a partir do pedido e da conversa (já confirmada como sendo do workspace).
 * Regras: grupo só com id de grupo válido; telefone nunca com id de grupo;
 * conversa de grupo só recebe envios para o mesmo grupo; conversa individual nunca recebe um grupo.
 */
export function resolveSendTarget(input: {
  phone?: string | null;
  groupId?: string | null;
  conversation?: ConversationTarget | null;
}): ResolvedTarget {
  const rawGroup = clean(input.groupId);
  const rawPhone = clean(input.phone);
  const conv = input.conversation ?? null;
  const convGroup = conv ? conversationGroupId(conv) : null; // null = individual; "" = grupo sem id válido

  if (rawGroup) {
    const groupId = zapiGroupRecipient(rawGroup);
    if (!groupId) return { ok: false, code: "INVALID_GROUP_ID" };
    if (conv && (convGroup === null || !sameGroup(convGroup, groupId))) {
      return { ok: false, code: "CONVERSATION_TARGET_MISMATCH" };
    }
    return { ok: true, kind: "group", groupId };
  }

  if (rawPhone) {
    if (looksLikeGroupId(rawPhone)) return { ok: false, code: "INVALID_RECIPIENT" };
    if (conv && convGroup !== null) return { ok: false, code: "CONVERSATION_TARGET_MISMATCH" };
    const digits = rawPhone.replace(/\D/g, "");
    if (!digits) return { ok: false, code: "NO_DESTINATION" };
    return { ok: true, kind: "phone", phone: digits };
  }

  if (conv) {
    if (convGroup !== null) {
      return convGroup ? { ok: true, kind: "group", groupId: convGroup } : { ok: false, code: "INVALID_GROUP_ID" };
    }
    const meta = conv.channel_metadata ?? {};
    const phone = clean(meta.phone) || clean(conv.external_thread_id);
    if (looksLikeGroupId(phone)) return { ok: false, code: "CONVERSATION_TARGET_MISMATCH" };
    const digits = phone.replace(/\D/g, "");
    return digits ? { ok: true, kind: "phone", phone: digits } : { ok: false, code: "NO_DESTINATION" };
  }

  return { ok: false, code: "NO_DESTINATION" };
}

/** Linha de whatsapp_zapi_groups do workspace (só as colunas usadas). */
export interface KnownGroupRow {
  group_id: string;
  status?: string | null;
  is_admin?: boolean | null;
  admin_only_message?: boolean | null;
}

/** Resultado da leitura à instância: `null` quando a leitura falhou (rede, 5xx). */
export type LiveGroupCheck =
  | { reachable: true; available: boolean; participants?: string[] | null; participantLids?: string[]; adminOnlyMessage?: boolean | null; isAdmin?: boolean | null }
  | null;

export interface GroupAvailabilityDeps {
  /** Procura o grupo em whatsapp_zapi_groups deste workspace (nunca noutro). */
  findKnownGroup: (keys: string[]) => Promise<KnownGroupRow | null>;
  /** Lê o grupo na instância Z-API ligada a este workspace (GET, sem publicar). */
  fetchLiveGroup: (groupId: string) => Promise<LiveGroupCheck>;
  /** Número da instância (whatsapp_zapi_connections.phone_number), se conhecido. */
  instancePhone?: string | null;
  /** Live identity from /device on this workspace's instance; never client supplied. */
  fetchInstanceIdentity?: () => Promise<{ phone?: unknown; lid?: unknown } | null>;
}

const UNAVAILABLE_STATUSES = new Set(["LEFT", "REMOVED", "INACTIVE"]);

function digitsOf(raw: unknown): string {
  return clean(raw).replace(/@.*$/, "").replace(/\D/g, "");
}

function lidOf(raw: unknown): string {
  const value = clean(raw).replace(/@lid$/i, '');
  return /^\d{5,}$/.test(value) ? value : '';
}

/**
 * Confirma que o grupo pode receber a mensagem pela instância ligada.
 * Recusa sem perguntar à Z-API quando a cópia local já diz que a instância saiu
 * ou que só administradores escrevem; caso contrário pergunta sempre à instância,
 * porque a sincronização não marca grupos de que a instância saiu.
 */
export async function checkGroupAvailability(
  groupId: string,
  deps: GroupAvailabilityDeps,
): Promise<{ ok: true } | { ok: false; code: GroupSendErrorCode }> {
  const keys = groupLookupKeys(groupId);
  if (!keys.length) return { ok: false, code: "INVALID_GROUP_ID" };

  const known = await deps.findKnownGroup(keys);
  if (known) {
    const status = clean(known.status).toUpperCase();
    if (UNAVAILABLE_STATUSES.has(status)) return { ok: false, code: "GROUP_NOT_AVAILABLE" };
    if (known.admin_only_message === true && known.is_admin !== true) return { ok: false, code: "GROUP_ADMIN_ONLY" };
  }

  const live = await deps.fetchLiveGroup(keys[0]);
  if (!live) return { ok: false, code: "GROUP_CHECK_FAILED" };
  if (!live.available) return { ok: false, code: "GROUP_NOT_AVAILABLE" };

  // An invalid saved instance ID cannot prove absence from the group.
  // The workspace's live group check above remains mandatory.
  const own = normalizeZapiInstancePhone(deps.instancePhone);
  if (own && Array.isArray(live.participants) && live.participants.length > 0) {
    const inGroup = live.participants.some((p) => {
      const d = digitsOf(p);
      return !!d && (d === own || d.endsWith(own) || own.endsWith(d));
    });
    if (!inGroup) {
      // WhatsApp may conceal the instance's phone behind its LID in participants.
      // Confirm that LID using the same instance's live device identity, never by guessing.
      if (live.participantLids?.length && deps.fetchInstanceIdentity) {
        const identity = await deps.fetchInstanceIdentity();
        if (!identity) return { ok: false, code: "GROUP_CHECK_FAILED" };
        const ownLid = lidOf(identity.lid);
        if (!ownLid || !live.participantLids.includes(ownLid)) {
          return { ok: false, code: "GROUP_NOT_AVAILABLE" };
        }
      } else {
        return { ok: false, code: "GROUP_NOT_AVAILABLE" };
      }
    }
  }
  if (live.adminOnlyMessage === true && live.isAdmin === false) return { ok: false, code: "GROUP_ADMIN_ONLY" };
  return { ok: true };
}

/**
 * Interpreta a resposta de GET /light-group-metadata/{id}.
 * 404/400 = a instância não tem o grupo; 5xx/erro de rede = não confirmado.
 */
export function parseLiveGroupResponse(
  status: number,
  data: unknown,
  requestedGroupId: string,
): LiveGroupCheck {
  if (status >= 500 || status === 0) return null;
  if (status === 429) return null;
  if (status < 200 || status >= 300) return { reachable: true, available: false };
  if (!data || typeof data !== "object") return { reachable: true, available: false };
  const d = data as Record<string, unknown>;
  if (d.error) return { reachable: true, available: false };
  const returnedId = d.phone ?? d.id ?? d.groupId;
  if (returnedId !== undefined && returnedId !== null && clean(returnedId) && !sameGroup(returnedId, requestedGroupId)) {
    return { reachable: true, available: false };
  }
  const participants = Array.isArray(d.participants)
    ? (d.participants as unknown[])
        .map((p) => (p && typeof p === "object" ? (p as Record<string, unknown>).phone ?? (p as Record<string, unknown>).id : p))
        .map((p) => clean(p))
        .filter(Boolean)
    : null;
  const adminOnly = d.adminOnlyMessage === true || d.announcement === true ? true : d.adminOnlyMessage === false ? false : null;
  const participantLids = Array.isArray(d.participants)
    ? (d.participants as unknown[]).flatMap((p) => {
        const row = p && typeof p === 'object' ? p as Record<string, unknown> : null;
        return [row?.lid, ...[row?.phone ?? p].filter((v) => clean(v).endsWith('@lid'))]
          .map(lidOf).filter(Boolean);
      })
    : [];
  return { reachable: true, available: true, participants, participantLids, adminOnlyMessage: adminOnly, isAdmin: null };
}
