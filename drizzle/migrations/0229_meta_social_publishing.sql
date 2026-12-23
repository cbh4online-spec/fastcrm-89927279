-- Meta → Publicações (supabase/migrations/20261206180000_meta_social_publishing.sql).
-- Bucket social-posts criado pela ferramenta de armazenamento e o agendamento
-- meta-social-publish-minute pela ferramenta de agendamentos geridos (o migrador recusa ambos em SQL).

CREATE TABLE IF NOT EXISTS public.meta_publishing_pages (
  page_id text PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  page_name text,
  page_access_token text,
  ig_user_id text,
  ig_username text,
  authorized_by_fb_user_id text,
  is_active boolean NOT NULL DEFAULT true,
  last_error text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_meta_publishing_pages_ws
  ON public.meta_publishing_pages (workspace_id) WHERE is_active;

ALTER TABLE public.meta_publishing_pages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.meta_publishing_pages FROM anon, authenticated;
GRANT ALL ON public.meta_publishing_pages TO service_role;

DROP TRIGGER IF EXISTS update_meta_publishing_pages_updated_at ON public.meta_publishing_pages;
CREATE TRIGGER update_meta_publishing_pages_updated_at
  BEFORE UPDATE ON public.meta_publishing_pages
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.social_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  page_id text NOT NULL,
  targets text[] NOT NULL,
  caption text NOT NULL DEFAULT '',
  link_url text,
  media jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL,
  scheduled_at timestamptz,
  published_at timestamptz,
  fb_status text,
  fb_post_id text,
  fb_attempt_at timestamptz,
  fb_error text,
  ig_status text,
  ig_container_id text,
  ig_media_id text,
  ig_permalink text,
  ig_error text,
  attempts integer NOT NULL DEFAULT 0,
  locked_at timestamptz,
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
  CONSTRAINT social_posts_media_check
    CHECK (CASE WHEN jsonb_typeof(media) = 'array' THEN jsonb_array_length(media) <= 10 ELSE false END),
  CONSTRAINT social_posts_scheduled_at_check
    CHECK (status <> 'scheduled' OR scheduled_at IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_social_posts_ws_status_scheduled
  ON public.social_posts (workspace_id, status, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_social_posts_due
  ON public.social_posts (scheduled_at) WHERE status = 'scheduled';
CREATE INDEX IF NOT EXISTS idx_social_posts_publishing
  ON public.social_posts (locked_at) WHERE status = 'publishing';

ALTER TABLE public.social_posts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.social_posts FROM anon, authenticated;
GRANT SELECT ON public.social_posts TO authenticated;
GRANT ALL ON public.social_posts TO service_role;

DROP POLICY IF EXISTS "social posts read by members" ON public.social_posts;
CREATE POLICY "social posts read by members" ON public.social_posts FOR SELECT TO authenticated
  USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin(auth.uid())));

DROP TRIGGER IF EXISTS update_social_posts_updated_at ON public.social_posts;
CREATE TRIGGER update_social_posts_updated_at
  BEFORE UPDATE ON public.social_posts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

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

DROP POLICY IF EXISTS "social_posts_media_select_member" ON storage.objects;
CREATE POLICY "social_posts_media_select_member" ON storage.objects
  FOR SELECT TO authenticated USING (
    bucket_id = 'social-posts'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    AND public.is_workspace_member(auth.uid(), ((storage.foldername(name))[1])::uuid)
  );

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

INSERT INTO public._cron_config (key, value)
VALUES ('meta_social_publish_cron_secret', gen_random_uuid()::text)
ON CONFLICT (key) DO NOTHING;