-- Esquema mínimo do Supabase para validar localmente a migração 0257 (não é uma migração).
-- Usado por scripts/supplier-image-recovery/validate.ts.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
DO $$ BEGIN
  CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
CREATE SCHEMA IF NOT EXISTS auth;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('request.jwt.claims', true)::jsonb->>'sub','')::uuid $$;
CREATE OR REPLACE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS
$$ SELECT coalesce(current_setting('request.jwt.claims', true)::jsonb->>'role','') $$;
CREATE TABLE public.workspaces (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text);
CREATE TABLE public.workspace_members (workspace_id uuid REFERENCES workspaces(id), user_id uuid, role text);
CREATE TABLE public.suppliers (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid);
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id),
  name text, sku text, mpn text, status text DEFAULT 'active', images text[] DEFAULT '{}', primary_image_index int,
  base_price numeric, direct_cost numeric, stock_quantity int, short_description text, updated_at timestamptz DEFAULT now());
CREATE INDEX ON products(workspace_id);
CREATE TABLE public.product_images (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY, workspace_id uuid NOT NULL REFERENCES workspaces(id),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE, url text NOT NULL, position int NOT NULL DEFAULT 0,
  is_cover boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT product_images_product_id_url_key UNIQUE (product_id, url));
CREATE UNIQUE INDEX product_images_one_cover_per_product ON product_images (product_id) WHERE is_cover;
CREATE INDEX ON product_images(workspace_id);
CREATE TABLE public.supplier_products (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid, supplier_id uuid, product_id uuid REFERENCES products(id), supplier_sku text);
CREATE INDEX ON supplier_products(product_id);
CREATE OR REPLACE FUNCTION public.is_workspace_manager_or_admin(_workspace_id uuid, _user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS
$$ SELECT EXISTS (SELECT 1 FROM workspace_members WHERE workspace_id=_workspace_id AND user_id=_user_id AND role IN ('owner','admin')) $$;
CREATE OR REPLACE FUNCTION public.is_super_admin(_u uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
CREATE OR REPLACE FUNCTION public.get_user_workspace_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS
$$ SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() $$;
-- validação de workspace (como em produção)
CREATE OR REPLACE FUNCTION public.validate_product_image_workspace() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN IF NOT EXISTS (SELECT 1 FROM products WHERE id=NEW.product_id AND workspace_id=NEW.workspace_id) THEN
 RAISE EXCEPTION 'workspace mismatch'; END IF; RETURN NEW; END $$;
CREATE TRIGGER validate_product_image_workspace_trigger BEFORE INSERT OR UPDATE OF workspace_id, product_id ON product_images
FOR EACH ROW EXECUTE FUNCTION validate_product_image_workspace();
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
