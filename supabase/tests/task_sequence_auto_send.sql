-- Isolated PostgreSQL fixture test for the automatic WhatsApp sequence send (browser session, Z-API).
-- Load task_sequence_messaging.fixture.sql, drizzle 0214/0215/0219-0225 and
-- supabase/migrations/20261207190000_task_sequence_auto_whatsapp_browser.sql first.
-- No network sends. Every fixture mutation is rolled back.
BEGIN;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS email text, ADD COLUMN IF NOT EXISTS company_name text;
ALTER TABLE public.contacts ADD COLUMN IF NOT EXISTS email text;
CREATE TABLE IF NOT EXISTS public.conversations(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),workspace_id uuid,channel text,lead_id uuid,contact_id uuid,external_thread_id text);
CREATE TABLE IF NOT EXISTS public.messages(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),conversation_id uuid,direction text,sent_at timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS public.whatsapp_provider_instances(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),workspace_id uuid,provider_name text,active boolean DEFAULT true,created_at timestamptz DEFAULT now());
DO $$
DECLARE w uuid:='430c7917-8398-4c71-9c2d-d39389ad04e5'; admin_id uuid:='00000000-0000-0000-0000-000000000001'; owner_id uuid:='00000000-0000-0000-0000-000000000002'; other_id uuid:='00000000-0000-0000-0000-000000000004';
 l1 uuid:='00000000-0000-0000-0000-000000000010'; l2 uuid:='00000000-0000-0000-0000-000000000011'; l3 uuid:='00000000-0000-0000-0000-000000000012'; l4 uuid:='00000000-0000-0000-0000-000000000013';
 s uuid; r jsonb; logid uuid; t uuid; nt uuid; nlog uuid; c uuid; denied boolean;
BEGIN
 SELECT id INTO s FROM public.task_sequences WHERE workspace_id=w AND name='Pharliss — primeiro contacto';
 INSERT INTO public.leads(id,workspace_id,name,phone,assigned_to) VALUES(l2,w,'Rita Reply','351900000002',owner_id),(l3,w,'Olga Optout','351900000003',owner_id),(l4,w,'Sem Telefone',NULL,owner_id);
 UPDATE public.workspace_send_windows SET window_start='00:00',window_end='23:59:59' WHERE workspace_id=w;

 -- 1. Um passo WhatsApp automático exige texto ou modelo.
 denied:=false;
 BEGIN UPDATE public.task_sequence_steps SET send_mode='automatic',message_body=NULL WHERE sequence_id=s AND position=1; EXCEPTION WHEN check_violation THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Automatic WhatsApp without text or template must be rejected'; END IF;
 UPDATE public.task_sequence_steps SET send_mode='automatic',message_body='Olá {{primeiro_nome}}' WHERE sequence_id=s AND channel='whatsapp';

 PERFORM set_config('request.jwt.claim.sub',owner_id::text,true);
 PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'role','authenticated')::text,true);
 EXECUTE 'SET LOCAL ROLE authenticated';
 r:=public.task_sequence_enroll(w,s,'lead',ARRAY[l1],now()-interval '1 minute');
 IF (r->>'created')::integer<>1 THEN RAISE EXCEPTION 'Enroll failed: %',r; END IF;
 t:=(r->'created_task_ids'->>0)::uuid;
 SELECT id INTO logid FROM public.sequence_message_log WHERE task_id=t;
 IF NOT EXISTS(SELECT 1 FROM public.sequence_message_log WHERE id=logid AND status='scheduled' AND send_mode='automatic') THEN RAISE EXCEPTION 'Automatic log must be scheduled'; END IF;

 -- 1b. Com a API oficial da Meta ativa, nada é reservado; com Z-API (ou sem instância) segue.
 EXECUTE 'RESET ROLE';
 INSERT INTO public.whatsapp_provider_instances(workspace_id,provider_name) VALUES(w,'meta_cloud_api');
 EXECUTE 'SET LOCAL ROLE authenticated';
 r:=public.sequence_auto_claim_next(w);
 IF r->>'state'<>'unsupported_provider' OR EXISTS(SELECT 1 FROM public.sequence_message_log WHERE id=logid AND (claimed_at IS NOT NULL OR status<>'scheduled')) THEN RAISE EXCEPTION 'Meta workspaces must stay untouched: %',r; END IF;
 EXECUTE 'RESET ROLE';
 UPDATE public.whatsapp_provider_instances SET provider_name='zapi' WHERE workspace_id=w;
 EXECUTE 'SET LOCAL ROLE authenticated';

 -- 2. Quem não é gestor nem responsável não reserva nada.
 PERFORM set_config('request.jwt.claim.sub',other_id::text,true);
 r:=public.sequence_auto_claim_next(w);
 IF r->>'state'<>'idle' THEN RAISE EXCEPTION 'Unrelated agent must stay idle: %',r; END IF;

 -- 3. O responsável reserva; a seguir aplica-se o intervalo mínimo.
 PERFORM set_config('request.jwt.claim.sub',owner_id::text,true);
 r:=public.sequence_auto_claim_next(w);
 IF r->>'state'<>'claimed' OR (r->>'log_id')::uuid<>logid OR r->>'phone'<>'351900000001' OR r->>'body'<>'Olá {{primeiro_nome}}' OR r->>'entity_type'<>'lead' THEN RAISE EXCEPTION 'Claim payload: %',r; END IF;
 r:=public.sequence_auto_claim_next(w);
 IF r->>'state'<>'wait' THEN RAISE EXCEPTION 'Minimum gap must apply: %',r; END IF;

 -- 4. Só quem reservou fecha a mensagem.
 PERFORM set_config('request.jwt.claim.sub',admin_id::text,true);
 denied:=false;
 BEGIN PERFORM public.sequence_auto_finish(logid,true,'x',NULL,NULL); EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'Only the claimer may finish'; END IF;

 -- 5. Enviada: registo, tarefa concluída e passo seguinte criado pelo trigger existente.
 PERFORM set_config('request.jwt.claim.sub',owner_id::text,true);
 r:=public.sequence_auto_finish(logid,true,'zapi-1','Olá QA',NULL);
 IF r->>'state'<>'sent' THEN RAISE EXCEPTION 'Finish sent: %',r; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.sequence_message_log WHERE id=logid AND status='sent' AND provider='whatsapp_pro' AND provider_message_id='zapi-1' AND rendered_body='Olá QA' AND sent_at IS NOT NULL) THEN RAISE EXCEPTION 'Sent log state'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.tasks WHERE id=t AND status='done') THEN RAISE EXCEPTION 'Task must be done'; END IF;
 SELECT id INTO nt FROM public.tasks WHERE chained_from_task_id=t;
 SELECT id INTO nlog FROM public.sequence_message_log WHERE task_id=nt AND status='scheduled' AND send_mode='automatic';
 IF nt IS NULL OR nlog IS NULL THEN RAISE EXCEPTION 'Successor task and scheduled log expected'; END IF;
 -- Repetir o registo não muda nada (idempotente).
 r:=public.sequence_auto_finish(logid,true,'zapi-2','Outro texto',NULL);
 IF r->>'state'<>'sent' OR coalesce((r->>'already')::boolean,false) IS NOT TRUE THEN RAISE EXCEPTION 'Repeated finish must report already sent: %',r; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.sequence_message_log WHERE id=logid AND status='sent' AND provider_message_id='zapi-1' AND rendered_body='Olá QA') THEN RAISE EXCEPTION 'Repeated finish changed the log'; END IF;
 IF (SELECT count(*) FROM public.tasks WHERE chained_from_task_id=t)<>1 THEN RAISE EXCEPTION 'Repeated finish duplicated the successor'; END IF;

 -- 6. Passo seguinte em atraso: nunca no mesmo dia do toque anterior.
 EXECUTE 'RESET ROLE';
 UPDATE public.sequence_message_log SET claimed_at=now()-interval '1 hour' WHERE id=logid;
 UPDATE public.sequence_message_log SET scheduled_at=now()-interval '1 minute' WHERE id=nlog;
 EXECUTE 'SET LOCAL ROLE authenticated';
 r:=public.sequence_auto_claim_next(w);
 IF r->>'state'<>'idle' THEN RAISE EXCEPTION 'Same-day second touch must wait: %',r; END IF;
 EXECUTE 'RESET ROLE';
 UPDATE public.sequence_message_log SET sent_at=now()-interval '2 days',claimed_at=now()-interval '2 days' WHERE id=logid;
 EXECUTE 'SET LOCAL ROLE authenticated';
 r:=public.sequence_auto_claim_next(w);
 IF r->>'state'<>'claimed' OR (r->>'log_id')::uuid<>nlog THEN RAISE EXCEPTION 'Second step claim: %',r; END IF;

 -- 7. Falhada: fica em erro, a tarefa continua aberta e não volta a ser reservada.
 r:=public.sequence_auto_finish(nlog,false,NULL,NULL,'Z-API desligado');
 IF NOT EXISTS(SELECT 1 FROM public.sequence_message_log WHERE id=nlog AND status='error' AND error_message='Z-API desligado') OR NOT EXISTS(SELECT 1 FROM public.tasks WHERE id=nt AND status='pending') THEN RAISE EXCEPTION 'Failed send state'; END IF;
 EXECUTE 'RESET ROLE';
 UPDATE public.sequence_message_log SET claimed_at=now()-interval '1 hour' WHERE id=nlog;
 EXECUTE 'SET LOCAL ROLE authenticated';
 r:=public.sequence_auto_claim_next(w);
 IF r->>'state'<>'idle' THEN RAISE EXCEPTION 'Failed message must not be retried: %',r; END IF;

 -- 8. Resposta da pessoa: não envia e põe a inscrição em pausa.
 r:=public.task_sequence_enroll(w,s,'lead',ARRAY[l2],now()-interval '1 minute');
 EXECUTE 'RESET ROLE';
 INSERT INTO public.conversations(workspace_id,channel,external_thread_id) VALUES(w,'whatsapp','351900000002') RETURNING id INTO c;
 INSERT INTO public.messages(conversation_id,direction,sent_at) VALUES(c,'inbound',now());
 EXECUTE 'SET LOCAL ROLE authenticated';
 r:=public.sequence_auto_claim_next(w);
 IF r->>'state'<>'skipped' THEN RAISE EXCEPTION 'Reply must skip: %',r; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.task_sequence_enrollments WHERE lead_id=l2 AND status='paused') OR NOT EXISTS(SELECT 1 FROM public.sequence_message_log WHERE lead_id=l2 AND status='skipped' AND error_message LIKE '%respondeu%' AND claimed_at IS NULL) THEN RAISE EXCEPTION 'Reply pause state'; END IF;

 -- 9. Oposição registada depois da inscrição: não envia.
 r:=public.task_sequence_enroll(w,s,'lead',ARRAY[l3],now()-interval '1 minute');
 EXECUTE 'RESET ROLE';
 INSERT INTO public.whatsapp_optouts VALUES(w,'+351 900 000 003');
 EXECUTE 'SET LOCAL ROLE authenticated';
 r:=public.sequence_auto_claim_next(w);
 IF r->>'state'<>'skipped' OR NOT EXISTS(SELECT 1 FROM public.sequence_message_log WHERE lead_id=l3 AND status='skipped' AND error_message LIKE '%não ser contactado%') THEN RAISE EXCEPTION 'Opt-out must skip: %',r; END IF;

 -- 10. Sem telefone: erro, tarefa aberta, sem contar para o limite.
 r:=public.task_sequence_enroll(w,s,'lead',ARRAY[l4],now()-interval '1 minute');
 r:=public.sequence_auto_claim_next(w);
 IF r->>'reason'<>'no_phone' OR NOT EXISTS(SELECT 1 FROM public.sequence_message_log WHERE lead_id=l4 AND status='error' AND claimed_at IS NULL) THEN RAISE EXCEPTION 'No phone: %',r; END IF;

 -- 11. Limite diário.
 EXECUTE 'RESET ROLE';
 UPDATE public.workspace_send_windows SET auto_daily_limit=1 WHERE workspace_id=w;
 UPDATE public.sequence_message_log SET claimed_at=now()-interval '10 minutes' WHERE id=nlog AND (now()-interval '10 minutes')>=date_trunc('day',now() AT TIME ZONE 'Europe/Lisbon') AT TIME ZONE 'Europe/Lisbon';
 EXECUTE 'SET LOCAL ROLE authenticated';
 r:=public.sequence_auto_claim_next(w);
 IF r->>'state' NOT IN('daily_limit') AND EXISTS(SELECT 1 FROM public.sequence_message_log WHERE id=nlog AND claimed_at>=date_trunc('day',now() AT TIME ZONE 'Europe/Lisbon') AT TIME ZONE 'Europe/Lisbon') THEN RAISE EXCEPTION 'Daily limit must apply: %',r; END IF;

 -- 12. Fora da janela de envio.
 EXECUTE 'RESET ROLE';
 UPDATE public.workspace_send_windows SET auto_daily_limit=30,active_weekdays=ARRAY[(extract(isodow FROM now() AT TIME ZONE 'Europe/Lisbon')::int % 7)+1]::smallint[] WHERE workspace_id=w;
 EXECUTE 'SET LOCAL ROLE authenticated';
 r:=public.sequence_auto_claim_next(w);
 IF r->>'state'<>'outside_window' THEN RAISE EXCEPTION 'Outside window: %',r; END IF;

 -- 13. Anónimo não chama.
 EXECUTE 'RESET ROLE'; EXECUTE 'SET LOCAL ROLE anon';
 denied:=false;
 BEGIN PERFORM public.sequence_auto_claim_next(w); EXCEPTION WHEN insufficient_privilege THEN denied:=true; END;
 IF NOT denied THEN RAISE EXCEPTION 'anon must be denied'; END IF;
 EXECUTE 'RESET ROLE';
END $$;
ROLLBACK;
