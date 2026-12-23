import { fetchAllPaged } from "@/lib/contacts/fetchAllPaged";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { emitKernelEvent } from "@/lib/kernelEmitter";
import { supabase } from "@/integrations/supabase/client";

export interface CompanyContext {
  about_us?: string | undefined;
  services?: string | undefined;
  products?: string | undefined;
  clients?: string | undefined;
  team_info?: string | undefined;
  mission_values?: string | undefined;
  differentiators?: string | undefined;
  certifications?: string | undefined;
  target_market?: string | undefined;
  year_founded?: string | undefined;
  extracted_at?: string | undefined;
}

export interface Company {
  id: string;
  workspace_id: string;
  created_by: string;
  name: string;
  tax_id: string | null;
  client_number: string | null;
  website: string | null;
  industry: string | null;
  size: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  source: string | null;
  notes: string | null;
  tags: string[];
  linkedin_url: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  twitter_url: string | null;
  entity_type: string | null;
  company_context: CompanyContext | null;
  payment_conditions: string | null;
  credit_limit: number | null;
  preferred_payment_method: string | null;
  credit_active: boolean | null;
  activity_profile_id: string | null;
  profile_field_values?: Record<string, unknown> | undefined;
  // Commercial history fields
  sales_2023: number | null;
  sales_2024: number | null;
  sales_2025: number | null;
  sales_2026: number | null;
  total_revenue: number | null;
  average_ticket: number | null;
  last_purchase_date: string | null;
  abc_category: string | null;
  // New Core Object fields
  legal_name: string | null;
  domain: string | null;
  description: string | null;
  categories: string[] | null;
  founded_year: number | null;
  annual_revenue_range: string | null;
  funding_amount: number | null;
  business_model: string | null;
  country: string | null;
  timezone: string | null;
  connection_strength: string | null;
  icp_fit_score: number;
  pare_score: number;
  account_value_estimate: number | null;
  estimated_ltv: number | null;
  primary_use_case: string | null;
  decision_maker_role: string | null;
  priority_level: string | null;
  ai_summary: string | null;
  ai_tags: unknown[] | null;
  ai_pain_points: Record<string, unknown> | null;
  ai_opportunities: Record<string, unknown> | null;
  ai_risk_flags: Record<string, unknown> | null;
  ai_last_enriched_at: string | null;
  custom_fields: Record<string, unknown> | null;
  associated_workspaces: string[] | null;
  updated_by: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
  // NIF enrichment fields
  postal_code: string | null;
  city: string | null;
  cae_codes: string[] | null;
  cae_description: string | null;
  capital_social: string | null;
  legal_nature: string | null;
  founding_date: string | null;
  fax: string | null;
  about: string | null;
  activity_description: string | null;
  racius_url: string | null;
  region: string | null;
  county: string | null;
  parish: string | null;
  company_status: string | null;
  avatar_url: string | null;
}

export interface CreateCompanyData {
  name: string;
  tax_id?: string | undefined;
  client_number?: string | undefined;
  website?: string | undefined;
  industry?: string | undefined;
  size?: string | undefined;
  phone?: string | undefined;
  email?: string | undefined;
  address?: string | undefined;
  notes?: string | undefined;
  tags?: string[] | undefined;
  linkedin_url?: string | undefined;
  facebook_url?: string | undefined;
  instagram_url?: string | undefined;
  twitter_url?: string | undefined;
  entity_type?: string | undefined;
  payment_conditions?: string | undefined;
  credit_limit?: number | undefined;
  preferred_payment_method?: string | undefined;
  credit_active?: boolean | undefined;
  activity_profile_id?: string | undefined;
  profile_field_values?: Record<string, unknown> | undefined;
  // NIF enrichment fields
  postal_code?: string | undefined;
  city?: string | undefined;
  cae_codes?: string[] | undefined;
  cae_description?: string | undefined;
  capital_social?: string | undefined;
  legal_nature?: string | undefined;
  founding_date?: string | undefined;
  fax?: string | undefined;
  about?: string | undefined;
  activity_description?: string | undefined;
  racius_url?: string | undefined;
  region?: string | undefined;
  county?: string | undefined;
  parish?: string | undefined;
  company_status?: string | undefined;
}

export interface UpdateCompanyData extends Partial<CreateCompanyData> {
  id: string;
}

export type CompaniesArchiveState = "active" | "archived" | "all";

export function useCompanies(options?: { archiveState?: CompaniesArchiveState | undefined }) {
  const archiveState = options?.archiveState ?? "active";
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const companiesQuery = useQuery({
    queryKey: ["companies", currentWorkspace?.id, archiveState],
    queryFn: async () => {
      if (!currentWorkspace) return [];

      const build = () => {
        let request = workspaceClient
          .from("companies")
          .select("*")
          .eq("workspace_id", currentWorkspace.id)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
          .order("id", { ascending: true });
        if (archiveState === "active") request = request.is("archived_at", null);
        else if (archiveState === "archived") request = request.not("archived_at", "is", null);
        return request;
      };
      const { rows } = await fetchAllPaged<any>((f, t) => build().range(f, t) as any);
      return rows as unknown as Company[];
    },
    enabled: !!currentWorkspace,
  });

  const createCompany = useMutation({
    mutationFn: async (data: CreateCompanyData) => {
      if (!currentWorkspace || !user) throw new Error("Not authenticated");

      const domainFromWebsite = data.website
        ? data.website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/.*$/, '').toLowerCase()
        : null;

      const { data: company, error } = await workspaceClient
        .from("companies")
        .insert({
          workspace_id: currentWorkspace.id,
          created_by: user.id,
          updated_by: user.id,
          name: data.name,
          tax_id: data.tax_id || null,
          client_number: data.client_number || null,
          website: data.website || null,
          domain: domainFromWebsite || null,
          industry: data.industry || null,
          size: data.size || null,
          phone: data.phone || null,
          email: data.email || null,
          address: data.address || null,
          notes: data.notes || null,
          tags: data.tags || [],
          linkedin_url: data.linkedin_url || null,
          facebook_url: data.facebook_url || null,
          instagram_url: data.instagram_url || null,
          twitter_url: data.twitter_url || null,
          entity_type: data.entity_type || 'company',
        })
        .select()
        .single();

      if (error) {
        if (error.code === "23505") {
          const msg = error.message || "";
          if (msg.includes("email")) throw new Error("DUPLICATE_EMAIL");
          if (msg.includes("tax_id")) throw new Error("DUPLICATE_TAX_ID");
          throw new Error("DUPLICATE_FIELD");
        }
        throw error;
      }
      return company;
    },
    onSuccess: (company, variables) => {
      queryClient.invalidateQueries({ queryKey: ["companies", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["smart-companies", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["companies-kpis", currentWorkspace?.id] });
      toast.success("Empresa criada com sucesso");
      console.log(`[COMPANIES] Company created: ${company.id}`);
      if (currentWorkspace) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'COMPANY.CREATED',
          entity_kind: 'company',
          entity_id: company.id,
          source_module: 'crm-companies',
          payload: {
            has_email: !!variables.email,
            has_tax_id: !!variables.tax_id,
            has_website: !!variables.website,
            entity_type: variables.entity_type || 'company',
          },
        });
      }
      // Fire-and-forget: generate AI tag suggestions
      supabase.functions.invoke('ai-entity-tags', {
        body: { entity_type: 'company', entity_id: company.id, workspace_id: currentWorkspace?.id },
      }).catch(() => {});
    },
    onError: (error) => {
      console.warn('[COMPANIES] CREATE_FAILED', error.message);
      if (error.message === "DUPLICATE_EMAIL") {
        toast.error("Já existe uma empresa com este email neste workspace.");
      } else if (error.message === "DUPLICATE_TAX_ID") {
        toast.error("Já existe uma empresa com este NIF neste workspace.");
      } else if (error.message === "DUPLICATE_FIELD") {
        toast.error("Já existe uma empresa com estes dados neste workspace.");
      } else {
        toast.error("Erro ao criar empresa");
      }
    },
  });

  const updateCompany = useMutation({
    mutationFn: async ({ id, ...data }: UpdateCompanyData) => {
      // Build update object only with defined fields
      const updateData: Record<string, unknown> = { updated_by: user?.id };
      if (data.name !== undefined) updateData["name"] = data.name;
      if (data.tax_id !== undefined) updateData["tax_id"] = data.tax_id;
      if (data.client_number !== undefined) updateData["client_number"] = data.client_number;
      if (data.website !== undefined) updateData["website"] = data.website;
      if (data.industry !== undefined) updateData["industry"] = data.industry;
      if (data.size !== undefined) updateData["size"] = data.size;
      if (data.phone !== undefined) updateData["phone"] = data.phone;
      if (data.email !== undefined) updateData["email"] = data.email;
      if (data.address !== undefined) updateData["address"] = data.address;
      if (data.notes !== undefined) updateData["notes"] = data.notes;
      if (data.tags !== undefined) updateData["tags"] = data.tags;
      if (data.linkedin_url !== undefined) updateData["linkedin_url"] = data.linkedin_url;
      if (data.facebook_url !== undefined) updateData["facebook_url"] = data.facebook_url;
      if (data.instagram_url !== undefined) updateData["instagram_url"] = data.instagram_url;
      if (data.twitter_url !== undefined) updateData["twitter_url"] = data.twitter_url;
      if (data.entity_type !== undefined) updateData["entity_type"] = data.entity_type;
      if (data.payment_conditions !== undefined) updateData["payment_conditions"] = data.payment_conditions;
      if (data.credit_limit !== undefined) updateData["credit_limit"] = data.credit_limit;
      if (data.preferred_payment_method !== undefined) updateData["preferred_payment_method"] = data.preferred_payment_method;
      if (data.credit_active !== undefined) updateData["credit_active"] = data.credit_active;
      // Commercial history fields
      if ((data as any).sales_2023 !== undefined) updateData["sales_2023"] = (data as any).sales_2023;
      if ((data as any).sales_2024 !== undefined) updateData["sales_2024"] = (data as any).sales_2024;
      if ((data as any).sales_2025 !== undefined) updateData["sales_2025"] = (data as any).sales_2025;
      if ((data as any).sales_2026 !== undefined) updateData["sales_2026"] = (data as any).sales_2026;
      if ((data as any).total_revenue !== undefined) updateData["total_revenue"] = (data as any).total_revenue;
      if ((data as any).average_ticket !== undefined) updateData["average_ticket"] = (data as any).average_ticket;
      if ((data as any).last_purchase_date !== undefined) updateData["last_purchase_date"] = (data as any).last_purchase_date;
      if ((data as any).abc_category !== undefined) updateData["abc_category"] = (data as any).abc_category;
      // New Core Object fields - pass through any extra fields
      const extraFields = ['legal_name','domain','description','categories','founded_year','annual_revenue_range','funding_amount','business_model','country','timezone','connection_strength','icp_fit_score','pare_score','account_value_estimate','estimated_ltv','primary_use_case','decision_maker_role','priority_level','ai_summary','ai_tags','ai_pain_points','ai_opportunities','ai_risk_flags','custom_fields','company_status','postal_code','city','region','county','parish','cae_codes','cae_description','capital_social','legal_nature','founding_date','fax','about','activity_description','racius_url','avatar_url'];
      for (const f of extraFields) {
        if ((data as any)[f] !== undefined) updateData[f] = (data as any)[f];
      }

      const { data: company, error } = await workspaceClient
        .from("companies")
        .update(updateData as never)
        .eq("id", id)
        .select()
        .single();

      if (error) {
        if (error.code === "23505") {
          const msg = error.message || "";
          if (msg.includes("email")) throw new Error("DUPLICATE_EMAIL");
          if (msg.includes("tax_id")) throw new Error("DUPLICATE_TAX_ID");
          throw new Error("DUPLICATE_FIELD");
        }
        throw error;
      }
      return company;
    },
    onSuccess: (company, variables) => {
      queryClient.invalidateQueries({ queryKey: ["companies", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["smart-companies", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["companies-kpis", currentWorkspace?.id] });
      const { id, ...changed } = variables;
      const fieldsChanged = Object.keys(changed);
      console.log(`[COMPANIES] Company updated: ${id}, fields: ${fieldsChanged.join(', ')}`);
      if (currentWorkspace) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'COMPANY.UPDATED',
          entity_kind: 'company',
          entity_id: id,
          source_module: 'crm-companies',
          payload: { fields_changed: fieldsChanged },
        });
      }
    },
    onError: (error) => {
      console.warn('[COMPANIES] UPDATE_FAILED', error.message);
      if (error.message === "DUPLICATE_EMAIL") {
        toast.error("Já existe uma empresa com este email neste workspace.");
      } else if (error.message === "DUPLICATE_TAX_ID") {
        toast.error("Já existe uma empresa com este NIF neste workspace.");
      } else if (error.message === "DUPLICATE_FIELD") {
        toast.error("Já existe uma empresa com estes dados neste workspace.");
      } else {
        toast.error("Erro ao atualizar empresa");
      }
    },
  });

  const deleteCompany = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await workspaceClient
        .from("companies")
        .update({ deleted_at: new Date().toISOString(), updated_by: user?.id } as never)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["companies", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["smart-companies", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["companies-kpis", currentWorkspace?.id] });
      toast.success("Empresa arquivada com sucesso");
      console.log(`[COMPANIES] Company deleted (soft): ${id}`);
      if (currentWorkspace) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'COMPANY.DELETED',
          entity_kind: 'company',
          entity_id: id,
          source_module: 'crm-companies',
          payload: { soft_delete: true },
        });
      }
    },
    onError: (error) => {
      console.warn('[COMPANIES] DELETE_FAILED', error.message);
      toast.error("Erro ao arquivar empresa");
    },
  });

  const restoreCompany = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await workspaceClient
        .from("companies")
        .update({ deleted_at: null, updated_by: user?.id } as never)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["companies", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["smart-companies", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["companies-kpis", currentWorkspace?.id] });
      toast.success("Empresa restaurada com sucesso");
      console.log(`[COMPANIES] Company restored: ${id}`);
      if (currentWorkspace) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'COMPANY.RESTORED',
          entity_kind: 'company',
          entity_id: id,
          source_module: 'crm-companies',
        });
      }
    },
    onError: (error) => {
      console.warn('[COMPANIES] RESTORE_FAILED', (error as Error).message);
      toast.error("Erro ao restaurar empresa");
    },
  });

  const addTagsToCompanies = useMutation({
    mutationFn: async ({ ids, tags }: { ids: string[]; tags: string[] }) => {
      for (const id of ids) {
        const { data: current } = await workspaceClient
          .from("companies")
          .select("tags")
          .eq("id", id)
          .single();
        const existing: string[] = (current as any)?.tags || [];
        const merged = [...new Set([...existing, ...tags])];
        await workspaceClient.from("companies").update({ tags: merged, updated_by: user?.id } as never).eq("id", id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["smart-companies", currentWorkspace?.id] });
      toast.success("Tags aplicadas com sucesso");
    },
    onError: () => toast.error("Erro ao aplicar tags"),
  });

  const bulkUpdateCompanies = useMutation({
    mutationFn: async ({ ids, changes }: { ids: string[]; changes: Record<string, unknown> }) => {
      const { error } = await workspaceClient
        .from("companies")
        .update({ ...changes, updated_by: user?.id } as never)
        .in("id", ids);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["companies", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["smart-companies", currentWorkspace?.id] });
    },
    onError: () => toast.error("Erro ao atualizar empresas"),
  });

  return {
    companies: companiesQuery.data || [],
    isLoading: companiesQuery.isLoading,
    error: companiesQuery.error,
    createCompany,
    updateCompany,
    deleteCompany,
    restoreCompany,
    addTagsToCompanies,
    bulkUpdateCompanies,
  };
}

// Hook to fetch a single company by ID
export function useCompany(companyId: string | undefined) {
  const { workspaceClient } = useWorkspaceInstance();
  
  return useQuery({
    queryKey: ["company", companyId],
    queryFn: async () => {
      if (!companyId) return null;
      
      const { data, error } = await workspaceClient
        .from("companies")
        .select("*")
        .eq("id", companyId)
        .single();

      if (error) {
        if (error.code === "PGRST116") return null; // Not found
        throw error;
      }
      return data as unknown as Company;
    },
    enabled: !!companyId,
  });
}
