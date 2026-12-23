/**
 * Agent Memory System - Type Definitions
 * 
 * Tiered memory architecture for CRM AI agents.
 * Supports short-term, entity-level, and strategic memories.
 */

// =============================================================================
// MEMORY TIERS
// =============================================================================

export type MemoryTier = 'short_term' | 'entity' | 'strategic';

// =============================================================================
// MEMORY TYPES
// =============================================================================

export type MemoryType = 
  | 'conclusion'       // Agent final conclusion
  | 'user_feedback'    // User validation/correction
  | 'important_signal' // Key signal detected
  | 'fact'             // Verified fact about entity
  | 'preference'       // Known preference
  | 'pattern'          // Behavioral pattern
  | 'objection'        // Recorded objection
  | 'risk';            // Identified risk

// =============================================================================
// MEMORY CATEGORIES
// =============================================================================

export type MemoryCategory = 
  | 'contact_preference'  // How they prefer to be contacted
  | 'decision_criteria'   // What influences their decisions
  | 'relationship'        // Relationship dynamics
  | 'timeline'            // Time-related patterns
  | 'price_sensitivity'   // Price/value concerns
  | 'competitive'         // Competitor mentions
  | 'product_interest'    // Product/service interests
  | 'general';            // Other

// =============================================================================
// MEMORY SOURCE
// =============================================================================

export type MemorySource = 
  | 'agent_conclusion'
  | 'user_input'
  | 'conversation_analysis'
  | 'pattern_detection'
  | 'consolidation';

// =============================================================================
// ENTITY MEMORY
// =============================================================================

export interface EntityMemory {
  id: string;
  workspaceId: string;
  entityId: string;
  entityType: string;
  
  // Content
  memoryType: MemoryType;
  memoryCategory: MemoryCategory;
  content: string;
  
  // Scoring
  relevanceScore: number;      // 0-1, base relevance
  semanticScore?: number | undefined;      // 0-1, similarity to query
  combinedScore?: number | undefined;      // Weighted combination
  
  // Provenance
  sourceType: MemorySource;
  sourceExecutionId?: string | undefined;
  
  // Validation
  isValidated: boolean;
  validatedBy?: string | undefined;
  validatedAt?: string | undefined;
  
  // Versioning
  version: number;
  supersededBy?: string | undefined;
  
  // Usage tracking
  accessCount: number;
  lastAccessedAt?: string | undefined;
  
  // Lifecycle
  expiresAt?: string | undefined;
  createdAt: string;
  createdBy?: string | undefined;
}

// =============================================================================
// STRATEGIC MEMORY
// =============================================================================

export type StrategicPatternType = 
  | 'objection'    // Common objections
  | 'conversion'   // Conversion patterns
  | 'churn'        // Churn indicators
  | 'success'      // Success patterns
  | 'failure'      // Failure patterns
  | 'preference'   // Common preferences
  | 'behavior';    // Behavioral patterns

export interface StrategicMemory {
  id: string;
  workspaceId: string;
  
  // Pattern identification
  patternType: StrategicPatternType;
  patternDescription: string;
  
  // Context
  entityTypes: string[];
  conditions: Record<string, unknown>;
  
  // Statistics
  occurrenceCount: number;
  confidenceScore: number;  // 0-1
  lastOccurrenceAt: string;
  
  // Derived insights
  recommendedActions: string[];
  contraindicatedActions: string[];
  
  // Lifecycle
  isActive: boolean;
  expiresAt?: string | undefined;
  createdAt: string;
  updatedAt: string;
}

// =============================================================================
// MEMORY RETRIEVAL
// =============================================================================

export interface MemoryRetrievalRequest {
  entityId: string;
  entityType: string;
  
  // Filtering
  memoryTypes?: MemoryType[] | undefined;
  minRelevance?: number | undefined;
  includeExpired?: boolean | undefined;
  
  // Semantic search
  queryText?: string | undefined;           // Will be embedded for semantic search
  queryEmbedding?: number[] | undefined;    // Pre-computed embedding
  
  // Limits
  maxResults?: number | undefined;
  
  // Options
  includeStrategic?: boolean | undefined;   // Include workspace-level patterns
  onlyValidated?: boolean | undefined;      // Only validated memories
}

export interface MemoryRetrievalResponse {
  success: boolean;
  memories: EntityMemory[];
  strategicMemories?: StrategicMemory[] | undefined;
  promptContext: MemoryPromptContext;
  
  // Metadata
  metadata: {
    totalRetrieved: number;
    usedSemanticSearch: boolean;
    queryText?: string | undefined;
  };
}

// =============================================================================
// MEMORY PROMPT CONTEXT
// =============================================================================

export interface MemoryPromptContext {
  // Labeled sections for prompt injection
  knownFacts: string[];         // Verified facts about entity
  preferences: string[];        // Known preferences
  historicalPatterns: string[]; // Observed patterns
  recentSignals: string[];      // Recent important signals
  risks: string[];              // Known risks
  
  // Confidence
  overallConfidence: 'high' | 'medium' | 'low';
  staleDataWarning?: string | undefined;
}

// =============================================================================
// MEMORY STORAGE
// =============================================================================

export interface StoreMemoryRequest {
  workspaceId: string;
  entityId: string;
  entityType: string;
  memoryType: MemoryType;
  content: string;
  relevanceScore?: number | undefined;
  memoryCategory?: MemoryCategory | undefined;
  sourceExecutionId?: string | undefined;
  expiresInDays?: number | undefined;
}

export interface StoreMemoryResponse {
  success: boolean;
  memoryId: string;
  message?: string | undefined;
  error?: string | undefined;
}

// =============================================================================
// MEMORY STATS
// =============================================================================

export interface MemoryStats {
  totalMemories: number;
  activeMemories: number;
  validatedMemories: number;
  averageRelevance: number;
  memoryTypes: Record<string, number>;
  oldestMemory?: string | undefined;
  newestMemory?: string | undefined;
}

// =============================================================================
// VALIDATION
// =============================================================================

export interface ValidateMemoryRequest {
  memoryId: string;
  isValid: boolean;
}

export interface ValidateMemoryResponse {
  success: boolean;
  message?: string | undefined;
  error?: string | undefined;
}

// =============================================================================
// CONSOLIDATION
// =============================================================================

export interface ConsolidateRequest {
  workspaceId: string;
  entityId?: string | undefined;
  entityType?: string | undefined;
}

export interface ConsolidateResponse {
  success: boolean;
  consolidated: number;
  message?: string | undefined;
  error?: string | undefined;
}

// =============================================================================
// HELPERS
// =============================================================================

export function getMemoryTypeLabel(type: MemoryType): string {
  const labels: Record<MemoryType, string> = {
    conclusion: 'Conclusão',
    user_feedback: 'Feedback do utilizador',
    important_signal: 'Sinal importante',
    fact: 'Facto',
    preference: 'Preferência',
    pattern: 'Padrão',
    objection: 'Objeção',
    risk: 'Risco',
  };
  return labels[type] || type;
}

export function getMemoryTypeColor(type: MemoryType): string {
  const colors: Record<MemoryType, string> = {
    conclusion: 'bg-blue-100 text-blue-800',
    user_feedback: 'bg-green-100 text-green-800',
    important_signal: 'bg-amber-100 text-amber-800',
    fact: 'bg-slate-100 text-slate-800',
    preference: 'bg-purple-100 text-purple-800',
    pattern: 'bg-indigo-100 text-indigo-800',
    objection: 'bg-red-100 text-red-800',
    risk: 'bg-orange-100 text-orange-800',
  };
  return colors[type] || 'bg-gray-100 text-gray-800';
}

export function getCategoryLabel(category: MemoryCategory): string {
  const labels: Record<MemoryCategory, string> = {
    contact_preference: 'Preferência de contacto',
    decision_criteria: 'Critérios de decisão',
    relationship: 'Relacionamento',
    timeline: 'Linha temporal',
    price_sensitivity: 'Sensibilidade ao preço',
    competitive: 'Competitivo',
    product_interest: 'Interesse em produto',
    general: 'Geral',
  };
  return labels[category] || category;
}

export function formatMemoryAge(createdAt: string): string {
  const now = new Date();
  const created = new Date(createdAt);
  const diffMs = now.getTime() - created.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'Hoje';
  if (diffDays === 1) return 'Ontem';
  if (diffDays < 7) return `Há ${diffDays} dias`;
  if (diffDays < 30) return `Há ${Math.floor(diffDays / 7)} semanas`;
  if (diffDays < 365) return `Há ${Math.floor(diffDays / 30)} meses`;
  return `Há ${Math.floor(diffDays / 365)} anos`;
}

export function getConfidenceLabel(confidence: 'high' | 'medium' | 'low'): string {
  const labels: Record<string, string> = {
    high: 'Alta confiança',
    medium: 'Confiança média',
    low: 'Baixa confiança',
  };
  return labels[confidence] || confidence;
}

export function getConfidenceColor(confidence: 'high' | 'medium' | 'low'): string {
  const colors: Record<string, string> = {
    high: 'text-green-600',
    medium: 'text-amber-600',
    low: 'text-red-600',
  };
  return colors[confidence] || 'text-gray-600';
}
