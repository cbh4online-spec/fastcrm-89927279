export type AgentJobStatus =
  | 'pending' | 'queued' | 'running' | 'paused'
  | 'completed' | 'failed' | 'cancelled' | 'timeout'

export type AgentStepType =
  | 'plan' | 'tool_call' | 'tool_result' | 'reasoning' | 'output' | 'error'

export type AgentMemoryScope = 'workspace' | 'entity' | 'job'
export type AgentMemoryType = 'fact' | 'preference' | 'summary' | 'context' | 'cache'

export interface AgentRegistryEntry {
  id: string
  workspace_id?: string | undefined
  agent_type: string
  display_name: string
  description?: string | undefined
  version: string
  capabilities: string[]
  handler_function: string
  system_prompt?: string | undefined
  default_max_tokens: number
  default_temperature: number
  default_max_steps: number
  timeout_ms?: number | undefined
  is_enabled: boolean
  is_system: boolean
}

export interface AIAgentJob {
  id: string
  workspace_id: string
  agent_type: string
  entity_id?: string | undefined
  entity_type?: string | undefined
  agent?: AgentRegistryEntry | undefined
  name?: string | undefined
  description?: string | undefined
  task?: string | undefined
  input_context?: Record<string, unknown> | undefined
  target_entity_type?: string | undefined
  target_entity_id?: string | undefined
  target_filters?: Record<string, unknown> | undefined
  max_steps: number
  timeout_ms: number
  max_tokens_per_step: number
  priority: number
  status: AgentJobStatus
  retry_count: number
  max_retries: number
  retry_after?: string | undefined
  schedule_id?: string | undefined
  scheduled_for?: string | undefined
  started_at?: string | undefined
  completed_at?: string | undefined
  last_heartbeat?: string | undefined
  result_summary?: string | undefined
  result_data?: Record<string, unknown> | undefined
  error_message?: string | undefined
  error_code?: string | undefined
  created_by?: string | undefined
  created_at: string
  updated_at?: string | undefined
  // Computed
  step_count?: number | undefined
  duration_ms?: number | undefined
  total_tokens?: number | undefined
}

export interface AIAgentExecution {
  id: string
  workspace_id: string
  job_id?: string | undefined
  step_number?: number | undefined
  step_type?: AgentStepType | undefined
  content?: string | undefined
  input_data?: Record<string, unknown> | undefined
  output_data?: Record<string, unknown> | undefined
  tool_name?: string | undefined
  tool_input?: Record<string, unknown> | undefined
  tool_output?: Record<string, unknown> | undefined
  tool_error?: string | undefined
  tokens_input?: number | undefined
  tokens_output?: number | undefined
  duration_ms?: number | undefined
  created_at: string
}

export interface AIAgentMemory {
  id: string
  workspace_id: string
  agent_type?: string | undefined
  scope: AgentMemoryScope
  scope_id?: string | undefined
  memory_key?: string | undefined
  memory_value?: Record<string, unknown> | undefined
  memory_type: string
  importance: number
  expires_at?: string | undefined
  access_count: number
  last_accessed_at?: string | undefined
  created_at: string
}

export interface AIAgentSchedule {
  id: string
  workspace_id: string
  name: string
  description?: string | undefined
  agent_type: string
  task?: string | undefined
  input_context?: Record<string, unknown> | undefined
  priority: number
  max_steps: number
  cron_expression: string
  timezone?: string | undefined
  last_run_at?: string | undefined
  next_run_at?: string | undefined
  last_job_id?: string | undefined
  skip_if_running: boolean
  total_runs: number
  successful_runs: number
  is_active: boolean
  is_enabled?: boolean | undefined
  created_by?: string | undefined
  created_at: string
}

export interface AgentSystemStats {
  pending_jobs: number
  running_jobs: number
  completed_today: number
  failed_today: number
  active_schedules: number
  total_memory_entries: number
  total_tokens_today: number
  success_rate_7d: number
}

export interface CreateAgentJobRequest {
  agent_type: string
  name: string
  task: string
  description?: string | undefined
  input_context?: Record<string, unknown> | undefined
  target_entity_type?: string | undefined
  target_entity_id?: string | undefined
  priority?: number | undefined
  scheduled_for?: string | undefined
  max_steps?: number | undefined
}
