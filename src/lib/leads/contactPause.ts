/**
 * Regras da pausa de contacto por etiqueta, espelhadas em SQL
 * (`contact_pause_tag_key` / `contact_pause_kind_from_tags`).
 * - "hard": «não contactar» — bloqueio total, não se levanta com mensagem recebida.
 * - "soft": «não tem interesse»/«sem interesse» — levanta-se quando a pessoa volta a escrever.
 */
export type ContactPauseKind = "hard" | "soft" | null;

export function contactPauseTagKey(tag: string | null | undefined): string {
  return (tag ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, " ");
}

export function contactPauseKindFromTags(tags: readonly string[] | null | undefined): ContactPauseKind {
  const keys = (tags ?? []).map(contactPauseTagKey);
  if (keys.includes("nao contactar")) return "hard";
  if (keys.some((k) => k === "nao tem interesse" || k === "sem interesse")) return "soft";
  return null;
}
