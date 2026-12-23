-- Meta → Publicações: publicar e agendar no Facebook e no Instagram (contrato em docs/meta-publicacoes.md).
--
-- 1. meta_publishing_pages: Página ligada a UMA organização para publicar; o token só existe no
--    servidor (sem acesso do browser; o estado sai pela função meta-social-publish).
-- 2. social_posts: rascunhos, publicações agendadas e publicadas. O browser só lê (membros, por RLS);
--    todas as escritas passam pela função meta-social-publish (service role).
-- 3. social_posts_claim_due: reserva atómica das publicações a tratar pelo agendador.
-- 4. Bucket privado social-posts, caminho workspaceId/userId/<uuid>.<ext>.
-- 5. Agendamento: de minuto a minuto, o pg_cron chama a função com {"action":"run"}.
--
-- A migração pode correr mais do que uma vez sem efeitos secundários.

-- ─── 1. Páginas ligadas para publicar ────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.meta_publishing_pages (
  page_id text PRIMARY KEY, -- Página do Facebook
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE, -- uma Página publica por uma só organização
  page_name text,
  page_access_token text, -- só servidor; null quando desligada
  ig_user_id text, -- conta profissional de Instagram ligada à Página (pode ser null)
  ig_username text,
  authorized_by_fb_user_id text, -- para o pedido de eliminação de dados
  is_active boolean NOT NULL DEFAULT true,
  last_error text, -- mensagem em português para o utilizador
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_meta_publishing_pages_ws
  ON public.meta_publishing_pages (workspace_id) WHERE is_active;

ALTER TABLE public.meta_publishing_pages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.meta_publishing_pages FROM anon, authenticated;
GRANT ALL ON public.meta_publishing_pages TO service_role;
-- Sem políticas para authenticated: o token nunca chega ao browser.

DROP TRIGGER IF EXISTS update_meta_publishing_pages_updated_at ON public.meta_publishing_pages;
CREATE TRIGGER update_meta_publishing_pages_updated_at
  BEFORE UPDATE ON public.meta_publishing_pages
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ─── 2. Publicações ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.social_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  page_id text NOT NULL, -- referência lógica a meta_publishing_pages.page_id (sem FK: o histórico fica se a Página for desligada)
  targets text[] NOT NULL, -- subconjunto não vazio de {facebook,instagram}
  caption text NOT NULL DEFAULT '',
  link_url text, -- só Facebook, só sem media
  media jsonb NOT NULL DEFAULT '[]'::jsonb, -- lista de { "path", "type": "image"|"video", "mime" }
  status text NOT NULL,
  scheduled_at timestamptz, -- obrigatório quando status = 'scheduled'
  published_at timestamptz,
  fb_status text, -- null se o Facebook não é destino
  fb_post_id text,
  fb_attempt_at timestamptz, -- início de uma tentativa no Facebook ainda sem resultado gravado (evita duplicados)
  fb_error text, -- mensagem em português
  ig_status text, -- null se o Instagram não é destino
  ig_container_id text, -- contentor criado e ainda não publicado (vídeo em processamento)
  ig_media_id text,
  ig_permalink text,
  ig_error text,
  attempts integer NOT NULL DEFAULT 0,
  locked_at timestamptz, -- reserva do agendador
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT social_posts_status_check
    CHECK (status IN ('draft', 'scheduled', 'publishing', 'published', 'partial', 'failed', 'cancelled')),
  CONSTRAINT social_posts_fb_status_check
    CHECK (fb_status IS NULL OR fb_status IN ('pending', 'published', 'failed')),
  CONSTRAINT social_posts_ig_status_check
    CHECK (ig_status IS NULL OR ig_status IN ('pending', 'published', 'failed')),
  CONSTRAINT social_posts_targets_check
    CHECK (cardinality(targets) >= 1 AND targets <@ ARRAY['facebook', 'instagram']::text[]),
  CONSTRAINT social_posts_caption_length_check
    CHECK (char_length(caption) <= 2200),
  -- CASE garante que o tamanho só é lido quando o valor é mesmo uma lista.
  CONSTRAINT social_posts_media_check
    CHECK (CASE WHEN jsonb_typeof(media) = 'array' THEN jsonb_array_length(media) <= 10 ELSE false END),
  CONSTRAINT social_posts_scheduled_at_check
    CHECK (status <> 'scheduled' OR scheduled_at IS NOT NULL)
);

-- Listas e calendário da página (por organização, estado e data).
CREATE INDEX IF NOT EXISTS idx_social_posts_ws_status_scheduled
  ON public.social_posts (workspace_id, status, scheduled_at);
-- Agendador: publicações cuja hora chegou.
CREATE INDEX IF NOT EXISTS idx_social_posts_due
  ON public.social_posts (scheduled_at) WHERE status = 'scheduled';
-- Agendador: recuperação das que ficaram a meio (e vídeos de Instagram em processamento).
CREATE INDEX IF NOT EXISTS idx_social_posts_publishing
  ON public.social_posts (locked_at) WHERE status = 'publishing';

ALTER TABLE public.social_posts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.social_posts FROM anon, authenticated;
GRANT SELECT ON public.social_posts TO authenticated;
GRANT ALL ON public.social_posts TO service_role;

-- Leitura pelos membros, no padrão das tabelas quentes (ver AGENTS.md).
-- Sem políticas de escrita: só a função meta-social-publish (service role) escreve.
DROP POLICY IF EXISTS "social posts read by members" ON public.social_posts;
CREATE POLICY "social posts read by members" ON public.social_posts FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));

DROP TRIGGER IF EXISTS update_social_posts_updated_at ON public.social_posts;
CREATE TRIGGER update_social_posts_updated_at
  BEFORE UPDATE ON public.social_posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ─── 3. Reserva do agendador ─────────────────────────────────────────────────
-- Reserva de forma atómica as publicações a tratar e devolve as linhas já marcadas:
--   · agendadas cuja hora chegou;
--   · ou em publicação há mais de 5 minutos (recuperação, e vídeos de Instagram em processamento).
-- FOR UPDATE SKIP LOCKED: duas execuções em simultâneo nunca ficam com a mesma publicação.

CREATE OR REPLACE FUNCTION public.social_posts_claim_due(p_limit integer DEFAULT 10)
RETURNS SETOF public.social_posts
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH due AS (
    SELECT p.id
      FROM public.social_posts p
     WHERE (p.status = 'scheduled' AND p.scheduled_at <= now())
        OR (p.status = 'publishing' AND p.locked_at < now() - interval '5 minutes')
     ORDER BY p.scheduled_at NULLS FIRST, p.created_at
     LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 10), 100))
       FOR UPDATE SKIP LOCKED
  )
  UPDATE public.social_posts p
     SET status = 'publishing',
         locked_at = now(),
         attempts = p.attempts + 1
    FROM due
   WHERE p.id = due.id
  RETURNING p.*;
$$;

REVOKE ALL ON FUNCTION public.social_posts_claim_due(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.social_posts_claim_due(integer) TO service_role;

-- ─── 4. Armazenamento ────────────────────────────────────────────────────────
-- Bucket privado, caminho workspaceId/userId/<uuid>.<ext>. Na hora de publicar, a função cria um
-- link assinado de 1 hora para a Meta ir buscar o ficheiro.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'social-posts', 'social-posts', false, 104857600,
  ARRAY['image/jpeg', 'image/png', 'video/mp4', 'video/quicktime']
)
ON CONFLICT (id) DO NOTHING;

-- Ler: membros da organização do primeiro segmento do caminho.
DROP POLICY IF EXISTS "social_posts_media_select_member" ON storage.objects;
CREATE POLICY "social_posts_media_select_member" ON storage.objects
  FOR SELECT TO authenticated USING (
    bucket_id = 'social-posts'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    AND public.is_workspace_member(auth.uid(), ((storage.foldername(name))[1])::uuid)
  );

-- Inserir: membros, e só dentro da sua própria pasta (segundo segmento = o próprio utilizador).
DROP POLICY IF EXISTS "social_posts_media_insert_own" ON storage.objects;
CREATE POLICY "social_posts_media_insert_own" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'social-posts'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    AND public.is_workspace_member(auth.uid(), ((storage.foldername(name))[1])::uuid)
    AND (storage.foldername(name))[2] = auth.uid()::text
    AND array_length(storage.foldername(name), 1) = 2
    AND lower(storage.extension(name)) IN ('jpg', 'jpeg', 'png', 'mp4', 'mov')
  );

-- Apagar: o próprio autor (segundo segmento) ou gestores da organização.
DROP POLICY IF EXISTS "social_posts_media_delete_owner_or_manager" ON storage.objects;
CREATE POLICY "social_posts_media_delete_owner_or_manager" ON storage.objects
  FOR DELETE TO authenticated USING (
    bucket_id = 'social-posts'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    AND (
      (
        (storage.foldername(name))[2] = auth.uid()::text
        AND public.is_workspace_member(auth.uid(), ((storage.foldername(name))[1])::uuid)
      )
      OR public.can_manage_workspace(auth.uid(), ((storage.foldername(name))[1])::uuid)
    )
  );
-- Sem política de UPDATE: um ficheiro carregado não é substituído (carrega-se outro).

-- ─── 5. Agendamento ──────────────────────────────────────────────────────────
-- Mesmo padrão de meta-ads-sync: segredo próprio em _cron_config, enviado em x-cron-secret.

INSERT INTO public._cron_config (key, value)
VALUES ('meta_social_publish_cron_secret', gen_random_uuid()::text)
ON CONFLICT (key) DO NOTHING;

SELECT cron.unschedule('meta-social-publish-minute')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'meta-social-publish-minute');

SELECT cron.schedule(
  'meta-social-publish-minute',
  '* * * * *',
  $$
  SELECT net.http_post(
    url := 'https://eumnfkccyvlyoyjchiwe.supabase.co/functions/v1/meta-social-publish',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (SELECT value FROM public._cron_config WHERE key = 'meta_social_publish_cron_secret')
    ),
    body := jsonb_build_object('action', 'run')
  );
  $$
);
