// DESATIVADA (App Review Meta, dez. 2026): retorno do antigo login Meta, que pedia permissões não usadas.
// Já não troca códigos nem guarda tokens. Páginas, leads e mensagens (Facebook e Instagram) ligam-se só
// por «Ligar com o Facebook» em Meta → Formulários (`meta-lead-ads-manage`).
// O ficheiro mantém-se para que o URL já publicado responda de forma clara (410 Gone).
const APP_URL = "https://fastcrm.metodopare.ai";
const TARGET = `${APP_URL}/dashboard/meta/lead-forms`;

const HTML = `<!doctype html>
<html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ligação Meta descontinuada — FastCRM</title></head>
<body style="font-family: system-ui, sans-serif; max-width: 36rem; margin: 3rem auto; padding: 0 1rem; line-height: 1.5">
<h1 style="font-size: 1.25rem">Esta forma de ligar a Meta foi descontinuada</h1>
<p>Ligue as suas Páginas do Facebook e o Instagram em <strong>Meta → Formulários</strong>, com «Ligar com o Facebook».</p>
<p><a href="${TARGET}">Abrir Meta → Formulários</a></p>
</body></html>`;

Deno.serve(() =>
  new Response(HTML, {
    status: 410,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  })
);
