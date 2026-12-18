/**
 * Janela de resposta da Meta (Messenger e Instagram).
 *
 * A Meta não deixa iniciar conversas novas por DM: só se pode responder a quem escreveu,
 * até 24 horas depois da última mensagem dessa pessoa (`messaging_type: RESPONSE`).
 * O servidor (`meta-messages-send`) continua a ser quem decide; isto serve só para a lista
 * do «Nova Mensagem» mostrar de antemão que conversas ainda aceitam resposta.
 */
export const META_REPLY_WINDOW_HOURS = 24;

export type MetaReplyWindow =
  | { open: true; hoursLeft: number }
  | { open: false; reason: "expired" | "no_inbound" };

export function metaReplyWindow(lastInboundAt: string | null | undefined, now: Date = new Date()): MetaReplyWindow {
  if (!lastInboundAt) return { open: false, reason: "no_inbound" };
  const last = Date.parse(lastInboundAt);
  if (Number.isNaN(last)) return { open: false, reason: "no_inbound" };
  const elapsedMs = now.getTime() - last;
  const windowMs = META_REPLY_WINDOW_HOURS * 3_600_000;
  if (elapsedMs >= windowMs) return { open: false, reason: "expired" };
  // Uma mensagem com hora ligeiramente no futuro (relógios diferentes) conta como acabada de chegar.
  const hoursLeft = Math.max(0, Math.floor((windowMs - Math.max(0, elapsedMs)) / 3_600_000));
  return { open: true, hoursLeft };
}

export function metaReplyWindowLabel(window: MetaReplyWindow): string {
  if (window.open === true) return window.hoursLeft < 1 ? "Responder em menos de 1 h" : `Responder nas próximas ${window.hoursLeft} h`;
  return window.reason === "expired" ? "Mais de 24 h: a Meta não deixa responder" : "Sem mensagem recebida";
}

/** Última mensagem recebida por conversa, a partir de linhas ordenadas da mais recente para a mais antiga. */
export function latestInboundByConversation(
  rows: Array<{ conversation_id: string; sent_at: string | null }>,
): Map<string, string> {
  const latest = new Map<string, string>();
  for (const row of rows) {
    if (!row.sent_at) continue;
    const current = latest.get(row.conversation_id);
    if (!current || Date.parse(row.sent_at) > Date.parse(current)) latest.set(row.conversation_id, row.sent_at);
  }
  return latest;
}

/** Estado de cada canal Meta no «Nova Mensagem», a partir das Páginas ligadas em Meta → Formulários. */
export function metaChannelStatus(
  pages: Array<{ is_active: boolean; messaging_enabled?: boolean | undefined; instagram_username?: string | null | undefined }> | undefined,
  legacyInstagramActive = false,
): { messenger: boolean; instagram: boolean } {
  const messagingPages = (pages ?? []).filter((p) => p.is_active && p.messaging_enabled);
  return {
    messenger: messagingPages.length > 0,
    instagram: messagingPages.some((p) => !!p.instagram_username) || legacyInstagramActive,
  };
}
