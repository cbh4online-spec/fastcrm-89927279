-- Cliente 360º:
-- - Fila por ordem de chegada e até 1000 por minuto (a equipa ficava atrás de milhares de leads).
-- - Leads: não ter oportunidade nem proposta também é informação (intenção baixa),
-- e o encaixe usa a melhor medida disponível (cliente ideal, pontuação da lead ou PARE). Recalcula só as leads.

CREATE OR REPLACE FUNCTION public.r360_compute_lead(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  l record;
  inds jsonb := '[]'::jsonb;
  v_last timestamptz; v_days numeric; v_has_conv boolean; v_in30 int; v_unans int; v_unans_conv uuid;
  v_open_opps int; v_open_value numeric; v_open_props int; v_opp uuid; v_age int;
BEGIN
  SELECT id, workspace_id, name, assigned_to, status, archived_at, created_at, last_contact_at,
         NULLIF(icp_fit_score, 0) AS icp, NULLIF(pare_score, 0) AS pare, NULLIF(engagement_score, 0) AS engagement,
         NULLIF(conversion_probability, 0) AS prob, ai_temperature, NULLIF(lead_score, 0) AS lscore
    INTO l FROM public.leads WHERE id = p_id;
  -- Leads convertidas, fundidas ou arquivadas saem da avaliação
  IF l.id IS NULL OR l.archived_at IS NOT NULL OR l.status IN ('completed','merged') THEN
    DELETE FROM public.r360_scores WHERE entity_type = 'lead' AND entity_id = p_id;
    DELETE FROM public.r360_snapshots WHERE entity_type = 'lead' AND entity_id = p_id;
    RETURN;
  END IF;

  -- Encaixe
  -- Três medidas da mesma coisa: usa a melhor disponível (cliente ideal, depois pontuação da lead, depois PARE)
  inds := inds || public.r360_ind('encaixe', 'icp', COALESCE(l.icp, l.lscore, l.pare),
    CASE WHEN l.icp IS NOT NULL THEN 'Encaixe no cliente ideal: ' || l.icp
         WHEN l.lscore IS NOT NULL THEN 'Pontuação da lead: ' || l.lscore
         WHEN l.pare IS NOT NULL THEN 'Pontuação PARE: ' || l.pare
         ELSE 'Encaixe ainda por avaliar' END);

  -- Interesse
  SELECT count(*) > 0, max(last_message_at) INTO v_has_conv, v_last FROM public.conversations WHERE lead_id = p_id;
  IF v_has_conv THEN
    SELECT count(*) INTO v_in30 FROM public.messages m JOIN public.conversations cv ON cv.id = m.conversation_id
      WHERE cv.lead_id = p_id AND m.created_at > now() - interval '30 days' AND m.direction = 'inbound';
    SELECT count(*), (array_agg(id ORDER BY last_message_at))[1] INTO v_unans, v_unans_conv FROM public.conversations
      WHERE lead_id = p_id AND last_message_direction = 'inbound' AND last_message_at < now() - interval '24 hours'
        AND COALESCE(status, '') NOT IN ('closed','resolved','archived');
  END IF;
  inds := inds || public.r360_ind('interesse', 'mensagens_lead', CASE WHEN v_has_conv THEN public.r360_lin(v_in30, 5, 0) END,
    CASE WHEN COALESCE(v_in30, 0) = 0 THEN 'Não nos escreveu nos últimos 30 dias' ELSE 'Escreveu-nos ' || public.r360_plural(v_in30, 'vez', 'vezes') || ' nos últimos 30 dias' END);
  inds := inds || public.r360_ind('interesse', 'temperatura',
    CASE l.ai_temperature WHEN 'hot' THEN 100 WHEN 'warm' THEN 65 WHEN 'cold' THEN 20 END,
    CASE l.ai_temperature WHEN 'hot' THEN 'A IA classifica-a como quente' WHEN 'warm' THEN 'A IA classifica-a como morna' WHEN 'cold' THEN 'A IA classifica-a como fria' ELSE 'Sem classificação da IA' END);
  inds := inds || public.r360_ind('interesse', 'envolvimento', l.engagement, 'Envolvimento: ' || COALESCE(l.engagement::text, '—'));

  -- Rapidez (a nossa)
  v_last := greatest(v_last, l.last_contact_at,
    (SELECT max(updated_at) FROM public.tasks WHERE related_type = 'lead' AND related_id = p_id AND status = 'completed'));
  v_days := CASE WHEN v_last IS NULL THEN NULL ELSE extract(epoch FROM now() - v_last) / 86400 END;
  inds := inds || public.r360_ind('rapidez', 'dias_sem_contacto_lead',
    CASE WHEN v_last IS NULL THEN public.r360_lin(extract(epoch FROM now() - l.created_at) / 86400, 1, 14) ELSE public.r360_lin(v_days, 2, 30) END,
    CASE WHEN v_last IS NULL THEN 'Ainda sem contacto, criada há ' || floor(extract(epoch FROM now() - l.created_at) / 86400) || ' dias'
         WHEN v_days < 1 THEN 'Contacto hoje' ELSE 'Último contacto há ' || floor(v_days) || ' dias' END);
  inds := inds || public.r360_ind('rapidez', 'sem_resposta', CASE WHEN v_has_conv THEN 100 - 50 * v_unans END,
    CASE WHEN COALESCE(v_unans, 0) = 0 THEN 'Nenhuma conversa à espera de resposta' ELSE public.r360_plural(v_unans, 'conversa', 'conversas') || ' à espera da nossa resposta há mais de 24 h' END,
    CASE WHEN v_unans_conv IS NOT NULL THEN jsonb_build_object('type','conversation','id',v_unans_conv) END);

  -- Intenção
  SELECT count(*) FILTER (WHERE status = 'open'), COALESCE(sum(value) FILTER (WHERE status = 'open'), 0),
         (array_agg(id) FILTER (WHERE status = 'open'))[1]
    INTO v_open_opps, v_open_value, v_opp FROM public.opportunities WHERE lead_id = p_id;
  SELECT count(*) INTO v_open_props FROM public.proposals WHERE lead_id = p_id AND status IN ('published','active','sent','viewed');
  inds := inds || public.r360_ind('intencao', 'intencao_lead',
    CASE WHEN v_open_props > 0 THEN 100 WHEN v_open_opps > 0 AND v_open_value > 0 THEN 90 WHEN v_open_opps > 0 THEN 70
         WHEN EXISTS (SELECT 1 FROM public.opportunities WHERE lead_id = p_id) THEN 30 ELSE 35 END,
    CASE WHEN v_open_props > 0 THEN public.r360_plural(v_open_props, 'proposta enviada', 'propostas enviadas')
         WHEN v_open_opps > 0 THEN public.r360_plural(v_open_opps, 'oportunidade aberta', 'oportunidades abertas') || CASE WHEN v_open_value > 0 THEN ', ' || public.r360_eur(v_open_value) ELSE '' END
         ELSE 'Sem oportunidade nem proposta' END,
    CASE WHEN v_opp IS NOT NULL THEN jsonb_build_object('type','opportunity','id',v_opp) END);
  inds := inds || public.r360_ind('intencao', 'probabilidade', l.prob, 'Probabilidade de conversão: ' || COALESCE(l.prob::text || '%', '—'));

  -- Frescura
  v_age := floor(extract(epoch FROM now() - l.created_at) / 86400);
  inds := inds || public.r360_ind('frescura', 'idade_lead', public.r360_lin(v_age, 14, 180),
    CASE WHEN v_age = 0 THEN 'Lead de hoje' ELSE 'Lead com ' || public.r360_plural(v_age, 'dia', 'dias') END);

  PERFORM public.r360_finalize(l.workspace_id, 'lead', p_id, l.name, l.assigned_to, inds);
END $$;

CREATE OR REPLACE FUNCTION public.r360_process_dirty(p_limit int DEFAULT 300)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; n int := 0; v_company uuid; v_owner uuid; v_rep uuid;
BEGIN
  -- Por ordem de chegada: quem depende de outra nota (empresa, gestor, vendedor) volta à fila
  -- quando essa nota muda, por isso nenhum tipo fica à espera de milhares de leads.
  FOR r IN
    DELETE FROM public.r360_dirty d
    WHERE (d.entity_type, d.entity_id) IN (
      SELECT entity_type, entity_id FROM public.r360_dirty
      ORDER BY queued_at LIMIT p_limit FOR UPDATE SKIP LOCKED)
    RETURNING d.entity_type, d.entity_id, d.workspace_id
  LOOP
    BEGIN
      IF r.entity_type = 'contact' THEN
        PERFORM public.r360_compute_contact(r.entity_id);
        SELECT company_id, assigned_to, sales_rep_id INTO v_company, v_owner, v_rep FROM public.contacts WHERE id = r.entity_id;
        IF v_company IS NOT NULL THEN PERFORM public.r360_enqueue('company', v_company, r.workspace_id); END IF;
        PERFORM public.r360_enqueue_people(r.workspace_id, v_owner, v_rep);
      ELSIF r.entity_type = 'lead' THEN
        PERFORM public.r360_compute_lead(r.entity_id);
      ELSIF r.entity_type = 'seller' THEN
        PERFORM public.r360_compute_seller(r.entity_id);
      ELSIF r.entity_type = 'manager' THEN
        PERFORM public.r360_compute_manager(r.entity_id);
      ELSE
        PERFORM public.r360_compute_company(r.entity_id);
        SELECT assigned_to, sales_rep_id INTO v_owner, v_rep FROM public.companies WHERE id = r.entity_id;
        PERFORM public.r360_enqueue_people(r.workspace_id, v_owner, v_rep);
      END IF;
      n := n + 1;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'r360 % % falhou: %', r.entity_type, r.entity_id, SQLERRM;
    END;
  END LOOP;
  RETURN n;
END $$;

SELECT cron.unschedule('r360-process') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'r360-process');
SELECT cron.schedule('r360-process', '* * * * *', $$SELECT public.r360_process_dirty(1000)$$);

INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
SELECT 'lead', l.id, l.workspace_id FROM public.leads l
WHERE l.archived_at IS NULL AND l.status NOT IN ('completed','merged') AND public.r360_enabled(l.workspace_id)
ON CONFLICT DO NOTHING;
