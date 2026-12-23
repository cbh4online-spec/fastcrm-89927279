DO $$
BEGIN
  IF to_regclass('public.workspace_ghl_config') IS NOT NULL THEN
    UPDATE public.workspace_ghl_config
    SET is_active = false, sync_contacts = false, sync_messages = false,
        ghl_api_key_encrypted = NULL, ghl_webhook_secret = NULL, updated_at = now();
  END IF;
  IF to_regclass('public.workspace_ghl_social_channels') IS NOT NULL THEN
    UPDATE public.workspace_ghl_social_channels SET is_active = false, updated_at = now() WHERE is_active = true;
  END IF;
  IF to_regclass('public.admin_notifications') IS NOT NULL THEN
    UPDATE public.admin_notifications SET is_read = true
    WHERE is_read = false AND (type ILIKE 'ghl%' OR title ILIKE '%GoHighLevel%' OR title ILIKE '%GHL%' OR message ILIKE '%GoHighLevel%');
  END IF;
END
$$;