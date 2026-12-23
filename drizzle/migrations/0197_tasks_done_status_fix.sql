-- As tarefas do CRM ficam concluídas com status 'done' (useToggleTaskStatus), não 'completed'.
-- O Cliente 360º (contacto, empresa, lead, gestor) e o quadro «Resposta às leads» procuravam 'completed',
-- por isso nenhuma tarefa concluída contava. Corrige as funções tal como estão na base de dados,
-- trocando só esta condição (aceita os dois valores).

DO $$
DECLARE
  f regprocedure;
  src text;
  n int := 0;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure
      FROM pg_proc p
      JOIN pg_namespace ns ON ns.oid = p.pronamespace
     WHERE ns.nspname = 'public'
       AND p.proname IN ('r360_compute_contact', 'r360_compute_company', 'r360_compute_lead',
                         'r360_compute_manager', 'r360_compute_seller', 'lead_response_stats')
  LOOP
    src := pg_get_functiondef(f);
    IF src LIKE '%status = ''completed''%' THEN
      EXECUTE replace(src, 'status = ''completed''', 'status IN (''done'', ''completed'')');
      n := n + 1;
    END IF;
  END LOOP;
  RAISE NOTICE 'Funções corrigidas: %', n;
END $$;

-- Recalcula as notas do Cliente 360º com as tarefas concluídas (o cálculo noturno das 03:17 também o faria)
DO $$
BEGIN
  IF to_regproc('public.r360_nightly') IS NOT NULL THEN
    PERFORM public.r360_nightly();
  END IF;
END $$;
