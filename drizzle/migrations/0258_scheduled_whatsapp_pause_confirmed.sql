CREATE OR REPLACE FUNCTION public.lead_contact_hard_blocked(p_workspace uuid, p_lead uuid, p_phone text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.leads l
     WHERE l.workspace_id = p_workspace AND l.contact_paused AND l.contact_pause_hard
       AND (l.id = p_lead OR (length(regexp_replace(coalesce(p_phone,''),'\D','','g')) >= 9 AND EXISTS (
             SELECT 1 FROM unnest(ARRAY[l.phone, l.preferred_contact_phone]) p(phone)
              WHERE nullif(btrim(p.phone),'') IS NOT NULL
                AND right(regexp_replace(p.phone,'\D','','g'),9) = right(regexp_replace(p_phone,'\D','','g'),9)))));
$$;
REVOKE EXECUTE ON FUNCTION public.lead_contact_hard_blocked(uuid, uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.lead_contact_hard_blocked(uuid, uuid, text) TO authenticated, service_role;

-- A pausa «sem interesse» admite envio manual com confirmação explícita. Um agendamento
-- confirmado pela pessoa (metadata.contact_pause_confirmed) e enviado na sessão dela
-- (metadata.dispatch = 'browser') fica pendente; «não contactar» continua a cancelar sempre.
CREATE OR REPLACE FUNCTION public.whatsapp_scheduled_contact_pause_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'pending' AND public.lead_contact_blocked(NEW.workspace_id, NEW.lead_id, NEW.to_phone) THEN
    IF coalesce(NEW.metadata->>'contact_pause_confirmed','') = 'true'
       AND coalesce(NEW.metadata->>'dispatch','') = 'browser'
       AND NOT public.lead_contact_hard_blocked(NEW.workspace_id, NEW.lead_id, NEW.to_phone) THEN
      RETURN NEW;
    END IF;
    NEW.status := 'cancelled';
    NEW.last_error := 'Cancelada: pausa de contacto na lead.';
    NEW.metadata := coalesce(NEW.metadata,'{}'::jsonb) || jsonb_build_object('cancel_reason','contact_pause','cancelled_at', now());
  END IF;
  RETURN NEW;
END $$;