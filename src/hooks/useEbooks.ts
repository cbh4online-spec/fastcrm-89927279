import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { toast } from "sonner";

export interface BlockStyles {
  padding?: string | undefined;
  paddingTop?: string | undefined;
  paddingRight?: string | undefined;
  paddingBottom?: string | undefined;
  paddingLeft?: string | undefined;
  margin?: string | undefined;
  marginTop?: string | undefined;
  marginRight?: string | undefined;
  marginBottom?: string | undefined;
  marginLeft?: string | undefined;
  bgColor?: string | undefined;
  textColor?: string | undefined;
  fontSize?: string | undefined;
  fontWeight?: string | undefined;
  lineHeight?: string | undefined;
  textAlign?: 'left' | 'center' | 'right' | 'justify' | undefined;
  borderWidth?: string | undefined;
  borderColor?: string | undefined;
  borderRadius?: string | undefined;
  borderStyle?: string | undefined;
  shadow?: 'none' | 'soft' | 'medium' | 'hard' | undefined;
  opacity?: string | undefined;
  width?: string | undefined;
  minHeight?: string | undefined;
  gap?: string | undefined;
}

export type ContentBlockType = 'heading' | 'paragraph' | 'image' | 'quote' | 'divider' | 'list' | 'cta' | 'table' | 'columns' | 'spacer';

export interface ContentBlock {
  id: string;
  type: ContentBlockType;
  content: string;
  children?: ContentBlock[] | undefined;
  styles: BlockStyles;
  meta?: Record<string, unknown> | undefined;
}

export type PageLayout = 'single' | 'two-col-50' | 'two-col-60-40' | 'two-col-40-60' | 'hero-image' | 'text-image-split' | 'three-col';

export interface EbookChapter {
  id: string;
  title: string;
  description?: string | undefined;
  content: string;
  sections?: string[] | undefined;
  cover_image?: string | undefined;
  blocks?: ContentBlock[] | undefined;
  layout?: PageLayout | undefined;
  layout_key?: string | undefined;
  [key: string]: unknown;
}

export interface EbookContactPage {
  email?: string | undefined;
  phone?: string | undefined;
  website?: string | undefined;
  slogan?: string | undefined;
  logo_url?: string | undefined;
  social_links?: { label: string; url: string }[] | undefined;
}

export interface Ebook {
  id: string;
  workspace_id: string;
  title: string;
  subtitle?: string | null | undefined;
  description?: string | null | undefined;
  author_name?: string | null | undefined;
  cover_url?: string | null | undefined;
  chapters: EbookChapter[];
  metadata?: Record<string, unknown> | undefined;
  pdf_storage_path?: string | null | undefined;
  slug?: string | null | undefined;
  status: "draft" | "generating" | "ready_for_review" | "published" | "archived" | "generation_failed";
  header_text?: string | null | undefined;
  footer_text?: string | null | undefined;
  contact_page?: EbookContactPage | null | undefined;
  template_id?: string | null | undefined;
  global_styles?: Record<string, unknown> | null | undefined;
  lead_gate_enabled?: boolean | undefined;
  lead_gate_trigger?: "never" | "always" | "after_pages" | undefined;
  lead_gate_after_pages?: number | undefined;
  lead_gate_require_name?: boolean | undefined;
  lead_gate_require_email?: boolean | undefined;
  lead_gate_require_phone?: boolean | undefined;
  lead_gate_title?: string | null | undefined;
  lead_gate_description?: string | null | undefined;
  lead_gate_subtitle?: string | null | undefined;
  lead_gate_benefits?: string[] | null | undefined;
  lead_gate_cta_label?: string | null | undefined;
  welcome_email_enabled?: boolean | undefined;
  welcome_email_subject?: string | null | undefined;
  welcome_email_body?: string | null | undefined;
  notify_manager_enabled?: boolean | undefined;
  notify_manager_threshold_pct?: number | undefined;
  consent_required?: boolean | undefined;
  // Consent / RGPD
  privacy_policy_url?: string | null | undefined;
  consent_text?: string | null | undefined;
  marketing_opt_in_enabled?: boolean | undefined;
  marketing_opt_in_label?: string | null | undefined;
  // SEO
  seo_title?: string | null | undefined;
  seo_description?: string | null | undefined;
  og_image_url?: string | null | undefined;
  canonical_url?: string | null | undefined;
  noindex?: boolean | undefined;
  short_code?: string | null | undefined;
  created_by?: string | null | undefined;
  created_at: string;
  updated_at: string;
}

export function useEbooks() {
  const { currentWorkspace } = useWorkspace();
  return useQuery({
    queryKey: ["ebooks", currentWorkspace?.id],
    queryFn: async () => {
      if (!currentWorkspace?.id) return [];
      const { data, error } = await (supabase as any)
        .from("ebooks")
        .select("*")
        .eq("workspace_id", currentWorkspace.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map((e: any) => ({
        ...e,
        chapters: Array.isArray(e.chapters) ? e.chapters : [],
      })) as Ebook[];
    },
    enabled: !!currentWorkspace?.id,
  });
}

export function useEbook(id: string | undefined) {
  return useQuery({
    queryKey: ["ebook", id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await (supabase as any)
        .from("ebooks")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return { ...data, chapters: Array.isArray(data.chapters) ? data.chapters : [] } as Ebook;
    },
    enabled: !!id,
  });
}

export function useCreateEbook() {
  const qc = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  return useMutation({
    mutationFn: async (input: { title: string; subtitle?: string | undefined; description?: string | undefined; author_name?: string | undefined; chapters?: EbookChapter[] | undefined; template_id?: string | undefined; global_styles?: Record<string, unknown> | undefined }) => {
      const { data: { user } } = await supabase.auth.getUser();
      const baseSlug = input.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);
      const slug = `${baseSlug}-${Date.now().toString(36).slice(-5)}`;
      const insertPayload: Record<string, unknown> = {
        workspace_id: currentWorkspace!.id,
        title: input.title,
        subtitle: input.subtitle || null,
        description: input.description || null,
        author_name: input.author_name || null,
        chapters: input.chapters || [],
        slug,
        created_by: user?.id,
      };
      if (input.template_id) insertPayload["template_id"] = input.template_id;
      if (input.global_styles) insertPayload["global_styles"] = input.global_styles;
      const { data, error } = await (supabase as any).from("ebooks").insert(insertPayload).select().single();
      if (error) throw error;
      return data as Ebook;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ebooks"] }); toast.success("eBook criado!"); },
    onError: (e: Error) => toast.error("Erro ao criar eBook: " + e.message),
  });
}

export function useUpdateEbook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string } & Partial<Pick<Ebook, "title" | "subtitle" | "description" | "author_name" | "cover_url" | "chapters" | "status" | "slug" | "pdf_storage_path" | "header_text" | "footer_text" | "contact_page" | "template_id" | "global_styles" | "lead_gate_enabled" | "lead_gate_trigger" | "lead_gate_after_pages" | "lead_gate_require_name" | "lead_gate_require_email" | "lead_gate_require_phone" | "lead_gate_title" | "lead_gate_description" | "lead_gate_subtitle" | "lead_gate_benefits" | "lead_gate_cta_label" | "welcome_email_enabled" | "welcome_email_subject" | "welcome_email_body" | "notify_manager_enabled" | "notify_manager_threshold_pct" | "consent_required" | "privacy_policy_url" | "consent_text" | "marketing_opt_in_enabled" | "marketing_opt_in_label" | "seo_title" | "seo_description" | "og_image_url" | "canonical_url" | "noindex">>) => {
      const { data, error } = await (supabase as any).from("ebooks").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", id).select().single();
      if (error) throw error;
      return data as Ebook;
    },
    onSuccess: (data) => { qc.invalidateQueries({ queryKey: ["ebooks"] }); qc.invalidateQueries({ queryKey: ["ebook", data.id] }); },
    onError: (e: Error) => toast.error("Erro ao guardar: " + e.message),
  });
}

export function useDeleteEbook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("ebooks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["ebooks"] }); toast.success("eBook eliminado"); },
    onError: (e: Error) => toast.error("Erro: " + e.message),
  });
}
