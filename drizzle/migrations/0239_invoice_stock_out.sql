-- Saída de stock na emissão da fatura (decisão do utilizador, 9 dez 2026).
--
-- Regras de negócio:
-- * A saída acontece quando uma fatura (FT), fatura-recibo (FR) ou fatura simplificada passa de
--   um estado não emitido (rascunho, por validar) para emitido (sent, partially_paid, paid, overdue).
-- * Só mexe em produtos do mesmo workspace com controlo de stock ativo (products.track_stock = true).
-- * Anular (cancelled/void) ou voltar a rascunho uma fatura que já deu saída repõe o stock.
-- * Uma nota de crédito emitida dá entrada (devolução) das quantidades das suas linhas; anulá-la
--   tira de novo essa entrada.
-- * Faturas que entram já emitidas (importação SAF-T, sincronização InvoiceXpress, Stripe,
--   cobranças importadas) nunca mexem no stock: só uma transição para emitido ativa o documento,
--   e um documento sem movimentos só pode ser ativado por essa transição.
-- * Cada movimento fica em product_stock_movements com reference_type = 'invoice' e
--   reference_id = id do documento. O stock aplicado é sempre a diferença entre o pretendido e o
--   que já foi registado para esse documento, por isso repetir a sincronização nunca duplica.
-- * O stock pode ficar negativo (venda sem entradas registadas): fica visível e a anulação
--   repõe exatamente o que saiu.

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
         AND p.track_stock IS TRUE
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

-- Mudança de estado da fatura.
CREATE OR REPLACE FUNCTION public.trg_invoice_stock_on_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_was_issued boolean := OLD.status IN ('sent', 'partially_paid', 'paid', 'overdue');
  v_is_issued boolean := NEW.status IN ('sent', 'partially_paid', 'paid', 'overdue');
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    -- Só a passagem de não emitido (rascunho, por validar) para emitido ativa o documento.
    PERFORM public.invoice_stock_sync(
      NEW.id,
      COALESCE(v_is_issued AND NOT v_was_issued
               AND OLD.status NOT IN ('cancelled', 'canceled', 'void'), false)
    );
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_invoice_stock_on_status ON public.invoices;
CREATE TRIGGER trg_invoice_stock_on_status
  AFTER UPDATE OF status ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.trg_invoice_stock_on_status();

-- Linhas alteradas numa fatura que já deu saída: acerta a diferença (nunca ativa um documento).
CREATE OR REPLACE FUNCTION public.trg_invoice_items_stock_resync()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
BEGIN
  FOR v_id IN
    SELECT DISTINCT x FROM unnest(ARRAY[
      CASE WHEN TG_OP <> 'INSERT' THEN OLD.invoice_id END,
      CASE WHEN TG_OP <> 'DELETE' THEN NEW.invoice_id END
    ]) AS x WHERE x IS NOT NULL
  LOOP
    PERFORM public.invoice_stock_sync(v_id, false);
  END LOOP;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_invoice_items_stock_resync ON public.invoice_items;
CREATE TRIGGER trg_invoice_items_stock_resync
  AFTER INSERT OR UPDATE OF product_id, quantity, invoice_id OR DELETE ON public.invoice_items
  FOR EACH ROW EXECUTE FUNCTION public.trg_invoice_items_stock_resync();
