-- Cliente 360º — fase 2, critérios em falta:
-- 1) Ausências aprovadas no RH (hr_absences, leave_requests) com 5+ dias nos últimos 30 suspendem
--    atividade/rapidez (vendedor) e acompanhamento/reação ao risco (gestor de conta).
-- 2) A avaliação da equipa pode ser desligada (r360_settings.team_visible, ligada por defeito):
--    desligada, só owner/admin veem os colegas; cada pessoa continua a ver a sua.

CREATE OR REPLACE FUNCTION public.r360_absent_days(p_workspace uuid, p_user uuid, p_member uuid)
RETURNS int LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE n int := 0;
BEGIN
  IF p_user IS NULL AND p_member IS NULL THEN RETURN 0; END IF;
  WITH spans AS (
    SELECT a.start_date AS s, a.end_date AS e FROM public.hr_absences a
    LEFT JOIN public.hr_employees he ON he.id = a.employee_id
    WHERE a.workspace_id = p_workspace AND a.status = 'approved'
      AND ((p_member IS NOT NULL AND a.member_id = p_member) OR (p_user IS NOT NULL AND he.user_id = p_user))
      AND a.end_date >= current_date - 29 AND a.start_date <= current_date
    UNION ALL
    SELECT lr.start_date, lr.end_date FROM public.leave_requests lr
    WHERE lr.workspace_id = p_workspace AND lr.status = 'approved' AND p_user IS NOT NULL AND lr.user_id = p_user
      AND lr.end_date >= current_date - 29 AND lr.start_date <= current_date
  )
  SELECT count(DISTINCT d) INTO n
  FROM spans, generate_series(greatest(spans.s, current_date - 29), least(spans.e, current_date), interval '1 day') d;
  RETURN COALESCE(n, 0);
EXCEPTION WHEN undefined_table OR undefined_column THEN
  RETURN 0;
END $$;
REVOKE ALL ON FUNCTION public.r360_absent_days(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS public.r360_settings (
  workspace_id uuid PRIMARY KEY REFERENCES public.workspaces(id) ON DELETE CASCADE,
  team_visible boolean NOT NULL DEFAULT true,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.r360_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.r360_settings FROM PUBLIC, anon;
GRANT ALL ON public.r360_settings TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.r360_settings TO authenticated;
DROP POLICY IF EXISTS r360_settings_read ON public.r360_settings;
CREATE POLICY r360_settings_read ON public.r360_settings FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()));
DROP POLICY IF EXISTS r360_settings_write ON public.r360_settings;
CREATE POLICY r360_settings_write ON public.r360_settings FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = r360_settings.workspace_id AND wm.user_id = (SELECT auth.uid()) AND wm.role IN ('owner','admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = r360_settings.workspace_id AND wm.user_id = (SELECT auth.uid()) AND wm.role IN ('owner','admin')));

-- Organizações onde o utilizador vê a avaliação dos colegas
CREATE OR REPLACE FUNCTION public.r360_team_workspaces()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT wm.workspace_id FROM public.workspace_members wm
  LEFT JOIN public.r360_settings st ON st.workspace_id = wm.workspace_id
  WHERE wm.user_id = (SELECT auth.uid())
    AND (wm.role IN ('owner','admin') OR (wm.commercial_profile <> 'vendedor' AND COALESCE(st.team_visible, true)));
$$;
GRANT EXECUTE ON FUNCTION public.r360_team_workspaces() TO authenticated;

DROP POLICY IF EXISTS r360_scores_read ON public.r360_scores;
CREATE POLICY r360_scores_read ON public.r360_scores FOR SELECT TO authenticated
  USING ((entity_type NOT IN ('seller','manager') AND workspace_id IN (SELECT public.r360_full_workspaces()))
     OR (entity_type IN ('seller','manager') AND workspace_id IN (SELECT public.r360_team_workspaces()))
     OR (workspace_id IN (SELECT public.get_user_workspace_ids()) AND entity_id IN (SELECT public.r360_my_entities())));

DROP POLICY IF EXISTS r360_snapshots_read ON public.r360_snapshots;
CREATE POLICY r360_snapshots_read ON public.r360_snapshots FOR SELECT TO authenticated
  USING ((entity_type NOT IN ('seller','manager') AND workspace_id IN (SELECT public.r360_full_workspaces()))
     OR (entity_type IN ('seller','manager') AND workspace_id IN (SELECT public.r360_team_workspaces()))
     OR (workspace_id IN (SELECT public.get_user_workspace_ids()) AND entity_id IN (SELECT public.r360_my_entities())));

CREATE OR REPLACE FUNCTION public.r360_compute_seller(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  s record;
  inds jsonb := '[]'::jsonb;
  v_companies uuid[]; v_contacts uuid[]; v_n_customers int;
  v_rev90 numeric; v_rev90_ly numeric; v_rev_prev90 numeric; v_target numeric; v_reps int;
  v_open_value numeric; v_new_opps int; v_has_opps boolean; v_won int; v_lost int;
  v_active int; v_buyers24 int; v_touched int; v_new_customers int; v_unans int; v_overdue int;
  v_absent int; v_off boolean; v_off_text text;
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

  -- Ausências registadas (RH) suspendem atividade e rapidez
  v_absent := public.r360_absent_days(s.workspace_id, s.user_id, NULL);
  v_off := v_absent >= 5;
  v_off_text := 'Não medido: ' || public.r360_plural(v_absent, 'dia', 'dias') || ' de ausência nos últimos 30';

  -- Atividade
  SELECT count(*) INTO v_touched FROM (
    SELECT id FROM public.contacts WHERE (id = ANY(v_contacts) OR company_id = ANY(v_companies))
      AND greatest(last_contact_at, last_email_at, last_call_at) > now() - interval '30 days'
    UNION SELECT customer FROM r360_tmp_inv WHERE issue_date >= current_date - 30) t;
  inds := inds || public.r360_ind('atividade', 'clientes_contactados', CASE WHEN NOT v_off THEN public.r360_lin(least(v_touched, v_n_customers)::numeric / v_n_customers, 0.5, 0.05) END,
    CASE WHEN v_off THEN v_off_text ELSE least(v_touched, v_n_customers) || ' de ' || public.r360_plural(v_n_customers, 'cliente', 'clientes') || ' com interação nos últimos 30 dias' END);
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
  inds := inds || public.r360_ind('rapidez', 'conversas_pendentes', CASE WHEN s.user_id IS NOT NULL AND NOT v_off THEN 100 - 20 * v_unans END,
    CASE WHEN v_off THEN v_off_text WHEN s.user_id IS NULL THEN 'Sem acesso ao FastCRM: não se mede' WHEN v_unans = 0 THEN 'Nenhuma conversa à espera de resposta' ELSE public.r360_plural(v_unans, 'conversa', 'conversas') || ' à espera de resposta há mais de 24 h' END);
  inds := inds || public.r360_ind('rapidez', 'tarefas_atrasadas', CASE WHEN s.user_id IS NOT NULL AND NOT v_off THEN 100 - 10 * v_overdue END,
    CASE WHEN v_off THEN v_off_text WHEN s.user_id IS NULL THEN 'Sem acesso ao FastCRM: não se mede' WHEN v_overdue = 0 THEN 'Sem tarefas em atraso' ELSE public.r360_plural(v_overdue, 'tarefa em atraso', 'tarefas em atraso') END);

  PERFORM public.r360_finalize(s.workspace_id, 'seller', p_id, s.name, s.user_id, inds);
END $$;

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
  v_absent int; v_off boolean; v_off_text text;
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

  -- Ausências registadas (RH) suspendem acompanhamento e reação ao risco
  v_absent := public.r360_absent_days(m.workspace_id, m.user_id, m.id);
  v_off := v_absent >= 5;
  v_off_text := 'Não medido: ' || public.r360_plural(v_absent, 'dia', 'dias') || ' de ausência nos últimos 30';

  -- Cobertura: acompanha todas as contas?
  SELECT count(*) INTO v_covered FROM unnest(v_companies) c(id)
  WHERE EXISTS (SELECT 1 FROM public.contacts ct WHERE ct.company_id = c.id AND greatest(ct.last_contact_at, ct.last_email_at, ct.last_call_at) > now() - interval '45 days')
     OR EXISTS (SELECT 1 FROM r360_tmp_inv WHERE customer = c.id AND issue_date >= current_date - 45)
     OR EXISTS (SELECT 1 FROM public.tasks t WHERE t.related_type = 'company' AND t.related_id = c.id AND t.status = 'completed' AND t.updated_at > now() - interval '45 days');
  inds := inds || public.r360_ind('cobertura', 'contas_acompanhadas', CASE WHEN NOT v_off THEN public.r360_lin(v_covered::numeric / v_n, 0.8, 0.2) END,
    CASE WHEN v_off THEN v_off_text ELSE v_covered || ' de ' || public.r360_plural(v_n, 'conta', 'contas') || ' com interação nos últimos 45 dias' END);
  SELECT count(*) INTO v_overdue FROM public.tasks WHERE workspace_id = m.workspace_id AND assigned_to = m.user_id AND status = 'pending' AND due_at < now();
  inds := inds || public.r360_ind('cobertura', 'tarefas_atrasadas', CASE WHEN NOT v_off THEN 100 - 10 * v_overdue END,
    CASE WHEN v_off THEN v_off_text WHEN v_overdue = 0 THEN 'Sem tarefas em atraso' ELSE public.r360_plural(v_overdue, 'tarefa em atraso', 'tarefas em atraso') END);

  -- Reação ao risco: age quando há alerta?
  SELECT count(*), count(*) FILTER (WHERE status IN ('tratado','resolvido')),
         count(*) FILTER (WHERE status = 'aberto' AND created_at < now() - interval '7 days')
    INTO v_alerts, v_handled, v_stale
    FROM public.r360_alerts WHERE entity_type = 'company' AND entity_id = ANY(v_companies) AND created_at > now() - interval '180 days';
  inds := inds || public.r360_ind('reacao_risco', 'alertas_tratados', CASE WHEN v_alerts > 0 AND NOT v_off THEN 100 * v_handled::numeric / v_alerts END,
    CASE WHEN v_alerts = 0 THEN 'Sem alertas nos últimos 6 meses' ELSE v_handled || ' de ' || public.r360_plural(v_alerts, 'alerta tratado', 'alertas tratados') END);
  inds := inds || public.r360_ind('reacao_risco', 'alertas_parados', CASE WHEN v_alerts > 0 AND NOT v_off THEN 100 - 34 * v_stale END,
    CASE WHEN v_stale = 0 THEN 'Nenhum alerta parado há mais de 7 dias' ELSE public.r360_plural(v_stale, 'alerta parado', 'alertas parados') || ' há mais de 7 dias' END);

  PERFORM public.r360_finalize(m.workspace_id, 'manager', p_id, v_name, m.user_id, inds);
END $$;

-- Recalcula a equipa nas organizações com o módulo ativo
INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
SELECT 'seller', s.id, s.workspace_id FROM public.sales_reps s WHERE public.r360_enabled(s.workspace_id)
ON CONFLICT DO NOTHING;
INSERT INTO public.r360_dirty (entity_type, entity_id, workspace_id)
SELECT 'manager', m.id, m.workspace_id FROM public.workspace_members m WHERE public.r360_enabled(m.workspace_id)
ON CONFLICT DO NOTHING;
