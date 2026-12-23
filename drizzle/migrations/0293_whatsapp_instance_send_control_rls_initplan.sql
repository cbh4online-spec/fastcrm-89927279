-- Mesmas regras de acesso; a identidade do utilizador passa a ser lida uma vez por consulta.
ALTER POLICY "Members read the send policy of their number" ON public.whatsapp_instance_send_policy
  USING (instance_key IN (SELECT public.whatsapp_my_instance_keys()) OR (SELECT public.is_super_admin((SELECT auth.uid()))));
ALTER POLICY "Members read the send log of their workspace" ON public.whatsapp_instance_send_log
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin((SELECT auth.uid()))));