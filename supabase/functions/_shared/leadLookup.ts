// Procura de uma lead existente por email ou telefone em qualquer formato
// (RPC `lead_find_existing`: telefone normalizado e leads fundidas -> principal).
// deno-lint-ignore-file no-explicit-any

export type ExistingLead = { id: string; name: string; matched_by: "email" | "phone" | "merged" };

/** Número do WhatsApp (só dígitos, já com indicativo) no formato internacional. */
export function whatsappDigitsToPhone(digits: string | null | undefined): string | null {
  const d = (digits ?? "").replace(/\D/g, "");
  if (d.length < 7 || d.length > 15) return null;
  return `+${d}`;
}

/**
 * Id da lead existente quando a base de dados recusa a criação por o telefone
 * já pertencer a uma lead ativa (regra `leads_phone_active_unique`).
 */
export function existingLeadIdFromPhoneConflict(
  err: { code?: string | null; details?: string | null } | null | undefined,
): string | null {
  if (!err || err.code !== "23505") return null;
  const m = /existing_lead_id=([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(err.details ?? "");
  return m ? m[1].toLowerCase() : null;
}

/** Lead ativa com este email ou telefone; `null` quando não existe. Nunca lança. */
export async function findExistingLead(
  admin: any,
  workspaceId: string,
  input: { email?: string | null; phone?: string | null },
): Promise<{ lead: ExistingLead | null; error: string | null }> {
  const email = input.email?.trim() || null;
  const phone = input.phone?.trim() || null;
  if (!email && !phone) return { lead: null, error: null };
  try {
    const { data, error } = await admin.rpc("lead_find_existing", {
      p_workspace: workspaceId,
      p_email: email,
      p_phone: phone,
    });
    if (error) return { lead: null, error: error.message ?? "lookup_failed" };
    const row = Array.isArray(data) ? data[0] : data;
    return { lead: row?.id ? { id: row.id, name: row.name, matched_by: row.matched_by } : null, error: null };
  } catch (e) {
    return { lead: null, error: (e as Error).message };
  }
}

/** Só recupera recusas da regra ativa neste workspace; outros erros mantêm-se. */
export async function recoverLeadFromPhoneConflict(
  admin: any,
  workspaceId: string,
  error: { code?: string | null; details?: string | null } | null | undefined,
): Promise<{ id: string; name: string } | null> {
  const id = existingLeadIdFromPhoneConflict(error);
  if (!id) return null;
  const { data, error: lookupError } = await admin.from("leads")
    .select("id, name")
    .eq("workspace_id", workspaceId)
    .eq("id", id)
    .is("archived_at", null)
    .maybeSingle();
  if (lookupError) throw new Error("Não foi possível associar o pedido à lead existente.");
  return data ?? null;
}
