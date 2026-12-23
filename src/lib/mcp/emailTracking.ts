/**
 * Tracking de campanhas de email (Resend) para as ferramentas MCP só de leitura.
 * Fontes: marketing_recipients (estado por destinatário, atualizado pelo marketing-webhook),
 * marketing_events (histórico de eventos) e conversations/messages (respostas recebidas no CRM).
 * Funções puras aqui; as consultas ficam nas ferramentas.
 */

export type RecipientRow = {
  id: string;
  lead_id: string | null;
  contact_id: string | null;
  email: string;
  name: string | null;
  status: string;
  sent_at: string | null;
  delivered_at: string | null;
  opened_at: string | null;
  clicked_at: string | null;
  bounced_at: string | null;
  bounce_type: string | null;
};

export type EventRow = {
  recipient_id: string | null;
  event_type: string;
  link_url: string | null;
  occurred_at: string;
};

export type RecipientTracking = {
  recipient_id: string;
  lead_id: string | null;
  contact_id: string | null;
  nome: string | null;
  email: string;
  telefone: string | null;
  estado: string;
  sent_at: string | null;
  delivered_at: string | null;
  first_opened_at: string | null;
  last_opened_at: string | null;
  open_count: number;
  click_count: number;
  clicked_urls: string[];
  last_clicked_url: string | null;
  bounced_at: string | null;
  bounce_type: string | null;
  complained_at: string | null;
  unsubscribed_at: string | null;
  replied_at: string | null;
  replied_channel: string | null;
};

export const TRACKING_FILTERS = [
  "todos",
  "entregue",
  "abriu",
  "clicou",
  "abriu_sem_resposta",
  "clicou_sem_resposta",
  "nao_abriu",
  "respondeu",
  "bounce",
  "queixa",
  "cancelou",
] as const;
export type TrackingFilter = (typeof TRACKING_FILTERS)[number];

const minIso = (a: string | null, b: string | null) =>
  !a ? b : !b ? a : a < b ? a : b;
const maxIso = (a: string | null, b: string | null) =>
  !a ? b : !b ? a : a > b ? a : b;

/** Junta o estado do destinatário com o histórico de eventos (contagens, primeira/última abertura, URLs). */
export function buildTracking(
  recipients: RecipientRow[],
  events: EventRow[],
): RecipientTracking[] {
  const byRecipient = new Map<string, EventRow[]>();
  for (const e of events) {
    if (!e.recipient_id) continue;
    const list = byRecipient.get(e.recipient_id) ?? [];
    list.push(e);
    byRecipient.set(e.recipient_id, list);
  }
  return recipients.map((r) => {
    const evs = (byRecipient.get(r.id) ?? [])
      .slice()
      .sort((a, b) => a.occurred_at.localeCompare(b.occurred_at));
    let firstOpen: string | null = null;
    let lastOpen: string | null = null;
    let openCount = 0;
    let clickCount = 0;
    let firstClick: string | null = null;
    let lastClickUrl: string | null = null;
    const urls: string[] = [];
    let delivered: string | null = r.delivered_at;
    let complained: string | null = null;
    let unsubscribed: string | null = null;
    let bounced: string | null = r.bounced_at;
    for (const e of evs) {
      switch (e.event_type) {
        case "opened":
          openCount++;
          firstOpen = minIso(firstOpen, e.occurred_at);
          lastOpen = maxIso(lastOpen, e.occurred_at);
          break;
        case "clicked":
          clickCount++;
          firstClick = minIso(firstClick, e.occurred_at);
          if (e.link_url) {
            lastClickUrl = e.link_url;
            if (!urls.includes(e.link_url)) urls.push(e.link_url);
          }
          break;
        case "delivered":
          delivered = minIso(delivered, e.occurred_at);
          break;
        case "complained":
          complained = minIso(complained, e.occurred_at);
          break;
        case "unsubscribed":
          unsubscribed = minIso(unsubscribed, e.occurred_at);
          break;
        case "bounced":
          bounced = minIso(bounced, e.occurred_at);
          break;
      }
    }
    // O estado do destinatário cobre eventos cujo registo no histórico possa ter falhado.
    if (!openCount && r.opened_at) {
      openCount = 1;
      firstOpen = r.opened_at;
      lastOpen = r.opened_at;
    } else if (r.opened_at) {
      lastOpen = maxIso(lastOpen, r.opened_at);
    }
    if (!clickCount && r.clicked_at) {
      clickCount = 1;
      firstClick = r.clicked_at;
    }
    // Um clique implica abertura (imagens bloqueadas podem não registar a abertura).
    if (!firstOpen && firstClick) firstOpen = firstClick;
    if (r.status === "complained")
      complained =
        complained ??
        r.clicked_at ??
        r.opened_at ??
        r.delivered_at ??
        r.sent_at;
    if (r.status === "unsubscribed") unsubscribed = unsubscribed ?? r.sent_at;
    return {
      recipient_id: r.id,
      lead_id: r.lead_id,
      contact_id: r.contact_id,
      nome: r.name,
      email: r.email,
      telefone: null,
      estado: r.status,
      sent_at: r.sent_at,
      delivered_at: delivered,
      first_opened_at: firstOpen,
      last_opened_at: lastOpen,
      open_count: openCount,
      click_count: clickCount,
      clicked_urls: urls,
      last_clicked_url: lastClickUrl,
      bounced_at: bounced,
      bounce_type: r.bounce_type,
      complained_at: complained,
      unsubscribed_at: unsubscribed,
      replied_at: null,
      replied_channel: null,
    };
  });
}

export function matchesFilter(
  t: RecipientTracking,
  f: TrackingFilter,
): boolean {
  const opened = !!t.first_opened_at;
  const clicked = t.click_count > 0;
  switch (f) {
    case "todos":
      return true;
    case "entregue":
      return !!t.delivered_at;
    case "abriu":
      return opened;
    case "clicou":
      return clicked;
    case "abriu_sem_resposta":
      return opened && !t.replied_at;
    case "clicou_sem_resposta":
      return clicked && !t.replied_at;
    case "nao_abriu":
      return !opened && !t.bounced_at;
    case "respondeu":
      return !!t.replied_at;
    case "bounce":
      return !!t.bounced_at;
    case "queixa":
      return !!t.complained_at;
    case "cancelou":
      return !!t.unsubscribed_at;
  }
}

export function summarize(rows: RecipientTracking[]) {
  return {
    destinatarios: rows.length,
    entregues: rows.filter((r) => matchesFilter(r, "entregue")).length,
    abriram: rows.filter((r) => matchesFilter(r, "abriu")).length,
    clicaram: rows.filter((r) => matchesFilter(r, "clicou")).length,
    responderam: rows.filter((r) => matchesFilter(r, "respondeu")).length,
    abriram_sem_resposta: rows.filter((r) =>
      matchesFilter(r, "abriu_sem_resposta"),
    ).length,
    bounces: rows.filter((r) => matchesFilter(r, "bounce")).length,
    queixas: rows.filter((r) => matchesFilter(r, "queixa")).length,
    cancelamentos: rows.filter((r) => matchesFilter(r, "cancelou")).length,
  };
}

/** Atividade mais recente primeiro (clique, depois abertura); sem atividade no fim; desempate por email. */
export function sortByActivity(rows: RecipientTracking[]): RecipientTracking[] {
  const key = (r: RecipientTracking) =>
    maxIso(r.last_opened_at, r.replied_at) ?? "";
  return rows.slice().sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    if (ka !== kb) return ka < kb ? 1 : -1;
    return (
      a.email.localeCompare(b.email) ||
      a.recipient_id.localeCompare(b.recipient_id)
    );
  });
}

/** Últimos 9 dígitos de um telefone, para cruzar com conversas WhatsApp. */
export function phoneTail(phone: string | null | undefined): string | null {
  const d = (phone ?? "").replace(/\D/g, "");
  return d.length >= 9 ? d.slice(-9) : null;
}

/** Diferença, em minutos, entre a hora de Lisboa e UTC num instante. */
export function lisbonOffsetMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Lisbon",
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour") % 24,
    get("minute"),
    get("second"),
  );
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** Início (00:00, hora de Lisboa) de um dia YYYY-MM-DD, em ISO UTC. */
export function lisbonDayStartIso(day: string): string {
  const guess = new Date(`${day}T00:00:00Z`);
  return new Date(
    guess.getTime() - lisbonOffsetMinutes(guess) * 60000,
  ).toISOString();
}

/** Início do dia seguinte (limite exclusivo), em ISO UTC. */
export function lisbonDayEndExclusiveIso(day: string): string {
  const next = new Date(`${day}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return lisbonDayStartIso(next.toISOString().slice(0, 10));
}

export function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size)
    out.push(items.slice(i, i + size));
  return out;
}
