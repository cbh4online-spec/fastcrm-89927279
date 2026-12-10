-- Porta única para LLMs: regista que prompt (id + versão) gerou cada chamada.
-- Aditiva e idempotente. O código (_shared/llm-gateway.ts) funciona antes e depois desta
-- migração: se as colunas não existirem, grava o registo sem elas.
-- Ordem: 0242 (quota; obrigatória antes de publicar a função, sem ela a porta recusa todas
-- as chamadas) → publicar a função → 0243 (quando se quiser; opcional para funcionar).
ALTER TABLE public.ai_usage_logs ADD COLUMN IF NOT EXISTS prompt_id text;
ALTER TABLE public.ai_usage_logs ADD COLUMN IF NOT EXISTS prompt_version text;
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_prompt ON public.ai_usage_logs (prompt_id, prompt_version, created_at DESC) WHERE prompt_id IS NOT NULL;
