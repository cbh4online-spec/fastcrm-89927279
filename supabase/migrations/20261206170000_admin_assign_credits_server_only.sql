-- Segurança: admin_assign_credits verificava o super admin a partir de p_admin_user_id, um
-- valor enviado pelo navegador. Qualquer utilizador autenticado podia passar o id de um super
-- admin e atribuir créditos a qualquer workspace. Agora:
--  * só o servidor (service_role) pode executar a função — o navegador usa a edge function
--    admin-assign-credits, que valida a sessão e o super admin a partir do JWT;
--  * mesmo assim, a função volta a exigir super admin (do JWT quando existe, ou o id que a
--    edge function já validou), mantendo a assinatura para não partir chamadas existentes.

CREATE OR REPLACE FUNCTION public.admin_assign_credits(
  p_workspace_id UUID,
  p_admin_user_id UUID,
  p_credits_amount INTEGER,
  p_description TEXT DEFAULT 'Créditos atribuídos manualmente pelo admin',
  p_module TEXT DEFAULT 'admin'
)
RETURNS TABLE(success BOOLEAN, new_balance INTEGER, message TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_balance INTEGER;
  v_direction TEXT;
  v_actor UUID;
BEGIN
  -- Quem pede: o utilizador da sessão; só o service role (edge function) pode indicar outro.
  IF coalesce(auth.role(), '') = 'service_role' THEN
    v_actor := p_admin_user_id;
  ELSE
    v_actor := auth.uid();
  END IF;

  IF v_actor IS NULL OR NOT public.is_super_admin(v_actor) THEN
    RETURN QUERY SELECT false, 0, 'Permissão negada: apenas super admins podem atribuir créditos'::TEXT;
    RETURN;
  END IF;

  IF p_credits_amount IS NULL OR p_credits_amount = 0 THEN
    RETURN QUERY SELECT false, 0, 'A quantidade de créditos não pode ser zero'::TEXT;
    RETURN;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.workspaces WHERE id = p_workspace_id) THEN
    RETURN QUERY SELECT false, 0, 'Workspace não encontrado'::TEXT;
    RETURN;
  END IF;

  v_direction := CASE WHEN p_credits_amount > 0 THEN 'credit' ELSE 'debit' END;

  INSERT INTO public.credit_wallets (workspace_id, balance)
  VALUES (p_workspace_id, GREATEST(p_credits_amount, 0))
  ON CONFLICT (workspace_id)
  DO UPDATE SET
    balance = public.credit_wallets.balance + p_credits_amount,
    updated_at = now()
  RETURNING balance INTO v_new_balance;

  IF v_new_balance < 0 THEN
    RAISE EXCEPTION 'O saldo não pode ficar negativo. Saldo atual insuficiente.';
  END IF;

  INSERT INTO public.credit_ledger (
    workspace_id, user_id, action_key, module, credits_amount,
    direction, status, description, metadata
  ) VALUES (
    p_workspace_id, v_actor, 'admin_manual_assign', p_module,
    ABS(p_credits_amount), v_direction, 'completed', p_description,
    jsonb_build_object('admin_user_id', v_actor, 'manual', true)
  );

  RETURN QUERY SELECT true, v_new_balance, ('Créditos atribuídos com sucesso. Novo saldo: ' || v_new_balance)::TEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_assign_credits(UUID, UUID, INTEGER, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_assign_credits(UUID, UUID, INTEGER, TEXT, TEXT) TO service_role;
