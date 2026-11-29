-- Cliente 360º: afinação dos pesos e limites por organização (owner/admin).
-- Guardar o modelo regista quem mudou (r360_access_log, 'model_change') e recalcula esse tipo na organização.


CREATE OR REPLACE FUNCTION public.r360_save_model(p_workspace uuid, p_type text, p_weights jsonb, p_healthy int, p_attention int)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_default jsonb := public.r360_default_weights(p_type);
  v_clean jsonb := '{}'::jsonb;
  k text; v numeric; v_sum numeric := 0;
BEGIN
  IF p_type NOT IN ('contact','company','lead','seller','manager') THEN RAISE EXCEPTION 'tipo inválido'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = p_workspace
                 AND wm.user_id = (SELECT auth.uid()) AND wm.role IN ('owner','admin')) THEN
    RAISE EXCEPTION 'só o dono ou um administrador pode afinar o modelo';
  END IF;
  IF p_healthy IS NULL OR p_attention IS NULL OR p_attention < 0 OR p_healthy > 100 OR p_attention >= p_healthy THEN
    RAISE EXCEPTION 'limites inválidos: «atenção» tem de ser menor do que «saudável»';
  END IF;
  -- Só as dimensões do modelo, cada uma entre 0 e 100; tem de sobrar peso
  FOR k IN SELECT jsonb_object_keys(v_default) LOOP
    v := COALESCE((p_weights->>k)::numeric, (v_default->>k)::numeric);
    IF v < 0 OR v > 100 THEN RAISE EXCEPTION 'peso inválido em %', k; END IF;
    v_clean := v_clean || jsonb_build_object(k, v);
    v_sum := v_sum + v;
  END LOOP;
  IF v_sum <= 0 THEN RAISE EXCEPTION 'pelo menos uma dimensão tem de ter peso'; END IF;

  INSERT INTO public.r360_models (workspace_id, entity_type, weights, healthy_min, attention_min, updated_at, updated_by)
  VALUES (p_workspace, p_type, v_clean, p_healthy, p_attention, now(), (SELECT auth.uid()))
  ON CONFLICT (workspace_id, entity_type) DO UPDATE SET weights = EXCLUDED.weights, healthy_min = EXCLUDED.healthy_min,
    attention_min = EXCLUDED.attention_min, updated_at = EXCLUDED.updated_at, updated_by = EXCLUDED.updated_by;

  INSERT INTO public.r360_access_log (workspace_id, user_id, entity_type, entity_id, action)
  VALUES (p_workspace, (SELECT auth.uid()), p_type, p_workspace, 'model_change');

  PERFORM public.r360_requeue(p_workspace, p_type);
END $$;

-- Volta a pôr na fila todas as entidades de um tipo numa organização
CREATE OR REPLACE FUNCTION public.r360_requeue(p_workspace uuid, p_type text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.r360_enabled(p_workspace) THEN RETURN; END IF;
  IF p_type = 'contact' THEN
    INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
    SELECT 'contact', id, workspace_id FROM public.contacts WHERE workspace_id = p_workspace AND deleted_at IS NULL ON CONFLICT DO NOTHING;
  ELSIF p_type = 'company' THEN
    INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
    SELECT 'company', id, workspace_id FROM public.companies WHERE workspace_id = p_workspace AND deleted_at IS NULL ON CONFLICT DO NOTHING;
  ELSIF p_type = 'lead' THEN
    INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
    SELECT 'lead', id, workspace_id FROM public.leads WHERE workspace_id = p_workspace AND archived_at IS NULL
      AND status NOT IN ('completed','merged') ON CONFLICT DO NOTHING;
  ELSIF p_type = 'seller' THEN
    INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
    SELECT 'seller', id, workspace_id FROM public.sales_reps WHERE workspace_id = p_workspace ON CONFLICT DO NOTHING;
  ELSIF p_type = 'manager' THEN
    INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
    SELECT 'manager', id, workspace_id FROM public.workspace_members WHERE workspace_id = p_workspace ON CONFLICT DO NOTHING;
  END IF;
END $$;

REVOKE ALL ON FUNCTION public.r360_requeue(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.r360_save_model(uuid, text, jsonb, int, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.r360_save_model(uuid, text, jsonb, int, int) TO authenticated;

-- A escrita direta em r360_models passa a ser só pela função (validação + registo + recálculo)
REVOKE INSERT, UPDATE ON public.r360_models FROM authenticated;
DROP POLICY IF EXISTS r360_models_write ON public.r360_models;
