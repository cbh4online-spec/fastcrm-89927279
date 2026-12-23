-- 0248 — store_settings: políticas explícitas por comando (âmbito mínimo).
--
-- Antes (supabase/migrations/20260209125621_…): uma única política FOR ALL
-- «Workspace members can manage store settings» só com USING (membro do workspace),
-- sem WITH CHECK explícito e sem exceção para super admin. O FastCRM mostra ao
-- super admin todos os workspaces (WorkspaceContext), incluindo os que não é membro;
-- ao guardar Definições da Loja num desses, o upsert falha com
-- «new row violates row-level security policy for table "store_settings"».
--
-- Depois: mesmo âmbito para membros + super admin (padrão já usado noutras tabelas:
-- is_workspace_member(auth.uid(), workspace_id) OR is_super_admin(auth.uid())),
-- com WITH CHECK no INSERT/UPDATE para nunca mover uma linha para outro workspace.
-- Só para authenticated; anon continua sem acesso direto (a loja pública lê a view
-- public_store_settings). Sem USING (true). Não altera dados. Idempotente.

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Workspace members can manage store settings" ON public.store_settings;
DROP POLICY IF EXISTS store_settings_select_member ON public.store_settings;
DROP POLICY IF EXISTS store_settings_insert_member ON public.store_settings;
DROP POLICY IF EXISTS store_settings_update_member ON public.store_settings;
DROP POLICY IF EXISTS store_settings_delete_member ON public.store_settings;

CREATE POLICY store_settings_select_member ON public.store_settings
  FOR SELECT TO authenticated
  USING (public.is_workspace_member(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid()));

CREATE POLICY store_settings_insert_member ON public.store_settings
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_member(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid()));

CREATE POLICY store_settings_update_member ON public.store_settings
  FOR UPDATE TO authenticated
  USING (public.is_workspace_member(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_workspace_member(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid()));

CREATE POLICY store_settings_delete_member ON public.store_settings
  FOR DELETE TO authenticated
  USING (public.is_workspace_member(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid()));
