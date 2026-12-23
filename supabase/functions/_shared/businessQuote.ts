// Página "Para empresas" da loja pública: configuração, validação do pedido
// de orçamento e texto da nota da lead. Testado em src/test/store/businessQuote.test.ts.

export interface BusinessAudience {
  title: string;
  text: string;
}

export interface BusinessPageConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
  audiences: BusinessAudience[];
  reasons: string[];
  steps: string[];
  space_types: string[];
  needs: string[];
  cta_label: string;
  success_message: string;
}

export const DEFAULT_BUSINESS_PAGE: BusinessPageConfig = {
  enabled: false,
  title: "Soluções para empresas",
  subtitle: "Proposta à medida para a sua empresa, com fatura em nome da empresa.",
  audiences: [],
  reasons: [
    "Proposta à medida e fechada, sem comprar a mais nem a menos",
    "Fatura com o NIF da empresa",
    "Apoio em português antes e depois da compra",
  ],
  steps: [
    "Pede orçamento (1 minuto)",
    "Contactamos em 24 horas úteis para perceber o que precisa",
    "Recebe uma proposta fechada, sem surpresas",
    "Encomenda com fatura em nome da empresa",
  ],
  space_types: ["Loja", "Escritório", "Restaurante", "Armazém", "Condomínio", "Outro"],
  needs: [],
  cta_label: "Pedir orçamento gratuito",
  success_message: "Recebemos o seu pedido. Entramos em contacto em 24 horas úteis.",
};

const MAX_ITEMS = 12;

function str(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function strList(value: unknown, maxLen: number): string[] | null {
  if (!Array.isArray(value)) return null;
  return value.map((v) => str(v, maxLen)).filter(Boolean).slice(0, MAX_ITEMS);
}

/** Lê a configuração guardada (jsonb livre) e completa com os valores por omissão. */
export function parseBusinessPage(raw: unknown): BusinessPageConfig {
  const r = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const audiences = Array.isArray(r["audiences"])
    ? (r["audiences"] as unknown[])
        .map((a) => {
          const o = a && typeof a === "object" ? (a as Record<string, unknown>) : {};
          return { title: str(o["title"], 80), text: str(o["text"], 300) };
        })
        .filter((a) => a.title)
        .slice(0, MAX_ITEMS)
    : DEFAULT_BUSINESS_PAGE.audiences;
  return {
    enabled: r["enabled"] === true,
    title: str(r["title"], 140) || DEFAULT_BUSINESS_PAGE.title,
    subtitle: str(r["subtitle"], 400) || DEFAULT_BUSINESS_PAGE.subtitle,
    audiences,
    reasons: strList(r["reasons"], 200) ?? DEFAULT_BUSINESS_PAGE.reasons,
    steps: strList(r["steps"], 200) ?? DEFAULT_BUSINESS_PAGE.steps,
    space_types: strList(r["space_types"], 60) ?? DEFAULT_BUSINESS_PAGE.space_types,
    needs: strList(r["needs"], 60) ?? DEFAULT_BUSINESS_PAGE.needs,
    cta_label: str(r["cta_label"], 60) || DEFAULT_BUSINESS_PAGE.cta_label,
    success_message: str(r["success_message"], 300) || DEFAULT_BUSINESS_PAGE.success_message,
  };
}

export interface BusinessQuoteInput {
  name: string;
  company: string;
  tax_id: string;
  phone: string;
  email: string;
  space_type: string;
  area_m2: number | null;
  needs: string[];
  city: string;
  message: string;
}

export type QuoteValidation =
  | { ok: true; data: BusinessQuoteInput; spam: boolean }
  | { ok: false; errors: Record<string, string> };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Valida o pedido contra a configuração da loja. O campo-isco `website` tem de vir vazio. */
export function validateBusinessQuote(body: unknown, config: BusinessPageConfig): QuoteValidation {
  const b = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const errors: Record<string, string> = {};

  const name = str(b["name"], 120);
  const company = str(b["company"], 160);
  const taxId = str(b["tax_id"], 20).replace(/\s/g, "");
  const phone = str(b["phone"], 30);
  const email = str(b["email"], 160).toLowerCase();
  const spaceType = str(b["space_type"], 60);
  const city = str(b["city"], 120);
  const message = str(b["message"], 2000);
  const areaRaw = b["area_m2"];
  const area = areaRaw === null || areaRaw === undefined || areaRaw === "" ? null : Number(areaRaw);
  const needs = Array.isArray(b["needs"]) ? (b["needs"] as unknown[]).map((n) => str(n, 60)).filter((n) => config.needs.includes(n)) : [];

  if (name.length < 2) errors["name"] = "Indique o seu nome.";
  if (company.length < 2) errors["company"] = "Indique o nome da empresa.";
  if (taxId && !/^[A-Za-z0-9]{5,20}$/.test(taxId)) errors["tax_id"] = "NIF inválido.";
  if (phone.replace(/\D/g, "").length < 9) errors["phone"] = "Indique um telefone válido.";
  if (!EMAIL_RE.test(email)) errors["email"] = "Indique um e-mail válido.";
  if (config.space_types.length && !config.space_types.includes(spaceType)) errors["space_type"] = "Escolha o tipo de espaço.";
  if (area !== null && (!Number.isFinite(area) || area < 0 || area > 1_000_000)) errors["area_m2"] = "Área inválida.";
  if (b["consent"] !== true) errors["consent"] = "É necessário aceitar o tratamento dos dados.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    spam: str(b["website"], 200).length > 0,
    data: { name, company, tax_id: taxId, phone, email, space_type: spaceType, area_m2: area, needs, city, message },
  };
}

/** Texto da nota da lead (o que não tem coluna própria). */
export function buildBusinessQuoteNotes(d: BusinessQuoteInput): string {
  const lines = ["Pedido de orçamento pela página «Para empresas» da loja."];
  if (d.space_type) lines.push(`Tipo de espaço: ${d.space_type}`);
  if (d.area_m2 !== null) lines.push(`Área aproximada: ${d.area_m2} m²`);
  if (d.needs.length) lines.push(`Precisa de: ${d.needs.join(", ")}`);
  if (d.message) lines.push("", `Mensagem: ${d.message}`);
  return lines.join("\n");
}
