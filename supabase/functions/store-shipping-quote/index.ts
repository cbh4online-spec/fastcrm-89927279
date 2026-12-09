// Opções de portes para o checkout da loja online.
// Usa o peso da ficha de cada produto (bruto c/ embalagem, senão o peso do
// produto) × quantidade e as regras de envio configuradas no workspace.
// Nunca inventa um valor: quando falta um dado devolve `issues` a dizer o quê.
// É só uma cotação: a create-store-checkout recalcula tudo no servidor.
import { createClient } from "@supabase/supabase-js";
import { describeShippingIssue, quoteStoreShipping } from "../_shared/storeShipping.ts";
import { loadShippingMethods, toShippingLines } from "../_shared/storeShippingData.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const { workspaceId, items, country, subtotalAfterDiscount } = await req.json();
    if (!workspaceId || typeof workspaceId !== "string") return json({ success: false, error: "workspaceId em falta" }, 400);
    if (!Array.isArray(items) || items.length === 0 || items.length > 200) {
      return json({ success: false, error: "Carrinho inválido" }, 400);
    }
    const cart = items.map((i: any) => ({ productId: String(i?.productId || ""), quantity: Number(i?.quantity) }));
    if (cart.some((i) => !i.productId || !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 999)) {
      return json({ success: false, error: "Quantidade inválida no carrinho" }, 400);
    }

    const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
    const { data: products, error } = await supabase
      .from("products")
      .select("id, name, weight, weight_gross, billing_type")
      .eq("workspace_id", workspaceId)
      .eq("store_published", true)
      .eq("status", "active")
      .in("id", [...new Set(cart.map((i) => i.productId))]);
    if (error) throw new Error(error.message);

    const methods = await loadShippingMethods(supabase, workspaceId);
    const subtotal = Number(subtotalAfterDiscount);
    const quote = quoteStoreShipping({
      methods,
      lines: toShippingLines(cart, (products || []) as any[]),
      country: typeof country === "string" ? country : null,
      subtotalForFreeShipping: Number.isFinite(subtotal) && subtotal > 0 ? subtotal : 0,
    });

    return json({ success: true, ...quote, messages: quote.issues.map(describeShippingIssue) });
  } catch (err) {
    console.error("[STORE-SHIPPING-QUOTE]", err instanceof Error ? err.message : String(err));
    return json({ success: false, error: "Não foi possível calcular os portes" }, 500);
  }
});
