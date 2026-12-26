-- Número das encomendas da loja.
-- store_orders.order_number é obrigatório e nada o preenchia: a create-store-checkout não conseguia
-- registar nenhuma encomenda, mas o cliente era enviado para o pagamento na mesma.
-- Passa a ser dado pela base de dados, seguido por loja, a começar em 1001.

CREATE TABLE IF NOT EXISTS public.store_order_counters (
  workspace_id uuid PRIMARY KEY REFERENCES public.workspaces(id) ON DELETE CASCADE,
  last_number bigint NOT NULL
);
--> statement-breakpoint
ALTER TABLE public.store_order_counters ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
-- Só o gatilho (SECURITY DEFINER) mexe nos contadores.
REVOKE ALL ON public.store_order_counters FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.store_orders_set_number()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_number bigint;
BEGIN
  IF btrim(COALESCE(NEW.order_number, '')) <> '' THEN
    RETURN NEW;
  END IF;
  -- A linha do contador fica bloqueada até ao fim da transação: duas encomendas ao mesmo tempo
  -- nunca recebem o mesmo número.
  INSERT INTO public.store_order_counters AS c (workspace_id, last_number)
  VALUES (NEW.workspace_id, 1001)
  ON CONFLICT (workspace_id) DO UPDATE SET last_number = c.last_number + 1
  RETURNING c.last_number INTO v_number;
  NEW.order_number := v_number::text;
  RETURN NEW;
END;
$function$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.store_orders_set_number() FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
DROP TRIGGER IF EXISTS trg_store_orders_set_number ON public.store_orders;
--> statement-breakpoint
CREATE TRIGGER trg_store_orders_set_number
  BEFORE INSERT ON public.store_orders
  FOR EACH ROW EXECUTE FUNCTION public.store_orders_set_number();
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS store_orders_workspace_order_number_key
  ON public.store_orders (workspace_id, order_number);
