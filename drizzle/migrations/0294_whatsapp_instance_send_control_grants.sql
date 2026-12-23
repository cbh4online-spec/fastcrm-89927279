-- A base concede privilégios por omissão às tabelas novas; ficam só os previstos:
-- leitura para utilizadores com sessão (filtrada por RLS), tudo para o servidor.
REVOKE ALL ON public.whatsapp_instance_send_policy, public.whatsapp_instance_send_log FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.whatsapp_instance_send_policy, public.whatsapp_instance_send_log TO authenticated;
GRANT ALL ON public.whatsapp_instance_send_policy, public.whatsapp_instance_send_log TO service_role;
REVOKE EXECUTE ON FUNCTION public.wa_phone_key(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.wa_phone_key(text) TO authenticated, service_role;