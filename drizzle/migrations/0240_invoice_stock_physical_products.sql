-- Saída de stock na fatura também para todos os produtos físicos (decisão do utilizador, 9 dez 2026).
--
-- Até aqui (0239) só produtos com track_stock = true descontavam stock na emissão da fatura.
-- Passam a descontar também todos os produtos com product_type = 'physical', mesmo sem controlo
-- de stock ativo e sem entradas registadas (o stock pode ficar negativo). As restantes regras da
-- 0239 mantêm-se: só a transição rascunho/por validar → emitida ativa, anulação repõe, nota de
-- crédito dá entrada, documentos importados já emitidos nunca mexem no stock.
-- Não altera dados existentes nem cria movimentos para faturas já emitidas.

CREATE OR REPLACE FUNCTION public.invoice_stock_sync(p_invoice_id uuid, p_allow_activate boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_inv record;
  v_sign integer;
  v_active boolean;
  v_has_movements boolean;
  r record;
  v_delta numeric;
  v_new numeric;
BEGIN
  SELECT id, workspace_id, status, document_type, invoice_number
    INTO v_inv
    FROM public.invoices WHERE id = p_invoice_id;
  IF NOT FOUND THEN RETURN; END IF;

  v_sign := CASE
    WHEN v_inv.document_type IS NULL
      OR v_inv.document_type IN ('invoice', 'receipt', 'invoice_receipt', 'simplified_invoice') THEN -1
    WHEN v_inv.document_type = 'credit_note' THEN 1
    ELSE 0
  END;

  SELECT EXISTS (
    SELECT 1 FROM public.product_stock_movements
     WHERE reference_type = 'invoice' AND reference_id = p_invoice_id
  ) INTO v_has_movements;

  -- Documento nunca ativado e sem transição para emitido: não mexe no stock.
  IF NOT v_has_movements AND NOT p_allow_activate THEN RETURN; END IF;

  v_active := v_sign <> 0
    AND v_inv.status IN ('sent', 'partially_paid', 'paid', 'overdue');

  FOR r IN
    WITH desired AS (
      SELECT ii.product_id, SUM(COALESCE(ii.quantity, 0))::numeric * v_sign AS qty
        FROM public.invoice_items ii
        JOIN public.products p ON p.id = ii.product_id
       WHERE ii.invoice_id = p_invoice_id
         AND v_active
         AND p.workspace_id = v_inv.workspace_id
         AND (p.track_stock IS TRUE OR p.product_type = 'physical')
       GROUP BY ii.product_id
    ),
    recorded AS (
      SELECT m.product_id,
             SUM(CASE WHEN m.movement_type = 'out' THEN -m.quantity ELSE m.quantity END)::numeric AS qty
        FROM public.product_stock_movements m
       WHERE m.reference_type = 'invoice' AND m.reference_id = p_invoice_id
       GROUP BY m.product_id
    )
    SELECT COALESCE(d.product_id, rc.product_id) AS product_id,
           COALESCE(d.qty, 0) - COALESCE(rc.qty, 0) AS delta
      FROM desired d
      FULL JOIN recorded rc ON rc.product_id = d.product_id
     ORDER BY 1
  LOOP
    v_delta := r.delta;
    CONTINUE WHEN v_delta = 0;

    UPDATE public.products
       SET stock_quantity = COALESCE(stock_quantity, 0) + v_delta,
           updated_at = now()
     WHERE id = r.product_id AND workspace_id = v_inv.workspace_id
    RETURNING stock_quantity INTO v_new;
    CONTINUE WHEN NOT FOUND;

    INSERT INTO public.product_stock_movements (
      workspace_id, product_id, movement_type, quantity, reason,
      reference_type, reference_id, notes, unit_cost, balance_after
    )
    SELECT v_inv.workspace_id, r.product_id,
           CASE WHEN v_delta < 0 THEN 'out' ELSE 'return' END,
           ABS(v_delta),
           CASE
             WHEN v_delta < 0 AND v_sign = -1 THEN 'sale'
             WHEN v_delta > 0 AND v_sign = 1 THEN 'return'
             ELSE 'correction'
           END,
           'invoice', p_invoice_id,
           CASE
             WHEN v_delta < 0 AND v_sign = -1 THEN 'Saída pela fatura ' || v_inv.invoice_number
             WHEN v_delta > 0 AND v_sign = 1 THEN 'Devolução pela nota de crédito ' || v_inv.invoice_number
             WHEN v_sign = -1 THEN 'Reposição: fatura ' || v_inv.invoice_number || ' anulada ou alterada'
             ELSE 'Correção: nota de crédito ' || v_inv.invoice_number || ' anulada ou alterada'
           END,
           CASE WHEN v_delta > 0 THEN COALESCE(NULLIF(p.avg_cost, 0), NULLIF(p.last_cost, 0), NULLIF(p.direct_cost, 0)) END,
           v_new
      FROM public.products p WHERE p.id = r.product_id;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.invoice_stock_sync(uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.invoice_stock_sync(uuid, boolean) TO service_role;
