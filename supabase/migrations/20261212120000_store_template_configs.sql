-- Templates da loja online (área «Templates da loja»), por workspace.
--
-- Uma linha por workspace com:
--   draft      : rascunho, editado pelos membros que gerem o workspace (RLS);
--   published  : versão vista pelos clientes; só muda pela função publish_store_template,
--                que recusa substituir uma publicação que mudou entretanto.
-- A loja pública lê só a versão publicada via get_public_store_template (sem acesso à tabela).
-- Sem linha ou sem publicação = loja com o aspeto atual (template «Clássico»).
-- Não altera store_settings nem as suas políticas; não apaga nem altera dados existentes.

CREATE TABLE IF NOT EXISTS public.store_template_configs (
  workspace_id uuid PRIMARY KEY REFERENCES public.workspaces(id) ON DELETE CASCADE,
  draft jsonb NOT NULL DEFAULT '{}'::jsonb,
  draft_updated_at timestamptz NOT NULL DEFAULT now(),
  draft_updated_by uuid,
  published jsonb,
  published_at timestamptz,
  published_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT store_template_configs_draft_object CHECK (jsonb_typeof(draft) = 'object'),
  CONSTRAINT store_template_configs_draft_size CHECK (pg_column_size(draft) <= 65536),
  CONSTRAINT store_template_configs_published_object CHECK (published IS NULL OR jsonb_typeof(published) = 'object')
);

COMMENT ON TABLE public.store_template_configs IS
  'Template da loja online por workspace: draft (rascunho) e published (visto pelos clientes). Formato normalizado em src/lib/store/templates/storeTemplates.ts. published só muda via publish_store_template.';

ALTER TABLE public.store_template_configs ENABLE ROW LEVEL SECURITY;

-- O browser só pode escrever o rascunho; datas e autor vêm do gatilho; a publicação vem da função.
REVOKE ALL ON public.store_template_configs FROM anon, authenticated;
GRANT SELECT ON public.store_template_configs TO authenticated;
GRANT INSERT (workspace_id, draft) ON public.store_template_configs TO authenticated;
GRANT UPDATE (draft) ON public.store_template_configs TO authenticated;
GRANT ALL ON public.store_template_configs TO service_role;

DROP POLICY IF EXISTS "store templates read by members" ON public.store_template_configs;
CREATE POLICY "store templates read by members" ON public.store_template_configs FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));

DROP POLICY IF EXISTS "store templates insert by managers" ON public.store_template_configs;
CREATE POLICY "store templates insert by managers" ON public.store_template_configs FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_workspace(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS "store templates update by managers" ON public.store_template_configs;
CREATE POLICY "store templates update by managers" ON public.store_template_configs FOR UPDATE TO authenticated
  USING (public.can_manage_workspace(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid()))
  WITH CHECK (public.can_manage_workspace(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid()));
-- Sem política de DELETE: o browser nunca apaga a configuração.

CREATE OR REPLACE FUNCTION public.store_template_configs_touch()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.draft IS DISTINCT FROM OLD.draft THEN
    NEW.draft_updated_at := now();
    NEW.draft_updated_by := auth.uid();
  END IF;
  -- Fora da função de publicação, os campos publicados não mudam.
  IF current_setting('fastcrm.store_template_publishing', true) IS DISTINCT FROM 'on' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.published := NULL; NEW.published_at := NULL; NEW.published_by := NULL;
    ELSE
      NEW.published := OLD.published; NEW.published_at := OLD.published_at; NEW.published_by := OLD.published_by;
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_store_template_configs_touch ON public.store_template_configs;
CREATE TRIGGER trg_store_template_configs_touch BEFORE INSERT OR UPDATE ON public.store_template_configs
  FOR EACH ROW EXECUTE FUNCTION public.store_template_configs_touch();

-- Publica o rascunho. p_expected_published_at = published_at que o utilizador viu
-- (NULL se nunca foi publicado). Se a publicação mudou entretanto, recusa (código 40001),
-- para nunca substituir uma configuração publicada sem o utilizador a ter visto.
CREATE OR REPLACE FUNCTION public.publish_store_template(p_workspace_id uuid, p_expected_published_at timestamptz)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.store_template_configs%ROWTYPE;
  v_now timestamptz := clock_timestamp();
BEGIN
  IF auth.uid() IS NULL OR NOT (public.can_manage_workspace(auth.uid(), p_workspace_id) OR public.is_super_admin(auth.uid())) THEN
    RAISE EXCEPTION 'Sem permissão para publicar o template desta loja' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_row FROM public.store_template_configs WHERE workspace_id = p_workspace_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Guarde primeiro um rascunho' USING ERRCODE = 'P0002';
  END IF;
  IF v_row.published_at IS DISTINCT FROM p_expected_published_at THEN
    RAISE EXCEPTION 'A configuração publicada mudou entretanto. Recarregue a página e confirme de novo.' USING ERRCODE = '40001';
  END IF;

  PERFORM set_config('fastcrm.store_template_publishing', 'on', true);
  UPDATE public.store_template_configs
     SET published = v_row.draft, published_at = v_now, published_by = auth.uid()
   WHERE workspace_id = p_workspace_id;
  PERFORM set_config('fastcrm.store_template_publishing', 'off', true);
  RETURN v_now;
END $$;

REVOKE ALL ON FUNCTION public.publish_store_template(uuid, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.publish_store_template(uuid, timestamptz) TO authenticated;

-- Loja pública: só a versão publicada (o rascunho nunca sai daqui).
CREATE OR REPLACE FUNCTION public.get_public_store_template(p_workspace_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT published FROM public.store_template_configs WHERE workspace_id = p_workspace_id;
$$;

REVOKE ALL ON FUNCTION public.get_public_store_template(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_store_template(uuid) TO anon, authenticated;
