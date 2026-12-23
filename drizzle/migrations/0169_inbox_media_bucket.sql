-- Anexos das mensagens do Messenger/Instagram (imagens, áudio, vídeo, ficheiros).
-- Os endereços da Meta expiram; o servidor guarda uma cópia aqui, em <workspace_id>/<canal>/<ano>/<mês>/...
-- O bucket é privado: só os membros do workspace leem (por endereço assinado); só o servidor escreve.

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('inbox-media', 'inbox-media', false, 26214400)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "workspace_members_read_inbox_media" ON storage.objects;
CREATE POLICY "workspace_members_read_inbox_media" ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'inbox-media'
    AND EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.user_id = (SELECT auth.uid())
        AND wm.workspace_id::text = (storage.foldername(name))[1]
    )
  );
