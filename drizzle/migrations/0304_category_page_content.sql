-- Texto e perguntas frequentes mostrados no fim da página de cada categoria da loja.
-- Texto simples (parágrafos, «## » título, [texto](endereço)); nunca HTML. Vazio = página igual à de hoje.
ALTER TABLE public.product_categories
  ADD COLUMN IF NOT EXISTS page_content text,
  ADD COLUMN IF NOT EXISTS page_faq jsonb;

ALTER TABLE public.product_categories
  DROP CONSTRAINT IF EXISTS product_categories_page_content_length,
  DROP CONSTRAINT IF EXISTS product_categories_page_faq_array;
ALTER TABLE public.product_categories
  ADD CONSTRAINT product_categories_page_content_length CHECK (page_content IS NULL OR char_length(page_content) <= 10000),
  ADD CONSTRAINT product_categories_page_faq_array CHECK (page_faq IS NULL OR jsonb_typeof(page_faq) = 'array');

-- Os visitantes só leem as colunas concedidas uma a uma (ver 0286); a RLS continua a esconder categorias ocultas.
GRANT SELECT (page_content, page_faq) ON public.product_categories TO anon;
NOTIFY pgrst, 'reload schema';
