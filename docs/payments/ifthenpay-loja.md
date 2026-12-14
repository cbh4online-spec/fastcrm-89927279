# Ifthenpay na loja online — segurança das credenciais e plano do pagamento

Base analisada: `main` em `ca1e3b5` (PR 100–102 integrados), 13 dez 2026.

## Parte 1 — Credenciais só no servidor (PR 103, integrado e aplicado a 13 dez 2026)

### O que estava mal (confirmado no código)

| Problema | Evidência |
|---|---|
| Chaves Ifthenpay (`mb_key`, `mbway_key`, `cc_key`, `payshop_key`, `pix_key`, `anti_phishing_key`) chegavam ao browser de owners/admins | `useIfthenpaySettings` fazia `select("*")` em `ifthenpay_settings`; `IfthenpaySettingsPage` tinha botão «Mostrar chaves» |
| Chave secreta Stripe (`sk_…`) e segredos de webhook (`whsec_…`) chegavam ao browser | `useWorkspaceStripeConfig` fazia `select("*")` em `workspace_stripe_config`. As colunas `*_encrypted` **não estão cifradas**: o browser grava o valor tal como foi escrito (`saveConfig`) e as edge functions usam-no diretamente (`create-store-checkout`, `store-webhook`) |
| A chave anti-phishing era gerada no browser | `rotateKey` usava `crypto.getRandomValues` e gravava com `update` |
| A chave anti-phishing ficava gravada no histórico de callbacks e na metadata do pagamento | `ifthenpay-callback` gravava todos os parâmetros do URL (`?key=…`) em `ifthenpay_callback_logs.query_params` e `ifthenpay_payments.metadata`; o separador «Histórico» lê esses registos |

A hipótese do relatório sobre a Stripe confirma-se no código. Não verifiquei a base de produção (diverge das migrações em alguns pontos); a consulta só de leitura abaixo confirma o estado real.

### O que muda

- **Migração `0251_payment_secrets_server_only.sql`** (idempotente):
  - privilégios por coluna: `anon`/`authenticated` deixam de poder ler as colunas secretas das duas tabelas; as restantes colunas (lidas da própria base, para incluir colunas que só existam em produção) continuam legíveis com as mesmas políticas RLS;
  - os segredos continuam a poder ser **escritos** pelo admin (só escrita), exceto a `anti_phishing_key`;
  - `payment_credentials_status(workspace)` → `{configured, hint}` por segredo, com `hint` = últimos 4 caracteres (nada para valores com menos de 12). Só owner/admin do workspace ou super admin;
  - `ifthenpay_rotate_anti_phishing_key(workspace)` gera a chave no servidor e devolve-a uma única vez;
  - remove a entrada `key` dos registos de callback e da metadata já gravados (o resto fica igual).
- **Ecrãs**: Ifthenpay e Stripe mostram «Configurada (••••1234)» / «Não configurada»; campos de chave vazios mantêm a chave atual, «Remover» é explícito. A chave anti-phishing só aparece logo depois de «Gerar nova chave».
- **Callback**: deixa de gravar a chave; comparação em tempo constante extraída para `_shared/ifthenpayCallback.ts`.

### Depois de aplicar

1. Aplicar a 0251 no editor SQL do Lovable Cloud.
2. Publicar o frontend (os ecrãs antigos fazem `select("*")` e passam a dar erro de permissão até à publicação).
3. Implantar `ifthenpay-callback`.
4. Se a chave anti-phishing atual não estiver guardada em lado nenhum fora do FastCRM, gerar uma nova e colá-la no backoffice Ifthenpay.

Fora deste PR (mesmo padrão, assinalado): `useWorkspaceVideoConfig` lê `zoom_client_secret_encrypted` e `google_client_secret_encrypted` no browser.

### Verificação só de leitura (produção)

```sql
-- Quem pode ler as colunas secretas? Esperado depois da 0251: nenhuma linha para anon/authenticated.
SELECT table_name, column_name, grantee, privilege_type
FROM information_schema.column_privileges
WHERE table_schema = 'public'
  AND table_name IN ('ifthenpay_settings','workspace_stripe_config')
  AND column_name IN ('mb_key','mbway_key','cc_key','payshop_key','pix_key','anti_phishing_key',
                      'stripe_secret_key_encrypted','stripe_webhook_secret_encrypted','store_webhook_secret_encrypted')
  AND grantee IN ('anon','authenticated') AND privilege_type = 'SELECT';

-- Registos que ainda guardam a chave (esperado: 0 e 0).
SELECT (SELECT count(*) FROM public.ifthenpay_callback_logs WHERE query_params ? 'key') AS logs,
       (SELECT count(*) FROM public.ifthenpay_payments WHERE metadata ? 'key') AS payments;
```

## Parte 2 — Pagamento Ifthenpay na loja (PR seguinte)

### Fluxo
1. **Definições da loja → Pagamentos**: MB WAY e Multibanco têm «Processado por» Stripe ou Ifthenpay.
   A Ifthenpay só pode ser escolhida quando a conta está ativa, o método está ligado e a chave existe
   (estado lido pela RPC `payment_credentials_status`, nunca a chave). Grava-se `{ enabled, provider: "ifthenpay" }`;
   com Stripe continua a gravar-se o booleano antigo. As regras de leitura estão em
   `supabase/functions/_shared/storeIfthenpay.ts` e são as mesmas no browser (`src/lib/store/storePaymentMethods.ts`)
   e no servidor.
2. **Checkout** (`create-store-checkout`): o fornecedor vem de `store_settings.payment_methods` (o browser só envia o método).
   O valor é o `total_payable` recalculado no servidor (preço da ficha + opções, portes, cupão). A encomenda fica
   `awaiting_payment` com `payment_provider = 'ifthenpay'` e um `payment_status_token` aleatório. Gift cards e subscrições
   são recusados com a Ifthenpay. Se a Ifthenpay falhar, a encomenda passa a `failed` e o cliente vê uma mensagem genérica.
3. **Página do pagamento**: Multibanco mostra entidade, referência, valor e validade; MB WAY pede para aprovar na app.
   A página pergunta o estado a `store-ifthenpay-status` (id da encomenda + token; nada mais é devolvido).
4. **Callback** (`ifthenpay-callback`): chave anti-phishing (comparação em tempo constante, nunca gravada) →
   pagamento pelo `orderId` **e** workspace → entidade/referência, se vierem, têm de coincidir → RPC
   `store_ifthenpay_confirm_payment` (lock na linha, valor exato ao cêntimo, encomenda só deste workspace, criada para a
   Ifthenpay e ainda por pagar). Só quem ganha a transição corre os efeitos de encomenda paga (os mesmos do Stripe,
   agora em `_shared/storeOrderPaid.ts`: stock, entregáveis digitais, email, eventos) e cria o rascunho de fatura.
   Um callback repetido devolve `duplicate` e não faz mais nada.
5. **Expiração**: `store_expire_unpaid_ifthenpay()` (pg_cron, 5 em 5 minutos) passa a `expired` as encomendas e
   pagamentos vencidos. MB WAY: 10 minutos (4 na app + margem). Multibanco: data devolvida pela Ifthenpay, senão
   `ifthenpay_settings.expiry_days` (3 por omissão). Um pagamento que chegue depois de expirar é aceite (o dinheiro entrou)
   e a encomenda fica paga com nota «confirmar stock e prazo».
6. **Fatura**: `store_order_invoice_draft()` cria **um rascunho** por encomenda (índice único `uq_invoices_store_order`),
   com linhas sem IVA a partir do preço com IVA, opções na descrição e portes. A emissão certificada automática não existe
   no servidor hoje (o `invoicexpress-push-document` só cria rascunhos e precisa da sessão do utilizador), por isso fica
   sempre rascunho para rever cliente, NIF e IVA.

### Ordem para pôr em produção
1. Aplicar a migração **0252** no editor SQL (antes de publicar: o novo callback chama as RPCs da 0252).
2. Implantar as funções `create-store-checkout`, `ifthenpay-callback`, `store-ifthenpay-status`, `store-webhook`.
   `supabase/config.toml` passa a ter `verify_jwt = false` para `ifthenpay-callback` e `store-ifthenpay-status`
   (a Ifthenpay não envia JWT; sem isto o callback pode estar a ser recusado antes de chegar ao código — por confirmar
   nos registos).
3. Publicar o frontend.
4. Na Ifthenpay, confirmar que o URL de callback configurado é o do ecrã de definições (com `[AMOUNT]`).

### Verificação só de leitura depois de aplicar
```sql
SELECT
  (SELECT count(*) FROM pg_proc WHERE proname IN
     ('store_ifthenpay_confirm_payment','store_expire_unpaid_ifthenpay','store_order_invoice_draft')) AS fns,
  (SELECT count(*) FROM cron.job WHERE jobname = 'store-expire-unpaid-ifthenpay') AS cron_job,
  (SELECT count(*) FROM information_schema.columns
    WHERE table_name = 'store_orders' AND column_name IN ('payment_provider','payment_expires_at','payment_status_token')) AS cols;
```
Esperado: `fns = 3`, `cron_job = 1`, `cols = 3`.

### Testes
- `src/test/payments/storeIfthenpayDb.test.ts` (PGlite, 17): sucesso, valor errado, callback repetido, isolamento entre
  lojas, encomenda cancelada, expiração, pagamento depois de expirar, rascunho idempotente, permissões, restrição de estado.
- `src/test/payments/storeIfthenpay.test.ts` (12): fornecedor por método, telemóvel, validade, valor, pedidos à API simulados.
- `src/test/store/StoreCheckoutIfthenpay.test.tsx` e `storePaymentMethods.test.ts`: página da referência e definições.
- `supabase/functions/ifthenpay-callback/__tests__` (Deno, 6): handler real com base simulada — chave errada, sucesso,
  repetição simultânea, valor, referência, isolamento. O CI não corre testes Deno; correr com
  `deno test --allow-all --import-map=import_map.json --no-check` dentro dessa pasta.

### Em aberto
- Validade do Multibanco: hoje 3 dias por omissão (configurável por conta Ifthenpay). Por decidir.
- O cliente vê a referência só na página do checkout; falta enviá-la por email (se fechar a página, perde-a).
- URLs da API (MB WAY `api/spg/payment/mbway`, Multibanco `api/multibanco/reference/init`) são os que já estavam no repo;
  confirmar com a Ifthenpay num pagamento de teste.
- Se os efeitos de encomenda paga falharem a meio (ex.: email), não há nova tentativa automática; a encomenda fica paga.
