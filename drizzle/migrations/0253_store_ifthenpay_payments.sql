-- 0253 — Pagamento Ifthenpay (Multibanco / MB WAY) nas encomendas da loja online
--
-- * store_orders: fornecedor do pagamento, validade e token para a página pública do pagamento.
-- * Estado «expired» para encomendas por pagar cuja referência / pedido MB WAY expirou.
-- * store_ifthenpay_confirm_payment(): transição atómica e idempotente pagamento → encomenda
--   (um callback repetido ou simultâneo nunca volta a marcar como paga).
-- * store_expire_unpaid_ifthenpay(): expira encomendas por pagar (pg_cron, de 5 em 5 minutos).
-- * store_order_invoice_draft(): cria UM rascunho de fatura por encomenda paga (índice único),
--   para rever antes de emitir. Não emite documentos certificados.
-- Idempotente.

-- ── 1. Colunas ──────────────────────────────────────────────────────────────
ALTER TABLE public.store_orders
  ADD COLUMN IF NOT EXISTS payment_provider text,
  ADD COLUMN IF NOT EXISTS payment_expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS payment_status_token uuid;

CREATE INDEX IF NOT EXISTS idx_store_orders_awaiting_payment
  ON public.store_orders (payment_expires_at)
  WHERE status = 'awaiting_payment';

ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS store_order_id uuid;

-- Uma única fatura (rascunho ou emitida) por encomenda da loja.
CREATE UNIQUE INDEX IF NOT EXISTS uq_invoices_store_order
  ON public.invoices (store_order_id)
  WHERE store_order_id IS NOT NULL;

-- No máximo um pagamento Ifthenpay pendente por encomenda.
CREATE UNIQUE INDEX IF NOT EXISTS uq_ifthenpay_pending_order_payment
  ON public.ifthenpay_payments (reference_id)
  WHERE reference_type = 'order' AND status = 'pending';

-- ── 2. Estados aceites ──────────────────────────────────────────────────────
-- Se a base tiver uma restrição CHECK sobre store_orders.status (as migrações não a criam,
-- mas a produção pode divergir), acrescenta 'awaiting_payment' e 'expired' mantendo os restantes.
DO $$
DECLARE
  con record;
  vals text[];
BEGIN
  FOR con IN
    SELECT c.conname, pg_get_constraintdef(c.oid) AS def
      FROM pg_constraint c
     WHERE c.conrelid = 'public.store_orders'::regclass AND c.contype = 'c'
       AND pg_get_constraintdef(c.oid) ~ '\mstatus\M'
  LOOP
    IF con.def !~ '''expired''' OR con.def !~ '''awaiting_payment''' THEN
      SELECT array_agg(DISTINCT m[1]) INTO vals FROM regexp_matches(con.def, '''([a-z_]+)''', 'g') AS m;
      vals := ARRAY(SELECT DISTINCT unnest(vals || ARRAY['awaiting_payment','expired']));
      EXECUTE format('ALTER TABLE public.store_orders DROP CONSTRAINT %I', con.conname);
      EXECUTE format('ALTER TABLE public.store_orders ADD CONSTRAINT %I CHECK (status = ANY (%L::text[]))', con.conname, vals);
    END IF;
  END LOOP;
END $$;

-- Novos resultados nos registos de callback.
DO $$
DECLARE con record;
BEGIN
  FOR con IN
    SELECT c.conname FROM pg_constraint c
     WHERE c.conrelid = 'public.ifthenpay_callback_logs'::regclass AND c.contype = 'c'
       AND pg_get_constraintdef(c.oid) ~ '\moutcome\M'
  LOOP
    EXECUTE format('ALTER TABLE public.ifthenpay_callback_logs DROP CONSTRAINT %I', con.conname);
  END LOOP;
  ALTER TABLE public.ifthenpay_callback_logs ADD CONSTRAINT ifthenpay_callback_logs_outcome_check
    CHECK (outcome IN ('accepted','rejected_key','rejected_unknown_workspace','rejected_unknown_payment',
                       'duplicate_ignored','error','rejected_amount','order_not_payable'));
END $$;

-- ── 3. Confirmação atómica (só service_role, chamada pelo callback) ────────
CREATE OR REPLACE FUNCTION public.store_ifthenpay_confirm_payment(
  p_payment_id uuid,
  p_paid_amount numeric,
  p_callback jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  pay public.ifthenpay_payments%ROWTYPE;
  v_order_id uuid;
  v_late boolean;
BEGIN
  -- O lock serializa callbacks simultâneos do mesmo pagamento.
  SELECT * INTO pay FROM public.ifthenpay_payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('outcome', 'unknown_payment');
  END IF;
  IF pay.status = 'paid' THEN
    RETURN jsonb_build_object('outcome', 'duplicate', 'order_id', pay.reference_id);
  END IF;
  IF pay.status NOT IN ('pending', 'expired') THEN
    RETURN jsonb_build_object('outcome', 'not_payable', 'status', pay.status);
  END IF;
  -- O valor pago tem de ser exatamente o devido (calculado no servidor ao criar o pagamento).
  IF p_paid_amount IS NULL OR round(p_paid_amount, 2) <> round(pay.amount, 2) THEN
    RETURN jsonb_build_object('outcome', 'amount_mismatch', 'expected', pay.amount, 'received', p_paid_amount);
  END IF;

  v_late := pay.status = 'expired';
  UPDATE public.ifthenpay_payments
     SET status = 'paid', paid_at = now(), paid_amount = p_paid_amount, updated_at = now(),
         metadata = coalesce(metadata, '{}'::jsonb)
                    || jsonb_build_object('callback', coalesce(p_callback, '{}'::jsonb), 'paid_after_expiry', v_late)
   WHERE id = pay.id;

  IF pay.reference_type <> 'order' OR pay.reference_id IS NULL THEN
    RETURN jsonb_build_object('outcome', 'paid');
  END IF;

  -- Só a encomenda desta loja, criada para este fornecedor e ainda por pagar.
  UPDATE public.store_orders
     SET status = 'paid', paid_at = now(), updated_at = now(),
         notes = CASE WHEN v_late
                      THEN concat_ws(E'\n', nullif(notes, ''), 'Pagamento recebido depois de a referência expirar: confirmar stock e prazo.')
                      ELSE notes END
   WHERE id = pay.reference_id
     AND workspace_id = pay.workspace_id
     AND payment_provider = 'ifthenpay'
     AND status IN ('awaiting_payment', 'expired')
  RETURNING id INTO v_order_id;

  IF v_order_id IS NULL THEN
    -- Dinheiro registado no pagamento, encomenda intocada: fica para revisão.
    RETURN jsonb_build_object('outcome', 'order_not_payable', 'order_id', pay.reference_id);
  END IF;
  RETURN jsonb_build_object('outcome', 'paid', 'order_id', v_order_id, 'paid_after_expiry', v_late);
END;
$$;

REVOKE ALL ON FUNCTION public.store_ifthenpay_confirm_payment(uuid, numeric, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_ifthenpay_confirm_payment(uuid, numeric, jsonb) TO service_role;

-- ── 4. Expiração ────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.store_expire_unpaid_ifthenpay()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_count integer;
BEGIN
  WITH due AS (
    SELECT o.id FROM public.store_orders o
     WHERE o.status = 'awaiting_payment'
       AND o.payment_provider = 'ifthenpay'
       AND o.payment_expires_at IS NOT NULL
       AND o.payment_expires_at < now()
     FOR UPDATE SKIP LOCKED
  ), pays AS (
    UPDATE public.ifthenpay_payments p
       SET status = 'expired', updated_at = now()
      FROM due
     WHERE p.reference_type = 'order' AND p.reference_id = due.id AND p.status = 'pending'
    RETURNING p.id
  ), ords AS (
    UPDATE public.store_orders o
       SET status = 'expired', updated_at = now()
      FROM due
     WHERE o.id = due.id AND o.status = 'awaiting_payment'
    RETURNING o.id
  )
  SELECT count(*) INTO v_count FROM ords;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.store_expire_unpaid_ifthenpay() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_expire_unpaid_ifthenpay() TO service_role;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'store-expire-unpaid-ifthenpay';
    PERFORM cron.schedule('store-expire-unpaid-ifthenpay', '*/5 * * * *', 'SELECT public.store_expire_unpaid_ifthenpay()');
  END IF;
END $$;

-- ── 5. Rascunho de fatura por encomenda paga ────────────────────────────────
-- Preços da loja incluem IVA: a linha guarda o valor sem IVA (unit_price_precise exato) e a taxa.
-- Sem faturação certificada configurada para emissão automática, fica sempre em rascunho.
CREATE OR REPLACE FUNCTION public.store_order_invoice_draft(p_order_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  o public.store_orders%ROWTYPE;
  v_invoice_id uuid;
  v_actor uuid;
  v_number text;
  v_pos integer := 0;
  it jsonb;
  v_rate numeric;
  v_net numeric;
  v_qty numeric;
  v_desc text;
BEGIN
  SELECT * INTO o FROM public.store_orders WHERE id = p_order_id;
  IF NOT FOUND OR o.status NOT IN ('paid','processing','shipped','delivered') THEN
    RETURN NULL;
  END IF;

  SELECT id INTO v_invoice_id FROM public.invoices WHERE store_order_id = o.id;
  IF v_invoice_id IS NOT NULL THEN
    RETURN v_invoice_id;
  END IF;

  SELECT coalesce(
    (SELECT w.owner_id FROM public.workspaces w WHERE w.id = o.workspace_id),
    (SELECT wm.user_id FROM public.workspace_members wm
      WHERE wm.workspace_id = o.workspace_id AND wm.role = 'owner' ORDER BY wm.user_id LIMIT 1)
  ) INTO v_actor;
  IF v_actor IS NULL THEN
    RETURN NULL;
  END IF;

  -- Serializa rascunhos da mesma encomenda (o índice único é a garantia final).
  PERFORM pg_advisory_xact_lock(hashtext('store_order_invoice:' || o.id::text));
  SELECT id INTO v_invoice_id FROM public.invoices WHERE store_order_id = o.id;
  IF v_invoice_id IS NOT NULL THEN
    RETURN v_invoice_id;
  END IF;

  v_number := public.generate_invoice_number(o.workspace_id);

  INSERT INTO public.invoices (
    workspace_id, invoice_number, document_type, status, store_order_id,
    contact_id, company_id, client_name, client_email,
    issue_date, due_date, tax_rate, discount_amount, subtotal, tax_amount, total,
    amount_paid, paid_at, currency, created_by, notes
  ) VALUES (
    o.workspace_id, v_number, 'invoice', 'draft', o.id,
    o.contact_id, o.company_id, coalesce(nullif(o.customer_name, ''), o.customer_email), o.customer_email,
    current_date, current_date, 23, coalesce(o.discount_amount, 0), 0, 0, o.total,
    0, NULL, coalesce(o.currency, 'EUR'), v_actor,
    'Rascunho criado automaticamente pela encomenda ' || coalesce(o.order_number, o.id::text)
      || ' da loja online (pago por ' || coalesce(o.payment_method, 'pagamento online')
      || '). Rever cliente, NIF e IVA antes de emitir.'
  )
  RETURNING id INTO v_invoice_id;

  FOR it IN SELECT * FROM jsonb_array_elements(coalesce(o.items, '[]'::jsonb)) LOOP
    v_rate := coalesce((it->>'tax_rate')::numeric, 23);
    v_qty := coalesce((it->>'quantity')::numeric, 1);
    v_net := round(coalesce((it->>'unit_price')::numeric, 0) / (1 + v_rate / 100), 6);
    v_desc := coalesce(it->>'name', 'Artigo');
    IF jsonb_typeof(it->'options') = 'array' AND jsonb_array_length(it->'options') > 0 THEN
      v_desc := v_desc || ' (' || (
        SELECT string_agg(coalesce(op->>'label', op->>'kind', '') || ': ' || coalesce(op->>'value', ''), '; ')
          FROM jsonb_array_elements(it->'options') op) || ')';
    END IF;
    v_pos := v_pos + 1;
    INSERT INTO public.invoice_items (invoice_id, product_id, description, quantity, unit_price, unit_price_precise,
                                      discount_percent, tax_rate, total, net_total, tax_amount, gross_total, position)
    VALUES (v_invoice_id,
            CASE WHEN (it->>'product_id') ~* '^[0-9a-f-]{36}$' THEN (it->>'product_id')::uuid END,
            left(v_desc, 500), v_qty, round(v_net, 2), v_net, 0, v_rate,
            round(v_net * v_qty, 2), round(v_net * v_qty, 2),
            round(v_net * v_qty * v_rate / 100, 2), round(v_net * v_qty * (1 + v_rate / 100), 2), v_pos);
  END LOOP;

  IF coalesce(o.shipping_cost, 0) > 0 THEN
    v_pos := v_pos + 1;
    v_net := round(o.shipping_cost / 1.23, 6);
    INSERT INTO public.invoice_items (invoice_id, description, quantity, unit_price, unit_price_precise,
                                      discount_percent, tax_rate, total, net_total, tax_amount, gross_total, position)
    VALUES (v_invoice_id, 'Envio — ' || coalesce(o.shipping_method_name, 'portes'), 1, round(v_net, 2), v_net, 0, 23,
            round(v_net, 2), round(v_net, 2), round(v_net * 0.23, 2), round(o.shipping_cost, 2), v_pos);
  END IF;

  -- Montagem (serviço escolhido no checkout, valor com IVA a 23%, como os portes).
  FOR it IN SELECT * FROM jsonb_array_elements(coalesce(o.pricing_breakdown->'assembly_lines', '[]'::jsonb)) LOOP
    v_qty := coalesce((it->>'quantity')::numeric, 1);
    v_net := round(coalesce((it->>'unit_price')::numeric, 0) / 1.23, 6);
    v_pos := v_pos + 1;
    INSERT INTO public.invoice_items (invoice_id, product_id, description, quantity, unit_price, unit_price_precise,
                                      discount_percent, tax_rate, total, net_total, tax_amount, gross_total, position)
    VALUES (v_invoice_id, NULL, left('Montagem — ' || coalesce(it->>'name', 'artigo'), 500), v_qty, round(v_net, 2), v_net, 0, 23,
            round(v_net * v_qty, 2), round(v_net * v_qty, 2), round(v_net * v_qty * 0.23, 2), round(v_net * v_qty * 1.23, 2), v_pos);
  END LOOP;

  -- Totais a partir das linhas (o total pago fica nas notas da encomenda e no pagamento).
  UPDATE public.invoices i
     SET subtotal = t.sub, tax_amount = t.tax,
         total = round(t.sub + t.tax - coalesce(i.discount_amount, 0), 2)
    FROM (SELECT coalesce(sum(total), 0) AS sub,
                 coalesce(round(sum(total * coalesce(tax_rate, 0) / 100), 2), 0) AS tax
            FROM public.invoice_items WHERE invoice_id = v_invoice_id) t
   WHERE i.id = v_invoice_id;

  RETURN v_invoice_id;
END;
$$;

REVOKE ALL ON FUNCTION public.store_order_invoice_draft(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.store_order_invoice_draft(uuid) TO service_role;
