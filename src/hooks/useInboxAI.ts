import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Message } from "@/hooks/useMessages";
import { Template } from "@/hooks/useTemplates";
import { useWorkspace } from "@/contexts/WorkspaceContext";

export interface ReplySuggestion {
  text: string;
  tone: "formal" | "friendly" | "empathetic" | "professional";
  intent: string;
}

export interface SuggestReplyResult {
  reasoning: string;
  suggestions: ReplySuggestion[];
}

export interface ModifyReplyResult {
  modifiedText: string;
  changes: string;
}

export interface PersonalizeTemplateResult {
  personalizedText: string;
  subject?: string | undefined;
  filledVariables?: string[] | undefined;
  missingVariables?: string[] | undefined;
}

export interface LeadData {
  id?: string | undefined;
  name?: string | undefined;
  email?: string | undefined;
  phone?: string | undefined;
  status?: string | undefined;
  source?: string | undefined;
  tags?: string[] | undefined;
}

export interface OpportunityData {
  id?: string | undefined;
  title?: string | undefined;
  value?: number | undefined;
  stage?: string | undefined;
  status?: string | undefined;
}

export type ModifyAction = "shorten" | "direct" | "rewrite" | "formal" | "friendly" | "commercial";

export interface AIResponseMeta {
  knowledgeUsed: boolean;
  knowledgeEntriesCount: number;
  personaUsed: string | null;
}

export function useInboxAI() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastResponseMeta, setLastResponseMeta] = useState<AIResponseMeta | null>(null);
  const workspaceContext = useWorkspace();
  const currentWorkspace = workspaceContext?.currentWorkspace;

  const callInboxAI = useCallback(async <T>(
    action: "suggest_reply" | "modify_reply" | "use_template",
    payload: {
      messages?: { role: string; content: string; direction?: string | undefined }[] | undefined;
      leadData?: LeadData | undefined;
      opportunityData?: OpportunityData | undefined;
      channel?: string | undefined;
      template?: { id?: string | undefined; name?: string | undefined; content?: string | undefined; subject?: string | undefined; tone?: string | undefined; goal?: string | undefined } | undefined;
      currentReply?: string | undefined;
      modifyAction?: ModifyAction | undefined;
      personaId?: string | undefined;
      useKnowledgeBase?: boolean | undefined;
    }
  ): Promise<T | null> => {
    setIsLoading(true);
    setError(null);
    setLastResponseMeta(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke("ai-inbox-reply", {
        body: { 
          action, 
          ...payload,
          workspaceId: currentWorkspace?.id,
          useKnowledgeBase: payload.useKnowledgeBase ?? true
        },
      });

      if (fnError) {
        // Em 4xx/5xx o corpo traz `message` em português; usa-o em vez do texto genérico.
        const ctx = (fnError as { context?: { json?: (() => Promise<unknown>) | undefined } | undefined }).context;
        const body = ctx?.json ? await ctx.json().catch(() => null) as { message?: string | undefined } | null : null;
        throw new Error(body?.message || fnError.message);
      }

      if (data?.error) {
        if (data.error === "quota_exceeded") {
          toast.error("Limite de pedidos de IA do plano atingido", {
            description: "Este workspace já usou os pedidos de IA incluídos no plano. Pode continuar a responder manualmente.",
          });
        } else if (typeof data.message === "string" && data.message) {
          // Respostas da porta LLM (recusa, resposta inválida, orçamento, acesso): texto em PT.
          toast.error(data.message);
        } else if (data.error.includes("Rate limit")) {
          toast.error("Limite de pedidos AI atingido. Tente novamente mais tarde.");
        } else if (data.error.includes("credits")) {
          toast.error("Créditos AI esgotados. Adicione créditos para continuar.");
        } else {
          toast.error(data.error);
        }
        setError(data.error);
        return null;
      }

      // Store metadata about knowledge base usage
      if (data?.knowledgeUsed !== undefined) {
        setLastResponseMeta({
          knowledgeUsed: data.knowledgeUsed,
          knowledgeEntriesCount: data.knowledgeEntriesCount || 0,
          personaUsed: data.personaUsed || null
        });
      }

      return data?.result as T;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao chamar AI";
      setError(message);
      toast.error(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [currentWorkspace?.id]);

  const suggestReplies = useCallback(
    (
      messages: Message[],
      leadData?: LeadData,
      opportunityData?: OpportunityData,
      channel?: string,
      options?: { personaId?: string | undefined; useKnowledgeBase?: boolean | undefined }
    ) => {
      const formattedMessages = messages.map(m => ({
        role: m.direction === "inbound" ? "user" : "assistant",
        content: m.content,
        direction: m.direction,
      }));

      return callInboxAI<SuggestReplyResult>("suggest_reply", {
        messages: formattedMessages,
        leadData,
        opportunityData,
        channel,
        personaId: options?.personaId,
        useKnowledgeBase: options?.useKnowledgeBase
      });
    },
    [callInboxAI]
  );

  const modifyReply = useCallback(
    (
      currentReply: string,
      modifyAction: ModifyAction,
      messages?: Message[],
      channel?: string,
      options?: { personaId?: string | undefined; useKnowledgeBase?: boolean | undefined }
    ) => {
      const formattedMessages = messages?.map(m => ({
        role: m.direction === "inbound" ? "user" : "assistant",
        content: m.content,
        direction: m.direction,
      }));

      return callInboxAI<ModifyReplyResult>("modify_reply", {
        currentReply,
        modifyAction,
        messages: formattedMessages,
        channel,
        personaId: options?.personaId,
        useKnowledgeBase: options?.useKnowledgeBase
      });
    },
    [callInboxAI]
  );

  const personalizeTemplate = useCallback(
    (
      template: Template,
      messages: Message[],
      leadData?: LeadData,
      opportunityData?: OpportunityData,
      channel?: string,
      options?: { personaId?: string | undefined; useKnowledgeBase?: boolean | undefined }
    ) => {
      const formattedMessages = messages.map(m => ({
        role: m.direction === "inbound" ? "user" : "assistant",
        content: m.content,
        direction: m.direction,
      }));

      return callInboxAI<PersonalizeTemplateResult>("use_template", {
        template: {
          id: template.id,
          name: template.name,
          content: template.content,
          subject: template.subject || undefined,
          tone: template.tone,
          goal: template.goal,
        },
        messages: formattedMessages,
        leadData,
        opportunityData,
        channel,
        personaId: options?.personaId,
        useKnowledgeBase: options?.useKnowledgeBase
      });
    },
    [callInboxAI]
  );

  return {
    isLoading,
    error,
    lastResponseMeta,
    suggestReplies,
    modifyReply,
    personalizeTemplate,
  };
}
