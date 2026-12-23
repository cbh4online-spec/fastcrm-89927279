CREATE TABLE IF NOT EXISTS public.workspace_send_windows (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 workspace_id uuid NOT NULL UNIQUE REFERENCES public.workspaces(id),
 timezone text NOT NULL DEFAULT 'Europe/Lisbon',
 window_start time NOT NULL DEFAULT '08:00',
 window_end time NOT NULL DEFAULT '22:00',
 active_weekdays smallint[] NOT NULL DEFAULT ARRAY[1,2,3,4,5,6,7]::smallint[],
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT workspace_send_windows_time_check CHECK (window_start<window_end),
 CONSTRAINT workspace_send_windows_days_check CHECK (cardinality(active_weekdays)>0 AND active_weekdays<@ARRAY[1,2,3,4,5,6,7]::smallint[] AND array_position(active_weekdays,NULL) IS NULL)
);
GRANT SELECT, INSERT, UPDATE ON public.workspace_send_windows TO authenticated;
GRANT ALL ON public.workspace_send_windows TO service_role;
ALTER TABLE public.workspace_send_windows ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.sequence_send_window_validate() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name=NEW.timezone) THEN RAISE EXCEPTION 'Invalid send window timezone' USING ERRCODE='22023'; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.sequence_send_window_validate() FROM PUBLIC,anon,authenticated;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.workspace_send_windows'::regclass AND tgname='sequence_send_window_validate') THEN CREATE TRIGGER sequence_send_window_validate BEFORE INSERT OR UPDATE ON public.workspace_send_windows FOR EACH ROW EXECUTE FUNCTION public.sequence_send_window_validate(); END IF;
 IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.workspace_send_windows'::regclass AND tgname='update_workspace_send_windows_updated_at') THEN CREATE TRIGGER update_workspace_send_windows_updated_at BEFORE UPDATE ON public.workspace_send_windows FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column(); END IF;
END $$;
INSERT INTO public.workspace_send_windows(workspace_id)
SELECT id FROM public.workspaces WHERE id IN ('430c7917-8398-4c71-9c2d-d39389ad04e5','d9e3d0ae-5893-41e9-97f3-7d7ce6a06f0f') ON CONFLICT (workspace_id) DO NOTHING;
/* DOWN (reverse dependent function/RLS blocks first; archive new settings before removal):
DROP TABLE IF EXISTS public.workspace_send_windows;
DROP FUNCTION IF EXISTS public.sequence_send_window_validate();
*/