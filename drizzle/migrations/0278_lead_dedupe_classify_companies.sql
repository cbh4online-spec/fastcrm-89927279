CREATE OR REPLACE FUNCTION public.lead_dedupe_classify(p_workspace uuid)
RETURNS TABLE(norm_phone text, lead_id uuid, lead_count integer, group_class text, review_reason text, is_principal boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  WITH a AS (
    SELECT l.id, l.name, l.created_at, l.first_contacted_at, l.contact_paused, l.contact_pause_hard, l.is_blocked,
           NULLIF(regexp_replace(COALESCE(l.tax_id, ''), '\D', '', 'g'), '') AS nif,
           public.sj_norm_phone(l.phone) AS np
      FROM public.leads l
     WHERE l.workspace_id = p_workspace AND l.archived_at IS NULL AND l.phone IS NOT NULL
  ), d AS (
    SELECT a.* FROM a WHERE a.np IN (SELECT np FROM a WHERE np IS NOT NULL GROUP BY np HAVING count(*) > 1)
  ), m AS (
    SELECT d.*,
           public.lead_dedupe_name_norm(d.name) AS nn,
           public.lead_dedupe_name_generic(d.name) AS generic,
           EXISTS (SELECT 1 FROM public.opportunities o WHERE o.lead_id = d.id) AS has_opp,
           EXISTS (SELECT 1 FROM public.task_sequence_enrollments e WHERE e.lead_id = d.id AND e.status IN ('active', 'paused')) AS has_enr,
           EXISTS (SELECT 1 FROM public.tasks t WHERE t.related_type = 'lead' AND t.related_id = d.id AND t.status = 'pending') AS has_pending,
           EXISTS (SELECT 1 FROM public.conversations c WHERE c.lead_id = d.id) AS has_conv
      FROM d
  ), r AS (
    SELECT m.*, row_number() OVER (PARTITION BY m.np
             ORDER BY m.has_opp DESC, m.has_enr DESC, m.has_pending DESC, m.has_conv DESC,
                      m.first_contacted_at DESC NULLS LAST, m.created_at ASC, m.id) AS rn
      FROM m
  ), g AS (
    SELECT r.np, count(*)::int AS n,
           COALESCE(array_agg(DISTINCT r.nn) FILTER (WHERE NOT r.generic), '{}') AS names,
           COALESCE(bool_or(r.nn ~ '(^| )(lda|limitada|unipessoal|sa|s a)( |$)') FILTER (WHERE NOT r.generic), false) AS has_legal,
           count(DISTINCT r.nif) FILTER (WHERE r.nif IS NOT NULL AND r.nif NOT IN ('999999990', '999999999', '000000000')) > 1 AS nif_diff,
           (count(DISTINCT COALESCE(r.contact_paused, false)) > 1
             OR count(DISTINCT COALESCE(r.contact_pause_hard, false)) > 1
             OR count(DISTINCT COALESCE(r.is_blocked, false)) > 1) AS pause_diff,
           (array_agg(r.id) FILTER (WHERE r.rn = 1))[1] AS principal
      FROM r GROUP BY r.np
  ), c AS (
    SELECT g.*,
           CASE
             WHEN NOT public.lead_dedupe_names_safe(g.names) THEN 'nomes_diferentes'
             WHEN g.has_legal AND cardinality(g.names) > 1 THEN 'nomes_diferentes'
             WHEN g.nif_diff THEN 'nif_diferente'
             WHEN g.pause_diff THEN 'pausa_ou_bloqueio_so_numa_lead'
             WHEN EXISTS (
               SELECT 1 FROM r r2 JOIN public.task_sequence_enrollments e2 ON e2.lead_id = r2.id AND e2.status IN ('active', 'paused')
                WHERE r2.np = g.np AND r2.rn > 1
                  AND NOT EXISTS (SELECT 1 FROM public.task_sequence_enrollments e1
                                   WHERE e1.lead_id = g.principal AND e1.sequence_id = e2.sequence_id AND e1.status IN ('active', 'paused'))
             ) THEN 'inscricao_ativa_noutra_lead'
           END AS reason
      FROM g
  )
  SELECT r.np, r.id, c.n, CASE WHEN c.reason IS NULL THEN 'safe' ELSE 'review' END, c.reason, (r.rn = 1)
    FROM r JOIN c ON c.np = r.np
$function$;
REVOKE EXECUTE ON FUNCTION public.lead_dedupe_classify(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lead_dedupe_classify(uuid) TO service_role;