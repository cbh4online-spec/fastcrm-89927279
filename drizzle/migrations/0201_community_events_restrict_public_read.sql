DROP POLICY IF EXISTS "Anyone can read community events" ON public.community_events;

REVOKE SELECT ON public.community_events FROM anon;
GRANT SELECT (id, workspace_id, title, description, event_type, starts_at, ends_at, link, location, location_url, capacity, event_category, rsvp_required, cover_image_url, host_name, price, currency, status, tags, agenda, speakers, registration_url, created_at) ON public.community_events TO anon;

CREATE POLICY "Public can read non-draft community events"
ON public.community_events FOR SELECT TO anon
USING (coalesce(status, '') <> 'draft');

CREATE POLICY "Members can read community events"
ON public.community_events FOR SELECT TO authenticated
USING (workspace_id IN (SELECT public.get_user_workspace_ids()) OR (SELECT public.is_super_admin((SELECT auth.uid()))));