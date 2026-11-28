-- Meta Lead Ads: recuperar o seguimento de leads que entraram antes de ele existir (ou em que falhou).
-- «Importar leads anteriores» passa a pedir o seguimento para os leads do formulário que ainda não têm
-- nenhuma tarefa de resposta; o mesmo trigger trata o pedido, por isso a lógica é uma só.

ALTER TABLE public.meta_lead_ads_receipts ADD COLUMN IF NOT EXISTS followup_requested_at timestamptz;

DROP TRIGGER IF EXISTS trg_meta_lead_ads_followup ON public.meta_lead_ads_receipts;
CREATE TRIGGER trg_meta_lead_ads_followup
  AFTER INSERT OR UPDATE OF followup_requested_at ON public.meta_lead_ads_receipts
  FOR EACH ROW EXECUTE FUNCTION public.meta_lead_ads_followup();

CREATE OR REPLACE FUNCTION public.meta_lead_ads_request_followup(p_workspace_id uuid, p_form_id text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public, pg_temp AS $$
DECLARE v_count integer;
BEGIN
  IF p_workspace_id IS NULL OR p_form_id IS NULL OR p_form_id !~ '^[0-9]{1,64}$' THEN RETURN 0; END IF;
  -- Só leads sem nenhuma tarefa de resposta (em qualquer estado): nunca repete uma tarefa já tratada.
  UPDATE public.meta_lead_ads_receipts r SET followup_requested_at = now()
  WHERE r.workspace_id = p_workspace_id AND r.form_id = p_form_id AND r.lead_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.tasks t
      WHERE t.workspace_id = r.workspace_id AND t.related_type = 'lead' AND t.related_id::text = r.lead_id::text
        AND t.title LIKE 'Responder ao lead Meta:%');
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.meta_lead_ads_request_followup(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.meta_lead_ads_request_followup(uuid, text) TO service_role;
