# Ifthenpay na loja online — segurança das credenciais e plano do pagamento

Base analisada: `main` em `ca1e3b5` (PR 100–102 integrados), 13 dez 2026.

## Parte 1 — Credenciais só no servidor (este PR)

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

## Parte 2 — Pagamento Ifthenpay na loja (plano, PR seguinte)

### Estado atual (confirmado no código)

- `create-store-checkout` só fala com a Stripe: `mbway`/`multibanco` viram `payment_method_types` de uma sessão Stripe, e exige Stripe ativa mesmo para transferência bancária.
- `StorePaymentSettings` liga/desliga métodos, sem escolher fornecedor; o texto diz «MB Way (requer Stripe…)».
- `ifthenpay-create-payment` exige sessão de membro e recebe `amount` do browser; `ifthenpay_payments.reference_type='order'` existe mas nada o usa para encomendas da loja.
- `ifthenpay-callback` marca o pagamento como pago e termina com `TODO (Fase 3)`; não toca na encomenda. A idempotência é «ler e depois escrever» (dois callbacks simultâneos podem passar os dois), não compara o valor pago com o devido e substitui a `metadata` inteira.
- O pagamento confirmado pela Stripe (`store-webhook` → `runPaidSideEffects`) faz: transição atómica `pending → paid`, baixa de stock, entregáveis, emails, eventos de automação. **Não cria faturas.**
- Não existe expiração de encomendas por pagar.

### Desenho proposto

1. **Fornecedor por método e por loja** — `store_settings.payment_methods` passa a aceitar `{ mbway: { enabled, provider: "stripe" | "ifthenpay" }, multibanco: {…} }` (continua a ler o formato booleano atual = Stripe). O ecrã só deixa escolher Ifthenpay quando `ifthenpay_settings` está ativo, com o método ligado e a chave configurada (via `payment_credentials_status`).
2. **Criação no servidor** — `create-store-checkout` decide o fornecedor a partir das definições da loja (nunca do browser). Para Ifthenpay: cria a encomenda com `status = 'awaiting_payment'`, `payment_provider = 'ifthenpay'`, e o pagamento com `reference_type='order'`, `reference_id = order.id`, `amount = breakdown.total_payable` (o mesmo cálculo do PR 102). Lógica comum extraída de `ifthenpay-create-payment` para `_shared/ifthenpayProvider.ts`. Uma encomenda tem no máximo um pagamento pendente (índice único parcial).
3. **Apresentação** — página de encomenda pública por token (não pelo id): Multibanco mostra entidade, referência, valor e validade; MB WAY mostra «aprovar na app em 4 minutos» e consulta o estado. Nada disto expõe dados de outras encomendas.
4. **Expiração** — `mb_expiry_date` (Multibanco) e +4 min (MB WAY, mais tolerância); `pg_cron` chama `store_expire_unpaid_orders()` que passa `awaiting_payment → expired` e o pagamento a `expired`, liberta reservas de gift card. Um callback que chegue depois da expiração com valor certo marca como paga e fica sinalizado para revisão (o dinheiro entrou).
5. **Callback seguro e idempotente** — depois da chave anti-phishing válida: encontra o pagamento por `ifthenpay_order_id` **e** `workspace_id` do URL; confirma valor (`amount` = devido, ao cêntimo) e, no Multibanco, entidade/referência; transição atómica `UPDATE … SET status='paid' WHERE id=… AND status IN ('pending','expired') RETURNING` e só quem ganha a linha continua; depois `UPDATE store_orders … WHERE status IN ('awaiting_payment','expired')` também condicional; só então corre os mesmos efeitos do Stripe (`runPaidSideEffects` extraído para `_shared/storeOrderPaid.ts`, partilhado). Um callback repetido encontra o pagamento já pago e termina sem efeitos (sem segunda baixa de stock, email ou evento).
6. **Faturas** — hoje nenhum pagamento da loja cria fatura; não acrescento isso sem decisão. Se for pedido, a fatura fica ligada por `store_order_id` com índice único, para nunca duplicar.

### Migração prevista (0252)

`store_orders.payment_provider`, `store_orders.payment_expires_at`, estado `expired`; `ifthenpay_payments` índice único parcial `(reference_type, reference_id) WHERE status='pending'`; outcome `rejected_amount` nos registos; função de expiração + `pg_cron`.

### Testes previstos

Sucesso Multibanco e MB WAY; chave errada; valor diferente; encomenda de outra loja (mesmo `orderId` com workspace diferente no URL); callback repetido e dois callbacks em simultâneo (um só decremento de stock e um só email); expiração e callback tardio; preço vindo do browser ignorado; método com fornecedor Stripe continua a ir para a Stripe.

### Decisões pedidas antes de implementar

- Criar fatura automaticamente quando a encomenda é paga (hoje não acontece em nenhum fornecedor)?
- Validade da referência Multibanco por omissão (hoje `expiry_days` = 3)?
