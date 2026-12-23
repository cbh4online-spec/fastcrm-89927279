REVOKE SELECT ON public.proposal_items FROM anon;
GRANT SELECT (id, proposal_id, name, description, quantity, unit_price, total_price, is_enabled, position, created_at)
  ON public.proposal_items TO anon;
COMMENT ON TABLE public.proposal_items IS 'Visitantes sem sessão só leem colunas de apresentação das linhas de propostas publicadas; custos e comissões (cost_snapshot, operational_cost_snapshot, commission_pct_snapshot, bundle_snapshot) nunca são públicos.';