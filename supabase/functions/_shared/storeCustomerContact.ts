/**
 * Contacto de CRM de quem compra na loja: reutiliza o que já existe com o mesmo email
 * (sem distinguir maiúsculas) ou cria um novo em nome do dono do workspace, porque
 * contacts.created_by é obrigatório e quem compra não tem conta. Uma falha nunca impede
 * a compra: devolve null.
 */
const log = (step: string, details: Record<string, unknown>) =>
  console.log(`[STORE-CONTACT] ${step} - ${JSON.stringify(details)}`);

export async function upsertStoreContact(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  workspaceId: string,
  customer: { name: string; email: string; phone: string | null },
): Promise<string | null> {
  const email = customer.email.trim();
  try {
    const { data: existing, error: lookupError } = await supabase
      .from("contacts")
      .select("id, name, phone")
      .eq("workspace_id", workspaceId)
      .ilike("email", email.replace(/[\\%_]/g, "\\$&"))
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    // Sem saber se já existe, criar outro podia duplicar o contacto.
    if (lookupError) {
      log("Contact lookup error", { message: lookupError.message });
      return null;
    }

    if (existing) {
      const updates: { name?: string; phone?: string } = {};
      if (!existing.name && customer.name) updates.name = customer.name;
      if (!existing.phone && customer.phone) updates.phone = customer.phone;
      if (Object.keys(updates).length > 0) {
        await supabase.from("contacts").update(updates).eq("id", existing.id);
      }
      return existing.id;
    }

    const { data: owner, error: ownerError } = await supabase
      .from("workspace_members")
      .select("user_id")
      .eq("workspace_id", workspaceId)
      .eq("role", "owner")
      .limit(1)
      .maybeSingle();
    if (ownerError || !owner) {
      log("Workspace owner not found", { workspaceId, message: ownerError?.message });
      return null;
    }

    const { data: created, error } = await supabase
      .from("contacts")
      .insert({
        workspace_id: workspaceId,
        created_by: owner.user_id,
        name: customer.name,
        email,
        phone: customer.phone || null,
        source: "store",
        tags: ["loja-online"],
      })
      .select("id")
      .single();
    if (error) {
      log("Contact insert error", { message: error.message });
      return null;
    }
    log("Created new CRM contact", { contactId: created.id });
    return created.id;
  } catch (err) {
    log("Contact upsert error", { message: String(err) });
    return null;
  }
}
