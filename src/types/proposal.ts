export type ProposalStatus = 'draft' | 'published' | 'accepted' | 'expired' | 'rejected';
export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed';

// Supported currencies for proposals
export const SUPPORTED_CURRENCIES = [
  { code: "EUR", symbol: "€", label: "Euro (€)" },
  { code: "USD", symbol: "$", label: "Dólar ($)" },
  { code: "BRL", symbol: "R$", label: "Real (R$)" },
  { code: "GBP", symbol: "£", label: "Libra (£)" },
] as const;

export type CurrencyCode = typeof SUPPORTED_CURRENCIES[number]['code'];

export interface ContentBlock {
  id: string;
  type: 'text' | 'image' | 'offer' | 'testimonials' | 'faq' | 'divider' | 'cta' | 'pricing_table' | 'team' | 'guarantee' | 'video' | 'metrics' | 'signature';
  content: Record<string, unknown>;
  order: number;
}

export interface ProposalTemplate {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  content_blocks: ContentBlock[];
  styles: Record<string, unknown>;
  cta_text: string;
  cta_color: string;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Proposal {
  id: string;
  workspace_id: string;
  opportunity_id: string;
  template_id: string | null;
  slug: string;
  title: string;
  content_blocks: ContentBlock[];
  variables: Record<string, string>;
  styles: Record<string, unknown>;
  cta_text: string;
  cta_color: string;
  price: number | null;
  currency: string;
  stripe_price_id: string | null;
  status: ProposalStatus;
  published_at: string | null;
  expires_at: string | null;
  accepted_at: string | null;
  payment_status: PaymentStatus | null;
  stripe_payment_intent_id: string | null;
  stripe_checkout_session_id: string | null;
  views_count: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  // Client fields
  contact_id: string | null;
  company_id: string | null;
  // Conditions fields
  payment_conditions: string | null;
  validity_days: number | null;
  notes: string | null;
  billing_address: string | null;
  billing_nif: string | null;
  // Account manager
  assigned_to: string | null;
  assigned_to_profile?: {
    id: string;
    full_name: string | null;
    email: string | null;
    avatar_url: string | null;
  } | null | undefined;
  opportunity?: {
    id: string;
    title: string;
    value: number | null;
    lead?: {
      id: string;
      name: string;
      email: string | null;
    } | null | undefined;
  } | undefined;
  contact?: {
    id: string;
    name: string;
    email: string | null;
    tax_id: string | null;
    address: string | null;
  } | null | undefined;
  company?: {
    id: string;
    name: string;
    email: string | null;
    tax_id: string | null;
    address: string | null;
  } | null | undefined;
}

export interface ProposalVersion {
  id: string;
  proposal_id: string;
  version: number;
  content_blocks: ContentBlock[];
  variables: Record<string, string>;
  change_summary: string | null;
  created_by: string | null;
  created_at: string;
}

export interface ProposalActivityLog {
  id: string;
  proposal_id: string;
  workspace_id: string;
  action: string;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface CreateProposalInput {
  opportunity_id: string;
  template_id?: string | undefined;
  title: string;
  content_blocks: ContentBlock[];
  variables?: Record<string, string> | undefined;
  styles?: Record<string, unknown> | undefined;
  cta_text?: string | undefined;
  cta_color?: string | undefined;
  price?: number | undefined;
  currency?: string | undefined;
  expires_at?: string | undefined;
  contact_id?: string | null | undefined;
  company_id?: string | null | undefined;
}

export interface UpdateProposalInput {
  title?: string | undefined;
  content_blocks?: ContentBlock[] | undefined;
  variables?: Record<string, string> | undefined;
  styles?: Record<string, unknown> | undefined;
  cta_text?: string | undefined;
  cta_color?: string | undefined;
  price?: number | undefined;
  currency?: string | undefined;
  expires_at?: string | undefined;
  status?: ProposalStatus | undefined;
  // Client fields
  contact_id?: string | null | undefined;
  company_id?: string | null | undefined;
  // Conditions fields
  payment_conditions?: string | undefined;
  validity_days?: number | undefined;
  notes?: string | undefined;
  billing_address?: string | undefined;
  billing_nif?: string | undefined;
  // Account manager
  assigned_to?: string | null | undefined;
}

export interface CreateProposalTemplateInput {
  name: string;
  description?: string | undefined;
  content_blocks: ContentBlock[];
  styles?: Record<string, unknown> | undefined;
  cta_text?: string | undefined;
  cta_color?: string | undefined;
}

// Scope Section Types
export interface ScopeData {
  objectives: string;
  deliverables: string[];
  exclusions: string[];
  assumptions: string;
  isAIGenerated?: boolean | undefined;
}

// Timeline Section Types
export interface TimelinePhase {
  id: string;
  type: "phase" | "milestone";
  title: string;
  duration?: number | undefined;
  week?: number | undefined;
  description?: string | undefined;
}

export interface TimelineData {
  phases: TimelinePhase[];
  startDate?: string | undefined;
  isAIGenerated?: boolean | undefined;
}

// References Section Types
export interface ProjectReference {
  id: string;
  title: string;
  description: string;
  imageUrl?: string | undefined;
}

export interface Testimonial {
  quote: string;
  author: string;
  company: string;
  role?: string | undefined;
}

export interface ReferencesData {
  projects: ProjectReference[];
  testimonial: Testimonial;
  certifications: string[];
  isAIGenerated?: boolean | undefined;
}

// Conditions Section Types
export interface ConditionsData {
  paymentConditions: string;
  customPaymentConditions: string;
  validityDays: number;
  notes: string;
  isAIGenerated?: boolean | undefined;
}
