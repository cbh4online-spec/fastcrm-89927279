// DESATIVADA (App Review Meta, dez. 2026): o antigo login Meta pedia permissões que o FastCRM não usa
// (pages_manage_posts, pages_read_user_content, ...). Páginas, leads e mensagens (Facebook e Instagram)
// ligam-se agora só por «Ligar com o Facebook» em Meta → Formulários (`meta-lead-ads-manage`).
// O ficheiro mantém-se para que o URL já publicado responda de forma clara (410 Gone).
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const MESSAGE = "Esta forma de ligar a Meta foi descontinuada. Ligue as suas Páginas e o Instagram em Meta → Formulários (/dashboard/meta/lead-forms), com «Ligar com o Facebook».";

Deno.serve((req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  return new Response(JSON.stringify({ error: "gone", message: MESSAGE, redirect: "/dashboard/meta/lead-forms" }), {
    status: 410,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
});
