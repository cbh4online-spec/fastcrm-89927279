/**
 * Informação legal e condições de UMA loja (store_settings.store_policies, migração 0252).
 *
 * Regras:
 *  - Só texto escrito pela loja: nada é gerado nem pré-preenchido (nem para a Móveis Baratos).
 *  - Campo vazio = «por indicar»: a loja pública diz claramente o que falta em vez de inventar.
 *  - A leitura pública é feita por get_public_store_policies(workspace) — só da loja pedida.
 */

export const MAX_POLICY_TEXT = 4000;
export const MAX_POLICY_SHORT = 300;
/** Páginas de privacidade e de cookies: textos mais longos do que as condições de venda. */
export const MAX_LEGAL_PAGE_TEXT = 20000;

/** Texto de uma página legal da loja; `updated_at` (AAAA-MM-DD) é a data da última alteração. */
export interface StoreLegalPage {
  text: string | null;
  updated_at: string | null;
}

export interface StorePolicies {
  contact: { email: string | null; phone: string | null };
  returns: { text: string | null; address: string | null; costs: string | null };
  warranty: { text: string | null };
  delivery_terms: { text: string | null };
  assembly_terms: { text: string | null };
  ral: { name: string | null; website: string | null };
  privacy: StoreLegalPage;
  cookies: StoreLegalPage;
}

export const EMPTY_STORE_POLICIES: StorePolicies = {
  contact: { email: null, phone: null },
  returns: { text: null, address: null, costs: null },
  warranty: { text: null },
  delivery_terms: { text: null },
  assembly_terms: { text: null },
  ral: { name: null, website: null },
  privacy: { text: null, updated_at: null },
  cookies: { text: null, updated_at: null },
};

function text(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/\r\n/g, "\n").trim();
  return t ? t.slice(0, max) : null;
}

function obj(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

/** Email simples (sem validação de domínio). */
export function isPlausibleEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

/** Só http(s); devolve null para outros esquemas (evita javascript: na página pública). */
export function safeHttpUrl(v: string | null | undefined): string | null {
  if (!v) return null;
  const t = v.trim();
  const withScheme = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function legalPage(v: unknown): StoreLegalPage {
  const o = obj(v);
  const body = text(o["text"], MAX_LEGAL_PAGE_TEXT);
  const date = text(o["updated_at"], 10);
  return {
    text: body,
    updated_at: body && date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
  };
}

/** Atualiza a data só das páginas legais cujo texto mudou. */
export function stampLegalPages(
  previous: StorePolicies,
  next: StorePolicies,
  today: string,
): StorePolicies {
  const stamp = (
    before: StoreLegalPage,
    after: StoreLegalPage,
  ): StoreLegalPage => {
    const body = text(after.text, MAX_LEGAL_PAGE_TEXT);
    if (!body) return { text: null, updated_at: null };
    return {
      text: body,
      updated_at:
        body === before.text && before.updated_at ? before.updated_at : today,
    };
  };
  return {
    ...next,
    privacy: stamp(previous.privacy, next.privacy),
    cookies: stamp(previous.cookies, next.cookies),
  };
}

/**
 * Páginas legais para onde a loja aponta: as da própria loja quando têm texto; sem texto,
 * as da plataforma (como antes). A página RGPD só existe na plataforma: a política da loja já inclui os direitos.
 */
export function storeLegalLinks(
  storeSlug: string | null | undefined,
  policies: StorePolicies,
) {
  const base = storeSlug ? `/store/${encodeURIComponent(storeSlug)}` : null;
  const ownPrivacy = !!(base && policies.privacy.text);
  return {
    privacy: ownPrivacy ? `${base}/privacy` : "/privacy",
    cookies: base && policies.cookies.text ? `${base}/cookies` : "/cookies",
    gdpr: ownPrivacy ? null : "/gdpr",
  };
}

export function parseStorePolicies(raw: unknown): StorePolicies {
  const o = obj(raw);
  const contact = obj(o["contact"]);
  const returns = obj(o["returns"]);
  const ral = obj(o["ral"]);
  const email = text(contact["email"], MAX_POLICY_SHORT);
  return {
    contact: { email: email && isPlausibleEmail(email) ? email : null, phone: text(contact["phone"], 40) },
    returns: {
      text: text(returns["text"], MAX_POLICY_TEXT),
      address: text(returns["address"], MAX_POLICY_SHORT),
      costs: text(returns["costs"], MAX_POLICY_SHORT),
    },
    warranty: { text: text(obj(o["warranty"])["text"], MAX_POLICY_TEXT) },
    delivery_terms: { text: text(obj(o["delivery_terms"])["text"], MAX_POLICY_TEXT) },
    assembly_terms: { text: text(obj(o["assembly_terms"])["text"], MAX_POLICY_TEXT) },
    ral: { name: text(ral["name"], MAX_POLICY_SHORT), website: safeHttpUrl(text(ral["website"], MAX_POLICY_SHORT)) },
    privacy: legalPage(o["privacy"]),
    cookies: legalPage(o["cookies"]),
  };
}

/** Formato guardado (só chaves com valor). */
export function storePoliciesPayload(p: StorePolicies): Record<string, unknown> {
  const clean = parseStorePolicies(p);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(clean)) {
    const entries = Object.entries(v as Record<string, string | null>).filter(([, x]) => x !== null);
    if (entries.length > 0) out[k] = Object.fromEntries(entries);
  }
  return out;
}

export interface SellerFacts {
  seller_legal_name?: string | null | undefined;
  seller_tax_id?: string | null | undefined;
  seller_address?: string | null | undefined;
}

export interface LegalChecklistItem {
  key:
    | "seller_legal_name"
    | "seller_tax_id"
    | "seller_address"
    | "contact"
    | "returns"
    | "ral"
    | "delivery_terms"
    | "assembly_terms"
    | "privacy"
    | "cookies";
  label: string;
  done: boolean;
  /** Obrigatório para uma loja de venda à distância (o resto é recomendado). */
  required: boolean;
}

/**
 * O que a loja ainda não indicou. Não é aconselhamento jurídico: só confirma se o campo existe.
 * @param opts.hasAssembly a loja tem um serviço de montagem configurado.
 */
export function storeLegalChecklist(seller: SellerFacts, policies: StorePolicies, opts: { hasAssembly?: boolean | undefined } = {}): LegalChecklistItem[] {
  const has = (v: string | null | undefined) => !!(v && v.trim());
  const items: LegalChecklistItem[] = [
    { key: "seller_legal_name", label: "Nome legal do vendedor", done: has(seller.seller_legal_name), required: true },
    { key: "seller_tax_id", label: "NIF do vendedor", done: has(seller.seller_tax_id), required: true },
    { key: "seller_address", label: "Morada do vendedor", done: has(seller.seller_address), required: true },
    { key: "contact", label: "Email ou telefone de contacto", done: has(policies.contact.email) || has(policies.contact.phone), required: true },
    { key: "returns", label: "Condições e morada de devolução", done: has(policies.returns.text) && has(policies.returns.address), required: true },
    { key: "ral", label: "Entidade RAL (nome e site)", done: has(policies.ral.name) && has(policies.ral.website), required: true },
    {
      key: "privacy",
      label: "Política de privacidade da loja",
      done: has(policies.privacy.text),
      required: true,
    },
    {
      key: "cookies",
      label: "Política de cookies da loja",
      done: has(policies.cookies.text),
      required: true,
    },
    { key: "delivery_terms", label: "Condições de entrega", done: has(policies.delivery_terms.text), required: false },
  ];
  if (opts.hasAssembly) {
    items.push({ key: "assembly_terms", label: "Condições de montagem", done: has(policies.assembly_terms.text), required: true });
  }
  return items;
}
