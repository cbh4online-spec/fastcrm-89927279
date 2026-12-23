-- 0251 — Credenciais de pagamento só no servidor (Ifthenpay e Stripe)
--
-- Antes: o ecrã de definições lia ifthenpay_settings e workspace_stripe_config com
-- select("*"), por isso as chaves Ifthenpay (mb_key, mbway_key, cc_key, payshop_key,
-- pix_key, anti_phishing_key) e os segredos Stripe (sk_..., whsec_...) chegavam ao
-- browser de qualquer owner/admin do workspace. As colunas *_encrypted da Stripe
-- guardam o valor tal como foi escrito (não há cifra).
--
-- Depois:
--   * anon/authenticated deixam de poder LER as colunas secretas (privilégio por
--     coluna). As restantes colunas continuam legíveis nas mesmas condições de RLS.
--   * Os segredos continuam a poder ser ESCRITOS pelo admin (o valor só viaja do
--     browser para a base, nunca de volta), exceto a anti_phishing_key, que passa a
--     ser gerada só no servidor.
--   * payment_credentials_status() devolve só «configurado» + últimos 4 caracteres.
--   * ifthenpay_rotate_anti_phishing_key() gera a nova chave no servidor e devolve-a
--     uma única vez, para o admin a colar no backoffice Ifthenpay.
--   * Os registos de callback já gravados deixam de guardar a chave anti-phishing.
--
-- As edge functions usam service_role e não são afetadas.
-- Idempotente: pode ser corrido mais de uma vez.

-- ── 1. Privilégios por coluna ───────────────────────────────────────────────
-- As listas de colunas legíveis são lidas da base (information_schema), para
-- não esconder colunas que existam em produção e não estejam nas migrações.
DO $$
DECLARE
  readable text;
  writable text;
BEGIN
  -- ifthenpay_settings
  SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position) INTO readable
    FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'ifthenpay_settings'
     AND column_name NOT IN ('mb_key','mbway_key','cc_key','payshop_key','pix_key','anti_phishing_key');
  SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position) INTO writable
    FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'ifthenpay_settings'
     AND column_name NOT IN ('id','anti_phishing_key','created_at','updated_at');

  EXECUTE 'REVOKE SELECT, INSERT, UPDATE ON public.ifthenpay_settings FROM anon, authenticated';
  EXECUTE format('GRANT SELECT (%s) ON public.ifthenpay_settings TO authenticated', readable);
  EXECUTE format('GRANT INSERT (%s), UPDATE (%s) ON public.ifthenpay_settings TO authenticated', writable, writable);

  -- workspace_stripe_config
  SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position) INTO readable
    FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'workspace_stripe_config'
     AND column_name NOT IN ('stripe_secret_key_encrypted','stripe_webhook_secret_encrypted','store_webhook_secret_encrypted');
  SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position) INTO writable
    FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'workspace_stripe_config'
     AND column_name NOT IN ('id','created_at','updated_at');

  EXECUTE 'REVOKE SELECT, INSERT, UPDATE ON public.workspace_stripe_config FROM anon, authenticated';
  EXECUTE format('GRANT SELECT (%s) ON public.workspace_stripe_config TO authenticated', readable);
  EXECUTE format('GRANT INSERT (%s), UPDATE (%s) ON public.workspace_stripe_config TO authenticated', writable, writable);
END $$;

-- ── 2. Estado das credenciais (sem valores) ─────────────────────────────────
CREATE OR REPLACE FUNCTION public.payment_secret_hint(p_value text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  -- Valores curtos não mostram nada; os restantes mostram só os 4 últimos caracteres.
  SELECT CASE
    WHEN p_value IS NULL OR btrim(p_value) = '' THEN NULL
    WHEN length(p_value) < 12 THEN '••••'
    ELSE '••••' || right(p_value, 4)
  END;
$$;

CREATE OR REPLACE FUNCTION public.payment_is_workspace_admin(p_workspace_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    EXISTS (
      SELECT 1 FROM public.workspace_members wm
       WHERE wm.workspace_id = p_workspace_id
         AND wm.user_id = auth.uid()
         AND wm.role IN ('owner','admin')
    )
    OR public.is_super_admin(auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION public.payment_credentials_status(p_workspace_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  s public.ifthenpay_settings%ROWTYPE;
  c public.workspace_stripe_config%ROWTYPE;
  entry jsonb;
BEGIN
  IF NOT public.payment_is_workspace_admin(p_workspace_id) THEN
    RAISE EXCEPTION 'Sem permissão para ver as credenciais de pagamento' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO s FROM public.ifthenpay_settings WHERE workspace_id = p_workspace_id;
  SELECT * INTO c FROM public.workspace_stripe_config WHERE workspace_id = p_workspace_id;

  RETURN jsonb_build_object(
    'ifthenpay', jsonb_build_object(
      'mb_key',            jsonb_build_object('configured', coalesce(btrim(s.mb_key), '') <> '',            'hint', public.payment_secret_hint(s.mb_key)),
      'mbway_key',         jsonb_build_object('configured', coalesce(btrim(s.mbway_key), '') <> '',         'hint', public.payment_secret_hint(s.mbway_key)),
      'cc_key',            jsonb_build_object('configured', coalesce(btrim(s.cc_key), '') <> '',            'hint', public.payment_secret_hint(s.cc_key)),
      'payshop_key',       jsonb_build_object('configured', coalesce(btrim(s.payshop_key), '') <> '',       'hint', public.payment_secret_hint(s.payshop_key)),
      'pix_key',           jsonb_build_object('configured', coalesce(btrim(s.pix_key), '') <> '',           'hint', public.payment_secret_hint(s.pix_key)),
      'anti_phishing_key', jsonb_build_object('configured', coalesce(btrim(s.anti_phishing_key), '') <> '', 'hint', public.payment_secret_hint(s.anti_phishing_key))
    ),
    'stripe', jsonb_build_object(
      'secret_key',          jsonb_build_object('configured', coalesce(btrim(c.stripe_secret_key_encrypted), '') <> '',     'hint', public.payment_secret_hint(c.stripe_secret_key_encrypted)),
      'webhook_secret',      jsonb_build_object('configured', coalesce(btrim(c.stripe_webhook_secret_encrypted), '') <> '', 'hint', public.payment_secret_hint(c.stripe_webhook_secret_encrypted)),
      'store_webhook_secret',jsonb_build_object('configured', coalesce(btrim(c.store_webhook_secret_encrypted), '') <> '',  'hint', public.payment_secret_hint(c.store_webhook_secret_encrypted))
    )
  );
END;
$$;

-- ── 3. Nova chave anti-phishing gerada no servidor ──────────────────────────
-- Devolvida uma única vez (o admin cola-a no backoffice Ifthenpay); depois só o hint.
-- gen_random_uuid() é aleatório criptográfico (2 UUID = 244 bits) e não depende de extensões.
CREATE OR REPLACE FUNCTION public.ifthenpay_rotate_anti_phishing_key(p_workspace_id uuid)
RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_key text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
BEGIN
  IF NOT public.payment_is_workspace_admin(p_workspace_id) THEN
    RAISE EXCEPTION 'Sem permissão para rodar a chave anti-phishing' USING ERRCODE = '42501';
  END IF;

  UPDATE public.ifthenpay_settings
     SET anti_phishing_key = new_key, updated_at = now()
   WHERE workspace_id = p_workspace_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Configuração Ifthenpay inexistente neste workspace' USING ERRCODE = 'P0002';
  END IF;

  RETURN new_key;
END;
$$;

REVOKE ALL ON FUNCTION public.payment_is_workspace_admin(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.payment_credentials_status(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.ifthenpay_rotate_anti_phishing_key(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.payment_is_workspace_admin(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.payment_credentials_status(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.ifthenpay_rotate_anti_phishing_key(uuid) TO authenticated, service_role;

-- ── 4. Registos de callback sem a chave anti-phishing ───────────────────────
-- O callback recebia ?key=<anti_phishing_key> e gravava todos os parâmetros, o que
-- deixava a chave legível no histórico (e em ifthenpay_payments.metadata).
-- Só remove a entrada «key»; o resto dos registos fica igual.
UPDATE public.ifthenpay_callback_logs
   SET query_params = query_params - 'key'
 WHERE query_params ? 'key';

UPDATE public.ifthenpay_payments
   SET metadata = metadata - 'key'
 WHERE metadata ? 'key';
