import { supabase } from "@/integrations/supabase/client";
import { phoneOptOutVariants } from "@/lib/whatsapp/phoneVariants";

/**
 * Oposição ou consentimento retirado para este número. Usado pelos envios que saem sozinhos na
 * sessão do utilizador (agendados e sequências). Em caso de erro, lança: quem chama não envia.
 */
export async function isWhatsAppStopped(workspaceId: string, phone: string): Promise<boolean> {
  const variants = phoneOptOutVariants(phone);
  if (variants.length === 0) return true;
  const [opt, cons] = await Promise.all([
    supabase.from("whatsapp_optouts").select("id").eq("workspace_id", workspaceId).in("phone", variants).limit(1),
    supabase.from("whatsapp_consents").select("status,updated_at").eq("workspace_id", workspaceId).in("phone", variants)
      .order("updated_at", { ascending: false }).limit(1),
  ]);
  if (opt.error || cons.error) throw new Error("Não foi possível confirmar a oposição do contacto.");
  const last = (cons.data ?? [])[0] as { status?: string | undefined } | undefined;
  return (opt.data ?? []).length > 0 || last?.status === "revoked";
}
