# Renovações e Stripe

## Como funciona

- O botão «Sincronizar Stripe», a tarefa diária e os avisos do Stripe usam a mesma função:
  `supabase/functions/_shared/stripeRenewalSync.ts`. Só lê do Stripe. Não cancela, não cobra, não envia emails a clientes.
- Um período só avança os itens quando a subscrição está ativa e não há faturas por pagar. Avançam os itens com a
  periodicidade do contrato; um item anual num contrato mensal mantém a sua data.
- `renewal_contracts.stripe_state` guarda o último estado lido (fatura por pagar, fim marcado, preço ou periodicidade
  diferentes). Só o servidor escreve. Os preços nunca são alterados sozinhos.
- `total_mrr` é o valor por período do contrato, com descontos. Itens em atraso contam; itens com outra
  periodicidade são convertidos.
- Os preços dos itens já incluem IVA (decisão de 22 dez 2026): «Confirmar renovação» cobra o preço do item e separa os
  23 % dentro desse valor.

## Publicar (por esta ordem)

1. Antes da migração, correr as consultas 1 a 3 de `docs/sql/renovacoes-verificar-e-recalcular.sql`.
2. Aplicar a migração `0301_renewal_items_follow_contract`.
3. Implantar as funções `sync-stripe-renewals`, `stripe-renewal-webhook`, `generate-renewal-invoice`,
   `renewals-scheduler`, `renewals-health-score` e `renewal-alert-email`. Publicar o site não as implanta, e sem a
   migração a sincronização dá erro.
4. Publicar o site.
5. Sincronizar um contrato, confirmar, e só depois «Sincronizar Stripe» para todos. Corrige os contratos ligados ao
   Stripe e pode criar as faturas pagas que faltam no FastCRM.
6. Correr o passo 4 do ficheiro SQL para os contratos que não são do Stripe.

## Avisos do Stripe

O endereço é `/functions/v1/stripe-renewal-webhook`, com o segredo `STRIPE_RENEWAL_WEBHOOK_SECRET`. Eventos a ativar:
`checkout.session.completed`, `invoice.paid`, `invoice.payment_failed`, `invoice.marked_uncollectible`, `invoice.voided`,
`customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed`.
Um segredo serve uma conta Stripe: workspaces com conta própria dependem, por agora, do botão e da tarefa diária.

## Por decidir

- «Confirmar renovação» fatura os itens ao preço de tabela, sem aplicar os descontos do contrato.
