-- Cliente 360º: sinais da IA nas conversas.
-- Usa a análise que o FastCRM já faz às conversas (conversations.ai_analysis_json: intenção), por isso não há custo novo.
-- Entra como um indicador entre vários (satisfação no contacto, interesse na lead), por isso pesa menos de 10% da nota,
-- e aparece sempre como «Sinal da IA». Considera só a análise mais recente dos últimos 90 dias.

CREATE OR REPLACE FUNCTION public.r360_ai_signal(p_contact uuid, p_lead uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE c record;
BEGIN
  SELECT id, ai_analysis_json->>'intent' AS intent INTO c FROM public.conversations
  WHERE ((p_contact IS NOT NULL AND contact_id = p_contact) OR (p_lead IS NOT NULL AND lead_id = p_lead))
    AND ai_analysis_json ? 'intent' AND ai_analysis_at > now() - interval '90 days'
  ORDER BY ai_analysis_at DESC LIMIT 1;
  IF c.id IS NULL OR c.intent IN ('spam','other') THEN
    RETURN jsonb_build_object('sub', NULL, 'text', 'Sinal da IA: sem conversas analisadas nos últimos 90 dias');
  END IF;
  RETURN jsonb_build_object(
    'sub', CASE c.intent
      WHEN 'cancellation_risk' THEN 5 WHEN 'complaint' THEN 15
      WHEN 'payment_question' THEN 55 WHEN 'delivery_question' THEN 60 WHEN 'support_request' THEN 60 WHEN 'follow_up_needed' THEN 60
      WHEN 'product_question' THEN 75 WHEN 'partnership' THEN 75
      WHEN 'price_question' THEN 85 WHEN 'appointment_request' THEN 90 WHEN 'reactivation' THEN 90 WHEN 'sales_interest' THEN 95
      ELSE NULL END,
    'text', 'Sinal da IA: ' || CASE c.intent
      WHEN 'cancellation_risk' THEN 'risco de cancelamento na última conversa' WHEN 'complaint' THEN 'queixa na última conversa'
      WHEN 'payment_question' THEN 'pergunta sobre pagamento' WHEN 'delivery_question' THEN 'pergunta sobre entrega'
      WHEN 'support_request' THEN 'pedido de suporte' WHEN 'follow_up_needed' THEN 'espera seguimento'
      WHEN 'product_question' THEN 'pergunta sobre produto' WHEN 'partnership' THEN 'interesse em parceria'
      WHEN 'price_question' THEN 'pediu preço' WHEN 'appointment_request' THEN 'pediu marcação'
      WHEN 'reactivation' THEN 'quer voltar a comprar' WHEN 'sales_interest' THEN 'interesse de compra'
      ELSE c.intent END,
    'evidence', jsonb_build_object('type', 'conversation', 'id', c.id));
END $$;
REVOKE ALL ON FUNCTION public.r360_ai_signal(uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.r360_compute_contact(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c record;
  inds jsonb := '[]'::jsonb;
  v_last timestamptz; v_days numeric; v_has_conv boolean; v_msgs int; v_unans int; v_unans_conv uuid;
  v_rev12 numeric; v_ref numeric; v_open_opps int; v_open_value numeric; v_has_opps boolean;
  v_inv_count int; v_last_buy date; v_gap numeric; v_rev90 numeric; v_rev_prev90 numeric; v_last_inv uuid;
  v_has_tickets boolean; v_open_tickets int; v_rating numeric; v_ticket uuid; v_sent numeric; v_sent_n int;
  v_overdue int; v_overdue_inv uuid; v_paydays numeric; v_overdue_days int;
  v_ai jsonb;
BEGIN
  SELECT id, workspace_id, name, assigned_to, last_contact_at, last_email_at, last_call_at, icp_fit_score
    INTO c FROM public.contacts WHERE id = p_id AND deleted_at IS NULL;
  IF c.id IS NULL THEN
    DELETE FROM public.r360_scores WHERE entity_type = 'contact' AND entity_id = p_id;
    DELETE FROM public.r360_snapshots WHERE entity_type = 'contact' AND entity_id = p_id;
    DELETE FROM public.r360_alerts WHERE entity_type = 'contact' AND entity_id = p_id;
    RETURN;
  END IF;

  -- Relação
  SELECT max(last_message_at), count(*) > 0 INTO v_last, v_has_conv FROM public.conversations WHERE contact_id = p_id;
  v_last := greatest(v_last, c.last_contact_at, c.last_email_at, c.last_call_at,
    (SELECT max(issue_date)::timestamptz FROM public.invoices WHERE contact_id = p_id AND status NOT IN ('draft','cancelled','failed')),
    (SELECT max(updated_at) FROM public.tasks WHERE related_type = 'contact' AND related_id = p_id AND status = 'completed'));
  v_days := CASE WHEN v_last IS NULL THEN NULL ELSE extract(epoch FROM now() - v_last) / 86400 END;
  inds := inds || public.r360_ind('relacao', 'dias_sem_contacto', public.r360_lin(v_days, 7, 90),
    CASE WHEN v_days IS NULL THEN 'Sem interações registadas' WHEN v_days < 1 THEN 'Interação hoje' WHEN floor(v_days) = 1 THEN 'Última interação há 1 dia' ELSE 'Última interação há ' || floor(v_days) || ' dias' END);
  IF v_has_conv THEN
    SELECT count(*) INTO v_msgs FROM public.messages m JOIN public.conversations cv ON cv.id = m.conversation_id
      WHERE cv.contact_id = p_id AND m.created_at > now() - interval '30 days';
    SELECT count(*), (array_agg(id ORDER BY last_message_at))[1] INTO v_unans, v_unans_conv FROM public.conversations
      WHERE contact_id = p_id AND last_message_direction = 'inbound' AND last_message_at < now() - interval '24 hours'
        AND COALESCE(status, '') NOT IN ('closed','resolved','archived');
  END IF;
  inds := inds || public.r360_ind('relacao', 'mensagens_30d', CASE WHEN v_has_conv THEN public.r360_lin(v_msgs, 10, 0) END,
    v_msgs || ' mensagens nos últimos 30 dias');
  inds := inds || public.r360_ind('relacao', 'sem_resposta', CASE WHEN v_has_conv THEN 100 - 50 * v_unans END,
    CASE WHEN v_unans = 0 THEN 'Nenhuma conversa à espera de resposta' WHEN v_unans = 1 THEN '1 conversa à espera da nossa resposta há mais de 24 h' ELSE v_unans || ' conversas à espera da nossa resposta' END,
    CASE WHEN v_unans_conv IS NOT NULL THEN jsonb_build_object('type','conversation','id',v_unans_conv) END);

  -- Valor (faturação relativa ao 90.º percentil da organização)
  SELECT COALESCE(sum(total), 0), count(*), max(issue_date) INTO v_rev12, v_inv_count, v_last_buy
    FROM public.invoices WHERE contact_id = p_id AND status NOT IN ('draft','cancelled','failed') AND issue_date >= current_date - 365;
  v_ref := public.r360_ref(c.workspace_id, 'contact');
  inds := inds || public.r360_ind('valor', 'faturacao_12m',
    CASE WHEN v_inv_count > 0 AND v_ref > 0 THEN 100 * ln(1 + v_rev12) / ln(1 + v_ref) END,
    'Faturação de ' || public.r360_eur(v_rev12) || ' em 12 meses');
  SELECT count(*) > 0, count(*) FILTER (WHERE status = 'open'), COALESCE(sum(value) FILTER (WHERE status = 'open'), 0)
    INTO v_has_opps, v_open_opps, v_open_value FROM public.opportunities WHERE contact_id = p_id;
  inds := inds || public.r360_ind('valor', 'oportunidades',
    CASE WHEN v_has_opps THEN CASE WHEN v_open_opps > 0 AND v_open_value > 0 THEN 100 WHEN v_open_opps > 0 THEN 65 ELSE 40 END END,
    CASE WHEN v_open_opps = 0 THEN 'Sem oportunidades abertas'
         ELSE public.r360_plural(v_open_opps, 'oportunidade aberta', 'oportunidades abertas') || CASE WHEN v_open_value > 0 THEN ', ' || public.r360_eur(v_open_value) ELSE ' sem valor indicado' END END);
  inds := inds || public.r360_ind('valor', 'icp', NULLIF(c.icp_fit_score, 0), 'Encaixe no cliente ideal: ' || COALESCE(NULLIF(c.icp_fit_score, 0)::text, '—'));

  -- Compra: ritmo habitual
  SELECT count(*), max(issue_date), (array_agg(id ORDER BY issue_date DESC))[1],
         CASE WHEN count(*) >= 2 THEN (max(issue_date) - min(issue_date))::numeric / (count(*) - 1) END
    INTO v_inv_count, v_last_buy, v_last_inv, v_gap
    FROM public.invoices WHERE contact_id = p_id AND status NOT IN ('draft','cancelled','failed') AND issue_date >= current_date - 730;
  IF v_inv_count = 0 THEN
    SELECT last_purchase_date INTO v_last_buy FROM public.contacts WHERE id = p_id;
  END IF;
  inds := inds || public.r360_ind('compra', 'ciclo_compra',
    CASE WHEN v_inv_count = 0 AND v_last_buy IS NOT NULL THEN public.r360_lin(current_date - v_last_buy, 60, 365)
         WHEN v_inv_count = 0 THEN NULL
         WHEN v_gap IS NULL OR v_gap < 1 THEN public.r360_lin(current_date - v_last_buy, 60, 365)
         ELSE public.r360_lin((current_date - v_last_buy) / v_gap, 1, 3) END,
    CASE WHEN v_inv_count = 0 AND v_last_buy IS NOT NULL THEN 'Última compra há ' || (current_date - v_last_buy) || ' dias'
         WHEN v_inv_count = 0 THEN 'Sem compras registadas'
         WHEN v_gap IS NULL OR v_gap < 1 THEN 'Última compra há ' || (current_date - v_last_buy) || ' dias'
         ELSE 'Última compra há ' || (current_date - v_last_buy) || ' dias; costuma comprar a cada ' || round(v_gap) || ' dias' END,
    CASE WHEN v_last_inv IS NOT NULL THEN jsonb_build_object('type','invoice','id',v_last_inv) END);
  SELECT COALESCE(sum(total) FILTER (WHERE issue_date >= current_date - 90), 0),
         COALESCE(sum(total) FILTER (WHERE issue_date < current_date - 90 AND issue_date >= current_date - 180), 0)
    INTO v_rev90, v_rev_prev90 FROM public.invoices WHERE contact_id = p_id AND status NOT IN ('draft','cancelled','failed') AND issue_date >= current_date - 180;
  inds := inds || public.r360_ind('compra', 'tendencia_90d',
    CASE WHEN v_rev_prev90 > 0 THEN public.r360_lin(v_rev90 / v_rev_prev90, 1.1, 0.3) WHEN v_rev90 > 0 THEN 100 END,
    CASE WHEN v_rev_prev90 > 0 THEN 'Compras dos últimos 90 dias a ' || round(100 * v_rev90 / v_rev_prev90) || '% dos 90 anteriores' ELSE 'Compras a começar nos últimos 90 dias' END);

  -- Satisfação
  IF to_regclass('public.support_tickets') IS NOT NULL THEN
    SELECT count(*) > 0, count(*) FILTER (WHERE status::text NOT IN ('closed','resolved')),
           avg(satisfaction_rating) FILTER (WHERE satisfaction_rating IS NOT NULL AND created_at > now() - interval '365 days'),
           (array_agg(id ORDER BY created_at) FILTER (WHERE status::text NOT IN ('closed','resolved')))[1]
      INTO v_has_tickets, v_open_tickets, v_rating, v_ticket FROM public.support_tickets WHERE contact_id = p_id;
  END IF;
  inds := inds || public.r360_ind('satisfacao', 'tickets_abertos', CASE WHEN v_has_tickets THEN 100 - 34 * v_open_tickets END,
    CASE WHEN COALESCE(v_open_tickets, 0) = 0 THEN 'Sem pedidos de suporte por resolver' ELSE public.r360_plural(v_open_tickets, 'pedido de suporte por resolver', 'pedidos de suporte por resolver') END,
    CASE WHEN v_ticket IS NOT NULL THEN jsonb_build_object('type','ticket','id',v_ticket) END);
  inds := inds || public.r360_ind('satisfacao', 'avaliacao_suporte', CASE WHEN v_rating IS NOT NULL THEN (v_rating - 1) / 4 * 100 END,
    'Avaliação do suporte: ' || COALESCE(round(v_rating, 1)::text || ' em 5', '—'));
  SELECT avg(CASE ai_sentiment WHEN 'positive' THEN 100 WHEN 'neutral' THEN 60 WHEN 'negative' THEN 0 END), count(ai_sentiment)
    INTO v_sent, v_sent_n FROM public.conversations WHERE contact_id = p_id AND ai_sentiment IN ('positive','neutral','negative') AND last_message_at > now() - interval '90 days';
  inds := inds || public.r360_ind('satisfacao', 'sentimento', CASE WHEN v_sent_n > 0 THEN v_sent END,
    CASE WHEN v_sent IS NULL THEN 'Sem conversas analisadas' WHEN v_sent >= 70 THEN 'Conversas recentes em tom positivo' WHEN v_sent >= 40 THEN 'Conversas recentes em tom neutro' ELSE 'Conversas recentes em tom negativo' END);

  -- Sinal da IA nas conversas (análise que o FastCRM já faz; nenhum custo novo)
  v_ai := public.r360_ai_signal(p_id, NULL);
  inds := inds || public.r360_ind('satisfacao', 'sinal_ia', (v_ai->>'sub')::numeric, v_ai->>'text', v_ai->'evidence');

  -- Risco financeiro
  SELECT count(*) FILTER (WHERE status = 'overdue' OR (status = 'sent' AND due_date < current_date AND COALESCE(amount_paid, 0) < total)),
         (array_agg(id ORDER BY due_date) FILTER (WHERE status = 'overdue' OR (status = 'sent' AND due_date < current_date AND COALESCE(amount_paid, 0) < total)))[1],
         current_date - min(due_date) FILTER (WHERE status = 'overdue' OR (status = 'sent' AND due_date < current_date AND COALESCE(amount_paid, 0) < total)),
         avg(GREATEST(0, paid_at::date - issue_date)) FILTER (WHERE paid_at IS NOT NULL AND issue_date >= current_date - 365)
    INTO v_overdue, v_overdue_inv, v_overdue_days, v_paydays
    FROM public.invoices WHERE contact_id = p_id AND status NOT IN ('draft','cancelled','failed');
  inds := inds || public.r360_ind('risco_financeiro', 'faturas_vencidas',
    CASE WHEN EXISTS (SELECT 1 FROM public.invoices WHERE contact_id = p_id AND status NOT IN ('draft','cancelled','failed')) THEN CASE WHEN v_overdue = 0 THEN 100 ELSE least(100 - 34 * v_overdue, public.r360_lin(v_overdue_days, 0, 120)) END END,
    CASE WHEN v_overdue = 0 THEN 'Sem faturas vencidas' WHEN v_overdue = 1 THEN '1 fatura vencida há ' || v_overdue_days || ' dias' ELSE v_overdue || ' faturas vencidas, a mais antiga há ' || v_overdue_days || ' dias' END,
    CASE WHEN v_overdue_inv IS NOT NULL THEN jsonb_build_object('type','invoice','id',v_overdue_inv) END);
  inds := inds || public.r360_ind('risco_financeiro', 'dias_pagamento', public.r360_lin(v_paydays, 30, 90),
    'Paga em média em ' || COALESCE(round(v_paydays)::text || ' dias', '—'));

  PERFORM public.r360_finalize(c.workspace_id, 'contact', p_id, c.name, c.assigned_to, inds);
END $$;

CREATE OR REPLACE FUNCTION public.r360_compute_lead(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  l record;
  inds jsonb := '[]'::jsonb;
  v_last timestamptz; v_days numeric; v_has_conv boolean; v_in30 int; v_unans int; v_unans_conv uuid;
  v_open_opps int; v_open_value numeric; v_open_props int; v_opp uuid; v_age int;
  v_ai jsonb;
BEGIN
  SELECT id, workspace_id, name, email, assigned_to, status, archived_at, created_at, last_contact_at,
         NULLIF(icp_fit_score, 0) AS icp, NULLIF(pare_score, 0) AS pare, NULLIF(engagement_score, 0) AS engagement,
         NULLIF(conversion_probability, 0) AS prob, ai_temperature, NULLIF(lead_score, 0) AS lscore
    INTO l FROM public.leads WHERE id = p_id;
  -- Leads convertidas, fundidas ou arquivadas saem da avaliação
  IF l.id IS NULL OR l.archived_at IS NOT NULL OR l.status IN ('completed','merged')
     OR concat_ws(' ', l.name, l.email) ~* '(mailer-daemon|mail delivery|delivery status|postmaster|no-?reply|undeliverable)' THEN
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

  v_ai := public.r360_ai_signal(NULL, p_id);
  inds := inds || public.r360_ind('interesse', 'sinal_ia', (v_ai->>'sub')::numeric, v_ai->>'text', v_ai->'evidence');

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

-- Recalcula contactos e leads com conversas analisadas nos últimos 90 dias
INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
SELECT DISTINCT 'contact', c.contact_id, c.workspace_id FROM public.conversations c
WHERE c.contact_id IS NOT NULL AND c.ai_analysis_at > now() - interval '90 days' AND public.r360_enabled(c.workspace_id)
ON CONFLICT DO NOTHING;
INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
SELECT DISTINCT 'lead', c.lead_id, c.workspace_id FROM public.conversations c
WHERE c.lead_id IS NOT NULL AND c.ai_analysis_at > now() - interval '90 days' AND public.r360_enabled(c.workspace_id)
ON CONFLICT DO NOTHING;
