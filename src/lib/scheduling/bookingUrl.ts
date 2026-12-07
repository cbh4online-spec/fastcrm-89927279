/** Endereço público de uma página de agendamento (o mesmo que «Copiar link» em Agendamento). */
export function bookingPageUrl(baseUrl: string, workspaceSlug: string | null | undefined, pageSlug: string): string {
  const base = baseUrl.replace(/\/+$/, "");
  return `${base}/${workspaceSlug || "workspace"}/book/${pageSlug}`;
}
