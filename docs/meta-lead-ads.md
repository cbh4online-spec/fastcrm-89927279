# Meta Lead Ads → leads no CRM (qualquer workspace)

Quem preenche um formulário de um anúncio de leads (Facebook/Instagram) entra como lead
no workspace que ligou a Página, com as respostas nas notas e as etiquetas escolhidas.

## Como funciona

1. A app Meta envia cada evento `leadgen` para `ensi-meta-leads` (o único endereço de webhook da app).
2. O fluxo ENSI trata o seu formulário. O mesmo corpo assinado passa depois por
   `_shared/metaLeadAds`, que trata as Páginas ligadas em `meta_lead_pages` e ignora o formulário ENSI.
3. O lead é lido na Graph API com o token da Página e gravado por `meta_lead_ads_ingest`
   (idempotente por ID do lead; reutiliza o lead com o mesmo email ou telefone).

`meta-lead-ads-webhook` é o mesmo fluxo num endereço próprio, para uma futura app Meta separada.

## Ligar uma Página (gestores)

Em **Meta → Formulários** (`/dashboard/meta/lead-forms`): «Ligar Página», colar um token com
`leads_retrieval`, `pages_manage_metadata`, `pages_show_list` e `pages_read_engagement`.
O servidor subscreve a app aos leads da Página, guarda o token (nunca devolvido) e lista os formulários.

- **Receber automaticamente os formulários novos**: ligado por omissão; anúncios novos não precisam de configuração.
- **Etiquetas**: por Página e por formulário; somam-se a «Meta Lead Ads».
- **Importar leads anteriores**: traz até 200 leads já existentes de um formulário, sem duplicar.

## Configuração do servidor

Usa os segredos da app ENSI por omissão (`ENSI_META_APP_SECRET`, `ENSI_META_VERIFY_TOKEN`).
Para outra app: `META_LEAD_ADS_APP_ID`, `META_LEAD_ADS_APP_SECRET`, `META_LEAD_ADS_VERIFY_TOKEN`.

## Colocar em produção

1. Aplicar `drizzle/migrations/0159_meta_lead_ads_generic.sql`.
2. Publicar as funções `ensi-meta-leads`, `meta-lead-ads-webhook` e `meta-lead-ads-manage`.
