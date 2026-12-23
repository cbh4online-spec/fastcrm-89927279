-- Renovações: verificar antes de publicar e recalcular valores depois.
-- Os passos 1 a 3 só leem. O passo 4 altera total_mrr e termina em ROLLBACK: trocar por COMMIT só com aprovação.

-- 1. Itens com periodicidade diferente da do contrato. O ecrã criava itens «Anual» por omissão, por isso alguns
--    podem estar mal marcados. Corrigir no FastCRM antes do passo 4: um item anual num contrato mensal conta 1/12.
SELECT c.workspace_id, c.id AS contrato, c.renewal_interval AS contrato_periodo, c.total_mrr,
       i.id AS item, i.name, i.renewal_interval AS item_periodo, i.unit_price, i.qty, i.status
  FROM public.renewal_contracts c JOIN public.renewal_items i ON i.contract_id = c.id
 WHERE c.status IN ('active', 'paused') AND i.status IN ('active', 'pending_renewal', 'overdue')
   AND i.renewal_interval <> c.renewal_interval
 ORDER BY c.workspace_id, c.id;

-- 2. Repetidos que impedem os índices únicos da migração (devem vir vazios)
SELECT contract_id, stripe_invoice_id, event_type, count(*) FROM public.renewal_payment_events
 WHERE stripe_invoice_id IS NOT NULL GROUP BY 1, 2, 3 HAVING count(*) > 1;
SELECT workspace_id, stripe_subscription_id, count(*) FROM public.renewal_contracts
 WHERE stripe_subscription_id IS NOT NULL GROUP BY 1, 2 HAVING count(*) > 1;

-- 3. Contratos fora do Stripe com itens em atraso e data futura: confirmar o pagamento um a um, não são corrigidos aqui.
SELECT c.workspace_id, c.id, c.next_renewal_date, i.name, i.next_renewal_date AS item_data,
       (SELECT max(e.created_at) FROM public.renewal_payment_events e
         WHERE e.contract_id = c.id AND e.event_type = 'payment_succeeded') AS ultimo_pagamento
  FROM public.renewal_contracts c JOIN public.renewal_items i ON i.contract_id = c.id
 WHERE c.status = 'active' AND c.stripe_subscription_id IS NULL AND i.status = 'overdue' AND c.next_renewal_date >= CURRENT_DATE;

-- 4. Depois da migração: recalcular o valor e ver o antes e o depois.
BEGIN;
CREATE TEMP TABLE renovacoes_antes ON COMMIT DROP AS SELECT id, workspace_id, status, total_mrr FROM public.renewal_contracts;
SELECT count(public.renewal_recalculate_contract_value(id)::text) FROM public.renewal_contracts;
SELECT a.workspace_id, a.id, a.status, a.total_mrr AS antes, c.total_mrr AS depois
  FROM renovacoes_antes a JOIN public.renewal_contracts c USING (id)
 WHERE a.total_mrr IS DISTINCT FROM c.total_mrr ORDER BY a.workspace_id, a.status;
ROLLBACK;
