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

Em **Meta → Formulários** (`/dashboard/meta/lead-forms`):

- **Ligar com o Facebook**: abre o ecrã de autorização da Meta, o gestor escolhe as Páginas e volta ao CRM.
  O código devolvido é trocado no servidor por um token de longa duração. Com várias Páginas autorizadas,
  o gestor escolhe quais ficam na organização (o token viaja cifrado num bilhete de 10 minutos, nunca em claro).
- **Ligar com token**: alternativa manual, com um token com `leads_retrieval`, `pages_manage_metadata`,
  `pages_show_list` e `pages_read_engagement`.

O servidor subscreve a app aos leads da Página, guarda o token (nunca devolvido) e lista os formulários.

Requisitos na app Meta (Facebook Login for Business):
1. Definições → «Valid OAuth Redirect URIs»: acrescentar `https://fastcrm.metodopare.ai/dashboard/meta/lead-forms`.
2. Configurações → criar uma configuração de token de utilizador com acesso a Páginas e as permissões acima,
   (na app FastCRM: «FastCRM Lead Ads», ID 1562796209240114, já assumido no código). Outra app define o seu ID em `META_LEAD_ADS_LOGIN_CONFIG_ID`.
 Enquanto a app não tiver acesso avançado às
permissões (App Review), só quem tem função na app consegue autorizar.

- **Receber automaticamente os formulários novos**: ligado por omissão; anúncios novos não precisam de configuração.
- **Etiquetas**: por Página e por formulário; somam-se a «Meta Lead Ads».
- **Importar leads anteriores**: traz até 200 leads já existentes de um formulário, sem duplicar.

## Seguimento automático (por Página)

Definido em «Quando chega um lead» (`0161_meta_lead_ads_followup.sql`, na mesma transação da entrada):

- **Tarefa «Responder ao lead»** para o responsável do lead (ou o dono da organização), prioridade alta, prazo de 1 hora por omissão. Uma só tarefa pendente por lead.
- **Já é contacto**: se o email ou os últimos 9 dígitos do telefone coincidirem com um Contacto, o lead recebe a etiqueta «Já é contacto» e uma nota com o nome. O contacto não é alterado.
- **Oportunidade** (desligada por omissão): criada na primeira etapa do funil predefinido, se o lead ainda não tiver nenhuma.

Uma falha no seguimento nunca impede o lead de entrar; fica registada em `meta_leads.error_message`.

## Mensagens do Messenger e do Instagram

Ao ligar uma Página, o servidor pede também a subscrição de mensagens (`messages`, `messaging_postbacks`).
Se a Meta aceitar, `messaging_enabled` fica ativo e guarda-se a conta profissional de Instagram ligada à Página.

- **Receber**: as mensagens chegam pelo mesmo webhook, entram na caixa de entrada pela camada partilhada
  `normalize-message.ts`, com `channel_metadata.source = "meta_page"`. Ecos (o que a Página enviou) são ignorados.
- **Responder**: `meta-messages-send`, a partir da caixa de entrada; a Meta só aceita respostas até 24 horas
  depois da última mensagem da pessoa.
- **Na app Meta**: caso de uso Messenger, permissões `pages_messaging`, `instagram_basic`,
  `instagram_manage_messages` e `business_management` na configuração de login, e o campo `messages` subscrito
  nos webhooks de Página e de Instagram. Com acesso padrão, só chegam mensagens de pessoas com função na app
  ou na Página; para o público em geral é preciso acesso avançado (App Review).

### Anexos

Imagens, áudio, vídeo e ficheiros chegam com endereços da Meta que expiram. A mensagem é guardada logo com
esses endereços e com um texto curto («[Imagem]», «[Áudio]», …); depois da resposta à Meta (`EdgeRuntime.waitUntil`)
`_shared/metaLeadAds/media.ts` descarrega cada ficheiro (só dos CDNs da Meta, até 25 MB) para o bucket privado
`inbox-media` (`<workspace_id>/<canal>/<ano>/<mês>/...`) e atualiza `messages.attachments` com `storage_path`.
A caixa de entrada abre a cópia por endereço assinado (1 h); só membros do workspace a conseguem ler.

### Reconhecer quem escreve

`meta_social_identities` associa cada pessoa (identificador da Meta, por canal) ao lead/contacto do CRM.
`meta_messaging_resolve_identity` devolve a ligação guardada ou, no Instagram, a única ficha com o mesmo nome
de utilizador; sem certeza não liga. Ligar ou criar a ficha na caixa de entrada grava a ligação (trigger em
`conversations`), e a caixa de entrada sugere por nome («Será …?») e permite «Ligar a existente».

## Vigilância e recuperação de leads

No ecrã do Facebook («Editar definições»), as Páginas desmarcadas perdem o acesso da app FastCRM — e com ele
os leads, incluindo a Página ENSI (workspace Pharliss). Para isto não voltar a passar despercebido:

- `meta-leads-reconcile` corre a cada 30 minutos (pg_cron, `x-cron-secret` em `_cron_config`) e a pedido
  («Verificar agora», só gestores e só a sua organização). Para cada Página ligada e para o formulário ENSI:
  confirma o acesso, lê os leads dos últimos 3 dias (7 a pedido) e guarda os que faltam pelo RPC normal
  (`meta_lead_ads_ingest` ou `ensi_ingest_meta_lead`; ambos idempotentes).
- `meta_lead_page_health` guarda o estado. Sem acesso: aviso no sininho da organização (repetido no máximo a cada
  12 h) e alerta no ecrã Meta → Formulários. Acesso reposto e leads recuperados também são avisados.
- Depois de cada «Ligar com o Facebook»/«Ligar com token», `meta-lead-ads-manage` confirma o acesso a todas as Páginas
  das organizações do utilizador (e à ENSI, se for membro da Pharliss) e devolve `accessWarnings`, que o ecrã mostra.
- A Página ENSI nunca é ligada pelo fluxo genérico (fica de fora da lista de Páginas a escolher).

## Configuração do servidor

Usa os segredos da app ENSI por omissão (`ENSI_META_APP_SECRET`, `ENSI_META_VERIFY_TOKEN`).
Para outra app: `META_LEAD_ADS_APP_ID`, `META_LEAD_ADS_APP_SECRET`, `META_LEAD_ADS_VERIFY_TOKEN`.

## Colocar em produção

1. Aplicar `drizzle/migrations/0159_meta_lead_ads_generic.sql`.
2. Publicar as funções `ensi-meta-leads`, `meta-lead-ads-webhook` e `meta-lead-ads-manage`.
