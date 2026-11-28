-- Mensagens do Messenger e do Instagram das Páginas ligadas em Meta → Formulários.
-- `messaging_enabled` fica verdadeiro quando a subscrição de mensagens da Página foi aceite pela Meta;
-- a conta profissional de Instagram ligada à Página identifica as mensagens do Instagram.

ALTER TABLE public.meta_lead_pages
  ADD COLUMN IF NOT EXISTS messaging_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS instagram_account_id text CHECK (instagram_account_id IS NULL OR instagram_account_id ~ '^[0-9]{1,64}$'),
  ADD COLUMN IF NOT EXISTS instagram_username text;

CREATE UNIQUE INDEX IF NOT EXISTS meta_lead_pages_instagram_account_idx
  ON public.meta_lead_pages (instagram_account_id) WHERE instagram_account_id IS NOT NULL;
