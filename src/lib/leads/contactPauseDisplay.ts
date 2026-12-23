/** Apresentação da pausa de contacto de uma lead (só leitura; a regra vive no servidor). */
export interface LeadContactPauseFields {
  contact_paused?: boolean | null | undefined;
  contact_paused_reason?: string | null | undefined;
  contact_paused_at?: string | null | undefined;
  contact_pause_hard?: boolean | null | undefined;
  contact_pause_lifted_at?: string | null | undefined;
}

export type ContactPauseState = "none" | "soft" | "hard" | "lifted";

export function contactPauseState(f: LeadContactPauseFields | null | undefined): ContactPauseState {
  if (!f) return "none";
  if (f.contact_paused) return f.contact_pause_hard ? "hard" : "soft";
  return f.contact_pause_lifted_at ? "lifted" : "none";
}

export function isContactPaused(f: LeadContactPauseFields | null | undefined): boolean {
  const s = contactPauseState(f);
  return s === "soft" || s === "hard";
}

export function formatPauseDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("pt-PT", { timeZone: "Europe/Lisbon", day: "2-digit", month: "2-digit", year: "numeric" }).format(d);
}

export function contactPauseTitle(state: ContactPauseState): string | null {
  if (state === "soft") return "Sem interesse. Não contactar até a pessoa escrever.";
  if (state === "hard") return "Não contactar.";
  return null;
}

export function contactPauseBadgeLabel(state: ContactPauseState): string | null {
  if (state === "soft") return "Sem interesse";
  if (state === "hard") return "Não contactar";
  return null;
}

export function contactPauseLiftedNote(f: LeadContactPauseFields | null | undefined): string | null {
  if (contactPauseState(f) !== "lifted") return null;
  const date = formatPauseDate(f?.contact_pause_lifted_at);
  return date ? `Voltou a escrever a ${date}. Pausa levantada.` : null;
}
