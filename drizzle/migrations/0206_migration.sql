CREATE OR REPLACE FUNCTION public.get_upcoming_renewals(days_ahead integer DEFAULT 7)
 RETURNS TABLE(subscription_id uuid, workspace_id uuid, opportunity_id uuid, company_name text, contact_name text, mrr_amount numeric, renewal_date date, days_until_renewal integer, assigned_to uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  RETURN QUERY
  SELECT s.id, s.workspace_id, s.opportunity_id, c.name, ct.name, s.mrr_amount,
    s.renewal_date::date, (s.renewal_date::date - CURRENT_DATE),
    o.owner_id AS assigned_to
  FROM subscriptions s
  LEFT JOIN companies c ON s.company_id = c.id
  LEFT JOIN contacts ct ON s.contact_id = ct.id
  LEFT JOIN opportunities o ON s.opportunity_id = o.id
  WHERE s.status = 'active'
    AND s.renewal_date IS NOT NULL
    AND s.renewal_date::date <= CURRENT_DATE + days_ahead
    AND s.renewal_date::date >= CURRENT_DATE;
END;
$function$;