// Liga um cliente Stripe às fichas do CRM sem criar duplicados e aplica a etiqueta "stripe".
// Ordem de correspondência: email → telefone (só dígitos, últimos 9) → NIF.
import { taxIdIsCompany } from "./stripeSubscriptionImport.ts";

export const STRIPE_TAG = "stripe";

const norm = (s?: string | null) => (s || "").trim().toLowerCase();
const digits = (s?: string | null) => (s || "").replace(/\D/g, "");

export function withStripeTag(tags: string[] | null | undefined): string[] | null {
  const list = Array.isArray(tags) ? tags : [];
  return list.some((t) => norm(t) === STRIPE_TAG) ? null : [...list, STRIPE_TAG];
}

async function tag(db: any, table: string, id: string) {
  const { data } = await db.from(table).select("tags").eq("id", id).maybeSingle();
  const next = withStripeTag(data?.tags);
  if (next) await db.from(table).update({ tags: next }).eq("id", id);
}

async function findByContact(db: any, table: "contacts" | "leads", ws: string, email: string, phone: string) {
  const base = () => {
    let q = db.from(table).select(table === "contacts" ? "id, company_id" : "id").eq("workspace_id", ws);
    if (table === "contacts") q = q.is("deleted_at", null);
    return q;
  };
  if (email) {
    const { data } = await base().ilike("email", email).order("created_at", { ascending: true }).limit(1);
    if (data?.[0]) return data[0];
  }
  if (phone.length >= 9) {
    const { data } = await base().ilike("phone", `%${phone.slice(-9)}`).order("created_at", { ascending: true }).limit(1);
    if (data?.[0]) return data[0];
  }
  return null;
}

export interface ResolveInput {
  workspaceId: string;
  /** Contrato a ligar às fichas. Omitido na importação de subscrições novas, em que o contrato ainda não existe. */
  contract?: { id: string; contact_id: string | null; company_id: string | null };
  /** Utilizador a registar como autor quando é preciso criar um contacto novo. */
  createdBy?: string | null;
  customer: { name?: string | null; email?: string | null; phone?: string | null; tax_id?: string | null };
  /**
   * Importação de um subscritor novo: cria a ficha de contacto mesmo que a pessoa já exista como lead
   * (passou a ser cliente) e cria a empresa quando o cliente Stripe tem NIF de pessoa coletiva.
   */
  newSubscriber?: boolean;
}

export async function resolveStripeCustomer(db: any, { workspaceId, contract, customer, createdBy, newSubscriber }: ResolveInput) {
  const email = norm(customer.email);
  const phone = digits(customer.phone);
  let contactId = contract?.contact_id ?? null;
  let companyId = contract?.company_id ?? null;
  let leadId: string | null = null;
  let created = false;
  let companyCreated = false;

  if (!contactId) {
    const c = await findByContact(db, "contacts", workspaceId, email, phone);
    if (c) { contactId = c.id; companyId = companyId || c.company_id || null; }
  }
  if (!companyId && customer.tax_id) {
    const nif = digits(customer.tax_id);
    if (nif.length >= 9) {
      const { data } = await db.from("companies").select("id").eq("workspace_id", workspaceId)
        .ilike("tax_id", `%${nif.slice(-9)}`).is("deleted_at", null).limit(1);
      if (data?.[0]) companyId = data[0].id;
    }
  }
  if (!contactId) {
    const l = await findByContact(db, "leads", workspaceId, email, phone);
    if (l) leadId = l.id;
  }
  // Subscritor novo com NIF de empresa e sem empresa correspondente: cria a ficha da empresa
  const nif = digits(customer.tax_id);
  const isCompanyTaxId = taxIdIsCompany(customer.tax_id);
  if (newSubscriber && !companyId && isCompanyTaxId && customer.name?.trim() && createdBy) {
    const { data } = await db.from("companies").insert({
      workspace_id: workspaceId, created_by: createdBy,
      name: customer.name.trim(), tax_id: nif, email: email || null, phone: customer.phone || null,
      source: "stripe", tags: [STRIPE_TAG],
    }).select("id").maybeSingle();
    if (data) { companyId = data.id; companyCreated = true; }
  }
  // Só cria contacto quando não existe em lado nenhum (nem como lead) e há email.
  // Na importação de um subscritor novo cria-o mesmo que exista como lead, porque passou a ser cliente.
  if (!contactId && (!leadId || newSubscriber) && email && createdBy) {
    const { data } = await db.from("contacts").insert({
      workspace_id: workspaceId, created_by: createdBy,
      name: customer.name?.trim() || email, email, phone: customer.phone || null,
      company_id: companyId, tags: [STRIPE_TAG],
      ...(newSubscriber ? { source: "stripe", ...(nif && !isCompanyTaxId ? { tax_id: nif } : {}) } : {}),
    }).select("id").maybeSingle();
    if (data) { contactId = data.id; created = true; }
  }

  if (contactId && !created) await tag(db, "contacts", contactId);
  if (companyId && !companyCreated) await tag(db, "companies", companyId);
  if (leadId) await tag(db, "leads", leadId);

  if (contract) {
    const patch: { contact_id?: string; company_id?: string } = {};
    if (contactId && contactId !== contract.contact_id) patch.contact_id = contactId;
    if (companyId && companyId !== contract.company_id) patch.company_id = companyId;
    if (Object.keys(patch).length) await db.from("renewal_contracts").update(patch).eq("id", contract.id);
  }

  return { contactId, companyId, leadId, created, companyCreated };
}
