/** Endereço público de uma página de agendamento (o mesmo que «Copiar link» em Agendamento). */
export function bookingPageUrl(baseUrl: string, workspaceSlug: string | null | undefined, pageSlug: string): string {
  const base = baseUrl.replace(/\/+$/, "");
  return `${base}/${workspaceSlug || "workspace"}/book/${pageSlug}`;
}

/**
 * Mensagem que acompanha o link de agendamento quando é inserido numa conversa vazia: o cliente
 * fica a saber para que serve o link. O utilizador pode editar o texto antes de enviar.
 */
export function bookingInviteMessage(title: string | null | undefined, durationMinutes: number | null | undefined, url: string): string {
  const name = (title ?? "").trim();
  const subject = name ? ` para «${name}»` : "";
  const duration = typeof durationMinutes === "number" && durationMinutes > 0 ? ` (${durationMinutes} minutos)` : "";
  return `Pode escolher o dia e a hora que lhe forem mais convenientes${subject}${duration} neste link:\n${url}`;
}
