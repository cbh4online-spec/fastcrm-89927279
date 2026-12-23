// ENI Contact Types and Constants

export type EntityType = 'consumidor_final' | 'eni' | 'empresa';
export type ClientStatus = 'ativo' | 'inativo' | 'sem_compras';
export type ClientTypes = 'consumidores' | 'empresas' | 'ambos';
export type ABCCategory = 'A' | 'B' | 'C' | null;

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'unqualified' | 'customer' | 'churned';

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: 'Novo',
  contacted: 'Contactado',
  qualified: 'Qualificado',
  unqualified: 'Não Qualificado',
  customer: 'Cliente',
  churned: 'Perdido',
};

export const LEAD_STATUS_COLORS: Record<LeadStatus, string> = {
  new: 'bg-blue-500/10 text-blue-600 border-blue-500/30',
  contacted: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
  qualified: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30',
  unqualified: 'bg-slate-500/10 text-slate-600 border-slate-500/30',
  customer: 'bg-purple-500/10 text-purple-600 border-purple-500/30',
  churned: 'bg-red-500/10 text-red-600 border-red-500/30',
};

export interface EmailEntry {
  email: string;
  primary: boolean;
  type: 'work' | 'personal' | 'other';
  verified?: boolean | undefined;
}

export interface PhoneEntry {
  number: string;
  primary: boolean;
  type: 'mobile' | 'work' | 'home' | 'other';
}

export interface ENIContact {
  id: string;
  name: string;
  first_name?: string | null | undefined;
  last_name?: string | null | undefined;
  email?: string | null | undefined;
  phone?: string | null | undefined;
  emails?: EmailEntry[] | undefined;
  phones?: PhoneEntry[] | undefined;
  
  // Entity Type
  entity_type: EntityType;
  
  // Identification
  tax_id?: string | null | undefined;
  birth_date?: string | null | undefined;
  commercial_name?: string | null | undefined;
  has_whatsapp?: boolean | undefined;
  whatsapp_number?: string | null | undefined;
  
  // Address
  address?: string | null | undefined;
  address_number?: string | null | undefined;
  address_floor?: string | null | undefined;
  city?: string | null | undefined;
  postal_code?: string | null | undefined;
  region?: string | null | undefined;
  country?: string | null | undefined;
  is_fiscal_address?: boolean | undefined;
  timezone?: string | null | undefined;
  
  // Professional Profile (ENI)
  cae_code?: string | null | undefined;
  cae_description?: string | null | undefined;
  business_area?: string | null | undefined;
  fiscal_regime?: string | null | undefined;
  activity_start_date?: string | null | undefined;
  client_types?: ClientTypes | null | undefined;
  
  // Commercial Profile
  client_status?: ClientStatus | null | undefined;
  lead_status?: LeadStatus | null | undefined;
  client_since?: string | null | undefined;
  abc_category?: ABCCategory | undefined;
  lead_source?: string | null | undefined;
  source?: string | null | undefined;
  assigned_to?: string | null | undefined;
  price_tier_id?: string | null | undefined;
  
  // Financial
  payment_conditions?: string | null | undefined;
  preferred_payment_method?: string | null | undefined;
  credit_limit?: number | null | undefined;
  credit_active?: boolean | undefined;
  
  // Commercial History
  total_revenue?: number | null | undefined;
  sales_2023?: number | null | undefined;
  sales_2024?: number | null | undefined;
  sales_2025?: number | null | undefined;
  sales_2026?: number | null | undefined;
  average_ticket?: number | null | undefined;
  last_purchase_date?: string | null | undefined;
  commercial_history_updated_at?: string | null | undefined;
  commercial_history_updated_by?: string | null | undefined;
  
  // Scores
  icp_fit_score?: number | null | undefined;
  engagement_score?: number | null | undefined;
  pare_score?: number | null | undefined;
  
  // AI Fields
  ai_temperature?: string | null | undefined;
  ai_insight?: string | null | undefined;
  ai_next_action?: string | null | undefined;
  ai_next_action_type?: string | null | undefined;
  ai_analyzed_at?: string | null | undefined;
  ai_summary?: string | null | undefined;
  ai_tags?: string[] | null | undefined;
  ai_pain_points?: Record<string, unknown> | null | undefined;
  ai_recommendations?: Record<string, unknown> | null | undefined;
  ai_risk_flags?: Record<string, unknown> | null | undefined;
  ai_last_enriched_at?: string | null | undefined;
  contact_score?: number | null | undefined;
  conversion_probability?: number | null | undefined;
  estimated_value?: number | null | undefined;
  ai_contact_type?: string | null | undefined;
  
  // Preferences & Consent
  contact_preferences?: Record<string, boolean> | null | undefined;
  marketing_opt_in?: boolean | undefined;
  consent_record?: Record<string, unknown> | null | undefined;
  
  // Follow-up
  last_email_at?: string | null | undefined;
  last_call_at?: string | null | undefined;
  next_followup_at?: string | null | undefined;
  
  // Extensibility
  custom_fields?: Record<string, unknown> | null | undefined;
  segments?: string[] | null | undefined;
  
  // Other
  job_title?: string | null | undefined;
  company?: string | null | undefined;
  company_id?: string | null | undefined;
  notes?: string | null | undefined;
  tags?: string[] | null | undefined;
  
  // Timestamps & Audit
  created_at: string;
  updated_at: string;
  workspace_id: string;
  created_by: string;
  updated_by?: string | null | undefined;
  deleted_at?: string | null | undefined;
}

export interface ContactDocument {
  id: string;
  contact_id: string;
  workspace_id: string;
  document_type: string;
  file_name: string;
  file_url?: string | null | undefined;
  file_size?: number | null | undefined;
  notes?: string | null | undefined;
  uploaded_by?: string | null | undefined;
  created_at: string;
  updated_at: string;
}

export interface ContactProduct {
  id: string;
  contact_id: string;
  product_id: string;
  workspace_id: string;
  status: string;
  acquisition_date?: string | null | undefined;
  expiry_date?: string | null | undefined;
  quantity: number;
  unit_price?: number | null | undefined;
  total_value?: number | null | undefined;
  notes?: string | null | undefined;
  created_at: string;
  updated_at: string;
  // Joined product data
  product?: {
    id: string;
    name: string;
    description?: string | null | undefined;
    price?: number | null | undefined;
    category?: string | null | undefined;
  } | undefined;
}

export const ENTITY_TYPE_LABELS: Record<EntityType, string> = {
  consumidor_final: 'Consumidor Final',
  eni: 'Empresário em Nome Individual (ENI)',
  empresa: 'Empresa (Lda/SA)',
};

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  ativo: 'Ativo',
  inativo: 'Inativo',
  sem_compras: 'Não compra há muito',
};

export const CLIENT_TYPES_LABELS: Record<ClientTypes, string> = {
  consumidores: 'Consumidores',
  empresas: 'Empresas',
  ambos: 'Ambos',
};

export const BUSINESS_AREAS = [
  'Formação',
  'Consultoria',
  'Serviços',
  'Saúde',
  'Tecnologia',
  'Comércio',
  'Construção',
  'Indústria',
  'Agricultura',
  'Turismo',
  'Outro',
];

export const FISCAL_REGIMES = [
  'Regime Normal',
  'Regime Simplificado',
  'Regime de Isenção',
  'Regime Forfetário',
];

export const PAYMENT_CONDITIONS = [
  'Pronto Pagamento',
  '15 dias',
  '30 dias',
  '45 dias',
  '60 dias',
  '90 dias',
];

export const PAYMENT_METHODS = [
  'Transferência Bancária',
  'Multibanco',
  'MB Way',
  'Cartão de Crédito',
  'Débito Direto',
  'Cheque',
  'Dinheiro',
];

export const DOCUMENT_TYPES = [
  'Contrato',
  'Proposta',
  'Acordo',
  'Comprovativo',
  'Declaração',
  'Certificado',
  'Outro',
];
