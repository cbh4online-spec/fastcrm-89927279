// Etiquetas e campos vindos do site mymia.world (mymia-crm-sync). Lógica pura, sem Deno,
// para ser testada com vitest. Só acrescenta: nunca apaga trabalho feito no FastCRM.

const MYMIA_TAG_PREFIX = "mymia_";
const MAX_TAGS = 20;
const MAX_TAG_LENGTH = 80;

/** Etiquetas de valor único: um valor novo substitui o anterior com o mesmo prefixo. */
const SINGLE_VALUE_PREFIXES = ["mymia_status:", "mymia_plano:"] as const;

const singlePrefixOf = (tag: string) =>
  SINGLE_VALUE_PREFIXES.find((p) => tag.toLowerCase().startsWith(p)) ?? null;

/** Aceita só etiquetas `mymia_*` válidas; ignora o resto sem recusar o pedido. */
export function sanitizeMymiaTags(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const tag = item.trim();
    if (
      !tag.toLowerCase().startsWith(MYMIA_TAG_PREFIX) ||
      tag.length > MAX_TAG_LENGTH
    )
      continue;
    const prefix = singlePrefixOf(tag);
    if (prefix && tag.length === prefix.length) continue; // «mymia_plano:» sem valor
    out.push(tag);
    if (out.length === MAX_TAGS) break;
  }
  return out;
}

/** Junta etiquetas sem duplicar nem remover, exceto o valor anterior de estado e plano. */
export function mergeMymiaTags(
  existing: string[] | null | undefined,
  defaults: string[],
  received: string[],
): { tags: string[]; changed: boolean } {
  const before = (existing ?? []).filter((t) => typeof t === "string");
  let tags = [...before];
  for (const tag of [...defaults, ...received]) {
    const lower = tag.toLowerCase();
    const prefix = singlePrefixOf(tag);
    if (prefix) {
      tags = tags.filter(
        (t) => t.toLowerCase() === lower || !t.toLowerCase().startsWith(prefix),
      );
    }
    if (!tags.some((t) => t.toLowerCase() === lower)) tags.push(tag);
  }
  const changed =
    tags.length !== before.length || tags.some((t, i) => t !== before[i]);
  return { tags, changed };
}

export interface MymiaExistingLead {
  name: string | null;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  estimated_value: number | null;
  tags: string[] | null;
}

export interface MymiaIncomingFields {
  name: string | null;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  estimated_value: number | null;
}

/**
 * Alterações a uma lead que já existe: preenche só campos vazios e junta etiquetas.
 * Não inclui o estado, que passa a ser gerido pela equipa. Vazio = nada a gravar.
 */
export function buildExistingLeadPatch(
  lead: MymiaExistingLead,
  incoming: MymiaIncomingFields,
  defaultTags: string[],
  receivedTags: string[],
): Partial<MymiaExistingLead> {
  const patch: Partial<MymiaExistingLead> = {};
  for (const field of ["name", "email", "phone", "company_name"] as const) {
    if (incoming[field] && !lead[field]?.trim()) patch[field] = incoming[field];
  }
  // A coluna tem 0 por omissão, por isso 0 conta como vazio.
  if (incoming.estimated_value && !lead.estimated_value) {
    patch.estimated_value = incoming.estimated_value;
  }
  const merged = mergeMymiaTags(lead.tags, defaultTags, receivedTags);
  if (merged.changed) patch.tags = merged.tags;
  return patch;
}
