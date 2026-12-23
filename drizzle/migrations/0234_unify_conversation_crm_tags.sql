CREATE OR REPLACE FUNCTION public.tag_key(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT translate(lower(btrim(coalesce(t,''))), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn')
$$;

-- base minus removed keys, plus added (dedup by key, keeps first spelling)
CREATE OR REPLACE FUNCTION public.tags_apply_diff(base text[], added text[], removed text[]) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$
  WITH items AS (
    SELECT t, ord FROM unnest(coalesce(base,'{}'::text[])) WITH ORDINALITY u(t, ord)
    UNION ALL
    SELECT t, 100000 + ord FROM unnest(coalesce(added,'{}'::text[])) WITH ORDINALITY a(t, ord)
  ), f AS (
    SELECT DISTINCT ON (public.tag_key(t)) btrim(t) t, ord FROM items
    WHERE public.tag_key(t) <> ''
      AND public.tag_key(t) NOT IN (SELECT public.tag_key(r) FROM unnest(coalesce(removed,'{}'::text[])) r)
    ORDER BY public.tag_key(t), ord
  )
  SELECT coalesce(array_agg(t ORDER BY ord), '{}'::text[]) FROM f
$$;

CREATE OR REPLACE FUNCTION public.tags_minus(a text[], b text[]) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$
  SELECT coalesce(array_agg(x), '{}'::text[]) FROM unnest(coalesce(a,'{}'::text[])) x
  WHERE public.tag_key(x) <> '' AND public.tag_key(x) NOT IN (SELECT public.tag_key(y) FROM unnest(coalesce(b,'{}'::text[])) y)
$$;

CREATE OR REPLACE FUNCTION public.tags_sync_from_conversation() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE added text[]; removed text[]; relinked boolean;
BEGIN
  IF coalesce(current_setting('fastcrm.tag_sync', true), '') = 'on' THEN RETURN NEW; END IF;
  IF coalesce(NEW.channel_metadata->>'is_group','') = 'true' THEN RETURN NEW; END IF;
  IF NEW.lead_id IS NULL AND NEW.contact_id IS NULL THEN RETURN NEW; END IF;

  relinked := TG_OP = 'INSERT' OR NEW.lead_id IS DISTINCT FROM OLD.lead_id OR NEW.contact_id IS DISTINCT FROM OLD.contact_id;
  PERFORM set_config('fastcrm.tag_sync', 'on', true);
  BEGIN
    IF relinked THEN
      -- union both ways
      UPDATE leads SET tags = tags_apply_diff(tags, NEW.user_tags, '{}') WHERE id = NEW.lead_id AND workspace_id = NEW.workspace_id
        AND cardinality(tags_minus(NEW.user_tags, tags)) > 0;
      UPDATE contacts SET tags = tags_apply_diff(tags, NEW.user_tags, '{}') WHERE id = NEW.contact_id AND workspace_id = NEW.workspace_id
        AND cardinality(tags_minus(NEW.user_tags, tags)) > 0;
      UPDATE conversations c SET user_tags = tags_apply_diff(c.user_tags,
          coalesce((SELECT l.tags FROM leads l WHERE l.id = NEW.lead_id AND l.workspace_id = NEW.workspace_id), '{}') ||
          coalesce((SELECT k.tags FROM contacts k WHERE k.id = NEW.contact_id AND k.workspace_id = NEW.workspace_id), '{}'), '{}')
        WHERE c.id = NEW.id;
    ELSE
      added := tags_minus(NEW.user_tags, OLD.user_tags);
      removed := tags_minus(OLD.user_tags, NEW.user_tags);
      IF cardinality(added) + cardinality(removed) > 0 THEN
        UPDATE leads SET tags = tags_apply_diff(tags, added, removed) WHERE id = NEW.lead_id AND workspace_id = NEW.workspace_id;
        UPDATE contacts SET tags = tags_apply_diff(tags, added, removed) WHERE id = NEW.contact_id AND workspace_id = NEW.workspace_id;
        UPDATE conversations c SET user_tags = tags_apply_diff(c.user_tags, added, removed)
          WHERE c.id <> NEW.id AND c.workspace_id = NEW.workspace_id
            AND coalesce(c.channel_metadata->>'is_group','') <> 'true'
            AND ((NEW.lead_id IS NOT NULL AND c.lead_id = NEW.lead_id) OR (NEW.contact_id IS NOT NULL AND c.contact_id = NEW.contact_id));
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'tags_sync_from_conversation: %', SQLERRM;
  END;
  PERFORM set_config('fastcrm.tag_sync', 'off', true);
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.tags_sync_from_crm() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE added text[]; removed text[];
BEGIN
  IF coalesce(current_setting('fastcrm.tag_sync', true), '') = 'on' THEN RETURN NEW; END IF;
  added := tags_minus(NEW.tags, OLD.tags);
  removed := tags_minus(OLD.tags, NEW.tags);
  IF cardinality(added) + cardinality(removed) = 0 THEN RETURN NEW; END IF;
  PERFORM set_config('fastcrm.tag_sync', 'on', true);
  BEGIN
    IF TG_TABLE_NAME = 'leads' THEN
      UPDATE conversations c SET user_tags = tags_apply_diff(c.user_tags, added, removed)
        WHERE c.lead_id = NEW.id AND c.workspace_id = NEW.workspace_id AND coalesce(c.channel_metadata->>'is_group','') <> 'true';
    ELSE
      UPDATE conversations c SET user_tags = tags_apply_diff(c.user_tags, added, removed)
        WHERE c.contact_id = NEW.id AND c.workspace_id = NEW.workspace_id AND coalesce(c.channel_metadata->>'is_group','') <> 'true';
    END IF;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'tags_sync_from_crm: %', SQLERRM;
  END;
  PERFORM set_config('fastcrm.tag_sync', 'off', true);
  RETURN NEW;
END $$;

REVOKE EXECUTE ON FUNCTION public.tags_sync_from_conversation() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.tags_sync_from_crm() FROM public, anon, authenticated;

DROP TRIGGER IF EXISTS trg_conversations_tags_sync ON public.conversations;
CREATE TRIGGER trg_conversations_tags_sync AFTER INSERT OR UPDATE OF user_tags, lead_id, contact_id ON public.conversations
  FOR EACH ROW EXECUTE FUNCTION public.tags_sync_from_conversation();
DROP TRIGGER IF EXISTS trg_leads_tags_sync ON public.leads;
CREATE TRIGGER trg_leads_tags_sync AFTER UPDATE OF tags ON public.leads
  FOR EACH ROW WHEN (OLD.tags IS DISTINCT FROM NEW.tags) EXECUTE FUNCTION public.tags_sync_from_crm();
DROP TRIGGER IF EXISTS trg_contacts_tags_sync ON public.contacts;
CREATE TRIGGER trg_contacts_tags_sync AFTER UPDATE OF tags ON public.contacts
  FOR EACH ROW WHEN (OLD.tags IS DISTINCT FROM NEW.tags) EXECUTE FUNCTION public.tags_sync_from_crm();

-- One-time union backfill with audit
DO $$
DECLARE r record; v_new text[];
BEGIN
  PERFORM set_config('fastcrm.tag_sync', 'on', true);
  FOR r IN SELECT c.id, c.workspace_id, c.user_tags, c.lead_id, c.contact_id FROM conversations c
     WHERE coalesce(c.channel_metadata->>'is_group','') <> 'true' AND (c.lead_id IS NOT NULL OR c.contact_id IS NOT NULL) LOOP
    v_new := tags_apply_diff(r.user_tags,
      coalesce((SELECT tags FROM leads WHERE id = r.lead_id AND workspace_id = r.workspace_id), '{}') ||
      coalesce((SELECT tags FROM contacts WHERE id = r.contact_id AND workspace_id = r.workspace_id), '{}'), '{}');
    IF cardinality(tags_minus(v_new, r.user_tags)) > 0 THEN
      UPDATE conversations SET user_tags = v_new WHERE id = r.id;
      INSERT INTO activity_logs(workspace_id, table_name, record_id, action, old_data, new_data, changed_fields, module)
      VALUES (r.workspace_id, 'conversations', r.id, 'tags_unified', jsonb_build_object('user_tags', r.user_tags), jsonb_build_object('user_tags', v_new), ARRAY['user_tags'], 'tags_sync');
    END IF;
    IF r.lead_id IS NOT NULL THEN
      INSERT INTO activity_logs(workspace_id, table_name, record_id, action, old_data, new_data, changed_fields, module)
      SELECT r.workspace_id, 'leads', l.id, 'tags_unified', jsonb_build_object('tags', l.tags), jsonb_build_object('tags', tags_apply_diff(l.tags, v_new, '{}')), ARRAY['tags'], 'tags_sync'
      FROM leads l WHERE l.id = r.lead_id AND l.workspace_id = r.workspace_id AND cardinality(tags_minus(v_new, l.tags)) > 0;
      UPDATE leads SET tags = tags_apply_diff(tags, v_new, '{}') WHERE id = r.lead_id AND workspace_id = r.workspace_id AND cardinality(tags_minus(v_new, tags)) > 0;
    END IF;
    IF r.contact_id IS NOT NULL THEN
      INSERT INTO activity_logs(workspace_id, table_name, record_id, action, old_data, new_data, changed_fields, module)
      SELECT r.workspace_id, 'contacts', k.id, 'tags_unified', jsonb_build_object('tags', k.tags), jsonb_build_object('tags', tags_apply_diff(k.tags, v_new, '{}')), ARRAY['tags'], 'tags_sync'
      FROM contacts k WHERE k.id = r.contact_id AND k.workspace_id = r.workspace_id AND cardinality(tags_minus(v_new, k.tags)) > 0;
      UPDATE contacts SET tags = tags_apply_diff(tags, v_new, '{}') WHERE id = r.contact_id AND workspace_id = r.workspace_id AND cardinality(tags_minus(v_new, tags)) > 0;
    END IF;
  END LOOP;
  PERFORM set_config('fastcrm.tag_sync', 'off', true);
END $$;