-- Cliente 360º: corrige o cálculo dos contactos.
-- 1) support_tickets.status é um enum sem 'cancelled': a comparação falhava e nenhum contacto tinha nota.
-- 2) icp_fit_score = 0 é o valor por defeito (nunca calculado) e passa a contar como «sem dados».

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
  v_last := greatest(v_last, c.last_contact_at, c.last_email_at, c.last_call_at);
  v_days := CASE WHEN v_last IS NULL THEN NULL ELSE extract(epoch FROM now() - v_last) / 86400 END;
  inds := inds || public.r360_ind('relacao', 'dias_sem_contacto', public.r360_lin(v_days, 7, 90),
    CASE WHEN v_days IS NULL THEN 'Sem contactos registados' WHEN v_days < 1 THEN 'Contacto hoje' ELSE 'Último contacto há ' || floor(v_days) || ' dias' END);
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
  inds := inds || public.r360_ind('valor', 'oportunidades', CASE WHEN v_has_opps THEN CASE WHEN v_open_opps > 0 THEN 100 ELSE 40 END END,
    CASE WHEN v_open_opps > 0 THEN v_open_opps || ' oportunidade(s) aberta(s), ' || public.r360_eur(v_open_value) ELSE 'Sem oportunidades abertas' END);
  inds := inds || public.r360_ind('valor', 'icp', NULLIF(c.icp_fit_score, 0), 'Encaixe no cliente ideal: ' || COALESCE(NULLIF(c.icp_fit_score, 0)::text, '—'));

  -- Compra: ritmo habitual
  SELECT count(*), max(issue_date), (array_agg(id ORDER BY issue_date DESC))[1],
         CASE WHEN count(*) >= 2 THEN (max(issue_date) - min(issue_date))::numeric / (count(*) - 1) END
    INTO v_inv_count, v_last_buy, v_last_inv, v_gap
    FROM public.invoices WHERE contact_id = p_id AND status NOT IN ('draft','cancelled','failed') AND issue_date >= current_date - 730;
  inds := inds || public.r360_ind('compra', 'ciclo_compra',
    CASE WHEN v_inv_count = 0 THEN NULL
         WHEN v_gap IS NULL OR v_gap < 1 THEN public.r360_lin(current_date - v_last_buy, 60, 365)
         ELSE public.r360_lin((current_date - v_last_buy) / v_gap, 1, 3) END,
    CASE WHEN v_inv_count = 0 THEN 'Sem compras registadas'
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
    CASE WHEN COALESCE(v_open_tickets, 0) = 0 THEN 'Sem pedidos de suporte por resolver' ELSE v_open_tickets || ' pedido(s) de suporte por resolver' END,
    CASE WHEN v_ticket IS NOT NULL THEN jsonb_build_object('type','ticket','id',v_ticket) END);
  inds := inds || public.r360_ind('satisfacao', 'avaliacao_suporte', CASE WHEN v_rating IS NOT NULL THEN (v_rating - 1) / 4 * 100 END,
    'Avaliação do suporte: ' || COALESCE(round(v_rating, 1)::text || ' em 5', '—'));
  SELECT avg(CASE ai_sentiment WHEN 'positive' THEN 100 WHEN 'neutral' THEN 60 WHEN 'negative' THEN 0 END), count(ai_sentiment)
    INTO v_sent, v_sent_n FROM public.conversations WHERE contact_id = p_id AND ai_sentiment IN ('positive','neutral','negative') AND last_message_at > now() - interval '90 days';
  inds := inds || public.r360_ind('satisfacao', 'sentimento', CASE WHEN v_sent_n > 0 THEN v_sent END,
    CASE WHEN v_sent IS NULL THEN 'Sem conversas analisadas' WHEN v_sent >= 70 THEN 'Conversas recentes em tom positivo' WHEN v_sent >= 40 THEN 'Conversas recentes em tom neutro' ELSE 'Conversas recentes em tom negativo' END);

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

-- Recalcula já tudo nas organizações com o módulo ativo
SELECT public.r360_nightly();
