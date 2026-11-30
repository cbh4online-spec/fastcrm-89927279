-- Ficha da lead: aviso de duplicado no topo.
-- Procura contactos, empresas e outras leads do mesmo workspace com o mesmo email ou o mesmo telefone
-- (últimos 9 dígitos, como na entrada das leads Meta, para «912 345 678» coincidir com «+351912345678»).

CREATE OR REPLACE FUNCTION public.lead_possible_duplicates(p_lead uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  l record;
  v_email text;
  v_phone text;
  v_result jsonb;
BEGIN
  SELECT id, workspace_id, email, phone INTO l FROM public.leads WHERE id = p_lead;
  IF NOT FOUND THEN RETURN '[]'::jsonb; END IF;

  IF NOT public.is_super_admin(auth.uid()) AND NOT EXISTS (
    SELECT 1 FROM public.workspace_members WHERE workspace_id = l.workspace_id AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Sem acesso a esta lead.' USING ERRCODE = '42501';
  END IF;

  v_email := NULLIF(lower(btrim(COALESCE(l.email, ''))), '');
  v_phone := right(regexp_replace(COALESCE(l.phone, ''), '\D', '', 'g'), 9);
  IF length(v_phone) < 9 THEN v_phone := NULL; END IF;
  IF v_email IS NULL AND v_phone IS NULL THEN RETURN '[]'::jsonb; END IF;

  WITH m AS (
    SELECT 'contact' AS kind, c.id, COALESCE(NULLIF(btrim(c.name), ''), concat_ws(' ', c.first_name, c.last_name)) AS name,
           c.created_at, c.lifecycle_stage::text AS detail,
           CASE WHEN v_email IS NOT NULL AND lower(btrim(COALESCE(c.email, ''))) = v_email THEN 'email' ELSE 'telefone' END AS match
      FROM public.contacts c
     WHERE c.workspace_id = l.workspace_id AND c.deleted_at IS NULL
       AND ((v_email IS NOT NULL AND lower(btrim(COALESCE(c.email, ''))) = v_email)
         OR (v_phone IS NOT NULL AND right(regexp_replace(COALESCE(c.phone, ''), '\D', '', 'g'), 9) = v_phone))
    UNION ALL
    SELECT 'company', co.id, co.name, co.created_at, NULL,
           CASE WHEN v_email IS NOT NULL AND lower(btrim(COALESCE(co.email, ''))) = v_email THEN 'email' ELSE 'telefone' END
      FROM public.companies co
     WHERE co.workspace_id = l.workspace_id AND co.deleted_at IS NULL AND co.archived_at IS NULL
       AND ((v_email IS NOT NULL AND lower(btrim(COALESCE(co.email, ''))) = v_email)
         OR (v_phone IS NOT NULL AND right(regexp_replace(COALESCE(co.phone, ''), '\D', '', 'g'), 9) = v_phone))
    UNION ALL
    SELECT 'lead', o.id, o.name, o.created_at, o.status::text,
           CASE WHEN v_email IS NOT NULL AND lower(btrim(COALESCE(o.email, ''))) = v_email THEN 'email' ELSE 'telefone' END
      FROM public.leads o
     WHERE o.workspace_id = l.workspace_id AND o.id <> l.id AND o.archived_at IS NULL
       AND ((v_email IS NOT NULL AND lower(btrim(COALESCE(o.email, ''))) = v_email)
         OR (v_phone IS NOT NULL AND right(regexp_replace(COALESCE(o.phone, ''), '\D', '', 'g'), 9) = v_phone))
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
           'kind', kind, 'id', id, 'name', name, 'created_at', created_at, 'detail', detail, 'match', match)
           ORDER BY CASE kind WHEN 'contact' THEN 0 WHEN 'company' THEN 1 ELSE 2 END, created_at), '[]'::jsonb)
    INTO v_result
    FROM (SELECT * FROM m ORDER BY CASE kind WHEN 'contact' THEN 0 WHEN 'company' THEN 1 ELSE 2 END, created_at LIMIT 10) x;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.lead_possible_duplicates(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lead_possible_duplicates(uuid) TO authenticated;
