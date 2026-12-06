# Meta → Publicações (Facebook e Instagram)

Publicar e agendar publicações na Página do Facebook e na conta profissional de Instagram, a partir de
`/dashboard/meta/publicacoes`. Este documento é o contrato entre base de dados, servidor e interface.

## Decisões

1. **Login separado.** Publicar exige `pages_manage_posts` e `instagram_content_publish`, que não estão no
   login das Páginas («FastCRM Lead Ads»). Tal como nos anúncios, há um login próprio («FastCRM Publicações»),
   para uma permissão por aprovar nunca bloquear leads e mensagens. O `config_id` vem só do segredo
   `META_PUBLISH_LOGIN_CONFIG_ID`; sem ele, o estado devolve `oauth: null` e a interface explica que a
   ligação ainda não está disponível. Nunca acrescentar estas permissões ao login das Páginas.
2. **Tokens só no servidor.** O token da Página para publicar fica em `meta_publishing_pages`, sem
   permissões para o browser. `meta-data-deletion` também o apaga.
3. **Agendador próprio para as duas redes.** O Instagram não agenda pela API e o agendamento nativo do
   Facebook exige 10 minutos de antecedência e não deixa editar à vontade. Por isso a publicação agendada
   fica em `social_posts` e é publicada pela função, chamada pelo pg_cron de minuto a minuto.
4. **Escritas só pela função.** O browser lê `social_posts` por RLS (membros) e escreve apenas através da
   função `meta-social-publish` (gestores), que valida tudo.
5. **Media em bucket privado.** `social-posts`, caminho `workspaceId/userId/<uuid>.<ext>`. Na hora de
   publicar, a função cria um link assinado de 1 hora para a Meta ir buscar o ficheiro.

## Base de dados

### `meta_publishing_pages` (sem acesso do browser)
| coluna | tipo | nota |
|---|---|---|
| page_id | text PK | Página do Facebook |
| workspace_id | uuid not null | uma Página publica por uma só organização |
| page_name | text | |
| page_access_token | text | só servidor; null quando desligada |
| ig_user_id | text | conta profissional de Instagram ligada à Página (pode ser null) |
| ig_username | text | |
| authorized_by_fb_user_id | text | para o pedido de eliminação de dados |
| is_active | boolean default true | |
| last_error | text | mensagem em português para o utilizador |
| created_by | uuid | |
| created_at, updated_at | timestamptz | |

RLS ativa, sem políticas, `REVOKE ALL` de `anon`/`authenticated`.

### `social_posts`
| coluna | tipo | nota |
|---|---|---|
| id | uuid PK | |
| workspace_id | uuid not null | |
| page_id | text not null | referência lógica a `meta_publishing_pages.page_id` |
| targets | text[] not null | subconjunto não vazio de `{facebook,instagram}` |
| caption | text not null default '' | máx. 2200 caracteres |
| link_url | text | só Facebook, só sem media |
| media | jsonb not null default '[]' | lista de `{ "path": text, "type": "image"\|"video", "mime": text }`, máx. 10 |
| status | text not null | `draft`, `scheduled`, `publishing`, `published`, `partial`, `failed`, `cancelled` |
| scheduled_at | timestamptz | obrigatório quando `scheduled` |
| published_at | timestamptz | |
| fb_status | text | `pending`, `published`, `failed`, ou null se o Facebook não é destino |
| fb_post_id | text | |
| fb_attempt_at | timestamptz | marcado antes de publicar no Facebook e limpo ao gravar o resultado; se a função cair a meio, a publicação não é repetida às cegas |
| fb_error | text | mensagem em português |
| ig_status | text | igual ao `fb_status` |
| ig_container_id | text | contentor criado e ainda não publicado (vídeo em processamento) |
| ig_media_id | text | |
| ig_permalink | text | |
| ig_error | text | |
| attempts | int not null default 0 | |
| locked_at | timestamptz | reserva do agendador |
| created_by | uuid | |
| created_at, updated_at | timestamptz | |

RLS: `SELECT` para membros com o padrão das tabelas quentes
(`workspace_id IN (SELECT get_user_workspace_ids()) OR (SELECT is_super_admin(auth.uid()))`).
Sem políticas de escrita. Índices: `(workspace_id, status, scheduled_at)` e parcial
`(scheduled_at) WHERE status = 'scheduled'`.

### RPC `social_posts_claim_due(p_limit int)` (só `service_role`)
Reserva de forma atómica (`FOR UPDATE SKIP LOCKED`) as publicações a tratar e devolve as linhas:
- `status = 'scheduled'` e `scheduled_at <= now()`;
- ou `status = 'publishing'` com `locked_at` há mais de 5 minutos (recuperação, e vídeos de Instagram
  ainda em processamento).
Marca `status = 'publishing'`, `locked_at = now()`, `attempts = attempts + 1`.

### Armazenamento
Bucket privado `social-posts` (limite 100 MB, mimes: image/jpeg, image/png, video/mp4, video/quicktime).
Políticas em `storage.objects`: membros da organização do primeiro segmento do caminho podem ler e inserir;
apagar só o próprio autor (segundo segmento) ou gestores.

### Agendamento
`pg_cron` `meta-social-publish-minute` (`* * * * *`) chama por `net.http_post` a função com
`{"action":"run"}` e o cabeçalho `x-cron-secret`, lido de `_cron_config` (`key = 'meta_social_publish_cron_secret'`),
seguindo o mesmo padrão de `meta-ads-sync` (`meta_ads_sync_cron_secret`).

## Função `meta-social-publish` (`verify_jwt = false`, autenticação no código)

Sempre `POST` com JSON `{ action, workspaceId, ... }`. Erros: `{ error, message }` com `message` em
português para mostrar ao utilizador. Membros podem `status`; o resto exige gestor
(`can_manage_workspace`) ou super-administrador.

| action | entrada | resposta |
|---|---|---|
| `status` | — | `{ manager, oauth: { appId, configId, graphVersion } \| null, pages: [{ page_id, page_name, ig_user_id, ig_username, last_error, created_at }] }` |
| `oauth` | `code`, `redirectUri` (https, caminho `/dashboard/meta/publicacoes`, sem query) | `{ ticket }` |
| `list_pages` | `ticket` | `{ pages: [{ id, name, igUsername, linkedHere, linkedElsewhere }] }` |
| `connect_pages` | `ticket`, `pageIds[]` | `{ ok, results: [{ id, name, ok, message? }] }` |
| `disconnect` | `pageId` | `{ ok }` (apaga o token) |
| `save` | `post: { id?, pageId, targets, caption, linkUrl?, media[], mode: "draft"\|"schedule"\|"now", scheduledAt? }` | `{ post }` (linha de `social_posts`); com `now` publica de imediato e devolve o resultado |
| `cancel` | `postId` | `{ ok }` (só `draft`/`scheduled`/`failed`) |
| `retry` | `postId` | `{ post }` (só `failed`/`partial`; repete apenas a rede que falhou) |
| `delete` | `postId` | `{ ok }` (só `draft`/`cancelled`/`failed`; apaga também os ficheiros) |
| `run` | só agendador (`x-cron-secret` ou segredo da plataforma) | `{ ok, processed, failed }` |

### Regras de validação (no servidor, espelhadas em `src/lib/social/postRules.ts`)
- Pelo menos um destino; Instagram só se a Página tiver `ig_user_id`.
- Instagram exige pelo menos uma imagem ou um vídeo; imagens têm de ser JPEG.
- Legenda até 2200 caracteres; até 30 hashtags quando o Instagram é destino.
- Media: até 10 ficheiros; não misturar imagens e vídeo no Facebook; um só vídeo por publicação.
- `linkUrl` só com Facebook e sem media.
- `scheduledAt` no futuro (mínimo 2 minutos) e no máximo a 75 dias.
- Todos os caminhos de media começam por `workspaceId/`.

### Publicar (Graph v26.0, sempre por `graphRequest` com `appsecret_proof`)
- **Facebook, texto ou link:** `POST /{page}/feed` (`message`, `link`).
- **Facebook, uma imagem:** `POST /{page}/photos` (`url`, `caption`).
- **Facebook, várias imagens:** cada uma `POST /{page}/photos` com `published=false`, depois
  `POST /{page}/feed` com `attached_media`.
- **Facebook, vídeo:** `POST /{page}/videos` (`file_url`, `description`).
- **Instagram, imagem:** `POST /{ig}/media` (`image_url`, `caption`) e `POST /{ig}/media_publish` (`creation_id`).
- **Instagram, vídeo:** contentor `media_type=REELS` (`video_url`, `caption`); ler
  `GET /{container}?fields=status_code` até `FINISHED` (até ~40 s na mesma chamada); se continuar
  `IN_PROGRESS`, guardar `ig_container_id`, deixar a publicação em `publishing` e o agendador retoma.
- **Instagram, carrossel (2 a 10):** contentores filhos com `is_carousel_item=true`, contentor
  `media_type=CAROUSEL` com `children`, depois `media_publish`.
- Antes de publicar no Instagram, ler `GET /{ig}/content_publishing_limit` e recusar com mensagem clara se
  o limite diário estiver esgotado.
- Estado final: `published` (todas as redes), `partial` (uma falhou), `failed` (todas falharam). Uma rede já
  publicada nunca é repetida (`fb_status`/`ig_status` decidem).
- Erros permanentes (token recusado, permissão em falta) gravam `last_error` na Página e a mensagem
  «Volte a ligar a Página em Meta → Publicações». Erros temporários deixam a publicação voltar a
  `scheduled` até 3 tentativas; depois `failed`.
- Nunca registar tokens, legendas ou links assinados nos logs.

## Interface

- Novo separador «Publicações» em `MetaModuleLayout` e rota `/dashboard/meta/publicacoes`.
- Cartão de ligação (login próprio, escolha das Páginas, desligar), no padrão de `MetaAdAccountsCard`.
- Lista por estado («Agendadas», «Publicadas», «Rascunhos», «Com erro») e vista de calendário mensal.
- Compositor: Página, destinos, legenda com contador, media (carregar/remover/ordenar), link,
  pré-visualização, e três ações: «Guardar rascunho», «Agendar» (data e hora de Lisboa) e «Publicar agora».
- Datas sempre em Europe/Lisbon. Toda a ação invalida `["social-posts", workspaceId]`.

## Revisão da app na Meta

`pages_manage_posts` e `instagram_content_publish` precisam de acesso avançado para clientes sem função na
app. Até lá, a funcionalidade funciona para quem tem função na app (administradores, programadores e
utilizadores de teste). É uma submissão própria, separada da que está em curso.
