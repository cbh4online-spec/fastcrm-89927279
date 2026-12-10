-- Auto-Pilot em modo rascunho: as respostas geradas por IA para WhatsApp, Telegram e seguimento
-- automático, e as mensagens fixas do workspace (fora de horas, aviso de passagem a humano),
-- deixam de ser enviadas e ficam aqui até uma pessoa as rever.
-- A pessoa põe o rascunho no compositor (status «used»), edita e envia pelo caminho normal, ou
-- descarta-o («discarded»). Um rascunho novo na mesma conversa/grupo substitui o pendente
-- anterior («superseded»).
-- Aditiva e idempotente. Só as edge functions (service role) criam rascunhos; os membros do
-- workspace leem e só podem mudar o estado de um rascunho pendente.
-- Ordem: aplicar ANTES de publicar as funções deste PR (sem a tabela, o Auto-Pilot regista
-- «draft_failed» e não envia nada).

CREATE TABLE IF NOT EXISTS public.ai_reply_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('whatsapp', 'telegram')),
  source text NOT NULL CHECK (source IN ('autopilot', 'followup', 'flow', 'fixed')),
  conversation_id uuid REFERENCES public.conversations(id) ON DELETE CASCADE,
  group_id uuid REFERENCES public.groups(id) ON DELETE CASCADE,
  lead_id uuid,
  followup_queue_id uuid,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 4000),
  alternatives jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(alternatives) = 'array'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'used', 'discarded', 'superseded')),
  model text,
  prompt_version text,
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ai_reply_drafts_target CHECK (conversation_id IS NOT NULL OR group_id IS NOT NULL)
);

-- Um único rascunho pendente por conversa e por grupo.
CREATE UNIQUE INDEX IF NOT EXISTS ai_reply_drafts_one_pending_conversation
  ON public.ai_reply_drafts (conversation_id) WHERE status = 'pending' AND conversation_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS ai_reply_drafts_one_pending_group
  ON public.ai_reply_drafts (group_id) WHERE status = 'pending' AND group_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS ai_reply_drafts_workspace_status
  ON public.ai_reply_drafts (workspace_id, status, created_at DESC);

-- O rascunho tem de pertencer ao workspace da conversa / do grupo.
CREATE OR REPLACE FUNCTION public.ai_reply_drafts_before_insert()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.conversation_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.conversations c WHERE c.id = NEW.conversation_id AND c.workspace_id = NEW.workspace_id
  ) THEN
    RAISE EXCEPTION 'Conversation not in workspace' USING ERRCODE = '42501';
  END IF;
  IF NEW.group_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.groups g WHERE g.id = NEW.group_id AND g.workspace_id = NEW.workspace_id
  ) THEN
    RAISE EXCEPTION 'Group not in workspace' USING ERRCODE = '42501';
  END IF;
  NEW.status := 'pending';
  NEW.reviewed_by := NULL;
  NEW.reviewed_at := NULL;
  -- Substitui o pendente anterior da mesma conversa / do mesmo grupo.
  UPDATE public.ai_reply_drafts d SET status = 'superseded'
   WHERE d.status = 'pending'
     AND ((NEW.conversation_id IS NOT NULL AND d.conversation_id = NEW.conversation_id)
       OR (NEW.group_id IS NOT NULL AND d.group_id = NEW.group_id));
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS ai_reply_drafts_before_insert ON public.ai_reply_drafts;
CREATE TRIGGER ai_reply_drafts_before_insert BEFORE INSERT ON public.ai_reply_drafts
  FOR EACH ROW EXECUTE FUNCTION public.ai_reply_drafts_before_insert();

-- Só pendente → usado / descartado / substituído; o texto e o destino nunca mudam.
CREATE OR REPLACE FUNCTION public.ai_reply_drafts_before_update()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.status <> 'pending' THEN
    RAISE EXCEPTION 'Draft already reviewed' USING ERRCODE = '42501';
  END IF;
  IF NEW.status NOT IN ('used', 'discarded', 'superseded') THEN
    RAISE EXCEPTION 'Invalid draft status' USING ERRCODE = '22023';
  END IF;
  IF NEW.body IS DISTINCT FROM OLD.body OR NEW.workspace_id IS DISTINCT FROM OLD.workspace_id
     OR NEW.conversation_id IS DISTINCT FROM OLD.conversation_id OR NEW.group_id IS DISTINCT FROM OLD.group_id
     OR NEW.channel IS DISTINCT FROM OLD.channel OR NEW.source IS DISTINCT FROM OLD.source THEN
    RAISE EXCEPTION 'Draft content is read-only' USING ERRCODE = '42501';
  END IF;
  NEW.updated_at := now();
  IF NEW.status IN ('used', 'discarded') THEN
    NEW.reviewed_by := auth.uid();
    NEW.reviewed_at := now();
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS ai_reply_drafts_before_update ON public.ai_reply_drafts;
CREATE TRIGGER ai_reply_drafts_before_update BEFORE UPDATE ON public.ai_reply_drafts
  FOR EACH ROW EXECUTE FUNCTION public.ai_reply_drafts_before_update();

ALTER TABLE public.ai_reply_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_reply_drafts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.ai_reply_drafts TO authenticated;
GRANT UPDATE (status) ON public.ai_reply_drafts TO authenticated;
GRANT ALL ON public.ai_reply_drafts TO service_role;

DROP POLICY IF EXISTS ai_reply_drafts_members_read ON public.ai_reply_drafts;
CREATE POLICY ai_reply_drafts_members_read ON public.ai_reply_drafts
  FOR SELECT TO authenticated
  USING (public.is_workspace_member(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid()));

DROP POLICY IF EXISTS ai_reply_drafts_members_review ON public.ai_reply_drafts;
CREATE POLICY ai_reply_drafts_members_review ON public.ai_reply_drafts
  FOR UPDATE TO authenticated
  USING (status = 'pending' AND (public.is_workspace_member(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid())))
  WITH CHECK (status IN ('used', 'discarded') AND (public.is_workspace_member(auth.uid(), workspace_id) OR public.is_super_admin(auth.uid())));
