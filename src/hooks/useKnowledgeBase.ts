import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { useAuth } from '@/contexts/AuthContext';
import { emitKernelEvent } from '@/lib/kernelEmitter';
import type { 
  KnowledgeBase, 
  KnowledgeSource, 
  KnowledgeEntry, 
  AIPersona,
  FAQSuggestion,
  KnowledgeMetrics,
  AIResponse 
} from '@/types/knowledge-base';
import { toast } from 'sonner';
import {
  GOHIGHLEVEL_AUDIT_DATE,
  GOHIGHLEVEL_KNOWLEDGE_BASES,
  GOHIGHLEVEL_KNOWLEDGE_GAPS,
} from '@/data/gohighlevelKnowledgeAudit';

export function useKnowledgeBase() {
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);
  const [personas, setPersonas] = useState<AIPersona[]>([]);
  const [faqSuggestions, setFaqSuggestions] = useState<FAQSuggestion[]>([]);
  const [metrics, setMetrics] = useState<KnowledgeMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch all knowledge bases
  const fetchKnowledgeBases = useCallback(async () => {
    if (!currentWorkspace?.id) return;

    try {
      const { data, error } = await supabase
        .from('knowledge_bases')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const mapped = (data || []).map(kb => ({
        id: kb.id,
        workspaceId: kb.workspace_id,
        name: kb.name,
        description: kb.description,
        type: kb.type,
        isActive: kb.is_active,
        allowedChannels: kb.allowed_channels,
        createdBy: kb.created_by,
        createdAt: kb.created_at,
        updatedAt: kb.updated_at
      })) as KnowledgeBase[];

      setKnowledgeBases(mapped);
    } catch (error) {
      console.error('[AI-KNOWLEDGE] KB_FETCH_FAILED', error);
    }
  }, [currentWorkspace?.id]);

  // Fetch personas
  const fetchPersonas = useCallback(async () => {
    if (!currentWorkspace?.id) return;

    try {
      const { data, error } = await supabase
        .from('ai_personas')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const mapped = (data || []).map(p => ({
        id: p.id,
        workspaceId: p.workspace_id,
        name: p.name,
        description: p.description,
        personaType: p.persona_type,
        toneOfVoice: p.tone_of_voice,
        technicalDepth: p.technical_depth,
        languageStyle: p.language_style,
        systemPrompt: p.system_prompt,
        limitations: p.limitations,
        knowledgeBaseIds: p.knowledge_base_ids,
        isActive: p.is_active,
        createdBy: p.created_by,
        createdAt: p.created_at,
        updatedAt: p.updated_at
      })) as AIPersona[];

      setPersonas(mapped);
    } catch (error) {
      console.error('[AI-KNOWLEDGE] PERSONAS_FETCH_FAILED', error);
    }
  }, [currentWorkspace?.id]);

  const fetchFaqSuggestions = useCallback(async () => {
    if (!currentWorkspace?.id) return;

    try {
      const { data, error } = await supabase
        .from('knowledge_faq_suggestions')
        .select('*')
        .eq('workspace_id', currentWorkspace.id)
        .order('frequency', { ascending: false });

      if (error) throw error;

      setFaqSuggestions((data || []).map(suggestion => ({
        id: suggestion.id,
        workspaceId: suggestion.workspace_id,
        knowledgeBaseId: suggestion.knowledge_base_id,
        question: suggestion.question,
        suggestedAnswer: suggestion.suggested_answer,
        frequency: suggestion.frequency || 1,
        sourceQueries: suggestion.source_queries || [],
        status: suggestion.status,
        reviewedBy: suggestion.reviewed_by,
        reviewedAt: suggestion.reviewed_at,
        createdAt: suggestion.created_at,
      })) as FAQSuggestion[]);
    } catch (error) {
      console.error('[AI-KNOWLEDGE] FAQ_SUGGESTIONS_FETCH_FAILED', error);
    }
  }, [currentWorkspace?.id]);

  const importGoHighLevelAudit = async () => {
    if (!currentWorkspace?.id || !user?.id) return null;

    try {
      const { data: existingBases, error: basesError } = await supabase
        .from('knowledge_bases')
        .select('id, name')
        .eq('workspace_id', currentWorkspace.id);

      if (basesError) throw basesError;

      const baseIds = new Map((existingBases || []).map(base => [base.name, base.id]));
      let createdBases = 0;

      for (const base of GOHIGHLEVEL_KNOWLEDGE_BASES) {
        if (baseIds.has(base.name)) continue;

        const { data: created, error } = await supabase
          .from('knowledge_bases')
          .insert({
            workspace_id: currentWorkspace.id,
            name: base.name,
            description: `${base.description} Auditoria GoHighLevel de ${GOHIGHLEVEL_AUDIT_DATE}.`,
            type: base.type,
            is_active: true,
            allowed_channels: ['inbox', 'chat', 'email'],
            created_by: user.id,
          })
          .select('id, name')
          .single();

        if (error) throw error;
        baseIds.set(created.name, created.id);
        createdBases += 1;
      }

      const mainBaseId = baseIds.get('myMIA Main Bot Knowledge Base');
      if (!mainBaseId) throw new Error('Não foi possível localizar a base principal myMIA.');

      const { data: existingGaps, error: gapsError } = await supabase
        .from('knowledge_faq_suggestions')
        .select('question')
        .eq('workspace_id', currentWorkspace.id)
        .eq('knowledge_base_id', mainBaseId);

      if (gapsError) throw gapsError;

      const existingQuestions = new Set((existingGaps || []).map(gap => gap.question));
      const missingGaps = GOHIGHLEVEL_KNOWLEDGE_GAPS.filter(gap => !existingQuestions.has(gap.question));

      if (missingGaps.length > 0) {
        const { error } = await supabase.from('knowledge_faq_suggestions').insert(
          missingGaps.map(gap => ({
            workspace_id: currentWorkspace.id,
            knowledge_base_id: mainBaseId,
            question: gap.question,
            suggested_answer: null,
            frequency: gap.frequency,
            source_queries: [`GoHighLevel · ${gap.category} · auditoria ${GOHIGHLEVEL_AUDIT_DATE}`],
            status: 'pending',
          }))
        );
        if (error) throw error;
      }

      emitKernelEvent({
        workspace_id: currentWorkspace.id,
        type: 'KNOWLEDGE.GOHIGHLEVEL_AUDIT_IMPORTED',
        entity_kind: 'knowledge_base',
        entity_id: mainBaseId,
        source_module: 'ai-knowledge',
        payload: { created_bases: createdBases, created_gaps: missingGaps.length, audit_date: GOHIGHLEVEL_AUDIT_DATE },
      });

      await Promise.all([fetchKnowledgeBases(), fetchFaqSuggestions(), fetchMetrics()]);
      toast.success(`Auditoria importada: ${createdBases} bases e ${missingGaps.length} lacunas novas`);
      return { createdBases, createdGaps: missingGaps.length, mainBaseId };
    } catch (error) {
      console.error('[AI-KNOWLEDGE] GOHIGHLEVEL_IMPORT_FAILED', error);
      toast.error('Não foi possível importar a auditoria do GoHighLevel');
      return null;
    }
  };

  // Create knowledge base
  const createKnowledgeBase = async (data: Partial<KnowledgeBase>) => {
    if (!currentWorkspace?.id || !user?.id) return null;

    try {
      const { data: created, error } = await supabase
        .from('knowledge_bases')
        .insert({
          workspace_id: currentWorkspace.id,
          name: data.name!,
          description: data.description,
          type: data.type || 'general',
          is_active: data.isActive ?? true,
          allowed_channels: data.allowedChannels || ['inbox', 'chat', 'email'],
          created_by: user.id
        } as never)
        .select()
        .single();

      if (error) throw error;

      console.log(`[AI-KNOWLEDGE] BASE_CREATED id=${created.id} name=${created.name}`);
      emitKernelEvent({
        workspace_id: currentWorkspace.id,
        type: 'KNOWLEDGE.BASE_CREATED',
        entity_kind: 'knowledge_base',
        entity_id: created.id,
        source_module: 'ai-knowledge',
        payload: { name: created.name, type: created.type },
      });

      toast.success('Base de conhecimento criada');
      await fetchKnowledgeBases();
      return created;
    } catch (error) {
      console.error('[AI-KNOWLEDGE] BASE_CREATE_FAILED', error);
      toast.error('Erro ao criar base de conhecimento');
      return null;
    }
  };

  // Add source to knowledge base
  const addSource = async (knowledgeBaseId: string, sourceType: string, data: { url?: string | undefined; content?: string | undefined; filePath?: string | undefined; fileName?: string | undefined; mimeType?: string | undefined }) => {
    if (!currentWorkspace?.id || !user?.id) return null;

    try {
      const { data: source, error } = await supabase
        .from('knowledge_sources')
        .insert({
          knowledge_base_id: knowledgeBaseId,
          workspace_id: currentWorkspace.id,
          source_type: sourceType,
          source_url: data.url,
          source_file_path: data.filePath,
          original_content: data.content,
          processing_status: 'pending',
          created_by: user.id
        } as never)
        .select()
        .single();

      if (error) throw error;

      console.log(`[AI-KNOWLEDGE] SOURCE_ADDED id=${source.id} type=${sourceType} kb=${knowledgeBaseId}`);
      emitKernelEvent({
        workspace_id: currentWorkspace.id,
        type: 'KNOWLEDGE.SOURCE_ADDED',
        entity_kind: 'knowledge_source',
        entity_id: source.id,
        source_module: 'ai-knowledge',
        payload: { source_type: sourceType, knowledge_base_id: knowledgeBaseId },
      });

      // Trigger appropriate processing based on source type
      if (sourceType === 'document' && data.filePath && data.fileName && data.mimeType) {
        processDocument(source.id, data.filePath, data.fileName, data.mimeType, knowledgeBaseId);
      } else {
        processSource(source.id, sourceType, data);
      }

      toast.success('Fonte adicionada. A processar...');
      return source;
    } catch (error) {
      console.error('[AI-KNOWLEDGE] SOURCE_ADD_FAILED', error);
      toast.error('Erro ao adicionar fonte');
      return null;
    }
  };

  // Upload and process document
  const uploadDocument = async (knowledgeBaseId: string, file: File) => {
    if (!currentWorkspace?.id || !user?.id) return null;

    try {
      const timestamp = Date.now();
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const filePath = `${currentWorkspace.id}/${knowledgeBaseId}/${timestamp}_${sanitizedName}`;

      const { error: uploadError } = await supabase.storage
        .from('knowledge-documents')
        .upload(filePath, file, {
          contentType: file.type,
          cacheControl: '3600'
        });

      if (uploadError) throw uploadError;

      // Create source record and trigger processing
      const result = await addSource(knowledgeBaseId, 'document', {
        filePath,
        fileName: file.name,
        mimeType: file.type
      });

      if (result) {
        console.log(`[AI-KNOWLEDGE] DOC_UPLOADED file=${file.name} mime=${file.type} kb=${knowledgeBaseId}`);
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'KNOWLEDGE.DOC_UPLOADED',
          entity_kind: 'knowledge_source',
          entity_id: result.id,
          source_module: 'ai-knowledge',
          payload: { file_name: file.name, mime_type: file.type, knowledge_base_id: knowledgeBaseId },
        });
      }

      return result;
    } catch (error) {
      console.error('[AI-KNOWLEDGE] DOC_UPLOAD_FAILED', error);
      toast.error('Erro ao carregar documento');
      return null;
    }
  };

  // Process document with edge function
  const processDocument = async (sourceId: string, filePath: string, fileName: string, mimeType: string, knowledgeBaseId: string) => {
    try {
      const { error } = await supabase.functions.invoke('knowledge-document-process', {
        body: {
          sourceId,
          filePath,
          fileName,
          mimeType,
          knowledgeBaseId,
          workspaceId: currentWorkspace?.id
        }
      });

      if (error) {
        console.error('[AI-KNOWLEDGE] DOC_PROCESS_ERROR', error);
        await supabase
          .from('knowledge_sources')
          .update({
            processing_status: 'failed',
            processing_error: error.message || 'Processing failed'
          })
          .eq('id', sourceId);
      }
    } catch (error) {
      console.error('[AI-KNOWLEDGE] DOC_PROCESS_FAILED', error);
      await supabase
        .from('knowledge_sources')
        .update({
          processing_status: 'failed',
          processing_error: error instanceof Error ? error.message : 'Unknown error'
        })
        .eq('id', sourceId);
    }
  };

  // Process source with AI
  const processSource = async (sourceId: string, sourceType: string, data: { url?: string | undefined; content?: string | undefined }) => {
    try {
      const { data: source } = await supabase
        .from('knowledge_sources')
        .select('knowledge_base_id')
        .eq('id', sourceId)
        .single();

      const { data: kb } = await supabase
        .from('knowledge_bases')
        .select('type')
        .eq('id', source?.knowledge_base_id!)
        .single();

      const { data: result, error } = await supabase.functions.invoke('knowledge-process', {
        body: {
          sourceId,
          sourceType,
          content: data.content,
          url: data.url,
          knowledgeBaseType: kb?.type || 'general'
        }
      });

      if (error) throw error;

      await supabase
        .from('knowledge_sources')
        .update({
          original_content: result.originalContent,
          processed_content: result.processedContent,
          extracted_topics: result.topics,
          processing_status: 'completed',
          last_processed_at: new Date().toISOString()
        })
        .eq('id', sourceId);

      if (result.faqs && result.faqs.length > 0) {
        const entries = result.faqs.map((faq: any) => ({
          knowledge_base_id: source?.knowledge_base_id,
          source_id: sourceId,
          workspace_id: currentWorkspace?.id,
          entry_type: 'faq',
          title: faq.question,
          question: faq.question,
          content: faq.answer,
          summary: faq.answer.slice(0, 200),
          keywords: result.topics,
          status: 'draft',
          created_by: user?.id
        }));

        await supabase.from('knowledge_entries').insert(entries);
      }

      console.log(`[AI-KNOWLEDGE] SOURCE_PROCESSED id=${sourceId} faqs=${result.faqs?.length || 0}`);
      toast.success('Fonte processada com sucesso');
    } catch (error) {
      console.error('[AI-KNOWLEDGE] SOURCE_PROCESS_FAILED', error);
      await supabase
        .from('knowledge_sources')
        .update({
          processing_status: 'failed',
          processing_error: error instanceof Error ? error.message : 'Unknown error'
        })
        .eq('id', sourceId);
      toast.error('Erro ao processar fonte');
    }
  };

  // Create entry manually
  const createEntry = async (knowledgeBaseId: string, data: Partial<KnowledgeEntry>) => {
    if (!currentWorkspace?.id || !user?.id) return null;

    try {
      const { data: entry, error } = await supabase
        .from('knowledge_entries')
        .insert({
          knowledge_base_id: knowledgeBaseId,
          workspace_id: currentWorkspace.id,
          entry_type: data.entryType || 'content',
          title: data.title!,
          question: data.question,
          content: data.content!,
          summary: data.summary,
          keywords: data.keywords,
          status: 'draft',
          created_by: user.id
        } as never)
        .select()
        .single();

      if (error) throw error;

      console.log(`[AI-KNOWLEDGE] ENTRY_CREATED id=${entry.id} type=${data.entryType || 'content'} kb=${knowledgeBaseId}`);
      emitKernelEvent({
        workspace_id: currentWorkspace.id,
        type: 'KNOWLEDGE.ENTRY_CREATED',
        entity_kind: 'knowledge_entry',
        entity_id: entry.id,
        source_module: 'ai-knowledge',
        payload: { entry_type: data.entryType || 'content', knowledge_base_id: knowledgeBaseId },
      });

      // Generate embedding in background
      if (entry) {
        supabase.functions.invoke('knowledge-embedding', {
          body: { 
            entryId: entry.id, 
            title: data.title, 
            question: data.question, 
            content: data.content 
          }
        }).catch(err => console.warn('[AI-KNOWLEDGE] EMBEDDING_FAILED', err));
      }

      toast.success('Entrada criada');
      return entry;
    } catch (error) {
      console.error('[AI-KNOWLEDGE] ENTRY_CREATE_FAILED', error);
      toast.error('Erro ao criar entrada');
      return null;
    }
  };

  // Validate entry
  const validateEntry = async (entryId: string) => {
    if (!user?.id) return;

    try {
      await supabase
        .from('knowledge_entries')
        .update({
          status: 'validated',
          validated_by: user.id,
          validated_at: new Date().toISOString()
        })
        .eq('id', entryId);

      console.log(`[AI-KNOWLEDGE] ENTRY_VALIDATED id=${entryId}`);
      if (currentWorkspace?.id) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'KNOWLEDGE.ENTRY_VALIDATED',
          entity_kind: 'knowledge_entry',
          entity_id: entryId,
          source_module: 'ai-knowledge',
        });
      }

      toast.success('Entrada validada');
    } catch (error) {
      console.error('[AI-KNOWLEDGE] ENTRY_VALIDATE_FAILED', error);
      toast.error('Erro ao validar entrada');
    }
  };

  // Update entry
  const updateEntry = async (entryId: string, data: Partial<KnowledgeEntry>) => {
    try {
      const { error } = await supabase
        .from('knowledge_entries')
        .update({
          title: data.title,
          question: data.question,
          content: data.content,
          summary: data.summary,
          keywords: data.keywords,
          updated_at: new Date().toISOString()
        } as never)
        .eq('id', entryId);

      if (error) throw error;

      // Regenerate embedding in background
      if (data.title || data.question || data.content) {
        supabase.functions.invoke('knowledge-embedding', {
          body: { 
            entryId, 
            title: data.title, 
            question: data.question, 
            content: data.content 
          }
        }).catch(err => console.warn('[AI-KNOWLEDGE] EMBEDDING_REGEN_FAILED', err));
      }

      console.log(`[AI-KNOWLEDGE] ENTRY_UPDATED id=${entryId}`);
      toast.success('Entrada atualizada');
    } catch (error) {
      console.error('[AI-KNOWLEDGE] ENTRY_UPDATE_FAILED', error);
      toast.error('Erro ao atualizar entrada');
    }
  };

  // Delete entry
  const deleteEntry = async (entryId: string) => {
    try {
      const { error } = await supabase
        .from('knowledge_entries')
        .delete()
        .eq('id', entryId);

      if (error) throw error;

      console.log(`[AI-KNOWLEDGE] ENTRY_DELETED id=${entryId}`);
      if (currentWorkspace?.id) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'KNOWLEDGE.ENTRY_DELETED',
          entity_kind: 'knowledge_entry',
          entity_id: entryId,
          source_module: 'ai-knowledge',
        });
      }

      toast.success('Entrada eliminada');
    } catch (error) {
      console.error('[AI-KNOWLEDGE] ENTRY_DELETE_FAILED', error);
      toast.error('Erro ao eliminar entrada');
    }
  };

  // Archive entry
  const archiveEntry = async (entryId: string) => {
    try {
      const { error } = await supabase
        .from('knowledge_entries')
        .update({
          status: 'archived',
          updated_at: new Date().toISOString()
        })
        .eq('id', entryId);

      if (error) throw error;

      console.log(`[AI-KNOWLEDGE] ENTRY_ARCHIVED id=${entryId}`);
      toast.success('Entrada arquivada');
    } catch (error) {
      console.error('[AI-KNOWLEDGE] ENTRY_ARCHIVE_FAILED', error);
      toast.error('Erro ao arquivar entrada');
    }
  };

  // Fetch entries for a knowledge base
  const fetchEntries = useCallback(async (knowledgeBaseId: string): Promise<KnowledgeEntry[]> => {
    if (!currentWorkspace?.id) return [];

    try {
      const { data, error } = await supabase
        .from('knowledge_entries')
        .select('*')
        .eq('knowledge_base_id', knowledgeBaseId)
        .eq('workspace_id', currentWorkspace.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return (data || []).map(e => ({
        id: e.id,
        knowledgeBaseId: e.knowledge_base_id,
        sourceId: e.source_id,
        workspaceId: e.workspace_id,
        entryType: e.entry_type,
        title: e.title,
        question: e.question,
        content: e.content,
        summary: e.summary,
        keywords: e.keywords,
        status: e.status,
        validatedBy: e.validated_by,
        validatedAt: e.validated_at,
        usageCount: e.usage_count || 0,
        lastUsedAt: e.last_used_at,
        createdBy: e.created_by,
        createdAt: e.created_at,
        updatedAt: e.updated_at
      })) as KnowledgeEntry[];
    } catch (error) {
      console.error('[AI-KNOWLEDGE] ENTRIES_FETCH_FAILED', error);
      return [];
    }
  }, [currentWorkspace?.id]);

  // Fetch sources for a knowledge base
  const fetchSources = useCallback(async (knowledgeBaseId: string): Promise<any[]> => {
    if (!currentWorkspace?.id) return [];

    try {
      const { data, error } = await supabase
        .from('knowledge_sources')
        .select('*')
        .eq('knowledge_base_id', knowledgeBaseId)
        .eq('workspace_id', currentWorkspace.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return (data || []).map(s => ({
        id: s.id,
        knowledgeBaseId: s.knowledge_base_id,
        workspaceId: s.workspace_id,
        sourceType: s.source_type,
        sourceUrl: s.source_url,
        sourceFilePath: s.source_file_path,
        originalContent: s.original_content,
        processedContent: s.processed_content,
        extractedTopics: s.extracted_topics,
        processingStatus: s.processing_status,
        processingError: s.processing_error,
        lastProcessedAt: s.last_processed_at,
        createdBy: s.created_by,
        createdAt: s.created_at,
        updatedAt: s.updated_at
      }));
    } catch (error) {
      console.error('[AI-KNOWLEDGE] SOURCES_FETCH_FAILED', error);
      return [];
    }
  }, [currentWorkspace?.id]);

  // Generate embedding for an entry
  const generateEmbedding = useCallback(async (entryId: string, title: string, question?: string, content?: string) => {
    try {
      const { error } = await supabase.functions.invoke('knowledge-embedding', {
        body: { entryId, title, question, content }
      });
      if (error) console.warn('[AI-KNOWLEDGE] EMBEDDING_FAILED', error);
    } catch (error) {
      console.warn('[AI-KNOWLEDGE] EMBEDDING_FAILED', error);
    }
  }, []);

  // Semantic search across knowledge entries
  const semanticSearch = useCallback(async (
    query: string,
    knowledgeBaseId?: string,
    options?: { threshold?: number | undefined; limit?: number | undefined; status?: string | undefined }
  ): Promise<KnowledgeEntry[]> => {
    if (!currentWorkspace?.id || !query.trim()) return [];

    try {
      const { data, error } = await supabase.functions.invoke('knowledge-semantic-search', {
        body: {
          query,
          workspaceId: currentWorkspace.id,
          knowledgeBaseId,
          ...options
        }
      });

      if (error) throw error;

      console.log(`[AI-KNOWLEDGE] SEARCH_COMPLETED query="${query}" results=${data?.results?.length || 0}`);

      return (data?.results || []).map((r: any) => ({
        id: r.id,
        knowledgeBaseId: r.knowledge_base_id,
        workspaceId: currentWorkspace.id,
        entryType: r.entry_type,
        title: r.title,
        question: r.question,
        content: r.content,
        keywords: r.keywords,
        category: r.category,
        status: r.status,
        usageCount: r.usage_count || 0,
        createdAt: r.created_at,
        similarity: r.similarity
      })) as KnowledgeEntry[];
    } catch (error) {
      console.error('[AI-KNOWLEDGE] SEARCH_FAILED', error);
      return [];
    }
  }, [currentWorkspace?.id]);

  // Query knowledge base with AI
  const queryKnowledge = async (
    query: string, 
    context: string, 
    options?: { personaId?: string | undefined; knowledgeBaseIds?: string[] | undefined }
  ): Promise<AIResponse | null> => {
    if (!currentWorkspace?.id) return null;

    try {
      let entriesQuery = supabase
        .from('knowledge_entries')
        .select('id, title, content, entry_type')
        .eq('workspace_id', currentWorkspace.id)
        .eq('status', 'validated')
        .limit(20);

      if (options?.knowledgeBaseIds && options.knowledgeBaseIds.length > 0) {
        entriesQuery = entriesQuery.in('knowledge_base_id', options.knowledgeBaseIds);
      }

      const { data: entries } = await entriesQuery;

      let persona = undefined;
      if (options?.personaId) {
        const { data: p } = await supabase
          .from('ai_personas')
          .select('*')
          .eq('id', options.personaId)
          .single();
        
        if (p) {
          persona = {
            name: p.name,
            toneOfVoice: p.tone_of_voice,
            technicalDepth: p.technical_depth,
            systemPrompt: p.system_prompt,
            limitations: p.limitations
          };
        }
      }

      const { data: result, error } = await supabase.functions.invoke('knowledge-query', {
        body: {
          query,
          context,
          knowledgeEntries: (entries || []).map(e => ({
            id: e.id,
            title: e.title,
            content: e.content,
            type: e.entry_type
          })),
          persona
        }
      });

      if (error) throw error;

      console.log(`[AI-KNOWLEDGE] QUERY latency_ms=${result.responseTimeMs} confidence=${result.confidence} persona=${options?.personaId || 'none'} source=${result.responseSource}`);

      await supabase.from('knowledge_usage_logs').insert({
        workspace_id: currentWorkspace.id,
        persona_id: options?.personaId,
        context,
        query,
        response: result.response,
        response_source: result.responseSource,
        confidence_score: result.confidence,
        response_time_ms: result.responseTimeMs
      } as never);

      return result;
    } catch (error) {
      console.warn(`[AI-KNOWLEDGE] QUERY_FAILED error=${error instanceof Error ? error.message : 'Unknown'}`);
      return null;
    }
  };

  // Create persona
  const createPersona = async (data: Partial<AIPersona>) => {
    if (!currentWorkspace?.id || !user?.id) return null;

    try {
      const { data: persona, error } = await supabase
        .from('ai_personas')
        .insert({
          workspace_id: currentWorkspace.id,
          name: data.name!,
          description: data.description,
          persona_type: data.personaType!,
          tone_of_voice: data.toneOfVoice || 'empático',
          technical_depth: data.technicalDepth || 'medium',
          language_style: data.languageStyle || 'conversational',
          system_prompt: data.systemPrompt,
          limitations: data.limitations,
          knowledge_base_ids: data.knowledgeBaseIds,
          is_active: true,
          created_by: user.id
        } as never)
        .select()
        .single();

      if (error) throw error;

      console.log(`[AI-PERSONAS] PERSONA_CREATED id=${persona.id}`);
      emitKernelEvent({
        workspace_id: currentWorkspace.id,
        type: 'PERSONA.CREATED',
        entity_kind: 'ai_persona',
        entity_id: persona.id,
        source_module: 'ai-personas',
        payload: { name: persona.name, persona_type: persona.persona_type, is_active: persona.is_active },
      });

      toast.success('Persona criada');
      await fetchPersonas();
      return persona;
    } catch (error) {
      console.error('[AI-PERSONAS] PERSONA_CREATE_FAILED', error);
      toast.error('Erro ao criar persona');
      return null;
    }
  };

  // Update persona
  const updatePersona = async (personaId: string, data: Partial<AIPersona>) => {
    if (!currentWorkspace?.id) return null;

    try {
      const updateData: Record<string, unknown> = {};
      
      if (data.name !== undefined) updateData["name"] = data.name;
      if (data.description !== undefined) updateData["description"] = data.description;
      if (data.personaType !== undefined) updateData["persona_type"] = data.personaType;
      if (data.toneOfVoice !== undefined) updateData["tone_of_voice"] = data.toneOfVoice;
      if (data.technicalDepth !== undefined) updateData["technical_depth"] = data.technicalDepth;
      if (data.languageStyle !== undefined) updateData["language_style"] = data.languageStyle;
      if (data.systemPrompt !== undefined) updateData["system_prompt"] = data.systemPrompt;
      if (data.limitations !== undefined) updateData["limitations"] = data.limitations;
      if (data.knowledgeBaseIds !== undefined) updateData["knowledge_base_ids"] = data.knowledgeBaseIds;
      if (data.isActive !== undefined) updateData["is_active"] = data.isActive;
      
      updateData["updated_at"] = new Date().toISOString();

      const { data: persona, error } = await supabase
        .from('ai_personas')
        .update(updateData as never)
        .eq('id', personaId)
        .eq('workspace_id', currentWorkspace.id)
        .select()
        .single();

      if (error) throw error;

      toast.success('Persona atualizada');
      await fetchPersonas();

      console.log(`[AI-PERSONAS] PERSONA_UPDATED id=${personaId}`);
      if (currentWorkspace?.id) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'PERSONA.UPDATED',
          entity_kind: 'ai_persona',
          entity_id: personaId,
          source_module: 'ai-personas',
          payload: { name: data.name, changed_fields: Object.keys(data) },
        });
      }

      return persona;
    } catch (error) {
      console.error('[AI-PERSONAS] PERSONA_UPDATE_FAILED', error);
      toast.error('Erro ao atualizar persona');
      return null;
    }
  };

  // Delete persona
  const deletePersona = async (personaId: string) => {
    if (!currentWorkspace?.id) return false;

    try {
      const { error } = await supabase
        .from('ai_personas')
        .delete()
        .eq('id', personaId)
        .eq('workspace_id', currentWorkspace.id);

      if (error) throw error;

      console.log(`[AI-PERSONAS] PERSONA_DELETED id=${personaId}`);
      if (currentWorkspace?.id) {
        emitKernelEvent({
          workspace_id: currentWorkspace.id,
          type: 'PERSONA.DELETED',
          entity_kind: 'ai_persona',
          entity_id: personaId,
          source_module: 'ai-personas',
        });
      }

      toast.success('Persona eliminada');
      await fetchPersonas();
      return true;
    } catch (error) {
      console.error('[AI-PERSONAS] PERSONA_DELETE_FAILED', error);
      toast.error('Erro ao eliminar persona');
      return false;
    }
  };

  // Fetch metrics
  const fetchMetrics = useCallback(async () => {
    if (!currentWorkspace?.id) return;

    try {
      const [
        { count: totalBases },
        { count: totalEntries },
        { count: validatedEntries },
        { count: totalQueries },
        { data: usageLogs }
      ] = await Promise.all([
        supabase.from('knowledge_bases').select('*', { count: 'exact', head: true }).eq('workspace_id', currentWorkspace.id),
        supabase.from('knowledge_entries').select('*', { count: 'exact', head: true }).eq('workspace_id', currentWorkspace.id),
        supabase.from('knowledge_entries').select('*', { count: 'exact', head: true }).eq('workspace_id', currentWorkspace.id).eq('status', 'validated'),
        supabase.from('knowledge_usage_logs').select('*', { count: 'exact', head: true }).eq('workspace_id', currentWorkspace.id),
        supabase.from('knowledge_usage_logs').select('response_source, response_time_ms, resulted_in_conversion, resulted_in_meeting').eq('workspace_id', currentWorkspace.id).limit(1000)
      ]);

      const aiResolved = usageLogs?.filter(l => l.response_source === 'knowledge_base').length || 0;
      const avgTime = usageLogs?.length 
        ? usageLogs.reduce((sum, l) => sum + (l.response_time_ms || 0), 0) / usageLogs.length 
        : 0;
      const conversions = usageLogs?.filter(l => l.resulted_in_conversion).length || 0;
      const meetings = usageLogs?.filter(l => l.resulted_in_meeting).length || 0;

      setMetrics({
        totalBases: totalBases || 0,
        totalEntries: totalEntries || 0,
        validatedEntries: validatedEntries || 0,
        draftEntries: (totalEntries || 0) - (validatedEntries || 0),
        totalQueries: totalQueries || 0,
        aiResolvedQueries: aiResolved,
        fallbackQueries: (totalQueries || 0) - aiResolved,
        avgResponseTimeMs: Math.round(avgTime),
        conversionsAssisted: conversions,
        meetingsBooked: meetings,
        pendingFAQSuggestions: 0,
        topUsedEntries: [],
        missingContentQueries: 0
      });
    } catch (error) {
      console.error('[AI-KNOWLEDGE] METRICS_FETCH_FAILED', error);
    }
  }, [currentWorkspace?.id]);

  // Initial fetch
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([
        fetchKnowledgeBases(),
        fetchPersonas(),
        fetchFaqSuggestions(),
        fetchMetrics()
      ]);
      setIsLoading(false);
    };

    if (currentWorkspace?.id) {
      loadData();
    }
  }, [currentWorkspace?.id, fetchKnowledgeBases, fetchPersonas, fetchFaqSuggestions, fetchMetrics]);

  return {
    // Data
    knowledgeBases,
    personas,
    faqSuggestions,
    metrics,
    isLoading,
    
    // Actions
    createKnowledgeBase,
    addSource,
    uploadDocument,
    createEntry,
    validateEntry,
    updateEntry,
    deleteEntry,
    archiveEntry,
    fetchEntries,
    fetchSources,
    createPersona,
    updatePersona,
    deletePersona,
    queryKnowledge,
    semanticSearch,
    generateEmbedding,
    importGoHighLevelAudit,
    refresh: () => Promise.all([fetchKnowledgeBases(), fetchPersonas(), fetchFaqSuggestions(), fetchMetrics()])
  };
}
