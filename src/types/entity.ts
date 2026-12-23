// Unified Entity Types for CRM
export type EntityType = 'lead' | 'contact' | 'company';

export interface EntityBase {
  id: string;
  name: string;
  email?: string | null | undefined;
  phone?: string | null | undefined;
  tags?: string[] | null | undefined;
  notes?: string | null | undefined;
  source?: string | null | undefined;
  created_at: string;
  updated_at: string;
  created_by: string;
  workspace_id: string;
  // AI fields
  ai_temperature?: string | null | undefined;
  ai_insight?: string | null | undefined;
  ai_next_action?: string | null | undefined;
  ai_next_action_type?: string | null | undefined;
  ai_analyzed_at?: string | null | undefined;
  // Scores
  lead_score?: number | null | undefined;
  contact_score?: number | null | undefined;
  company_score?: number | null | undefined;
  conversion_probability?: number | null | undefined;
  estimated_value?: number | null | undefined;
}

export interface LeadEntity extends EntityBase {
  status: 'new' | 'in_progress' | 'completed';
  company?: string | null | undefined;
}

export interface ContactEntity extends EntityBase {
  company?: string | null | undefined;
  job_title?: string | null | undefined;
  ai_contact_type?: string | null | undefined;
}

export interface CompanyEntity extends EntityBase {
  website?: string | null | undefined;
  industry?: string | null | undefined;
  size?: string | null | undefined;
  address?: string | null | undefined;
  annual_revenue?: number | null | undefined;
  employee_count?: number | null | undefined;
  ai_company_type?: string | null | undefined;
}

export type Entity = LeadEntity | ContactEntity | CompanyEntity;

export interface EntityDetailConfig {
  type: EntityType;
  entity: Entity | null;
  isLoading: boolean;
  onUpdate: (data: Partial<Entity>) => Promise<void>;
  onDelete: () => Promise<void>;
  backPath: string;
  backLabel: string;
}

// Entity menu sections
export type MenuSection = 
  | 'overview' 
  | 'insights'
  | 'marketing'
  | 'timeline' 
  | 'communication'
  | 'activity'
  | 'team'
  | 'business'
  | 'financial'
  | 'financing'
  | 'data'
  | 'contacts'
  | 'student-journey'
  | 'support'
  | 'files'
  // Legacy values kept for backward compatibility with workspace_layout_config
  | 'notes' 
  | 'messages' 
  | 'tasks'
  | 'opportunities'
  | 'proposals'
  | 'payments'
  | 'details'
  | 'custom-fields'
  | 'history'
  | 'automations'
  | 'credit'
  | 'orders'
  | 'scheduling'
  | 'relationships'
  | 'audit';

export interface MenuItemConfig {
  id: MenuSection;
  label: string;
  icon: string;
  visible: boolean;
  emptyStateMessage?: string | undefined;
}

// AI Suggestion action types
export interface AISuggestionAction {
  id: string;
  type: 'follow_up' | 'convert' | 'create_opportunity' | 'send_message' | 'add_task' | 'update_field';
  label: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  data?: Record<string, unknown> | undefined;
}
