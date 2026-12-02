-- Desativar a integração GoHighLevel (GHL).
-- As edge functions ghl-* e cron-sync-messages foram removidas do código.
-- Os dados históricos (conversas/mensagens com canal "ghl", colunas ghl_contact_id, etc.)
-- mantêm-se legíveis: nenhuma tabela ou coluna é removida.

-- 1) Remover agendamentos pg_cron que chamavam as funções GHL.
DO $$
DECLARE
  j record;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'cron') THEN
    FOR j IN
      SELECT jobid, jobname
      FROM cron.job
      WHERE jobname ILIKE '%ghl%'
         OR command ILIKE '%ghl-%'
         OR command ILIKE '%cron-sync-messages%'
    LOOP
      PERFORM cron.unschedule(j.jobid);
      RAISE NOTICE 'pg_cron job removido: % (%)', j.jobname, j.jobid;
    END LOOP;
  END IF;
END
$$;

-- 2) Desativar a configuração GHL e apagar credenciais guardadas.
DO $$
BEGIN
  IF to_regclass('public.workspace_ghl_config') IS NOT NULL THEN
    UPDATE public.workspace_ghl_config
    SET is_active = false,
        sync_contacts = false,
        sync_messages = false,
        ghl_api_key_encrypted = NULL,
        ghl_webhook_secret = NULL,
        updated_at = now();
  END IF;

  -- 3) Desativar canais sociais ligados via GHL.
  IF to_regclass('public.workspace_ghl_social_channels') IS NOT NULL THEN
    UPDATE public.workspace_ghl_social_channels
    SET is_active = false,
        updated_at = now()
    WHERE is_active = true;
  END IF;

  -- 4) Marcar como lidas as notificações de administração pendentes relacionadas com GHL.
  IF to_regclass('public.admin_notifications') IS NOT NULL THEN
    UPDATE public.admin_notifications
    SET is_read = true
    WHERE is_read = false
      AND (
        type ILIKE 'ghl%'
        OR title ILIKE '%GoHighLevel%'
        OR title ILIKE '%GHL%'
        OR message ILIKE '%GoHighLevel%'
      );
  END IF;
END
$$;
