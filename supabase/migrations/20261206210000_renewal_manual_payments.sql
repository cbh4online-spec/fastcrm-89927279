-- Renovações: registo de pagamentos manuais (contas que pagam diretamente, fora do Stripe).
--
-- Só gestores (proprietário/administradores) registam, através desta função: grava o pagamento no
-- histórico de faturação da renovação (`renewal_payment_events`, igual aos pagamentos Stripe, com
-- `metadata.manual = true`), repõe a renovação como ativa, avança a próxima data de renovação quando é
-- indicada e, só se pedido, cria uma fatura paga. Tudo numa transação, com quem registou guardado.
-- O `p_request_id` torna o registo idempotente: um duplo clique não cria dois pagamentos.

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

  -- Itens que seguiam a data da renovação acompanham a nova data; itens em atraso ficam em dia.
  IF p_next_renewal_date IS NOT NULL THEN
    UPDATE public.renewal_items
       SET next_renewal_date = p_next_renewal_date, updated_at = now()
     WHERE contract_id = v_contract.id
       AND status IN ('active', 'pending_renewal', 'overdue')
       AND next_renewal_date IS NOT DISTINCT FROM v_contract.next_renewal_date
       AND v_contract.next_renewal_date IS NOT NULL;
  END IF;
  UPDATE public.renewal_items
     SET status = 'active', updated_at = now()
   WHERE contract_id = v_contract.id AND status IN ('pending_renewal', 'overdue');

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
