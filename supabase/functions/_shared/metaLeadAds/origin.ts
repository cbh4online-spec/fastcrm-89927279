// Origem do lead Meta (campanha, conjunto, anúncio, formulário, plataforma) e texto do aviso.
// Os nomes vêm num pedido à parte e opcional: se a Graph recusar, o lead já está gravado.

// deno-lint-ignore no-explicit-any
type AdminClient = any;

export type LeadOriginNames = {
  campaignName: string | null;
  adsetName: string | null;
  adName: string | null;
  platform: string | null;
};

export type AppliedOrigin = {
  course: string | null;
  campaign: string | null;
  ad: string | null;
  form: string | null;
  platform: string | null;
};

export const ORIGIN_FIELDS = "campaign_name,adset_name,ad_name,platform";

const text = (value: unknown, max: number): string | null => {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/\u0000/g, "").trim();
  return cleaned ? cleaned.slice(0, max) : null;
};

export function parseOriginNames(value: unknown): LeadOriginNames {
  const record = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return {
    campaignName: text(record.campaign_name, 300),
    adsetName: text(record.adset_name, 300),
    adName: text(record.ad_name, 300),
    platform: text(record.platform, 40),
  };
}

/** Grava a origem na lead e no meta_lead; nunca lança (devolve null em caso de erro). */
export async function applyLeadOrigin(
  admin: AdminClient,
  input: { leadId: string | null; metaLeadId: string | null; names: LeadOriginNames; formName: string | null; markNew: boolean },
): Promise<AppliedOrigin | null> {
  if (!input.leadId && !input.metaLeadId) return null;
  try {
    const { data, error } = await admin.rpc("apply_lead_origin", {
      p_lead_id: input.leadId,
      p_meta_lead_id: input.metaLeadId,
      p_campaign: input.names.campaignName,
      p_adset: input.names.adsetName,
      p_ad: input.names.adName,
      p_form: input.formName,
      p_platform: input.names.platform,
      p_mark_new: input.markNew,
    });
    if (error || !data || typeof data !== "object") return null;
    const row = data as Record<string, unknown>;
    return {
      course: text(row.course, 120),
      campaign: text(row.campaign, 300),
      ad: text(row.ad, 300),
      form: text(row.form, 300),
      platform: text(row.platform, 40),
    };
  } catch {
    return null;
  }
}

/** Título e mensagem do aviso de lead nova, com a formação e o anúncio quando se sabem. */
export function arrivalNotification(fullName: string | null, origin: AppliedOrigin | null, fallbackForm: string | null) {
  const who = fullName?.trim() || "Um novo contacto";
  const course = origin?.course ?? null;
  const title = course ? `Nova lead · ${course}` : "Nova lead dos anúncios Meta";
  const parts: string[] = [];
  if (origin?.ad) parts.push(`anúncio «${origin.ad}»`);
  if (origin?.platform) parts.push(origin.platform);
  const form = origin?.form ?? fallbackForm;
  const where = parts.length ? ` (${parts.join(", ")})` : "";
  const message = `${who} pediu informações${form ? ` no formulário «${form}»` : ""}${where}.`;
  return { title: title.slice(0, 200), message: message.slice(0, 600) };
}
