-- Cliente 360º — fase 2: vendedores (lista de vendedores, pelos clientes atribuídos)
-- e gestores de conta (membro responsável pelas empresas, pela carteira).
-- Cada pessoa vê sempre a sua avaliação; a equipa só é vista por quem a gere (perfil comercial ≠ vendedor, owner, admin).
-- Pessoas não geram alertas nem notificações.

ALTER TABLE public.r360_models DROP CONSTRAINT IF EXISTS r360_models_entity_type_check;
ALTER TABLE public.r360_models ADD CONSTRAINT r360_models_entity_type_check CHECK (entity_type IN ('contact','company','lead','seller','manager'));
ALTER TABLE public.r360_scores DROP CONSTRAINT IF EXISTS r360_scores_entity_type_check;
ALTER TABLE public.r360_scores ADD CONSTRAINT r360_scores_entity_type_check CHECK (entity_type IN ('contact','company','lead','seller','manager'));
ALTER TABLE public.r360_dirty DROP CONSTRAINT IF EXISTS r360_dirty_entity_type_check;
ALTER TABLE public.r360_dirty ADD CONSTRAINT r360_dirty_entity_type_check CHECK (entity_type IN ('contact','company','lead','seller','manager'));

-- Põe na fila o gestor de conta (membro responsável) e o vendedor de uma conta
CREATE OR REPLACE FUNCTION public.r360_enqueue_people(p_workspace uuid, p_owner uuid, p_rep uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_member uuid;
BEGIN
  IF p_owner IS NOT NULL THEN
    SELECT id INTO v_member FROM public.workspace_members WHERE workspace_id = p_workspace AND user_id = p_owner LIMIT 1;
    PERFORM public.r360_enqueue('manager', v_member, p_workspace);
  END IF;
  IF p_rep IS NOT NULL THEN PERFORM public.r360_enqueue('seller', p_rep, p_workspace); END IF;
END $$;

-- ─── Vendedor (sales_reps): avaliado pelos clientes que lhe estão atribuídos ──

CREATE OR REPLACE FUNCTION public.r360_compute_seller(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  s record;
  inds jsonb := '[]'::jsonb;
  v_companies uuid[]; v_contacts uuid[]; v_n_customers int;
  v_rev90 numeric; v_rev90_ly numeric; v_rev_prev90 numeric; v_target numeric; v_reps int;
  v_open_value numeric; v_new_opps int; v_has_opps boolean; v_won int; v_lost int;
  v_active int; v_buyers24 int; v_touched int; v_new_customers int; v_unans int; v_overdue int;
BEGIN
  SELECT id, workspace_id, name, user_id, is_active INTO s FROM public.sales_reps WHERE id = p_id;
  IF s.id IS NULL OR s.is_active IS FALSE THEN
    DELETE FROM public.r360_scores WHERE entity_type = 'seller' AND entity_id = p_id;
    RETURN;
  END IF;
  SELECT COALESCE(array_agg(id), '{}') INTO v_companies FROM public.companies WHERE sales_rep_id = p_id AND deleted_at IS NULL;
  SELECT COALESCE(array_agg(id), '{}') INTO v_contacts FROM public.contacts WHERE sales_rep_id = p_id AND deleted_at IS NULL
    AND (company_id IS NULL OR NOT company_id = ANY(v_companies));
  v_n_customers := cardinality(v_companies) + cardinality(v_contacts);
  IF v_n_customers = 0 THEN
    DELETE FROM public.r360_scores WHERE entity_type = 'seller' AND entity_id = p_id;
    RETURN;
  END IF;

  -- Faturação dos clientes do vendedor
  DROP TABLE IF EXISTS pg_temp.r360_tmp_inv;
  CREATE TEMP TABLE r360_tmp_inv (customer uuid, issue_date date, total numeric) ON COMMIT DROP;
  INSERT INTO r360_tmp_inv
  SELECT COALESCE(i.company_id, ct.company_id, i.contact_id), i.issue_date, i.total
  FROM public.invoices i LEFT JOIN public.contacts ct ON ct.id = i.contact_id
  WHERE i.workspace_id = s.workspace_id AND i.status NOT IN ('draft','cancelled','failed') AND i.issue_date >= current_date - 730
    AND (i.company_id = ANY(v_companies) OR i.contact_id = ANY(v_contacts) OR ct.company_id = ANY(v_companies));

  -- Resultado
  SELECT COALESCE(sum(total) FILTER (WHERE issue_date >= current_date - 90), 0),
         COALESCE(sum(total) FILTER (WHERE issue_date BETWEEN current_date - 455 AND current_date - 365), 0),
         COALESCE(sum(total) FILTER (WHERE issue_date BETWEEN current_date - 180 AND current_date - 91), 0)
    INTO v_rev90, v_rev90_ly, v_rev_prev90 FROM r360_tmp_inv;
  inds := inds || public.r360_ind('resultado', 'faturacao_90d',
    CASE WHEN v_rev90_ly > 0 THEN public.r360_lin(v_rev90 / v_rev90_ly, 1.1, 0.6)
         WHEN v_rev_prev90 > 0 THEN public.r360_lin(v_rev90 / v_rev_prev90, 1.1, 0.6) END,
    'Faturação de ' || public.r360_eur(v_rev90) || ' nos últimos 90 dias' ||
    CASE WHEN v_rev90_ly > 0 THEN ' (' || round(100 * v_rev90 / v_rev90_ly) || '% do mesmo período do ano passado)'
         WHEN v_rev_prev90 > 0 THEN ' (' || round(100 * v_rev90 / v_rev_prev90) || '% dos 90 dias anteriores)' ELSE '' END);
  SELECT sum(revenue_target) INTO v_target FROM public.sales_goals
    WHERE workspace_id = s.workspace_id AND month >= date_trunc('month', current_date - 90)::date AND month <= current_date;
  SELECT count(*) INTO v_reps FROM public.sales_reps WHERE workspace_id = s.workspace_id AND is_active IS NOT FALSE;
  inds := inds || public.r360_ind('resultado', 'objetivo',
    CASE WHEN COALESCE(v_target, 0) > 0 AND v_reps > 0 THEN public.r360_lin(v_rev90 / (v_target / v_reps), 1, 0.4) END,
    CASE WHEN COALESCE(v_target, 0) > 0 AND v_reps > 0 THEN round(100 * v_rev90 / (v_target / v_reps)) || '% da sua parte do objetivo da equipa'
         ELSE 'Sem objetivo definido para a equipa' END);

  -- Pipeline
  SELECT count(*) > 0, COALESCE(sum(value) FILTER (WHERE status = 'open'), 0),
         count(*) FILTER (WHERE created_at > now() - interval '30 days'),
         count(*) FILTER (WHERE status = 'won' AND updated_at > now() - interval '180 days'),
         count(*) FILTER (WHERE status = 'lost' AND updated_at > now() - interval '180 days')
    INTO v_has_opps, v_open_value, v_new_opps, v_won, v_lost
    FROM public.opportunities WHERE company_id = ANY(v_companies) OR contact_id = ANY(v_contacts);
  inds := inds || public.r360_ind('pipeline', 'pipeline_cobertura',
    CASE WHEN v_has_opps AND v_rev90 > 0 THEN public.r360_lin(v_open_value / v_rev90, 1.5, 0.2) WHEN v_has_opps THEN CASE WHEN v_open_value > 0 THEN 70 ELSE 20 END END,
    'Oportunidades abertas: ' || public.r360_eur(v_open_value));
  inds := inds || public.r360_ind('pipeline', 'novas_oportunidades', CASE WHEN v_has_opps THEN least(100, v_new_opps * 34) END,
    public.r360_plural(v_new_opps, 'oportunidade nova', 'oportunidades novas') || ' nos últimos 30 dias');

  -- Conversão
  SELECT count(DISTINCT customer) FILTER (WHERE issue_date >= current_date - 365), count(DISTINCT customer),
         count(DISTINCT customer) FILTER (WHERE customer NOT IN (SELECT customer FROM r360_tmp_inv WHERE issue_date < current_date - 90) AND issue_date >= current_date - 90)
    INTO v_active, v_buyers24, v_new_customers FROM r360_tmp_inv;
  inds := inds || public.r360_ind('conversao', 'clientes_ativos', CASE WHEN v_buyers24 > 0 THEN public.r360_lin(v_active::numeric / v_buyers24, 0.8, 0.3) END,
    v_active || ' de ' || public.r360_plural(v_buyers24, 'cliente', 'clientes') || ' com compras nos últimos 12 meses');
  inds := inds || public.r360_ind('conversao', 'taxa_ganho', CASE WHEN v_won + v_lost >= 3 THEN public.r360_lin(v_won::numeric / (v_won + v_lost), 0.5, 0.1) END,
    CASE WHEN v_won + v_lost >= 3 THEN 'Ganhou ' || v_won || ' de ' || (v_won + v_lost) || ' oportunidades decididas em 6 meses' ELSE 'Poucas oportunidades decididas para medir' END);

  -- Atividade
  SELECT count(*) INTO v_touched FROM (
    SELECT id FROM public.contacts WHERE (id = ANY(v_contacts) OR company_id = ANY(v_companies))
      AND greatest(last_contact_at, last_email_at, last_call_at) > now() - interval '30 days'
    UNION SELECT customer FROM r360_tmp_inv WHERE issue_date >= current_date - 30) t;
  inds := inds || public.r360_ind('atividade', 'clientes_contactados', public.r360_lin(least(v_touched, v_n_customers)::numeric / v_n_customers, 0.5, 0.05),
    least(v_touched, v_n_customers) || ' de ' || public.r360_plural(v_n_customers, 'cliente', 'clientes') || ' com interação nos últimos 30 dias');
  inds := inds || public.r360_ind('atividade', 'novos_clientes', CASE WHEN v_buyers24 > 0 THEN CASE WHEN v_new_customers > 0 THEN 100 ELSE 40 END END,
    public.r360_plural(v_new_customers, 'cliente novo', 'clientes novos') || ' nos últimos 90 dias');

  -- Rapidez (só para vendedores com acesso ao FastCRM)
  IF s.user_id IS NOT NULL THEN
    SELECT count(*) INTO v_unans FROM public.conversations
      WHERE workspace_id = s.workspace_id AND (contact_id = ANY(v_contacts) OR company_id = ANY(v_companies) OR assigned_to = s.user_id)
        AND last_message_direction = 'inbound' AND last_message_at < now() - interval '24 hours'
        AND COALESCE(status, '') NOT IN ('closed','resolved','archived');
    SELECT count(*) INTO v_overdue FROM public.tasks
      WHERE workspace_id = s.workspace_id AND assigned_to = s.user_id AND status = 'pending' AND due_at < now();
  END IF;
  inds := inds || public.r360_ind('rapidez', 'conversas_pendentes', CASE WHEN s.user_id IS NOT NULL THEN 100 - 20 * v_unans END,
    CASE WHEN s.user_id IS NULL THEN 'Sem acesso ao FastCRM: não se mede' WHEN v_unans = 0 THEN 'Nenhuma conversa à espera de resposta' ELSE public.r360_plural(v_unans, 'conversa', 'conversas') || ' à espera de resposta há mais de 24 h' END);
  inds := inds || public.r360_ind('rapidez', 'tarefas_atrasadas', CASE WHEN s.user_id IS NOT NULL THEN 100 - 10 * v_overdue END,
    CASE WHEN s.user_id IS NULL THEN 'Sem acesso ao FastCRM: não se mede' WHEN v_overdue = 0 THEN 'Sem tarefas em atraso' ELSE public.r360_plural(v_overdue, 'tarefa em atraso', 'tarefas em atraso') END);

  PERFORM public.r360_finalize(s.workspace_id, 'seller', p_id, s.name, s.user_id, inds);
END $$;

-- ─── Gestor de conta (membro responsável): avaliado pela carteira ──────────────

CREATE OR REPLACE FUNCTION public.r360_compute_manager(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  m record; v_name text;
  inds jsonb := '[]'::jsonb;
  v_companies uuid[]; v_n int;
  v_avg numeric; v_scored int; v_risk int; v_worst uuid;
  v_kept int; v_base int; v_rev_kept numeric; v_rev_base numeric;
  v_rev12 numeric; v_rev_prev numeric; v_new int;
  v_covered int; v_overdue int;
  v_alerts int; v_handled int; v_stale int;
BEGIN
  SELECT id, workspace_id, user_id INTO m FROM public.workspace_members WHERE id = p_id;
  IF m.id IS NULL THEN
    DELETE FROM public.r360_scores WHERE entity_type = 'manager' AND entity_id = p_id;
    RETURN;
  END IF;
  SELECT COALESCE(array_agg(id), '{}') INTO v_companies FROM public.companies
    WHERE workspace_id = m.workspace_id AND assigned_to = m.user_id AND deleted_at IS NULL;
  v_n := cardinality(v_companies);
  IF v_n = 0 THEN
    DELETE FROM public.r360_scores WHERE entity_type = 'manager' AND entity_id = p_id;
    RETURN;
  END IF;
  SELECT COALESCE(NULLIF(full_name, ''), email) INTO v_name FROM public.profiles WHERE user_id = m.user_id LIMIT 1;

  DROP TABLE IF EXISTS pg_temp.r360_tmp_inv;
  CREATE TEMP TABLE r360_tmp_inv (customer uuid, issue_date date, total numeric) ON COMMIT DROP;
  INSERT INTO r360_tmp_inv
  SELECT COALESCE(i.company_id, ct.company_id), i.issue_date, i.total
  FROM public.invoices i LEFT JOIN public.contacts ct ON ct.id = i.contact_id
  WHERE i.workspace_id = m.workspace_id AND i.status NOT IN ('draft','cancelled','failed') AND i.issue_date >= current_date - 730
    AND (i.company_id = ANY(v_companies) OR ct.company_id = ANY(v_companies));

  -- Saúde da carteira: nota média pesada pela faturação, e quantas contas em risco
  SELECT sum(s.score * w.weight) / NULLIF(sum(w.weight), 0), count(*), count(*) FILTER (WHERE s.state = 'risco'),
         (array_agg(s.entity_id ORDER BY s.score))[1]
    INTO v_avg, v_scored, v_risk, v_worst
    FROM public.r360_scores s
    JOIN LATERAL (SELECT 1 + COALESCE((SELECT sum(total) FROM r360_tmp_inv WHERE customer = s.entity_id AND issue_date >= current_date - 365), 0) AS weight) w ON true
    WHERE s.entity_type = 'company' AND s.entity_id = ANY(v_companies) AND s.state <> 'sem_dados';
  inds := inds || public.r360_ind('saude_carteira', 'carteira_media', v_avg,
    CASE WHEN v_scored = 0 THEN 'Nenhuma conta com dados suficientes' ELSE 'Nota média de ' || public.r360_plural(v_scored, 'conta avaliada', 'contas avaliadas') || ': ' || round(v_avg) END,
    CASE WHEN v_worst IS NOT NULL THEN jsonb_build_object('type','company','id',v_worst) END);
  inds := inds || public.r360_ind('saude_carteira', 'carteira_risco', CASE WHEN v_scored > 0 THEN public.r360_lin(v_risk::numeric / v_scored, 0, 0.3) END,
    v_risk || ' de ' || public.r360_plural(v_scored, 'conta', 'contas') || ' em risco');

  -- Retenção: quem comprou no ano anterior voltou a comprar?
  SELECT count(DISTINCT customer) FILTER (WHERE issue_date < current_date - 365) INTO v_base FROM r360_tmp_inv;
  SELECT count(*) INTO v_kept FROM (
    SELECT customer FROM r360_tmp_inv GROUP BY customer
    HAVING bool_or(issue_date < current_date - 365) AND bool_or(issue_date >= current_date - 365)) k;
  SELECT COALESCE(sum(total) FILTER (WHERE issue_date >= current_date - 365), 0), COALESCE(sum(total) FILTER (WHERE issue_date < current_date - 365), 0)
    INTO v_rev_kept, v_rev_base FROM r360_tmp_inv
    WHERE customer IN (SELECT customer FROM r360_tmp_inv WHERE issue_date < current_date - 365);
  inds := inds || public.r360_ind('retencao', 'retencao_clientes', CASE WHEN v_base > 0 THEN public.r360_lin(v_kept::numeric / v_base, 0.95, 0.6) END,
    CASE WHEN v_base > 0 THEN v_kept || ' de ' || public.r360_plural(v_base, 'cliente do ano passado', 'clientes do ano passado') || CASE WHEN v_kept = 1 THEN ' voltou' ELSE ' voltaram' END || ' a comprar' ELSE 'Sem histórico do ano passado' END);
  inds := inds || public.r360_ind('retencao', 'retencao_faturacao', CASE WHEN v_rev_base > 0 THEN public.r360_lin(v_rev_kept / v_rev_base, 1.05, 0.6) END,
    CASE WHEN v_rev_base > 0 THEN 'Esses clientes faturaram ' || round(100 * v_rev_kept / v_rev_base) || '% do ano anterior' ELSE 'Sem faturação do ano passado para comparar' END);

  -- Crescimento
  SELECT COALESCE(sum(total) FILTER (WHERE issue_date >= current_date - 365), 0), COALESCE(sum(total) FILTER (WHERE issue_date < current_date - 365), 0)
    INTO v_rev12, v_rev_prev FROM r360_tmp_inv;
  SELECT count(*) INTO v_new FROM (SELECT customer FROM r360_tmp_inv GROUP BY customer HAVING min(issue_date) >= current_date - 365) n;
  inds := inds || public.r360_ind('crescimento', 'crescimento_carteira', CASE WHEN v_rev_prev > 0 THEN public.r360_lin(v_rev12 / v_rev_prev, 1.15, 0.8) END,
    'Faturação da carteira: ' || public.r360_eur(v_rev12) || ' em 12 meses' ||
    CASE WHEN v_rev_prev > 0 THEN ' (' || round(100 * v_rev12 / v_rev_prev) || '% do ano anterior)' ELSE '' END);
  inds := inds || public.r360_ind('crescimento', 'novos_clientes', CASE WHEN v_rev12 > 0 OR v_rev_prev > 0 THEN least(100, 40 + v_new * 20) END,
    public.r360_plural(v_new, 'cliente novo', 'clientes novos') || ' nos últimos 12 meses');

  -- Cobertura: acompanha todas as contas?
  SELECT count(*) INTO v_covered FROM unnest(v_companies) c(id)
  WHERE EXISTS (SELECT 1 FROM public.contacts ct WHERE ct.company_id = c.id AND greatest(ct.last_contact_at, ct.last_email_at, ct.last_call_at) > now() - interval '45 days')
     OR EXISTS (SELECT 1 FROM r360_tmp_inv WHERE customer = c.id AND issue_date >= current_date - 45)
     OR EXISTS (SELECT 1 FROM public.tasks t WHERE t.related_type = 'company' AND t.related_id = c.id AND t.status = 'completed' AND t.updated_at > now() - interval '45 days');
  inds := inds || public.r360_ind('cobertura', 'contas_acompanhadas', public.r360_lin(v_covered::numeric / v_n, 0.8, 0.2),
    v_covered || ' de ' || public.r360_plural(v_n, 'conta', 'contas') || ' com interação nos últimos 45 dias');
  SELECT count(*) INTO v_overdue FROM public.tasks WHERE workspace_id = m.workspace_id AND assigned_to = m.user_id AND status = 'pending' AND due_at < now();
  inds := inds || public.r360_ind('cobertura', 'tarefas_atrasadas', 100 - 10 * v_overdue,
    CASE WHEN v_overdue = 0 THEN 'Sem tarefas em atraso' ELSE public.r360_plural(v_overdue, 'tarefa em atraso', 'tarefas em atraso') END);

  -- Reação ao risco: age quando há alerta?
  SELECT count(*), count(*) FILTER (WHERE status IN ('tratado','resolvido')),
         count(*) FILTER (WHERE status = 'aberto' AND created_at < now() - interval '7 days')
    INTO v_alerts, v_handled, v_stale
    FROM public.r360_alerts WHERE entity_type = 'company' AND entity_id = ANY(v_companies) AND created_at > now() - interval '180 days';
  inds := inds || public.r360_ind('reacao_risco', 'alertas_tratados', CASE WHEN v_alerts > 0 THEN 100 * v_handled::numeric / v_alerts END,
    CASE WHEN v_alerts = 0 THEN 'Sem alertas nos últimos 6 meses' ELSE v_handled || ' de ' || public.r360_plural(v_alerts, 'alerta tratado', 'alertas tratados') END);
  inds := inds || public.r360_ind('reacao_risco', 'alertas_parados', CASE WHEN v_alerts > 0 THEN 100 - 34 * v_stale END,
    CASE WHEN v_stale = 0 THEN 'Nenhum alerta parado há mais de 7 dias' ELSE public.r360_plural(v_stale, 'alerta parado', 'alertas parados') || ' há mais de 7 dias' END);

  PERFORM public.r360_finalize(m.workspace_id, 'manager', p_id, v_name, m.user_id, inds);
END $$;

CREATE OR REPLACE FUNCTION public.r360_default_weights(p_type text)
RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_type
    WHEN 'contact' THEN '{"relacao":25,"valor":25,"compra":20,"satisfacao":15,"risco_financeiro":15}'::jsonb
    WHEN 'lead' THEN '{"encaixe":25,"interesse":25,"rapidez":20,"intencao":20,"frescura":10}'::jsonb
    WHEN 'seller' THEN '{"resultado":30,"pipeline":20,"conversao":20,"atividade":15,"rapidez":15}'::jsonb
    WHEN 'manager' THEN '{"saude_carteira":30,"retencao":25,"crescimento":20,"cobertura":15,"reacao_risco":10}'::jsonb
    ELSE '{"saude_contactos":25,"valor_conta":25,"cobertura":20,"expansao":15,"risco":15}'::jsonb
  END;
$$;

CREATE OR REPLACE FUNCTION public.r360_dimension_label(p_key text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_key
    WHEN 'relacao' THEN 'Relação' WHEN 'valor' THEN 'Valor' WHEN 'compra' THEN 'Compra'
    WHEN 'satisfacao' THEN 'Satisfação' WHEN 'risco_financeiro' THEN 'Risco financeiro'
    WHEN 'saude_contactos' THEN 'Saúde dos contactos' WHEN 'valor_conta' THEN 'Valor da conta'
    WHEN 'cobertura' THEN 'Cobertura' WHEN 'expansao' THEN 'Expansão' WHEN 'risco' THEN 'Risco'
    WHEN 'encaixe' THEN 'Encaixe' WHEN 'interesse' THEN 'Interesse' WHEN 'rapidez' THEN 'Rapidez'
    WHEN 'intencao' THEN 'Intenção' WHEN 'frescura' THEN 'Frescura'
    WHEN 'resultado' THEN 'Resultado' WHEN 'pipeline' THEN 'Pipeline' WHEN 'conversao' THEN 'Conversão' WHEN 'atividade' THEN 'Atividade'
    WHEN 'saude_carteira' THEN 'Saúde da carteira' WHEN 'retencao' THEN 'Retenção' WHEN 'crescimento' THEN 'Crescimento' WHEN 'reacao_risco' THEN 'Reação ao risco'
    ELSE p_key END;
$$;

CREATE OR REPLACE FUNCTION public.r360_action_for(p_key text, p_type text)
RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN p_key IN ('dias_sem_contacto','mensagens_30d','contactos_ativos') THEN '{"kind":"contactar","label":"Contactar hoje","task":"Retomar o contacto"}'::jsonb
    WHEN p_key = 'sem_resposta' THEN '{"kind":"responder","label":"Responder à conversa pendente","task":"Responder à conversa pendente"}'::jsonb
    WHEN p_key IN ('faturas_vencidas','dias_pagamento') THEN '{"kind":"cobrar","label":"Lembrar a fatura vencida","task":"Lembrar o pagamento da fatura vencida"}'::jsonb
    WHEN p_key IN ('ciclo_compra','tendencia_90d','faturacao_12m','crescimento') THEN '{"kind":"propor","label":"Propor nova compra","task":"Preparar proposta de nova compra"}'::jsonb
    WHEN p_key IN ('tickets_abertos','avaliacao_suporte','sentimento') THEN '{"kind":"resolver","label":"Resolver o que o incomoda","task":"Ligar para perceber e resolver a insatisfação"}'::jsonb
    WHEN p_key = 'renovacoes' THEN '{"kind":"renovar","label":"Preparar a renovação","task":"Preparar a renovação"}'::jsonb
    WHEN p_key IN ('contactos_parados','saude_media') THEN '{"kind":"contactar","label":"Reativar os contactos parados","task":"Reativar os contactos parados da conta"}'::jsonb
    WHEN p_key IN ('dias_sem_contacto_lead','temperatura','mensagens_lead') THEN '{"kind":"contactar","label":"Contactar hoje","task":"Contactar a lead"}'::jsonb
    WHEN p_key IN ('intencao_lead','probabilidade') THEN '{"kind":"proposta","label":"Enviar proposta","task":"Preparar e enviar proposta"}'::jsonb
    WHEN p_key IN ('idade_lead') THEN '{"kind":"qualificar","label":"Qualificar ou arquivar","task":"Qualificar a lead ou arquivar"}'::jsonb
    WHEN p_key IN ('icp','pare') THEN '{"kind":"qualificar","label":"Confirmar se encaixa","task":"Confirmar se a lead encaixa no cliente ideal"}'::jsonb
    WHEN p_key IN ('carteira_media','carteira_risco') THEN '{"kind":"rever","label":"Rever as contas em risco","task":"Rever as contas em risco da carteira"}'::jsonb
    WHEN p_key IN ('contas_acompanhadas','contas_paradas') THEN '{"kind":"contactar","label":"Planear contactos às contas paradas","task":"Planear contactos às contas paradas"}'::jsonb
    WHEN p_key IN ('tarefas_atrasadas') THEN '{"kind":"tarefas","label":"Pôr as tarefas em dia","task":"Pôr as tarefas em atraso em dia"}'::jsonb
    WHEN p_key IN ('alertas_tratados','alertas_parados') THEN '{"kind":"alertas","label":"Tratar os alertas pendentes","task":"Tratar os alertas 360º pendentes"}'::jsonb
    WHEN p_key IN ('retencao_clientes','retencao_faturacao') THEN '{"kind":"reativar","label":"Reativar os clientes que deixaram de comprar","task":"Reativar clientes que deixaram de comprar"}'::jsonb
    WHEN p_key IN ('faturacao_90d','objetivo','crescimento_carteira','novos_clientes') THEN '{"kind":"vender","label":"Focar nos clientes com potencial","task":"Rever clientes com potencial de compra"}'::jsonb
    WHEN p_key IN ('pipeline_cobertura','novas_oportunidades') THEN '{"kind":"pipeline","label":"Gerar novas oportunidades","task":"Gerar novas oportunidades"}'::jsonb
    WHEN p_key IN ('clientes_ativos','taxa_ganho') THEN '{"kind":"conversao","label":"Rever as oportunidades perdidas","task":"Rever as últimas oportunidades perdidas"}'::jsonb
    WHEN p_key IN ('clientes_contactados') THEN '{"kind":"contactar","label":"Contactar os clientes parados","task":"Contactar os clientes sem interação há 30 dias"}'::jsonb
    WHEN p_key IN ('conversas_pendentes') THEN '{"kind":"responder","label":"Responder às conversas pendentes","task":"Responder às conversas pendentes"}'::jsonb
    WHEN p_key = 'oportunidades' THEN '{"kind":"oportunidade","label":"Abrir uma oportunidade","task":"Identificar uma nova oportunidade"}'::jsonb
    ELSE '{"kind":"rever","label":"Rever a conta","task":"Rever a conta"}'::jsonb
  END;
$$;

CREATE OR REPLACE FUNCTION public.r360_finalize(p_workspace uuid, p_type text, p_id uuid, p_name text, p_owner uuid, p_inds jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  m record;
  v_weights jsonb;
  v_healthy int := 75;
  v_attention int := 50;
  v_dims jsonb := '[]'::jsonb;
  v_sum_w numeric := 0; v_sum_ws numeric := 0; v_sum_wc numeric := 0;
  d record;
  v_score int; v_conf numeric; v_level text; v_state text;
  v_up jsonb; v_down jsonb; v_trend int; v_verdict text; v_action jsonb;
  v_prev_state text;
  v_old int;
  v_label text := CASE p_type WHEN 'contact' THEN 'Contacto' WHEN 'lead' THEN 'Lead' WHEN 'seller' THEN 'Vendedor' WHEN 'manager' THEN 'Gestor de conta' ELSE 'Cliente' END;
  v_person boolean := p_type IN ('seller','manager');
BEGIN
  SELECT * INTO m FROM public.r360_models WHERE workspace_id = p_workspace AND entity_type = p_type;
  v_weights := COALESCE(m.weights, public.r360_default_weights(p_type));
  IF m.workspace_id IS NOT NULL THEN v_healthy := m.healthy_min; v_attention := m.attention_min; END IF;

  FOR d IN
    SELECT k AS dim, (v_weights->>k)::numeric AS w,
      (SELECT avg((i->>'sub')::numeric) FROM jsonb_array_elements(p_inds) i WHERE i->>'dim' = k AND i->>'sub' IS NOT NULL) AS s,
      (SELECT count(*) FILTER (WHERE i->>'sub' IS NOT NULL)::numeric / NULLIF(count(*),0) FROM jsonb_array_elements(p_inds) i WHERE i->>'dim' = k) AS c
    FROM jsonb_object_keys(v_weights) k
    ORDER BY (v_weights->>k)::numeric DESC, k
  LOOP
    v_sum_w := v_sum_w + d.w;
    v_sum_wc := v_sum_wc + d.w * COALESCE(d.c, 0);
    IF d.s IS NOT NULL THEN v_sum_ws := v_sum_ws + d.w * d.s; END IF;
    v_dims := v_dims || jsonb_build_object('key', d.dim, 'label', public.r360_dimension_label(d.dim), 'weight', d.w,
      'score', CASE WHEN d.s IS NULL THEN NULL ELSE round(d.s) END, 'coverage', round(COALESCE(d.c,0), 2),
      'indicators', (SELECT COALESCE(jsonb_agg(i), '[]'::jsonb) FROM jsonb_array_elements(p_inds) i WHERE i->>'dim' = d.dim));
  END LOOP;

  -- Peso com dados: só entra na média o que tem dados (um indicador sem dados não puxa a nota para zero)
  SELECT sum((x->>'weight')::numeric) INTO v_sum_w FROM jsonb_array_elements(v_dims) x WHERE x->>'score' IS NOT NULL;
  v_conf := CASE WHEN COALESCE((SELECT sum((v_weights->>k)::numeric) FROM jsonb_object_keys(v_weights) k), 0) = 0 THEN 0
                 ELSE v_sum_wc / (SELECT sum((v_weights->>k)::numeric) FROM jsonb_object_keys(v_weights) k) END;
  v_score := CASE WHEN COALESCE(v_sum_w, 0) = 0 THEN NULL ELSE round(v_sum_ws / v_sum_w) END;
  v_level := CASE WHEN v_conf > 0.7 THEN 'alta' WHEN v_conf >= 0.4 THEN 'media' ELSE 'baixa' END;
  v_state := CASE WHEN v_level = 'baixa' OR v_score IS NULL THEN 'sem_dados'
                  WHEN v_score >= v_healthy THEN 'saudavel' WHEN v_score >= v_attention THEN 'atencao' ELSE 'risco' END;

  -- Fatores: impacto = peso do indicador × afastamento do ponto neutro (60)
  WITH f AS (
    SELECT i, (v_weights->>(i->>'dim'))::numeric
              / (SELECT count(*) FROM jsonb_array_elements(p_inds) j WHERE j->>'dim' = i->>'dim' AND j->>'sub' IS NOT NULL)
              * ((i->>'sub')::numeric - 60) / 100 AS impact
    FROM jsonb_array_elements(p_inds) i WHERE i->>'sub' IS NOT NULL
  )
  SELECT
    COALESCE((SELECT jsonb_agg(x.i || jsonb_build_object('impact', round(x.impact, 1)) ORDER BY x.impact DESC) FROM (SELECT * FROM f WHERE (i->>'sub')::numeric >= 70 ORDER BY impact DESC LIMIT 3) x), '[]'::jsonb),
    COALESCE((SELECT jsonb_agg(x.i || jsonb_build_object('impact', round(x.impact, 1)) ORDER BY x.impact ASC) FROM (SELECT * FROM f WHERE (i->>'sub')::numeric < 50 ORDER BY impact ASC LIMIT 3) x), '[]'::jsonb)
  INTO v_up, v_down;

  SELECT s.score INTO v_old FROM public.r360_snapshots s
  WHERE s.entity_type = p_type AND s.entity_id = p_id AND s.day <= current_date - 30 AND s.score IS NOT NULL
  ORDER BY s.day DESC LIMIT 1;
  v_trend := CASE WHEN v_old IS NULL OR v_score IS NULL THEN NULL ELSE v_score - v_old END;

  v_verdict := CASE v_state
    WHEN 'sem_dados' THEN 'Pouca informação para avaliar: faltam ' || COALESCE((SELECT string_agg(lower(x->>'label'), ', ') FROM jsonb_array_elements(v_dims) x WHERE (x->>'coverage')::numeric = 0), 'dados') || '.'
    WHEN 'saudavel' THEN v_label || CASE WHEN p_type = 'lead' THEN ' quente' WHEN v_person THEN ' com bom desempenho' ELSE ' saudável' END || COALESCE(': ' || public.r360_lcfirst(v_up->0->>'text'), '') || '.'
    WHEN 'atencao' THEN v_label || CASE WHEN p_type = 'lead' THEN ' morna' WHEN v_person THEN ' a acompanhar' ELSE ' a precisar de atenção' END || COALESCE(': ' || public.r360_lcfirst(v_down->0->>'text'), '') || '.'
    ELSE v_label || CASE WHEN p_type = 'lead' THEN ' fria' WHEN v_person THEN ' a precisar de apoio' ELSE ' em risco' END || COALESCE(': ' || public.r360_lcfirst(v_down->0->>'text'), '') || '.'
  END;
  v_action := CASE
    WHEN v_state = 'sem_dados' THEN '{"kind":"contactar","label":"Registar o próximo contacto","task":"Fazer o primeiro contacto e registar no CRM"}'::jsonb
    WHEN jsonb_array_length(v_down) > 0 THEN public.r360_action_for(v_down->0->>'key', p_type) || jsonb_build_object('because', v_down->0->>'text')
    WHEN v_state = 'saudavel' AND v_person THEN '{"kind":"partilhar","label":"Partilhar o que está a resultar com a equipa","task":"Partilhar boas práticas com a equipa"}'::jsonb
    WHEN v_state = 'saudavel' AND p_type = 'lead' THEN '{"kind":"proposta","label":"Avançar para proposta","task":"Avançar a lead para proposta"}'::jsonb
    WHEN v_state = 'saudavel' THEN '{"kind":"expandir","label":"Pedir uma recomendação ou propor mais","task":"Pedir recomendação ou propor expansão"}'::jsonb
    ELSE public.r360_action_for('outro', p_type)
  END;

  SELECT state INTO v_prev_state FROM public.r360_scores WHERE entity_type = p_type AND entity_id = p_id;

  INSERT INTO public.r360_scores AS t (entity_type, entity_id, workspace_id, score, state, confidence, confidence_level, trend_30d, dimensions, factors, verdict, next_action, model, computed_at)
  VALUES (p_type, p_id, p_workspace, v_score, v_state, round(v_conf, 3), v_level, v_trend, v_dims,
          jsonb_build_object('up', v_up, 'down', v_down), v_verdict, v_action,
          jsonb_build_object('weights', v_weights, 'healthy_min', v_healthy, 'attention_min', v_attention, 'version', 1), now())
  ON CONFLICT (entity_type, entity_id) DO UPDATE SET
    workspace_id = EXCLUDED.workspace_id, score = EXCLUDED.score, state = EXCLUDED.state, confidence = EXCLUDED.confidence,
    confidence_level = EXCLUDED.confidence_level, trend_30d = EXCLUDED.trend_30d, dimensions = EXCLUDED.dimensions,
    factors = EXCLUDED.factors, verdict = EXCLUDED.verdict, next_action = EXCLUDED.next_action, model = EXCLUDED.model,
    computed_at = EXCLUDED.computed_at;

  INSERT INTO public.r360_snapshots (entity_type, entity_id, day, workspace_id, score, state, dimensions)
  VALUES (p_type, p_id, current_date, p_workspace, v_score, v_state,
          (SELECT COALESCE(jsonb_agg(x - 'indicators'), '[]'::jsonb) FROM jsonb_array_elements(v_dims) x))
  ON CONFLICT (entity_type, entity_id, day) DO UPDATE SET score = EXCLUDED.score, state = EXCLUDED.state, dimensions = EXCLUDED.dimensions;

  -- Alertas com memória: um alerta vivo por conta; depois de tratado, 30 dias de silêncio.
  IF p_type IN ('contact','company') AND v_state = 'risco' AND v_level <> 'baixa' AND COALESCE(v_prev_state, '') <> 'risco'
     AND NOT EXISTS (SELECT 1 FROM public.r360_alerts a WHERE a.entity_type = p_type AND a.entity_id = p_id AND a.kind = 'entrou_em_risco'
                     AND (a.status IN ('aberto','adiado') OR (a.status = 'tratado' AND a.handled_at > now() - interval '30 days'))) THEN
    INSERT INTO public.r360_alerts (workspace_id, entity_type, entity_id, kind, title, message, score)
    VALUES (p_workspace, p_type, p_id, 'entrou_em_risco', COALESCE(p_name, v_label) || ' entrou em risco', v_verdict, v_score)
    ON CONFLICT DO NOTHING;
    -- Sininho para o responsável, no máximo 5 por pessoa por dia
    IF p_owner IS NOT NULL AND (SELECT count(*) FROM public.admin_notifications n WHERE n.user_id = p_owner AND n.type = 'alert'
         AND n.metadata->>'source' = 'r360' AND n.created_at > now() - interval '1 day') < 5 THEN
      INSERT INTO public.admin_notifications (workspace_id, user_id, type, title, message, metadata)
      VALUES (p_workspace, p_owner, 'alert', COALESCE(p_name, v_label) || ' entrou em risco', v_verdict,
              jsonb_build_object('source', 'r360', 'entity_type', p_type, 'entity_id', p_id,
                'link', CASE p_type WHEN 'contact' THEN '/dashboard/contacts/' WHEN 'lead' THEN '/dashboard/leads/' ELSE '/dashboard/companies/' END || p_id));
    END IF;
  ELSIF v_state IN ('saudavel','atencao') THEN
    UPDATE public.r360_alerts SET status = 'resolvido', handled_at = now()
    WHERE entity_type = p_type AND entity_id = p_id AND status IN ('aberto','adiado');
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.r360_my_entities()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.contacts WHERE assigned_to = (SELECT auth.uid())
  UNION SELECT id FROM public.companies WHERE assigned_to = (SELECT auth.uid())
  UNION SELECT company_id FROM public.contacts WHERE assigned_to = (SELECT auth.uid()) AND company_id IS NOT NULL
  UNION SELECT id FROM public.leads WHERE assigned_to = (SELECT auth.uid())
  UNION SELECT id FROM public.workspace_members WHERE user_id = (SELECT auth.uid())
  UNION SELECT id FROM public.sales_reps WHERE user_id = (SELECT auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.r360_can_see(p_workspace uuid, p_type text, p_id uuid)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid := (SELECT auth.uid());
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT 1 FROM public.workspace_members WHERE workspace_id = p_workspace AND user_id = v_uid) THEN
    RETURN false;
  END IF;
  IF public.r360_sees_all(p_workspace) THEN RETURN true; END IF;
  IF p_type = 'contact' THEN
    RETURN EXISTS (SELECT 1 FROM public.contacts WHERE id = p_id AND workspace_id = p_workspace AND assigned_to = v_uid);
  END IF;
  IF p_type = 'manager' THEN
    RETURN EXISTS (SELECT 1 FROM public.workspace_members WHERE id = p_id AND workspace_id = p_workspace AND user_id = v_uid);
  END IF;
  IF p_type = 'seller' THEN
    RETURN EXISTS (SELECT 1 FROM public.sales_reps WHERE id = p_id AND workspace_id = p_workspace AND user_id = v_uid);
  END IF;
  IF p_type = 'lead' THEN
    RETURN EXISTS (SELECT 1 FROM public.leads WHERE id = p_id AND workspace_id = p_workspace AND assigned_to = v_uid);
  END IF;
  RETURN EXISTS (SELECT 1 FROM public.companies WHERE id = p_id AND workspace_id = p_workspace AND assigned_to = v_uid)
      OR EXISTS (SELECT 1 FROM public.contacts WHERE company_id = p_id AND workspace_id = p_workspace AND assigned_to = v_uid);
END $$;

CREATE OR REPLACE FUNCTION public.r360_process_dirty(p_limit int DEFAULT 300)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; n int := 0; v_company uuid; v_owner uuid; v_rep uuid;
BEGIN
  -- contactos primeiro: a nota da empresa usa a dos contactos
  FOR r IN
    DELETE FROM public.r360_dirty d
    WHERE (d.entity_type, d.entity_id) IN (
      SELECT entity_type, entity_id FROM public.r360_dirty
      ORDER BY CASE entity_type WHEN 'company' THEN 1 WHEN 'seller' THEN 2 WHEN 'manager' THEN 2 ELSE 0 END, queued_at LIMIT p_limit FOR UPDATE SKIP LOCKED)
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

CREATE OR REPLACE FUNCTION public.r360_nightly()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
  SELECT 'contact', c.id, c.workspace_id FROM public.contacts c WHERE c.deleted_at IS NULL AND public.r360_enabled(c.workspace_id)
  ON CONFLICT DO NOTHING;
  INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
  SELECT 'company', c.id, c.workspace_id FROM public.companies c WHERE c.deleted_at IS NULL AND public.r360_enabled(c.workspace_id)
  ON CONFLICT DO NOTHING;
  INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
  SELECT 'lead', l.id, l.workspace_id FROM public.leads l
  WHERE l.archived_at IS NULL AND l.status NOT IN ('completed','merged') AND public.r360_enabled(l.workspace_id)
  ON CONFLICT DO NOTHING;
  INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
  SELECT 'seller', s.id, s.workspace_id FROM public.sales_reps s WHERE public.r360_enabled(s.workspace_id)
  ON CONFLICT DO NOTHING;
  INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
  SELECT 'manager', m.id, m.workspace_id FROM public.workspace_members m WHERE public.r360_enabled(m.workspace_id)
  ON CONFLICT DO NOTHING;
  -- Leads que saíram (convertidas, fundidas, arquivadas): saem do painel
  DELETE FROM public.r360_scores s WHERE s.entity_type = 'lead' AND NOT EXISTS (
    SELECT 1 FROM public.leads l WHERE l.id = s.entity_id AND l.archived_at IS NULL AND l.status NOT IN ('completed','merged'));
  -- Módulo desligado: sai da fila e deixa de ser calculado (nada no CRM é alterado)
  DELETE FROM public.r360_dirty d WHERE NOT public.r360_enabled(d.workspace_id);
  -- Fotografias: diárias durante 24 meses, depois só a primeira de cada mês
  DELETE FROM public.r360_snapshots WHERE day < current_date - interval '24 months' AND extract(day FROM day) <> 1;
  -- Adiamentos que acabaram voltam a abrir
  UPDATE public.r360_alerts SET status = 'aberto', snoozed_until = NULL WHERE status = 'adiado' AND snoozed_until <= now();
END $$;

CREATE OR REPLACE FUNCTION public.r360_refresh(p_type text, p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_ws uuid;
BEGIN
  IF p_type = 'contact' THEN SELECT workspace_id INTO v_ws FROM public.contacts WHERE id = p_id;
  ELSIF p_type = 'company' THEN SELECT workspace_id INTO v_ws FROM public.companies WHERE id = p_id;
  ELSIF p_type = 'lead' THEN SELECT workspace_id INTO v_ws FROM public.leads WHERE id = p_id;
  ELSIF p_type = 'seller' THEN SELECT workspace_id INTO v_ws FROM public.sales_reps WHERE id = p_id;
  ELSIF p_type = 'manager' THEN SELECT workspace_id INTO v_ws FROM public.workspace_members WHERE id = p_id;
  ELSE RAISE EXCEPTION 'tipo inválido'; END IF;
  IF v_ws IS NULL OR NOT public.r360_can_see(v_ws, p_type, p_id) THEN RAISE EXCEPTION 'sem acesso'; END IF;
  IF NOT public.r360_enabled(v_ws) THEN RAISE EXCEPTION 'módulo Cliente 360º não está ativo'; END IF;
  IF p_type = 'contact' THEN PERFORM public.r360_compute_contact(p_id);
  ELSIF p_type = 'lead' THEN PERFORM public.r360_compute_lead(p_id);
  ELSIF p_type = 'seller' THEN PERFORM public.r360_compute_seller(p_id);
  ELSIF p_type = 'manager' THEN PERFORM public.r360_compute_manager(p_id);
  ELSE PERFORM public.r360_compute_company(p_id); END IF;
END $$;

REVOKE ALL ON FUNCTION public.r360_compute_seller(uuid), public.r360_compute_manager(uuid), public.r360_enqueue_people(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;

-- Primeiro cálculo das pessoas nas organizações com o módulo ativo
SELECT public.r360_nightly();
