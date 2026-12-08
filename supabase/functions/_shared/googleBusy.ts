// Períodos ocupados lidos em direto do Google Calendar, para as páginas de marcação.
// Sem dependências de Deno, para poder ser testado no Vitest.

export interface BusyInterval {
  start_time: string;
  end_time: string;
}

interface GoogleEventTime {
  dateTime?: string;
  date?: string;
}

export interface GoogleEventLike {
  status?: string;
  transparency?: string;
  start?: GoogleEventTime;
  end?: GoogleEventTime;
  attendees?: Array<{ self?: boolean; responseStatus?: string }>;
}

/**
 * Converte eventos do Google em períodos ocupados, com as regras do próprio Google: não contam
 * eventos cancelados, marcados como «Disponível» (transparent) nem convites recusados pelo dono.
 * Eventos de dia inteiro só chegam aqui se estiverem marcados como «Ocupado».
 */
export function googleEventsToBusy(events: GoogleEventLike[]): BusyInterval[] {
  const busy: BusyInterval[] = [];
  for (const ev of events) {
    if (ev.status === "cancelled" || ev.transparency === "transparent") continue;
    if ((ev.attendees ?? []).some((a) => a.self && a.responseStatus === "declined")) continue;
    const start = ev.start?.dateTime ?? (ev.start?.date ? `${ev.start.date}T00:00:00Z` : null);
    const end = ev.end?.dateTime ?? (ev.end?.date ? `${ev.end.date}T00:00:00Z` : null);
    if (!start || !end) continue;
    const s = new Date(start);
    const e = new Date(end);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e.getTime() <= s.getTime()) continue;
    busy.push({ start_time: s.toISOString(), end_time: e.toISOString() });
  }
  return busy;
}

/** Há sobreposição entre [startIso, endIso) e algum período ocupado. */
export function overlapsBusy(busy: BusyInterval[], startIso: string, endIso: string): boolean {
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  return busy.some((b) => new Date(b.start_time).getTime() < e && new Date(b.end_time).getTime() > s);
}

/** Lê os eventos de um calendário Google no intervalo pedido. Lança erro se o Google recusar. */
export async function fetchGoogleBusy(
  accessToken: string,
  googleCalendarId: string,
  timeMinIso: string,
  timeMaxIso: string,
): Promise<BusyInterval[]> {
  const params = new URLSearchParams({
    timeMin: timeMinIso,
    timeMax: timeMaxIso,
    singleEvents: "true",
    maxResults: "250",
    fields: "items(status,transparency,start,end,attendees(self,responseStatus))",
  });
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(googleCalendarId)}/events?${params}`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!res.ok) throw new Error(`google_events_${res.status}`);
  const data = await res.json();
  return googleEventsToBusy((data?.items ?? []) as GoogleEventLike[]);
}
