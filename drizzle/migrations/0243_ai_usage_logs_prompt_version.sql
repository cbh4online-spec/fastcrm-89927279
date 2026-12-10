-- Porta única para LLMs: regista que prompt (id + versão) gerou cada chamada.
-- Aditiva e idempotente. O código (_shared/llm-gateway.ts) funciona antes e depois desta
-- migração: se as colunas não existirem, grava o registo sem elas.
-- Ordem e quando aplicar:
--   0242 (quota atómica): OBRIGATÓRIA para este fluxo funcionar; tem de estar aplicada ANTES
--        de publicar a função. Já está em produção (10 dez 2026, 01:35). Sem ela todos os
--        pedidos falham sem chamar o modelo (503 quota_unavailable, mensagem clara na UI).
--   0243 (esta): OPCIONAL. Pode ser aplicada antes ou depois de publicar; só acrescenta a
--        versão do prompt ao registo. Publicar no Lovable não a aplica (editor SQL).
ALTER TABLE public.ai_usage_logs ADD COLUMN IF NOT EXISTS prompt_id text;
ALTER TABLE public.ai_usage_logs ADD COLUMN IF NOT EXISTS prompt_version text;
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_prompt ON public.ai_usage_logs (prompt_id, prompt_version, created_at DESC) WHERE prompt_id IS NOT NULL;
