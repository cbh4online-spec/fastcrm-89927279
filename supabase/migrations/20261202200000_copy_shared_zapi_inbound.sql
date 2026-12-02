-- =============================================================================
-- Instância Z-API partilhada por vários workspaces: copiar (não mover) o
-- histórico de mensagens RECEBIDAS para a conversa equivalente do outro
-- workspace.
--
-- Contexto: a Z-API só tem um URL de webhook (?ws=<workspace>), por isso as
-- respostas de contactos a quem se escreveu a partir de outro workspace que
-- usa a mesma instância ficaram todas guardadas no workspace do URL.
--
-- Regras:
--   * só pares de workspaces com o mesmo whatsapp_zapi_connections.instance_id,
--     da ligação com webhook configurado para as restantes (uma só direção);
--   * só mensagens inbound, de conversas WhatsApp 1:1 (external_thread_id só
--     dígitos ou '+'+dígitos, sem channel_metadata.is_group);
--   * só para conversas que JÁ existem no workspace de destino com o mesmo
--     telefone (compara só dígitos: '351…' = '+351…'); nunca cria conversas;
--   * sem duplicados: salta se o destino já tem a mesma external_message_id
--     (índice único (workspace_id, external_message_id)), uma cópia da mesma
--     mensagem (metadata.copied_from_message_id) ou, sem id externo, uma
--     mensagem inbound com o mesmo sent_at e conteúdo;
--   * nunca copia cópias (evita ping-pong entre workspaces);
--   * nada é apagado. Idempotente: correr de novo não insere nada.
--
-- A external_message_id é mantida igual na cópia: o índice único é por
-- workspace, por isso não colide, e assim o webhook (que deduplica por
-- external_message_id em todos os workspaces da instância) reconhece-a.
--
-- Os triggers de utilizador em public.messages são desligados só durante a
-- cópia (pedidos HTTP de prioridade/extração de contacto por IA, incremento de
-- unread, atividades CRM com data de hoje, last_contact_at fora de ordem) e
-- religados no fim exatamente os que estavam ativos. unread_count e
-- last_message_* são atualizados explicitamente abaixo.
-- =============================================================================

DROP TABLE IF EXISTS _zapi_shared_copy_map;
CREATE TEMP TABLE _zapi_shared_copy_map AS
WITH pairs AS (
  SELECT DISTINCT a.workspace_id AS src_ws, b.workspace_id AS tgt_ws
  FROM public.whatsapp_zapi_connections a
  JOIN public.whatsapp_zapi_connections b
    ON b.instance_id = a.instance_id
   AND b.workspace_id <> a.workspace_id
  WHERE a.instance_id IS NOT NULL AND a.instance_id <> ''
    -- Origem: só o workspace para onde a Z-API envia o webhook (onde as
    -- respostas ficaram guardadas). Destino: os outros que partilham a instância.
    AND a.webhook_configured IS TRUE
    AND b.webhook_configured IS NOT TRUE
),
dm_convs AS (
  SELECT c.id, c.workspace_id, c.last_message_at,
         regexp_replace(c.external_thread_id, '\D', '', 'g') AS phone
  FROM public.conversations c
  WHERE c.channel = 'whatsapp'
    AND c.external_thread_id ~ '^\+?[0-9]{6,}$'
    AND COALESCE(c.channel_metadata->>'is_group', 'false') <> 'true'
    AND c.workspace_id IN (SELECT src_ws FROM pairs UNION SELECT tgt_ws FROM pairs)
),
-- Uma conversa de destino por (workspace, telefone): a mais recente.
tgt_convs AS (
  SELECT DISTINCT ON (workspace_id, phone) id, workspace_id, phone
  FROM dm_convs
  ORDER BY workspace_id, phone, last_message_at DESC NULLS LAST, id
)
SELECT DISTINCT ON (m.id, t.id)
  m.id          AS src_message_id,
  p.src_ws      AS src_workspace_id,
  t.workspace_id AS tgt_workspace_id,
  t.id          AS tgt_conversation_id
FROM pairs p
JOIN dm_convs s       ON s.workspace_id = p.src_ws
JOIN tgt_convs t      ON t.workspace_id = p.tgt_ws AND t.phone = s.phone
JOIN public.messages m ON m.conversation_id = s.id AND m.workspace_id = p.src_ws
WHERE m.direction = 'inbound'
  AND NOT (COALESCE(m.metadata, '{}'::jsonb) ? 'copied_from_message_id')
  AND NOT EXISTS (
    SELECT 1 FROM public.messages x
    WHERE x.workspace_id = t.workspace_id
      AND (
            (m.external_message_id IS NOT NULL AND x.external_message_id = m.external_message_id)
         OR x.metadata->>'copied_from_message_id' = m.id::text
         OR (m.external_message_id IS NULL
             AND x.conversation_id = t.id
             AND x.direction = 'inbound'
             AND x.sent_at = m.sent_at
             AND x.content = m.content)
      )
  );

DO $$
DECLARE
  r record;
  v_tg text;
  v_disabled text[] := ARRAY[]::text[];
  v_inserted integer := 0;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM _zapi_shared_copy_map) THEN
    RAISE NOTICE 'copy_shared_zapi_inbound: nada a copiar';
    RETURN;
  END IF;

  -- Desligar só os triggers de utilizador atualmente ativos.
  FOR r IN
    SELECT tgname FROM pg_trigger
    WHERE tgrelid = 'public.messages'::regclass
      AND NOT tgisinternal
      AND tgenabled <> 'D'
  LOOP
    EXECUTE format('ALTER TABLE public.messages DISABLE TRIGGER %I', r.tgname);
    v_disabled := v_disabled || r.tgname::text;
  END LOOP;

  INSERT INTO public.messages (
    workspace_id, conversation_id, direction, content, attachments, sender_id,
    sent_at, delivered_at, read_at, created_at, external_message_id,
    message_type, media_url, media_mime_type, provider_status, metadata
  )
  SELECT
    k.tgt_workspace_id, k.tgt_conversation_id, m.direction, m.content, m.attachments, NULL,
    m.sent_at, m.delivered_at, m.read_at, m.created_at, m.external_message_id,
    m.message_type, m.media_url, m.media_mime_type, m.provider_status,
    COALESCE(m.metadata, '{}'::jsonb) || jsonb_build_object(
      'copied_from_message_id', m.id,
      'copied_from_workspace_id', k.src_workspace_id,
      'copied_from_conversation_id', m.conversation_id,
      'copied_reason', 'shared_zapi_instance',
      'copied_at', now()
    )
  FROM _zapi_shared_copy_map k
  JOIN public.messages m ON m.id = k.src_message_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS v_inserted = ROW_COUNT;

  -- Religar exatamente os triggers desligados acima.
  FOREACH v_tg IN ARRAY v_disabled LOOP
    EXECUTE format('ALTER TABLE public.messages ENABLE TRIGGER %I', v_tg);
  END LOOP;

  RAISE NOTICE 'copy_shared_zapi_inbound: % mensagens copiadas', v_inserted;
END $$;

-- Atualizar as conversas de destino: unread += cópias mais recentes que a
-- última atividade da conversa; last_message_* passa para a cópia mais
-- recente apenas se for mais recente que a atual.
WITH copied AS (
  SELECT m.conversation_id, m.sent_at, m.content
  FROM public.messages m
  JOIN _zapi_shared_copy_map k
    ON k.tgt_conversation_id = m.conversation_id
   AND m.metadata->>'copied_from_message_id' = k.src_message_id::text
),
agg AS (
  SELECT c.id AS conversation_id,
         count(*) FILTER (WHERE c.last_message_at IS NULL OR cp.sent_at > c.last_message_at) AS newer_count,
         max(cp.sent_at) AS newest_at
  FROM public.conversations c
  JOIN copied cp ON cp.conversation_id = c.id
  GROUP BY c.id
),
newest AS (
  SELECT DISTINCT ON (conversation_id) conversation_id, sent_at, content
  FROM copied
  ORDER BY conversation_id, sent_at DESC
)
UPDATE public.conversations c
SET unread_count = c.unread_count + a.newer_count,
    last_message_at = n.sent_at,
    last_message_preview = left(n.content, 100),
    last_message_direction = 'inbound',
    status = CASE WHEN c.status = 'closed' THEN 'open' ELSE c.status END,
    updated_at = now()
FROM agg a
JOIN newest n ON n.conversation_id = a.conversation_id
WHERE c.id = a.conversation_id
  AND a.newer_count > 0
  AND (c.last_message_at IS NULL OR n.sent_at > c.last_message_at);

DROP TABLE IF EXISTS _zapi_shared_copy_map;
