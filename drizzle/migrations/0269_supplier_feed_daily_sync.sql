-- Sincronização diária automática dos feeds de fornecedor (função supplier-feed-daily-sync).
--  * supplier_feed_logs passa a guardar o resumo de cada corrida (summary) e quem a pediu (trigger);
--  * supplier_feed_items guarda os artigos vistos em cada feed, para saber o que saiu do feed de um dia para o outro;
--  * supplier_feed_apply_product_changes grava em bloco stock/custo/preço (só service role; o preço nunca desce);
--  * agendador de hora a hora: a função decide que feeds já passaram do intervalo (24 h por omissão);
--  * liga a sincronização diária do feed «Visiotech» da loja Vigia Total (workspace Ajax Systems).

ALTER TABLE public.supplier_feed_logs
  ADD COLUMN IF NOT EXISTS summary jsonb,
  ADD COLUMN IF NOT EXISTS trigger text;

CREATE TABLE IF NOT EXISTS public.supplier_feed_items (
  feed_id uuid NOT NULL REFERENCES public.supplier_feeds(id) ON DELETE CASCADE,
  workspace_id uuid NOT NULL,
  sku_key text NOT NULL,
  sku text NOT NULL,
  stock_level text,
  cost numeric,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  left_at timestamptz,
  PRIMARY KEY (feed_id, sku_key)
);
CREATE INDEX IF NOT EXISTS idx_supplier_feed_items_workspace ON public.supplier_feed_items(workspace_id);

ALTER TABLE public.supplier_feed_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members read supplier feed items" ON public.supplier_feed_items;
CREATE POLICY "Members read supplier feed items"
  ON public.supplier_feed_items FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));
REVOKE INSERT, UPDATE, DELETE ON public.supplier_feed_items FROM anon, authenticated;
GRANT SELECT ON public.supplier_feed_items TO authenticated;
GRANT ALL ON public.supplier_feed_items TO service_role;

-- Alterações em bloco: [{ id, direct_cost?, base_price?, stock_status? }]. Só produtos do workspace indicado.
CREATE OR REPLACE FUNCTION public.supplier_feed_apply_product_changes(p_workspace_id uuid, p_changes jsonb)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_count integer;
BEGIN
  UPDATE public.products p
     SET direct_cost  = COALESCE(c.direct_cost, p.direct_cost),
         base_price   = CASE
                          WHEN c.base_price IS NULL OR COALESCE(p.auto_price_excluded, false) THEN p.base_price
                          ELSE GREATEST(COALESCE(p.base_price, 0), c.base_price)
                        END,
         stock_status = COALESCE(c.stock_status::public.stock_status, p.stock_status),
         updated_at   = now()
    FROM jsonb_to_recordset(p_changes) AS c(id uuid, direct_cost numeric, base_price numeric, stock_status text)
   WHERE p.id = c.id
     AND p.workspace_id = p_workspace_id;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.supplier_feed_apply_product_changes(uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.supplier_feed_apply_product_changes(uuid, jsonb) TO service_role;

-- ── Agendador: de hora a hora (a função só corre os feeds em atraso) ─────────
INSERT INTO public._cron_config (key, value)
VALUES ('supplier_feed_sync_cron_secret', gen_random_uuid()::text)
ON CONFLICT (key) DO NOTHING;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'supplier-feed-daily-sync';
    PERFORM cron.schedule(
      'supplier-feed-daily-sync',
      '15 * * * *',
      $cron$
      SELECT net.http_post(
        url := 'https://eumnfkccyvlyoyjchiwe.supabase.co/functions/v1/supplier-feed-daily-sync',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-cron-secret', (SELECT value FROM public._cron_config WHERE key = 'supplier_feed_sync_cron_secret')
        ),
        body := jsonb_build_object('action', 'tick'),
        timeout_milliseconds := 5000
      )
      WHERE EXISTS (SELECT 1 FROM public.supplier_feeds WHERE auto_sync_enabled AND is_active);
      $cron$
    );
  END IF;
END $$;

-- Loja Vigia Total: sincronização diária do feed «Visiotech» (pedido do utilizador, 16/12/2026).
UPDATE public.supplier_feeds
   SET auto_sync_enabled = true,
       sync_interval_hours = 24,
       is_active = true
 WHERE id = 'f6282c57-6c32-404a-b624-d971e2416399';
