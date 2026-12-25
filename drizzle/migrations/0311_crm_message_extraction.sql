-- 0254 — Extração de informação CRM a partir de mensagens (piloto).
--
-- 1) crm_extraction_settings: uma linha por workspace com o que pode ser analisado.
--    Desligado por omissão: sem linha (ou enabled = false) a função crm-message-extract não chama
--    nenhum modelo. Membros leem; só gestores e administradores alteram.
-- 2) crm_extraction_suggestions: as propostas da IA, por rever. Guardam a origem (conversa, grupo,
--    mensagem, data, remetente e um excerto curto já sem telefones nem emails), a confiança, o
--    motivo, o modelo e a versão do prompt. NÃO guardam a conversa inteira.
--    Escritas só pela função (service role): os membros leem e decidem através dela, que escreve no
--    CRM com o JWT da pessoa (RLS das tabelas CRM aplica-se).
--
-- Não altera nenhuma tabela existente. Idempotente.

CREATE TABLE IF NOT EXISTS public.crm_extraction_settings (
  workspace_id uuid PRIMARY KEY REFERENCES public.workspaces(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  channels text[] NOT NULL DEFAULT ARRAY['whatsapp']::text[],
  include_groups boolean NOT NULL DEFAULT true,
  allowed_group_ids text[] NOT NULL DEFAULT '{}'::text[],
  entity_types text[] NOT NULL DEFAULT ARRAY['company','contact','opportunity','task']::text[],
  min_confidence numeric NOT NULL DEFAULT 0.3,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT crm_extraction_settings_types_check
    CHECK (entity_types <@ ARRAY['company','contact','opportunity','task']::text[]),
  CONSTRAINT crm_extraction_settings_confidence_check
    CHECK (min_confidence >= 0 AND min_confidence <= 1)
);

COMMENT ON TABLE public.crm_extraction_settings IS
  'Regras por workspace da extração CRM a partir de mensagens (0311): canais, grupos, tipos, confiança mínima. Desligado por omissão.';

ALTER TABLE public.crm_extraction_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.crm_extraction_settings FROM anon;
GRANT SELECT, INSERT, UPDATE ON public.crm_extraction_settings TO authenticated;
GRANT ALL ON public.crm_extraction_settings TO service_role;

DROP POLICY IF EXISTS "Members read crm extraction settings" ON public.crm_extraction_settings;
CREATE POLICY "Members read crm extraction settings" ON public.crm_extraction_settings
  FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));

DROP POLICY IF EXISTS "Managers insert crm extraction settings" ON public.crm_extraction_settings;
CREATE POLICY "Managers insert crm extraction settings" ON public.crm_extraction_settings
  FOR INSERT TO authenticated
  WITH CHECK (public.is_workspace_manager_or_admin(workspace_id, auth.uid()));

DROP POLICY IF EXISTS "Managers update crm extraction settings" ON public.crm_extraction_settings;
CREATE POLICY "Managers update crm extraction settings" ON public.crm_extraction_settings
  FOR UPDATE TO authenticated
  USING (public.is_workspace_manager_or_admin(workspace_id, auth.uid()))
  WITH CHECK (public.is_workspace_manager_or_admin(workspace_id, auth.uid()));

CREATE TABLE IF NOT EXISTS public.crm_extraction_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  source_message_ids uuid[] NOT NULL,
  source jsonb NOT NULL,
  kind text NOT NULL,
  action text NOT NULL,
  target_id uuid,
  target_name text,
  matched_by text,
  proposed jsonb NOT NULL DEFAULT '{}'::jsonb,
  link_refs jsonb NOT NULL DEFAULT '{}'::jsonb,
  confidence numeric NOT NULL,
  low_confidence boolean NOT NULL DEFAULT false,
  mention_only boolean NOT NULL DEFAULT false,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  edited boolean NOT NULL DEFAULT false,
  applied_record_id uuid,
  decided_by uuid,
  decided_at timestamptz,
  model text,
  prompt_version text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  dedupe_key text NOT NULL,
  CONSTRAINT crm_extraction_suggestions_kind_check CHECK (kind IN ('company','contact','opportunity','task')),
  CONSTRAINT crm_extraction_suggestions_action_check CHECK (action IN ('create','update','link')),
  CONSTRAINT crm_extraction_suggestions_status_check CHECK (status IN ('pending','accepted','rejected')),
  CONSTRAINT crm_extraction_suggestions_confidence_check CHECK (confidence >= 0 AND confidence <= 1),
  CONSTRAINT crm_extraction_suggestions_source_object CHECK (jsonb_typeof(source) = 'object'),
  CONSTRAINT crm_extraction_suggestions_proposed_object CHECK (jsonb_typeof(proposed) = 'object')
);

COMMENT ON TABLE public.crm_extraction_suggestions IS
  'Propostas de registos CRM tiradas de mensagens (0311). Origem em source; escrita só pela função crm-message-extract; nada entra no CRM sem uma pessoa aceitar.';

-- Uma proposta pendente por conversa + tipo + nome normalizado (repetir a análise não duplica).
CREATE UNIQUE INDEX IF NOT EXISTS crm_extraction_suggestions_pending_uniq
  ON public.crm_extraction_suggestions (conversation_id, kind, dedupe_key) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS crm_extraction_suggestions_ws_status_idx
  ON public.crm_extraction_suggestions (workspace_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS crm_extraction_suggestions_conv_idx
  ON public.crm_extraction_suggestions (conversation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS crm_extraction_suggestions_applied_idx
  ON public.crm_extraction_suggestions (applied_record_id) WHERE applied_record_id IS NOT NULL;

ALTER TABLE public.crm_extraction_suggestions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.crm_extraction_suggestions FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.crm_extraction_suggestions FROM authenticated;
GRANT SELECT ON public.crm_extraction_suggestions TO authenticated;
GRANT ALL ON public.crm_extraction_suggestions TO service_role;

DROP POLICY IF EXISTS "Members read crm extraction suggestions" ON public.crm_extraction_suggestions;
CREATE POLICY "Members read crm extraction suggestions" ON public.crm_extraction_suggestions
  FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));
