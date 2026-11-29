ALTER TABLE public.sj_enrollments DROP CONSTRAINT IF EXISTS sj_enr_fin_chk;
ALTER TABLE public.sj_enrollments ADD CONSTRAINT sj_enr_fin_chk CHECK (financial_status IS NULL OR financial_status IN ('unpaid','partial','paid','overdue','refunded','waived','sem_plano','em_dia','parcial','em_atraso','liquidado'));

ALTER TABLE public.proposals ADD COLUMN IF NOT EXISTS lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS proposals_lead_id_idx ON public.proposals(lead_id);

DROP POLICY IF EXISTS "Anyone can read community events" ON public.community_events;
CREATE POLICY "Anyone can read community events" ON public.community_events FOR SELECT TO anon, authenticated USING (true);
GRANT SELECT ON public.community_events TO anon;