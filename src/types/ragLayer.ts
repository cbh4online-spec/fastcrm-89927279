/**
 * RAG Layer Type Definitions
 * 
 * Types for the Retrieval-Augmented Reasoning layer that enables
 * AI agents to justify recommendations with historical evidence.
 */

// =============================================================================
// QUERY TYPES
// =============================================================================

export interface RAGQuery {
  text: string;
  entityContext: {
    entityId: string;
    entityType: string;
    entityData: Record<string, unknown>;
  };
  filters?: RAGQueryFilters | undefined;
  limits?: RAGQueryLimits | undefined;
}

export interface RAGQueryFilters {
  outcome?: 'won' | 'lost' | 'all' | undefined;
  industry?: string | undefined;
  dateRange?: { start: string; end: string } | undefined;
  minValue?: number | undefined;
  maxValue?: number | undefined;
  source?: string | undefined;
}

export interface RAGQueryLimits {
  maxChunks?: number | undefined;
  relevanceThreshold?: number | undefined;
  maxTokens?: number | undefined;
}

// =============================================================================
// CHUNK TYPES
// =============================================================================

export type RAGChunkType = 'outcome' | 'pattern' | 'knowledge' | 'memory';

export interface RAGChunk {
  id: string;
  sourceTable: string;
  sourceId: string;
  content: string;
  metadata: Record<string, unknown>;
  relevanceScore: number;
  chunkType: RAGChunkType;
  tokenCount?: number | undefined;
}

export interface RAGIndexedChunk {
  id: string;
  workspaceId: string;
  sourceTable: string;
  sourceId: string;
  chunkIndex: number;
  chunkContent: string;
  chunkMetadata: Record<string, unknown>;
  qualityScore: number;
  embedding?: number[] | undefined;
  createdAt: string;
}

// =============================================================================
// HISTORICAL OUTCOME TYPES
// =============================================================================

export type OutcomeType = 'won' | 'lost' | 'stalled' | 'converted' | 'churned';

export interface HistoricalOutcome {
  id: string;
  sourceEntityId: string;
  sourceEntityType: string;
  outcome: OutcomeType;
  outcomeReason?: string | undefined;
  outcomeValue?: number | undefined;
  outcomeDate?: string | undefined;
  similarity: number;
  entitySnapshot: Record<string, unknown>;
  industry?: string | undefined;
  companySize?: string | undefined;
  dealCycleDays?: number | undefined;
  initialStage?: string | undefined;
  finalStage?: string | undefined;
  successFactors?: string[] | undefined;
  failureFactors?: string[] | undefined;
  lessonsLearned?: string | undefined;
}

export interface HistoricalOutcomeInput {
  workspaceId: string;
  sourceEntityId: string;
  sourceEntityType: string;
  outcome: OutcomeType;
  outcomeReason?: string | undefined;
  outcomeValue?: number | undefined;
  outcomeDate?: string | undefined;
  entitySnapshot: Record<string, unknown>;
  industry?: string | undefined;
  companySize?: string | undefined;
  dealCycleDays?: number | undefined;
  initialStage?: string | undefined;
  finalStage?: string | undefined;
  successFactors?: string[] | undefined;
  failureFactors?: string[] | undefined;
  lessonsLearned?: string | undefined;
}

// =============================================================================
// STRATEGIC PATTERN TYPES
// =============================================================================

export interface StrategicPattern {
  id: string;
  patternType: string;
  patternDescription: string;
  occurrenceCount: number;
  confidenceScore: number;
  recommendedActions: string[];
  contraindicatedActions: string[];
  entityTypes: string[];
  conditions?: Record<string, unknown> | undefined;
  lastOccurrenceAt?: string | undefined;
}

// =============================================================================
// RETRIEVAL RESULT TYPES
// =============================================================================

export interface RAGRetrievalResult {
  success: boolean;
  chunks: RAGChunk[];
  historicalOutcomes: HistoricalOutcome[];
  strategicPatterns: StrategicPattern[];
  totalRetrieved: number;
  totalUsed: number;
  avgRelevance: number;
  retrievalTimeMs: number;
  warnings?: string[] | undefined;
}

export interface CoarseRetrievalResult {
  outcomes: HistoricalOutcome[];
  patterns: StrategicPattern[];
  chunks: RAGChunk[];
  totalCandidates: number;
}

export interface FineRetrievalResult {
  selectedChunks: RAGChunk[];
  discardedCount: number;
  avgRelevance: number;
  tokenBudgetUsed: number;
}

// =============================================================================
// CONTEXT TYPES
// =============================================================================

export type RAGConfidenceLevel = 'high' | 'medium' | 'low' | 'none';

export interface RAGContext {
  historicalEvidence: string;
  patternsIdentified: string;
  confidenceLevel: RAGConfidenceLevel;
  sourcesUsed: number;
  tokenCount: number;
  retrievalMetadata: {
    outcomesUsed: number;
    patternsUsed: number;
    chunksUsed: number;
    avgRelevance: number;
  };
}

export interface RAGContextInjection {
  formattedContext: string;
  tokenCount: number;
  sources: Array<{
    type: RAGChunkType;
    id: string;
    relevance: number;
  }>;
  confidenceLevel: RAGConfidenceLevel;
}

// =============================================================================
// GUARDRAILS TYPES
// =============================================================================

export interface RAGGuardrails {
  // Retrieval limits
  maxRetrievedChunks: number;
  maxFinalContextChunks: number;
  relevanceThreshold: number;
  
  // Token budgets
  maxRAGContextTokens: number;
  maxChunkTokens: number;
  
  // Quality controls
  minChunkQualityScore: number;
  requireOutcomeForOpportunities: boolean;
  
  // Safety
  neverOverrideLiveData: boolean;
  alwaysLabelAsHistorical: boolean;
  logAllRetrievals: boolean;
}

// =============================================================================
// METRICS TYPES
// =============================================================================

export interface RAGMetrics {
  totalQueries: number;
  avgRetrievalTimeMs: number;
  avgChunksRetrieved: number;
  avgRelevanceScore: number;
  hitRatio: number;
  tokensSaved: number;
}

export interface RAGRetrievalMetric {
  id: string;
  workspaceId: string;
  agentType: string;
  queryType: string;
  chunksRetrieved: number;
  chunksUsed: number;
  avgRelevanceScore: number;
  retrievalTimeMs: number;
  contextTokensUsed: number;
  queryDate: string;
}

// =============================================================================
// HYBRID SEARCH TYPES
// =============================================================================

export interface HybridSearchWeights {
  semantic: number;
  keyword: number;
  metadata: number;
}

export interface HybridSearchResult {
  sourceTable: string;
  sourceId: string;
  chunkContent: string;
  chunkMetadata: Record<string, unknown>;
  semanticScore: number;
  keywordScore: number;
  combinedScore: number;
}

// =============================================================================
// CHUNKING TYPES
// =============================================================================

export type ChunkSourceType = 'knowledge' | 'outcome' | 'memory' | 'pattern';

export interface ChunkingConfig {
  sourceType: ChunkSourceType;
  maxChunkSize: number;
  minChunkSize: number;
  overlapSize: number;
  preserveStructure: boolean;
}

export interface ChunkedDocument {
  sourceId: string;
  sourceTable: string;
  chunks: Array<{
    index: number;
    content: string;
    metadata: Record<string, unknown>;
    qualityScore: number;
  }>;
}

// =============================================================================
// ERROR TYPES
// =============================================================================

export type RAGErrorType = 
  | 'RETRIEVAL_FAILED'
  | 'NO_RELEVANT_RESULTS'
  | 'TOKEN_BUDGET_EXCEEDED'
  | 'EMBEDDING_FAILED'
  | 'INVALID_QUERY'
  | 'WORKSPACE_NOT_FOUND';

export interface RAGError {
  type: RAGErrorType;
  message: string;
  details?: Record<string, unknown> | undefined;
}
