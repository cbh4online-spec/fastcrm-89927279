// Chegada de leads: evento interno, som curto, notificação do sistema e texto da origem.

/** Disparado quando chega uma lead ou uma lead é aberta, para atualizar contadores. */
export const LEADS_CHANGED_EVENT = "fastcrm:leads-changed";

export function emitLeadsChanged() {
  try {
    window.dispatchEvent(new Event(LEADS_CHANGED_EVENT));
  } catch {
    // sem janela (testes)
  }
}

let audioContext: AudioContext | null = null;

/** Dois toques curtos gerados no browser (sem ficheiro de som). Falha em silêncio. */
export function playArrivalChime() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext | undefined }).webkitAudioContext;
    if (!Ctx) return;
    audioContext ??= new Ctx();
    const ctx = audioContext;
    if (ctx.state === "suspended") void ctx.resume();
    [0, 0.18].forEach((offset, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = index === 0 ? 880 : 1175;
      const start = ctx.currentTime + offset;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.18);
    });
  } catch {
    // o som é um extra
  }
}

export type DesktopAlertsState = "unsupported" | "default" | "granted" | "denied";

export function desktopAlertsState(): DesktopAlertsState {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission as DesktopAlertsState;
}

export async function enableDesktopAlerts(): Promise<DesktopAlertsState> {
  if (desktopAlertsState() === "unsupported") return "unsupported";
  try {
    return (await Notification.requestPermission()) as DesktopAlertsState;
  } catch {
    return desktopAlertsState();
  }
}

/** Notificação do sistema quando o separador não está visível e a pessoa autorizou. */
export function showDesktopAlert(title: string, body: string | undefined, onClick: () => void) {
  if (desktopAlertsState() !== "granted" || document.visibilityState === "visible") return;
  try {
    const notification = new Notification(title, { body, tag: `lead-${title}`, icon: "/favicon.ico" } as never);
    notification.onclick = () => {
      window.focus();
      onClick();
      notification.close();
    };
  } catch {
    // alguns browsers só permitem notificações via service worker
  }
}

export type LeadOriginFields = {
  origin_course?: string | null | undefined;
  origin_campaign?: string | null | undefined;
  origin_adset?: string | null | undefined;
  origin_ad?: string | null | undefined;
  origin_form?: string | null | undefined;
  origin_platform?: string | null | undefined;
};

export function hasLeadOrigin(lead: LeadOriginFields | null | undefined): boolean {
  return Boolean(lead && (lead.origin_course || lead.origin_campaign || lead.origin_ad || lead.origin_form));
}

/** Linhas «Formação / Campanha / Anúncio / Formulário» sem repetir valores iguais. */
export function leadOriginRows(lead: LeadOriginFields): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  const seen = new Set<string>();
  const push = (label: string, value: string | null | undefined) => {
    const clean = value?.trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    rows.push({ label, value: clean });
  };
  push("Formação", lead.origin_course);
  push("Campanha", lead.origin_campaign);
  push("Conjunto", lead.origin_adset);
  push("Anúncio", lead.origin_ad);
  push("Formulário", lead.origin_form);
  if (lead.origin_platform?.trim()) rows.push({ label: "Plataforma", value: lead.origin_platform.trim() });
  return rows;
}
