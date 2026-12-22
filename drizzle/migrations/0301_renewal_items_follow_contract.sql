-- Renovações: os itens acompanham o contrato e o valor do contrato conta o que está por pagar.
--
-- Até aqui a sincronização com o Stripe avançava só a data do contrato. Os itens ficavam com a data antiga,
-- passavam a "em atraso" e saíam da soma, por isso contratos pagos apareciam a 0 €.
-- Esta migração não corrige os dados que já existem: ver docs/renovacoes-stripe.md.

-- ---------------------------------------------------------------------------------------------------------
-- 1. Valor do contrato (por período do contrato)
-- ---------------------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.renewal_interval_months(p_interval public.renewal_interval_type)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public
AS $$
  SELECT CASE p_interval
    WHEN 'monthly' THEN 1 WHEN 'quarterly' THEN 3 WHEN 'semi_annual' THEN 6 WHEN 'yearly' THEN 12
    ELSE NULL END; -- "custom" não tem duração conhecida, por isso não é convertido
$$;

CREATE OR REPLACE FUNCTION public.renewal_recalculate_contract_value(p_contract_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_base numeric;
  v_pct numeric;
  v_fixed numeric;
BEGIN
  -- Um item de 120 €/ano num contrato mensal vale 10 € por período. Itens em atraso continuam contratados.
  SELECT COALESCE(SUM(i.unit_price * i.qty * COALESCE(
           public.renewal_interval_months(c.renewal_interval)::numeric
             / public.renewal_interval_months(i.renewal_interval), 1)), 0)
    INTO v_base
    FROM public.renewal_items i
    JOIN public.renewal_contracts c ON c.id = i.contract_id
   WHERE i.contract_id = p_contract_id
     AND i.status IN ('active', 'pending_renewal', 'overdue');

  SELECT COALESCE(SUM(discount_value) FILTER (WHERE discount_type = 'percentage'), 0),
         COALESCE(SUM(discount_value) FILTER (WHERE discount_type = 'fixed_amount'), 0)
    INTO v_pct, v_fixed
    FROM public.renewal_discounts
   WHERE contract_id = p_contract_id
     AND is_active
     AND start_date <= CURRENT_DATE
     AND (end_date IS NULL OR end_date >= CURRENT_DATE)
     AND (max_cycles IS NULL OR cycles_used < max_cycles);

  UPDATE public.renewal_contracts
     SET total_mrr = GREATEST(round(v_base * (1 - LEAST(v_pct, 100) / 100) - v_fixed, 2), 0),
         updated_at = now()
   WHERE id = p_contract_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_renewal_contract_mrr()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF TG_OP <> 'INSERT' THEN
    PERFORM public.renewal_recalculate_contract_value(OLD.contract_id);
  END IF;
  IF TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND NEW.contract_id IS DISTINCT FROM OLD.contract_id) THEN
    PERFORM public.renewal_recalculate_contract_value(NEW.contract_id);
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- O cálculo antigo (sem descontos) corria no mesmo momento e podia ganhar ao atual.
DROP TRIGGER IF EXISTS trg_recalculate_mrr ON public.renewal_items;

CREATE OR REPLACE FUNCTION public.renewal_contract_interval_changed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM public.renewal_recalculate_contract_value(NEW.id);
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_renewal_contract_interval_changed ON public.renewal_contracts;
CREATE TRIGGER trg_renewal_contract_interval_changed
AFTER UPDATE OF renewal_interval ON public.renewal_contracts
FOR EACH ROW WHEN (OLD.renewal_interval IS DISTINCT FROM NEW.renewal_interval)
EXECUTE FUNCTION public.renewal_contract_interval_changed();

REVOKE EXECUTE ON FUNCTION public.renewal_recalculate_contract_value(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.renewal_recalculate_contract_value(uuid) TO service_role;
REVOKE EXECUTE ON FUNCTION public.renewal_contract_interval_changed() FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------
-- 2. Avançar o período de um contrato e dos seus itens, numa só transação (só servidor)
-- ---------------------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.renewal_apply_period(
  p_contract_id uuid,
  p_next_renewal_date date, -- NULL quando já não há próxima renovação (cancelado ou com fim marcado)
  p_paid boolean
)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_interval public.renewal_interval_type;
  v_count integer := 0;
BEGIN
  UPDATE public.renewal_contracts
     SET next_renewal_date = p_next_renewal_date, updated_at = now()
   WHERE id = p_contract_id
  RETURNING renewal_interval INTO v_interval;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Renovação não encontrada.' USING ERRCODE = 'P0002';
  END IF;

  -- Sem pagamento confirmado, os itens mantêm a data e o estado: o atraso é real.
  IF COALESCE(p_paid, false) THEN
    UPDATE public.renewal_items
       SET status = 'active',
           next_renewal_date = CASE
             WHEN p_next_renewal_date IS NULL THEN NULL
             ELSE GREATEST(next_renewal_date, p_next_renewal_date) END,
           updated_at = now()
     WHERE contract_id = p_contract_id
       AND status IN ('active', 'pending_renewal', 'overdue')
       AND renewal_interval = v_interval
       AND (status <> 'active' OR next_renewal_date IS DISTINCT FROM p_next_renewal_date);
    GET DIAGNOSTICS v_count = ROW_COUNT;
  END IF;
  RETURN v_count;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.renewal_apply_period(uuid, date, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.renewal_apply_period(uuid, date, boolean) TO service_role;

-- ---------------------------------------------------------------------------------------------------------
-- 3. Último estado lido no Stripe. Só o servidor escreve: é a prova do que o Stripe respondeu.
-- ---------------------------------------------------------------------------------------------------------
ALTER TABLE public.renewal_contracts ADD COLUMN IF NOT EXISTS stripe_state jsonb;
COMMENT ON COLUMN public.renewal_contracts.stripe_state IS
  'Último estado lido no Stripe: status, last_sync_at, cancel_at, open_invoice, price_mismatch, interval_mismatch. Só o servidor escreve.';

CREATE OR REPLACE FUNCTION public.renewal_protect_stripe_state()
RETURNS trigger LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF COALESCE(auth.role(), '') IN ('anon', 'authenticated') THEN
    NEW.stripe_state := CASE WHEN TG_OP = 'UPDATE' THEN OLD.stripe_state ELSE NULL END;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_renewal_protect_stripe_state ON public.renewal_contracts;
CREATE TRIGGER trg_renewal_protect_stripe_state
BEFORE INSERT OR UPDATE ON public.renewal_contracts
FOR EACH ROW EXECUTE FUNCTION public.renewal_protect_stripe_state();

-- ---------------------------------------------------------------------------------------------------------
-- 4. Avisos do Stripe já tratados (o Stripe repete avisos)
-- ---------------------------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.renewal_webhook_events (
  stripe_event_id text PRIMARY KEY,
  event_type text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  last_error text
);
ALTER TABLE public.renewal_webhook_events ENABLE ROW LEVEL SECURITY; -- sem políticas: só o servidor
REVOKE ALL ON public.renewal_webhook_events FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.renewal_webhook_events TO service_role;

-- ---------------------------------------------------------------------------------------------------------
-- 5. Sem repetidos: um movimento por fatura e tipo, um contrato por subscrição em cada workspace.
--    Se já houver repetidos, a regra não é criada e fica o aviso; nenhum dado é apagado aqui.
-- ---------------------------------------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.renewal_payment_events WHERE stripe_invoice_id IS NOT NULL
             GROUP BY contract_id, stripe_invoice_id, event_type HAVING count(*) > 1) THEN
    RAISE WARNING 'renewal_payment_events tem movimentos repetidos: índice único não criado.';
  ELSE
    CREATE UNIQUE INDEX IF NOT EXISTS renewal_payment_events_invoice_type_uq
      ON public.renewal_payment_events (contract_id, stripe_invoice_id, event_type) WHERE stripe_invoice_id IS NOT NULL;
  END IF;
  IF EXISTS (SELECT 1 FROM public.renewal_contracts WHERE stripe_subscription_id IS NOT NULL
             GROUP BY workspace_id, stripe_subscription_id HAVING count(*) > 1) THEN
    RAISE WARNING 'renewal_contracts tem subscrições repetidas: índice único não criado.';
  ELSE
    CREATE UNIQUE INDEX IF NOT EXISTS renewal_contracts_workspace_subscription_uq
      ON public.renewal_contracts (workspace_id, stripe_subscription_id) WHERE stripe_subscription_id IS NOT NULL;
  END IF;
END;
$$;

-- ---------------------------------------------------------------------------------------------------------
-- 6. Pagamento manual: igual à versão anterior (0231), só muda a regra dos itens
-- ---------------------------------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.renewal_register_manual_payment(
  p_contract_id uuid,
  p_amount numeric,
  p_paid_on date,
  p_method text,
  p_request_id uuid,
  p_next_renewal_date date DEFAULT NULL,
  p_reference text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_create_invoice boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_contract public.renewal_contracts%ROWTYPE;
  v_event_id uuid;
  v_key text;
  v_invoice_id uuid;
  v_invoice_number text;
  v_client_name text := '—';
  v_client_email text;
  v_method_label text;
  v_paid_at timestamptz;
  v_reference text := NULLIF(btrim(COALESCE(p_reference, '')), '');
  v_notes text := NULLIF(btrim(COALESCE(p_notes, '')), '');
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Sessão em falta.' USING ERRCODE = '42501';
  END IF;
  IF p_request_id IS NULL THEN
    RAISE EXCEPTION 'Pedido inválido.' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_contract FROM public.renewal_contracts WHERE id = p_contract_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Renovação não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  -- Papel verificado aqui de propósito: `can_manage_workspace` aceita qualquer membro da organização.
  IF NOT (
    public.is_super_admin(v_user)
    OR EXISTS (
      SELECT 1 FROM public.workspace_members wm
       WHERE wm.user_id = v_user AND wm.workspace_id = v_contract.workspace_id
         AND wm.role::text IN ('owner', 'admin', 'agency')
    )
    OR EXISTS (
      SELECT 1 FROM public.workspaces w
        JOIN public.workspace_members am ON am.workspace_id = w.managed_by_workspace_id
       WHERE w.id = v_contract.workspace_id AND am.user_id = v_user
         AND am.role::text IN ('owner', 'admin', 'agency')
    )
  ) THEN
    RAISE EXCEPTION 'Só gestores podem registar pagamentos manuais.' USING ERRCODE = '42501';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 OR p_amount > 1000000 THEN
    RAISE EXCEPTION 'Indique um valor maior do que zero.' USING ERRCODE = '22023';
  END IF;
  IF p_paid_on IS NULL OR p_paid_on > (now() AT TIME ZONE 'Europe/Lisbon')::date THEN
    RAISE EXCEPTION 'A data do pagamento não pode ser no futuro.' USING ERRCODE = '22023';
  END IF;
  IF p_paid_on < (now() AT TIME ZONE 'Europe/Lisbon')::date - 730 THEN
    RAISE EXCEPTION 'A data do pagamento é demasiado antiga.' USING ERRCODE = '22023';
  END IF;
  IF p_method NOT IN ('bank_transfer', 'mbway', 'revolut', 'cash', 'other') THEN
    RAISE EXCEPTION 'Meio de pagamento inválido.' USING ERRCODE = '22023';
  END IF;
  IF p_method = 'other' AND v_notes IS NULL THEN
    RAISE EXCEPTION 'Indique o meio de pagamento na nota.' USING ERRCODE = '22023';
  END IF;
  IF char_length(COALESCE(v_reference, '')) > 120 OR char_length(COALESCE(v_notes, '')) > 500 THEN
    RAISE EXCEPTION 'Referência ou nota demasiado longa.' USING ERRCODE = '22023';
  END IF;
  IF p_next_renewal_date IS NOT NULL AND p_next_renewal_date <= p_paid_on THEN
    RAISE EXCEPTION 'A próxima renovação tem de ser depois da data do pagamento.' USING ERRCODE = '22023';
  END IF;

  -- Idempotência: o mesmo pedido devolve o registo já feito.
  v_key := 'manual:' || p_request_id::text;
  SELECT id INTO v_event_id FROM public.renewal_payment_events WHERE stripe_event_id = v_key;
  IF FOUND THEN
    RETURN jsonb_build_object('ok', true, 'payment_event_id', v_event_id, 'duplicate', true);
  END IF;

  v_method_label := CASE p_method
    WHEN 'bank_transfer' THEN 'Transferência bancária'
    WHEN 'mbway' THEN 'MB WAY'
    WHEN 'revolut' THEN 'Revolut'
    WHEN 'cash' THEN 'Numerário'
    ELSE 'Outro' END;
  -- Meio-dia de Lisboa, para a data nunca mudar de dia com o fuso.
  v_paid_at := (p_paid_on::timestamp + interval '12 hours') AT TIME ZONE 'Europe/Lisbon';

  INSERT INTO public.renewal_payment_events
    (workspace_id, contract_id, stripe_event_id, event_type, amount, currency, created_at, metadata)
  VALUES (
    v_contract.workspace_id, v_contract.id, v_key, 'payment_succeeded', round(p_amount, 2),
    COALESCE(v_contract.currency, 'EUR'),
    LEAST(now(), v_paid_at), -- o histórico ordena por esta data, como nos pagamentos Stripe
    jsonb_strip_nulls(jsonb_build_object(
      'manual', true,
      'method', p_method,
      'method_label', v_method_label,
      'paid_at', v_paid_at,
      'reference', v_reference,
      'notes', v_notes,
      'registered_by', v_user,
      'registered_at', now(),
      'previous_renewal_date', v_contract.next_renewal_date,
      'next_renewal_date', p_next_renewal_date
    ))
  )
  RETURNING id INTO v_event_id;

  -- A renovação fica em dia. Uma renovação cancelada ou terminada não é reativada por um pagamento.
  UPDATE public.renewal_contracts
     SET status = CASE WHEN status::text IN ('cancelled', 'expired', 'churned') THEN status ELSE 'active' END,
         risk_level = 'low',
         dunning_attempts = 0,
         next_renewal_date = COALESCE(p_next_renewal_date, next_renewal_date),
         updated_at = now()
   WHERE id = v_contract.id;

  -- Só os itens com a mesma periodicidade do contrato acompanham a renovação: um item anual não fica pago
  -- por causa de uma mensalidade. Sem nova data, os itens do período ficam em dia na data que já tinham.
  UPDATE public.renewal_items
     SET status = 'active',
         next_renewal_date = CASE
           WHEN p_next_renewal_date IS NOT NULL
            AND (next_renewal_date IS NULL OR next_renewal_date < p_next_renewal_date
                 OR next_renewal_date IS NOT DISTINCT FROM v_contract.next_renewal_date)
           THEN p_next_renewal_date ELSE next_renewal_date END,
         updated_at = now()
   WHERE contract_id = v_contract.id
     AND status IN ('active', 'pending_renewal', 'overdue')
     AND renewal_interval = v_contract.renewal_interval;

  INSERT INTO public.renewal_events (workspace_id, contract_id, event_type, payload_json)
  VALUES (
    v_contract.workspace_id, v_contract.id, 'payment_received',
    jsonb_strip_nulls(jsonb_build_object(
      'manual', true, 'method', p_method, 'method_label', v_method_label, 'amount', round(p_amount, 2),
      'paid_on', p_paid_on, 'reference', v_reference, 'registered_by', v_user,
      'next_renewal_date', p_next_renewal_date, 'payment_event_id', v_event_id
    ))
  );

  -- Fatura paga, só quando pedida (para não duplicar faturas emitidas noutro sistema).
  IF p_create_invoice THEN
    IF v_contract.company_id IS NOT NULL THEN
      SELECT name INTO v_client_name FROM public.companies WHERE id = v_contract.company_id;
    END IF;
    IF v_contract.contact_id IS NOT NULL THEN
      SELECT COALESCE(NULLIF(v_client_name, '—'), c.name, '—'), c.email
        INTO v_client_name, v_client_email
        FROM public.contacts c WHERE c.id = v_contract.contact_id;
    END IF;
    v_invoice_number := public.generate_renewal_invoice_number(v_contract.workspace_id);
    IF v_invoice_number IS NULL THEN
      RAISE EXCEPTION 'Não foi possível gerar o número da fatura.';
    END IF;

    INSERT INTO public.invoices (
      workspace_id, invoice_number, document_type, client_name, client_email, company_id, contact_id,
      renewal_contract_id, created_by, status, paid_at, issue_date, due_date,
      subtotal, tax_amount, total, amount_paid, currency, notes
    ) VALUES (
      v_contract.workspace_id, v_invoice_number, 'invoice', COALESCE(v_client_name, '—'), v_client_email,
      v_contract.company_id, v_contract.contact_id, v_contract.id, v_user, 'paid', v_paid_at, p_paid_on, p_paid_on,
      round(p_amount, 2), 0, round(p_amount, 2), round(p_amount, 2), COALESCE(v_contract.currency, 'EUR'),
      'Pagamento manual (' || v_method_label || ')' || COALESCE('. Ref.: ' || v_reference, '')
    )
    RETURNING id INTO v_invoice_id;

    -- Taxa de imposto explícita a 0: o valor por omissão (23 %) faria o recálculo automático da fatura
    -- somar imposto ao valor recebido. O valor registado é o total efetivamente recebido.
    INSERT INTO public.invoice_items (invoice_id, description, quantity, unit_price, total, tax_rate, product_id, position)
    VALUES (v_invoice_id, 'Renovação — pagamento recebido por ' || lower(v_method_label), 1,
            round(p_amount, 2), round(p_amount, 2), 0, NULL, 1);

    -- O recebimento entra no registo de pagamentos da fatura (`invoice_payments`), que é a fonte de
    -- verdade do valor pago: recibos, indicadores e a reconciliação leem daqui.
    INSERT INTO public.invoice_payments (invoice_id, workspace_id, amount, payment_date, payment_method, reference, notes, created_by)
    VALUES (v_invoice_id, v_contract.workspace_id, round(p_amount, 2), p_paid_on, v_method_label, v_reference,
            COALESCE(v_notes, 'Pagamento manual registado na renovação'), v_user);

    UPDATE public.renewal_payment_events
       SET metadata = metadata || jsonb_build_object('invoice_id', v_invoice_id, 'invoice_number', v_invoice_number)
     WHERE id = v_event_id;
  END IF;

  RETURN jsonb_build_object(
    'ok', true, 'payment_event_id', v_event_id, 'invoice_id', v_invoice_id,
    'invoice_number', v_invoice_number, 'next_renewal_date', COALESCE(p_next_renewal_date, v_contract.next_renewal_date)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.renewal_register_manual_payment(uuid, numeric, date, text, uuid, date, text, text, boolean)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.renewal_register_manual_payment(uuid, numeric, date, text, uuid, date, text, text, boolean)
  TO authenticated, service_role;
