-- Porta única para LLMs: regista que prompt (id + versão) gerou cada chamada e se o custo
-- entrou no orçamento mensal.
-- Aditiva e idempotente. O código (_shared/llm-gateway.ts) funciona antes e depois desta
-- migração: se as colunas não existirem, grava o registo sem elas.
-- Ordem e quando aplicar:
--   0242 (quota atómica): OBRIGATÓRIA para este fluxo funcionar; tem de estar aplicada ANTES
--        de publicar a função. Já está em produção (10 dez 2026, 01:35). Sem ela todos os
--        pedidos falham sem chamar o modelo (503 quota_unavailable, mensagem clara na UI).
--   0243 (esta): OPCIONAL para o fluxo funcionar, RECOMENDADA antes de publicar: acrescenta a
--        versão do prompt e a marca cost_counted=false (custo não somado ao orçamento) ao
--        registo. Sem ela a falha de custo só fica no log da função. Publicar no Lovable não a
--        aplica (editor SQL).
ALTER TABLE public.ai_usage_logs ADD COLUMN IF NOT EXISTS prompt_id text;
ALTER TABLE public.ai_usage_logs ADD COLUMN IF NOT EXISTS prompt_version text;
-- false quando increment_ai_usage falhou: o custo desta linha não entrou em
-- ai_settings.current_month_tokens/current_month_cost_usd e tem de ser reconciliado.
-- NULL nas linhas antigas e nas escritas por outras funções.
ALTER TABLE public.ai_usage_logs ADD COLUMN IF NOT EXISTS cost_counted boolean;
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_cost_not_counted ON public.ai_usage_logs (workspace_id, created_at) WHERE cost_counted = false;
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_prompt ON public.ai_usage_logs (prompt_id, prompt_version, created_at DESC) WHERE prompt_id IS NOT NULL;
