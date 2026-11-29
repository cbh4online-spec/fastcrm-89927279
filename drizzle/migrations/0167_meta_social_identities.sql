-- Reconhecer quem escreve pelo Messenger/Instagram das Páginas ligadas.
-- Cada pessoa (identificador da Meta, por canal) fica associada ao lead/contacto do CRM:
--   1. ligação guardada (manual ou anterior) → a conversa abre já com a ficha;
--   2. Instagram: nome de utilizador igual ao Instagram de um único lead/contacto → liga sozinho;
--   3. sem certeza → não liga (a caixa de entrada sugere por nome e o utilizador confirma).

CREATE TABLE IF NOT EXISTS public.meta_social_identities (
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('messenger', 'instagram')),
  sender_id text NOT NULL CHECK (sender_id ~ '^[0-9]{1,64}$'),
  lead_id uuid,
  contact_id uuid,
  username text,
  display_name text,
  matched_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, channel, sender_id)
);
ALTER TABLE public.meta_social_identities ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.meta_social_identities TO service_role;
REVOKE ALL ON public.meta_social_identities FROM PUBLIC, anon, authenticated;

-- Nome de utilizador de um endereço/identificador de Instagram ("https://instagram.com/Ana.Silva/?x=1", "@ana.silva").
CREATE OR REPLACE FUNCTION public.meta_instagram_handle(p_value text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path TO public, pg_temp AS $$
  SELECT NULLIF(lower(regexp_replace(
    regexp_replace(btrim(coalesce(p_value, '')), '^(https?://)?(www\.|m\.)?(instagram\.com/|instagr\.am/)?@?', '', 'i'),
    '[/?#\s].*$', '')), '')
$$;

CREATE OR REPLACE FUNCTION public.meta_messaging_resolve_identity(
  p_workspace_id uuid, p_channel text, p_sender_id text, p_username text, p_display_name text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public, pg_temp AS $$
DECLARE
  v_identity public.meta_social_identities%ROWTYPE;
  v_handle text := public.meta_instagram_handle(p_username);
  v_lead uuid;
  v_contact uuid;
  v_matches integer;
  v_matched_by text;
BEGIN
  IF p_workspace_id IS NULL OR p_channel NOT IN ('messenger', 'instagram') OR p_sender_id IS NULL OR p_sender_id !~ '^[0-9]{1,64}$' THEN
    RAISE EXCEPTION 'invalid_input';
  END IF;

  INSERT INTO public.meta_social_identities (workspace_id, channel, sender_id, username, display_name)
  VALUES (p_workspace_id, p_channel, p_sender_id, v_handle, NULLIF(btrim(left(coalesce(p_display_name, ''), 200)), ''))
  ON CONFLICT (workspace_id, channel, sender_id) DO UPDATE
    SET username = COALESCE(EXCLUDED.username, public.meta_social_identities.username),
        display_name = COALESCE(EXCLUDED.display_name, public.meta_social_identities.display_name),
        updated_at = now()
  RETURNING * INTO v_identity;

  -- 1. Ligação guardada, se a ficha ainda existir.
  IF v_identity.lead_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.leads WHERE id = v_identity.lead_id AND workspace_id = p_workspace_id) THEN
    RETURN jsonb_build_object('lead_id', v_identity.lead_id, 'contact_id', NULL, 'matched_by', 'saved');
  END IF;
  IF v_identity.contact_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.contacts WHERE id = v_identity.contact_id AND workspace_id = p_workspace_id) THEN
    RETURN jsonb_build_object('lead_id', NULL, 'contact_id', v_identity.contact_id, 'matched_by', 'saved');
  END IF;

  -- 2. Instagram: só liga quando há exatamente uma ficha com este nome de utilizador.
  IF p_channel = 'instagram' AND v_handle IS NOT NULL THEN
    SELECT count(*), (array_agg(id))[1] INTO v_matches, v_contact FROM public.contacts
      WHERE workspace_id = p_workspace_id AND archived_at IS NULL AND deleted_at IS NULL
        AND public.meta_instagram_handle(instagram_url) = v_handle;
    IF v_matches = 1 THEN
      v_matched_by := 'instagram_username';
    ELSE
      v_contact := NULL;
      IF v_matches = 0 THEN
        SELECT count(*), (array_agg(id))[1] INTO v_matches, v_lead FROM public.leads
          WHERE workspace_id = p_workspace_id AND archived_at IS NULL
            AND (public.meta_instagram_handle(instagram_url) = v_handle OR lower(external_username) = v_handle);
        IF v_matches = 1 THEN v_matched_by := 'instagram_username'; ELSE v_lead := NULL; END IF;
      END IF;
    END IF;
  END IF;

  IF v_matched_by IS NOT NULL THEN
    UPDATE public.meta_social_identities
      SET lead_id = v_lead, contact_id = v_contact, matched_by = v_matched_by, updated_at = now()
      WHERE workspace_id = p_workspace_id AND channel = p_channel AND sender_id = p_sender_id;
  END IF;
  RETURN jsonb_build_object('lead_id', v_lead, 'contact_id', v_contact, 'matched_by', v_matched_by);
END;
$$;
REVOKE ALL ON FUNCTION public.meta_messaging_resolve_identity(uuid, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.meta_messaging_resolve_identity(uuid, text, text, text, text) TO service_role;

-- Quando alguém liga (ou cria) a ficha numa conversa do Messenger/Instagram, a ligação fica guardada para as
-- conversas seguintes dessa pessoa. Uma falha aqui nunca impede a alteração da conversa.
CREATE OR REPLACE FUNCTION public.meta_social_identity_remember() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public, pg_temp AS $$
DECLARE
  v_sender text := NEW.channel_metadata ->> 'sender_id';
BEGIN
  IF NEW.channel_metadata ->> 'source' IS DISTINCT FROM 'meta_page' OR NEW.channel::text NOT IN ('messenger', 'instagram')
     OR v_sender IS NULL OR v_sender !~ '^[0-9]{1,64}$' OR (NEW.lead_id IS NULL AND NEW.contact_id IS NULL) THEN
    RETURN NEW;
  END IF;
  BEGIN
    INSERT INTO public.meta_social_identities (workspace_id, channel, sender_id, lead_id, contact_id, display_name, username, matched_by)
    VALUES (NEW.workspace_id, NEW.channel::text, v_sender, NEW.lead_id, CASE WHEN NEW.lead_id IS NULL THEN NEW.contact_id END,
            NEW.channel_metadata ->> 'from_name', public.meta_instagram_handle(NEW.channel_metadata ->> 'instagram_username'), 'manual')
    ON CONFLICT (workspace_id, channel, sender_id) DO UPDATE
      SET lead_id = EXCLUDED.lead_id, contact_id = EXCLUDED.contact_id, updated_at = now(),
          matched_by = CASE WHEN public.meta_social_identities.lead_id IS NOT DISTINCT FROM EXCLUDED.lead_id
                             AND public.meta_social_identities.contact_id IS NOT DISTINCT FROM EXCLUDED.contact_id
                            THEN public.meta_social_identities.matched_by ELSE 'manual' END;
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.meta_social_identity_remember() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS meta_social_identity_remember ON public.conversations;
CREATE TRIGGER meta_social_identity_remember
  AFTER INSERT OR UPDATE OF lead_id, contact_id ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.meta_social_identity_remember();
