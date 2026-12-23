/**
 * API de conversões da Meta: repete no servidor os eventos de navegação da loja
 * (ver, adicionar ao carrinho, iniciar checkout) com o mesmo event_id do pixel.
 * Só envia com pixel e token da própria loja e com consentimento de marketing.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import {
  buildBrowserEvent,
  loadStoreMetaTarget,
  sendMetaEvent,
} from "../_shared/storeMetaCapi.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

  const parsed = buildBrowserEvent(await req.json().catch(() => null), {
    userAgent: req.headers.get("user-agent"),
    ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null,
  });
  if (!parsed) return json({ error: "invalid event" }, 400);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const target = await loadStoreMetaTarget(supabase, parsed.workspaceId);
  if (!target) return json({ success: true, capi_sent: false });

  const result = await sendMetaEvent(target, parsed.event);
  if (!result.ok)
    console.error("[CAPI] event not accepted", {
      workspaceId: parsed.workspaceId,
      error: result.error,
    });
  return json({ success: true, capi_sent: result.ok });
});
