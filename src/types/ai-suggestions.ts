export type SuggestionType = 'tag' | 'field_value' | 'automation';
export type SuggestionStatus = 'pending' | 'accepted' | 'dismissed' | 'applied' | 'rejected' | 'expired';
export type SuggestionEntityType = 'contact' | 'lead' | 'company' | 'opportunity';

export interface AutomationTrigger {
  event: string;
  conditions: Array<{
    field: string;
    operator: 'equals' | 'not_equals' | 'contains' | 'greater_than' | 'less_than';
    value: string | number | boolean;
  }>;
}

export interface AutomationAction {
  type: 'send_email' | 'create_task' | 'update_field' | 'add_tag' | 'notify' | 'webhook' | 'move_opportunity_stage' | 'assign_owner';
  params: Record<string, unknown>;
  delay_minutes?: number | undefined;
}

export interface AISuggestion {
  id: string;
  workspace_id: string;
  suggestion_type: SuggestionType;

  // Entity context
  entity_type?: SuggestionEntityType | string | null | undefined;
  entity_id?: string | null | undefined;

  // Tag fields
  tag_value?: string | null | undefined;
  tag_color?: string | null | undefined;

  // Field value fields
  field_name?: string | null | undefined;
  field_type?: string | null | undefined;
  custom_field_id?: string | null | undefined;
  suggested_value?: unknown;
  explanation?: string | null | undefined;

  // Automation fields
  automation_title?: string | null | undefined;
  automation_description?: string | null | undefined;
  automation_trigger?: AutomationTrigger | null | undefined;
  automation_actions?: AutomationAction[] | null | undefined;
  automation_example?: string | null | undefined;

  // Common
  confidence: number;
  reasoning?: string | null | undefined;
  status: string;
  applied_at?: string | null | undefined;
  dismissed_at?: string | null | undefined;
  dismissed_reason?: string | null | undefined;
  source_context?: Record<string, unknown> | null | undefined;
  created_by_ai?: boolean | undefined;
  created_at: string;
  updated_at?: string | undefined;
  reviewed_at?: string | null | undefined;
  reviewed_by?: string | null | undefined;
}

export interface SuggestionHubStats {
  total_pending: number;
  tags_pending: number;
  fields_pending: number;
  automations_pending: number;
  accepted_last_7_days: number;
  dismissed_last_7_days: number;
}

export interface SuggestionSettings {
  workspace_id: string;
  auto_tags_enabled: boolean;
  field_suggestions_enabled: boolean;
  automation_suggestions_enabled: boolean;
  auto_tag_entities: string[];
  min_confidence: number;
  max_pending_per_entity: number;
}
