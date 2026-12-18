export type VibeProfileTone = 'formal' | 'professional' | 'neutral' | 'friendly' | 'casual';
export type ResponseLength = 'concise' | 'medium' | 'detailed';
export type EmojiUsage = 'none' | 'minimal' | 'moderate' | 'expressive';
export type PersonaRole = 'assistant' | 'sales' | 'support' | 'onboarding';
export type PersonaStatus = 'active' | 'archived' | 'draft';
export type AgentTriggerType = 'manual' | 'new_conversation' | 'keyword' | 'lead_created' | 'form_submitted';
export type AgentStatus = 'draft' | 'active' | 'paused' | 'archived';
export type SessionStatus = 'active' | 'completed' | 'abandoned' | 'error';

export type FlowNodeType = 'message' | 'condition' | 'action' | 'collect_input' | 'end';

export interface FlowNode {
  id: string;
  type: FlowNodeType;
  label: string;
  config: FlowNodeConfig;
  position: { x: number; y: number };
}

export type FlowNodeConfig =
  | MessageNodeConfig
  | ConditionNodeConfig
  | ActionNodeConfig
  | CollectInputNodeConfig
  | EndNodeConfig;

export interface MessageNodeConfig {
  type: 'message';
  content: string;
  delay_seconds?: number | undefined;
  use_ai?: boolean | undefined;
  ai_prompt?: string | undefined;
}

export interface ConditionNodeConfig {
  type: 'condition';
  field: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'is_empty' | 'is_not_empty';
  value: string;
  true_node_id: string;
  false_node_id: string;
}

export interface ActionNodeConfig {
  type: 'action';
  action: 'create_lead' | 'update_contact' | 'create_task' | 'add_tag' | 'notify_member' | 'end_flow';
  params: Record<string, unknown>;
}

export interface CollectInputNodeConfig {
  type: 'collect_input';
  prompt: string;
  variable_name: string;
  validation?: 'email' | 'phone' | 'text' | 'number' | undefined;
  next_node_id: string;
}

export interface EndNodeConfig {
  type: 'end';
  closing_message?: string | undefined;
}

export interface FlowEdge {
  id: string;
  from_node_id: string;
  to_node_id: string;
  label?: string | undefined;
}

export interface FlowDefinition {
  nodes: FlowNode[];
  edges: FlowEdge[];
  entry_node_id: string | null;
}

export interface VibeProfileFull {
  id: string;
  workspace_id: string;
  name: string;
  description?: string | null | undefined;
  tone: VibeProfileTone;
  formality_level: number;
  response_length: ResponseLength;
  emoji_usage: EmojiUsage;
  language: string;
  vocabulary_notes?: string | null | undefined;
  avoid_phrases?: string[] | null | undefined;
  preferred_phrases?: string[] | null | undefined;
  greeting_template?: string | null | undefined;
  closing_template?: string | null | undefined;
  system_prompt_fragment?: string | null | undefined;
  is_default: boolean;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
}

export interface AIPersona {
  id: string;
  workspace_id: string;
  name: string;
  slug?: string | null | undefined;
  description?: string | null | undefined;
  avatar_url?: string | null | undefined;
  role?: PersonaRole | null | undefined;
  expertise_domain?: string | null | undefined;
  backstory?: string | null | undefined;
  vibe_profile_id?: string | null | undefined;
  vibe_profile?: VibeProfileFull | null | undefined;
  knowledge_base_ids?: string[] | null | undefined;
  max_response_tokens: number;
  temperature: number;
  fallback_message?: string | null | undefined;
  compiled_system_prompt?: string | null | undefined;
  active_in_inbox: boolean;
  active_in_copilot: boolean;
  active_in_b2b_portal: boolean;
  is_default?: boolean | undefined;
  is_active?: boolean | undefined;
  status?: PersonaStatus | undefined;
  persona_type?: string | undefined;
  tone_of_voice?: string | undefined;
  system_prompt?: string | null | undefined;
  created_by?: string | undefined;
  created_at: string;
  updated_at: string;
}

export interface AIAgentFlow {
  id: string;
  workspace_id: string;
  persona_id?: string | null | undefined;
  persona?: Pick<AIPersona, 'id' | 'name' | 'avatar_url'> | null | undefined;
  name: string;
  description?: string | null | undefined;
  trigger_type?: AgentTriggerType | undefined;
  trigger_config?: Record<string, unknown> | undefined;
  flow_definition?: FlowDefinition | undefined;
  total_executions: number;
  completed_executions: number;
  avg_completion_rate?: number | null | undefined;
  status?: AgentStatus | undefined;
  created_at: string;
  updated_at: string;
}

export interface AIAgentSession {
  id: string;
  workspace_id: string;
  agent_id: string;
  conversation_id?: string | null | undefined;
  contact_id?: string | null | undefined;
  lead_id?: string | null | undefined;
  current_node_id?: string | null | undefined;
  context: Record<string, unknown>;
  history: Array<{
    node_id: string;
    role: 'assistant' | 'user';
    content: string;
    timestamp: string;
  }>;
  status: SessionStatus;
  error_message?: string | null | undefined;
  completed_at?: string | null | undefined;
  created_at: string;
  updated_at: string;
}

export interface PersonaChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string | undefined;
}

export interface PersonaChatResponse {
  message: string;
  tokens_used?: number | undefined;
}
