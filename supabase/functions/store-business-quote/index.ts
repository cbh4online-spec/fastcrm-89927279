// Página "Para empresas" da loja pública.
//   { action: "config", store }  → configuração pública da página (só se ativa)
//   { action: "submit", store, ...campos } → cria uma lead no workspace da loja
// Pública (sem login): valida tudo no servidor, tem campo-isco e limite por IP.
import { corsHeaders } from "../_shared/cors.ts";
import { createClient } from "@supabase/supabase-js";
import { getClientIP, isRateLimitedDistributed } from "../_shared/security.ts";
import { buildBusinessQuoteNotes, parseBusinessPage, validateBusinessQuote } from "../_shared/businessQuote.ts";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  try {
    const body = await req.json().catch(() => ({}));
    const store = typeof body?.store === "string" ? body.store.trim().toLowerCase().slice(0, 100) : "";
    if (!store) return json({ error: "store is required" }, 400);

    // Loja: id do workspace (URL sem slug próprio), slug da loja ou slug do workspace,
    // como em useResolveStoreWorkspace.
    let settings: { workspace_id: string; store_name: string | null; business_page: unknown } | null = null;
    if (UUID_REGEX.test(store)) {
      const { data } = await supabase
        .from("store_settings")
        .select("workspace_id, store_name, business_page")
        .eq("workspace_id", store)
        .maybeSingle();
      settings = data;
    }
    if (!settings) {
      const { data } = await supabase
        .from("store_settings")
        .select("workspace_id, store_name, business_page")
        .eq("store_slug", store)
        .maybeSingle();
      settings = data;
    }
    if (!settings) {
      const { data: ws } = await supabase.from("workspaces").select("id").eq("slug", store).maybeSingle();
      if (ws?.id) {
        const { data } = await supabase
          .from("store_settings")
          .select("workspace_id, store_name, business_page")
          .eq("workspace_id", ws.id)
          .maybeSingle();
        settings = data;
      }
    }

    const config = parseBusinessPage(settings?.business_page);
    if (!settings || !config.enabled) {
      return body?.action === "config" ? json({ enabled: false }) : json({ error: "Página não disponível" }, 404);
    }

    if (body?.action === "config") {
      return json({ enabled: true, store_name: settings.store_name, page: config });
    }

    if (body?.action !== "submit") return json({ error: "Unknown action" }, 400);

    const ip = getClientIP(req);
    if (await isRateLimitedDistributed(`store-business-quote:${ip}`, 5, 10 * 60_000)) {
      return json({ error: "Demasiados pedidos. Tente de novo dentro de alguns minutos." }, 429);
    }

    const result = validateBusinessQuote(body, config);
    if (!result.ok) return json({ error: "Dados inválidos", fields: result.errors }, 400);
    // Campo-isco preenchido: responde como sucesso e não grava nada.
    if (result.spam) return json({ success: true });

    const d = result.data;
    const { data: owner } = await supabase
      .from("workspace_members")
      .select("user_id")
      .eq("workspace_id", settings.workspace_id)
      .eq("role", "owner")
      .limit(1)
      .maybeSingle();

    const { error } = await supabase
      .from("leads")
      .insert({
        workspace_id: settings.workspace_id,
        name: d.name,
        company_name: d.company,
        tax_id: d.tax_id || null,
        phone: d.phone,
        email: d.email,
        city: d.city || null,
        source: "pagina_empresas",
        tags: ["empresas", "loja_online"],
        notes: buildBusinessQuoteNotes(d),
        is_final_consumer: false,
        status: "new",
        created_by: owner?.user_id ?? null,
      });

    if (error) {
      console.error("[store-business-quote] lead insert failed", error.message);
      return json({ error: "Não foi possível enviar o pedido. Tente de novo." }, 500);
    }

    return json({ success: true });
  } catch (err) {
    console.error("[store-business-quote] fatal", err);
    return json({ error: "Erro inesperado" }, 500);
  }
});
