import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useWorkspaceInstance } from "@/contexts/WorkspaceInstanceContext";
import { supabase } from "@/integrations/supabase/client";
import { Lead } from "./useLeads";

export type ConversationChannel = "whatsapp" | "email" | "sms" | "webchat" | "instagram" | "facebook" | "messenger" | "live_chat" | "web_widget" | "phone" | "ghl" | "other";
export type ConversationStatus = "open" | "closed" | "pending" | "archived";

export interface ConversationContact {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  /** Empresa a que o contacto está ligado (contacts.company_id); só vem na consulta de uma conversa. */
  linked_company?: { id: string; name: string } | null | undefined;
}

export interface ConversationCompany {
  id: string;
  name: string;
}

export interface ConversationLead {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  status: string;
  /** Empresa escrita na ficha do lead; só vem na consulta de uma conversa. */
  company_name?: string | null | undefined;
}

export interface ConversationOpportunity {
  id: string;
  title: string;
  status: string;
  value: number | null;
}

export interface Conversation {
  id: string;
  workspace_id: string;
  channel: ConversationChannel;
  external_thread_id: string | null;
  lead_id: string | null;
  contact_id: string | null;
  company_id: string | null;
  assigned_to: string | null;
  status: ConversationStatus;
  unread_count: number;
  last_message_at: string | null;
  last_message_preview: string | null;
  /** Etiquetas da conversa escolhidas pela equipa. */
  user_tags?: string[] | null | undefined;
  /** Adiamento (ver src/lib/inbox/snooze.ts); só existem depois da migração 20261207130000. */
  snoozed_until?: string | null | undefined;
  snoozed_at?: string | null | undefined;
  last_message_direction?: string | null | undefined;
  created_at: string;
  updated_at: string;
  lead?: ConversationLead | null | undefined;
  contact?: ConversationContact | null | undefined;
  company?: ConversationCompany | null | undefined;
  opportunities?: ConversationOpportunity[] | undefined;
  /** Resolved by phone normalization when conversation has no linked lead/contact/company */
  resolved_contact?: {
    type: "lead" | "contact" | "company";
    id: string;
    name: string;
    matched_phone?: string | null | undefined;
    /** True when multiple records share the same normalized phone — auto-link is skipped. */
    ambiguous?: boolean | undefined;
    candidates_count?: number | undefined;
  } | null | undefined;
  // AI Classification fields
  ai_priority?: "high" | "medium" | "low" | null | undefined;
  ai_intent?: "support" | "sales" | "question" | "follow_up" | "complaint" | "other" | null | undefined;
  ai_sentiment?: "positive" | "neutral" | "negative" | null | undefined;
  ai_classification_at?: string | null | undefined;
  user_priority?: "high" | "medium" | "low" | null | undefined;
  user_intent?: "support" | "sales" | "question" | "follow_up" | "complaint" | "other" | null | undefined;
  classification_confirmed?: boolean | undefined;
  classification_confirmed_at?: string | null | undefined;
  classification_confirmed_by?: string | null | undefined;
}

export interface ConversationFilters {
  status?: ConversationStatus | undefined;
  channel?: ConversationChannel | undefined;
  assigned_to?: string | undefined;
  unread_only?: boolean | undefined;
  lastMessageDirection?: "inbound" | "outbound" | undefined;
}

/** Primeiras conversas pedidas à parte, para a lista aparecer antes da leitura completa. */
export const CONVERSATIONS_FIRST_PAGE = 40;

export function useConversations(filters?: ConversationFilters, options?: { fastFirstPage?: boolean }) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();
  const queryClient = useQueryClient();

  // Realtime subscription for conversations table
  useEffect(() => {
    if (!currentWorkspace?.id) return;

    const channel = supabase
      .channel(`conversations-realtime-${currentWorkspace.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations',
          filter: `workspace_id=eq.${currentWorkspace.id}`,
        },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: ['conversations'] });

          // Emit kernel event for new/updated conversations
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const row = payload.new as any;
            import('@/lib/kernelEmitter').then(({ emitKernelEvent }) => {
              emitKernelEvent({
                workspace_id: currentWorkspace!.id,
                type: payload.eventType === 'INSERT' ? 'CONVERSATION.RECEIVED' : 'CONVERSATION.UPDATED',
                entity_kind: 'conversation',
                entity_id: row.id,
                payload: { channel: row.channel, status: row.status, lead_id: row.lead_id },
                source_module: 'comm-inbox',
                idempotency_key: `conv-${row.id}-${payload.eventType}-${row.updated_at}`,
              });
            });
          }
        }
      )
      .subscribe((status) => {
        console.log(`[Inbox Realtime] conversations subscription: ${status}`);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentWorkspace?.id, queryClient]);

  const fetchList = async (firstPageOnly: boolean) => {
      if (!currentWorkspace) return [];

      let query = workspaceClient
        .from("conversations")
        .select(`
          *,
          lead:leads(id, name, email, phone, status),
          contact:contacts(id, name, email, phone, company),
          company:companies(id, name),
          resolution:conversation_contact_resolutions(
            resolved_type, resolved_entity_id, resolved_entity_name,
            matched_phone, ambiguous, candidates_count, resolved_at
          )
        `)
        .eq("workspace_id", currentWorkspace.id)
        // Mais recentes primeiro: o limite de 1000 linhas não pode esconder conversas novas.
        .order("last_message_at", { ascending: false, nullsFirst: false })
        .order("conversation_priority_score", { ascending: false, nullsFirst: true });

      if (filters?.status !== undefined) {
        query = query.eq("status", filters.status);
      }

      if (filters?.channel) {
        query = query.eq("channel", filters.channel);
      }

      if (filters?.assigned_to) {
        query = query.eq("assigned_to", filters.assigned_to);
      }

      if (filters?.unread_only) {
        query = query.gt("unread_count", 0);
      }

      if (filters?.lastMessageDirection) {
        query = query.eq("last_message_direction", filters.lastMessageDirection);
      }

      if (firstPageOnly) query = query.limit(CONVERSATIONS_FIRST_PAGE);

      const { data: convData, error: convError } = await query;
      if (convError) throw convError;

      // Get all lead IDs that have conversations
      const leadIds = convData
        ?.map(c => c.lead?.id)
        .filter((id): id is string => !!id) || [];

      // Fetch open opportunities for these leads
      let opportunitiesMap: Record<string, ConversationOpportunity[]> = {};
      if (leadIds.length > 0) {
        const { data: oppsData } = await workspaceClient
          .from("opportunities")
          .select("id, title, status, value, lead_id")
          .in("lead_id", leadIds)
          .eq("status", "open");

        if (oppsData) {
          for (const opp of oppsData) {
            if (!opp.lead_id) continue;
            if (!opportunitiesMap[opp.lead_id]) {
              opportunitiesMap[opp.lead_id] = [];
            }
            opportunitiesMap[opp.lead_id]!.push({
              id: opp.id,
              title: opp.title,
              status: opp.status,
              value: opp.value,
            });
          }
        }
      }

      // Attach opportunities + map cached phone resolution → resolved_contact.
      const conversationsWithOpps = (convData || []).map((conv: any) => {
        const resRow = Array.isArray(conv.resolution) ? conv.resolution[0] : conv.resolution;
        const resolved_contact = resRow
          ? {
              type: resRow.resolved_type as "lead" | "contact" | "company",
              id: resRow.resolved_entity_id as string,
              name: resRow.resolved_entity_name as string,
              matched_phone: resRow.matched_phone as string | null,
              ambiguous: !!resRow.ambiguous,
              candidates_count: resRow.candidates_count as number,
            }
          : null;
        const { resolution: _drop, ...rest } = conv;
        return {
          ...rest,
          opportunities: conv.lead?.id ? opportunitiesMap[conv.lead.id] || [] : [],
          resolved_contact,
        };
      });

      // Trigger backend resolver (debounced, fire-and-forget) when there are
      // unlinked phone-channel conversations missing a fresh cache entry.
      const phoneChannels: ConversationChannel[] = ["whatsapp", "sms", "phone", "ghl"];
      const needsResolution = conversationsWithOpps.some(
        (c: any) =>
          !c.lead?.id &&
          !c.contact?.id &&
          !c.company?.id &&
          !c.resolved_contact &&
          phoneChannels.includes(c.channel as ConversationChannel) &&
          !!c.external_thread_id,
      );

      // A primeira página não dispara o resolvedor: a leitura completa decide com tudo carregado.
      if (needsResolution && !firstPageOnly) {
        const wsId = currentWorkspace.id;
        const dedupKey = `__inbox_resolve_${wsId}`;
        const w = window as unknown as Record<string, number>;
        const now = Date.now();
        // Throttle: at most one call per 30s per workspace per page session.
        if (!w[dedupKey] || now - w[dedupKey] > 30_000) {
          w[dedupKey] = now;
          void supabase.functions
            .invoke("inbox-resolve-contacts", { body: { workspace_id: wsId } })
            .then((res) => {
              if (res?.data?.resolved > 0 || res?.data?.linked > 0) {
                queryClient.invalidateQueries({ queryKey: ["conversations", wsId] });
              }
            })
            .catch((e) => console.warn("[Inbox] resolve-contacts invoke failed", e));
        }
      }

      return conversationsWithOpps as Conversation[];
  };

  const fullQuery = useQuery({
    queryKey: ["conversations", currentWorkspace?.id, filters],
    queryFn: () => fetchList(false),
    enabled: !!currentWorkspace,
  });

  // Leitura pequena e rápida, só enquanto a completa ainda não chegou. A chave fica fora de
  // ["conversations", …] para as atualizações em tempo real não a repetirem.
  const firstPageQuery = useQuery({
    queryKey: ["conversations-first-page", currentWorkspace?.id, filters],
    queryFn: () => fetchList(true),
    enabled: !!currentWorkspace && !!options?.fastFirstPage && fullQuery.data === undefined && !fullQuery.isError,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });

  const isPartial = !!options?.fastFirstPage && fullQuery.data === undefined && firstPageQuery.data !== undefined;
  return {
    data: isPartial ? firstPageQuery.data : fullQuery.data,
    isLoading: fullQuery.isLoading && !isPartial,
    /** Verdadeiro enquanto só as primeiras conversas chegaram. */
    isPartial,
    error: fullQuery.error,
    isError: fullQuery.isError,
    isFetching: fullQuery.isFetching,
    refetch: fullQuery.refetch,
  };
}

export function useConversation(id: string | undefined) {
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useQuery({
    queryKey: ["conversation", id],
    queryFn: async () => {
      if (!id || !currentWorkspace) return null;

      const { data, error } = await workspaceClient
        .from("conversations")
        .select(`
          *,
          lead:leads(id, name, email, phone, status, company_name),
          contact:contacts(id, name, email, phone, company, linked_company:companies!company_id(id, name)),
          company:companies(id, name)
        `)
        .eq("id", id)
        .eq("workspace_id", currentWorkspace.id)
        .maybeSingle();

      if (error) throw error;
      return data as Conversation | null;
    },
    enabled: !!id && !!currentWorkspace,
  });
}

/** Liga uma conversa a um lead ou contacto, para a ficha poder ser aberta a partir da caixa de entrada. */
export function useLinkConversationLead() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useMutation({
    mutationFn: async ({ conversationId, leadId, contactId }: { conversationId: string; leadId?: string | undefined; contactId?: string | undefined }) => {
      if (!leadId && !contactId) throw new Error("Falta a ficha a ligar");
      const { error } = await workspaceClient.from("conversations")
        .update((leadId ? { lead_id: leadId } : { contact_id: contactId }) as never)
        .eq("id", conversationId);
      if (error) throw error;
      return conversationId;
    },
    onSuccess: (conversationId) => {
      queryClient.invalidateQueries({ queryKey: ["conversations", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["conversation", conversationId] });
    },
  });
}

export function useAssignConversation() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useMutation({
    mutationFn: async ({ conversationId, assignTo, previousAssignedTo }: { conversationId: string; assignTo: string | null; previousAssignedTo?: string | null | undefined }) => {
      const { data, error } = await workspaceClient
        .from("conversations")
        .update({ assigned_to: assignTo })
        .eq("id", conversationId)
        .select()
        .single();

      if (error) throw error;
      return { conversation: data as Conversation, previousAssignedTo };
    },
    onSuccess: ({ conversation, previousAssignedTo }) => {
      queryClient.invalidateQueries({ queryKey: ["conversations", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["conversation", conversation.id] });

      // Emit CONVERSATION.ASSIGNED kernel event
      if (currentWorkspace?.id) {
        import('@/lib/kernelEmitter').then(({ emitKernelEvent }) => {
          import('@/lib/requestId').then(({ generateRequestId }) => {
            emitKernelEvent({
              workspace_id: currentWorkspace.id,
              type: 'CONVERSATION.ASSIGNED',
              entity_kind: 'conversation',
              entity_id: conversation.id,
              actor_type: 'user',
              payload: {
                assigned_to: conversation.assigned_to,
                previous_assigned_to: previousAssignedTo ?? null,
                channel: conversation.channel,
              },
              source_module: 'comm-inbox',
              correlation_id: generateRequestId(),
            });
          });
        });
      }
    },
  });
}

export function useUpdateConversationStatus() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useMutation({
    mutationFn: async ({ conversationId, status, previousStatus }: { conversationId: string; status: ConversationStatus; previousStatus?: ConversationStatus | undefined }) => {
      const { data, error } = await workspaceClient
        .from("conversations")
        .update({ status })
        .eq("id", conversationId)
        .select()
        .single();

      if (error) throw error;
      return { conversation: data as Conversation, previousStatus };
    },
    onSuccess: ({ conversation, previousStatus }) => {
      queryClient.invalidateQueries({ queryKey: ["conversations", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["conversation", conversation.id] });

      // Emit CONVERSATION.STATUS_CHANGED kernel event
      if (currentWorkspace?.id) {
        import('@/lib/kernelEmitter').then(({ emitKernelEvent }) => {
          import('@/lib/requestId').then(({ generateRequestId }) => {
            emitKernelEvent({
              workspace_id: currentWorkspace.id,
              type: 'CONVERSATION.STATUS_CHANGED',
              entity_kind: 'conversation',
              entity_id: conversation.id,
              actor_type: 'user',
              payload: {
                status: conversation.status,
                previous_status: previousStatus ?? null,
                channel: conversation.channel,
              },
              source_module: 'comm-inbox',
              correlation_id: generateRequestId(),
            });
          });
        });
      }
    },
  });
}

export function useMarkConversationRead() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useMutation({
    mutationFn: async (conversationId: string) => {
      const { data, error } = await workspaceClient
        .from("conversations")
        .update({ unread_count: 0 })
        .eq("id", conversationId)
        .select()
        .single();

      if (error) throw error;
      return data as Conversation;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["conversations", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["conversation", data.id] });
    },
  });
}

export function useDeleteConversations() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useMutation({
    mutationFn: async (conversationIds: string[]) => {
      // First delete related messages
      const { error: messagesError } = await workspaceClient
        .from("messages")
        .delete()
        .in("conversation_id", conversationIds);

      if (messagesError) throw messagesError;

      // Then delete conversations
      const { error } = await workspaceClient
        .from("conversations")
        .delete()
        .in("id", conversationIds);

      if (error) throw error;
      return conversationIds;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversations", currentWorkspace?.id] });
    },
  });
}

// Link conversation to contact
export function useLinkConversationToContact() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useMutation({
    mutationFn: async ({ conversationId, contactId }: { conversationId: string; contactId: string | null }) => {
      const { data, error } = await workspaceClient
        .from("conversations")
        .update({ contact_id: contactId })
        .eq("id", conversationId)
        .select()
        .single();

      if (error) throw error;
      return data as Conversation;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["conversations", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["conversation", data.id] });
    },
  });
}

// Link conversation to company
export function useLinkConversationToCompany() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useMutation({
    mutationFn: async ({ conversationId, companyId }: { conversationId: string; companyId: string | null }) => {
      const { data, error } = await workspaceClient
        .from("conversations")
        .update({ company_id: companyId })
        .eq("id", conversationId)
        .select()
        .single();

      if (error) throw error;
      return data as Conversation;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["conversations", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["conversation", data.id] });
    },
  });
}

// Update conversation priority (manual override)
export function useUpdateConversationPriority() {
  const queryClient = useQueryClient();
  const { currentWorkspace } = useWorkspace();
  const { workspaceClient } = useWorkspaceInstance();

  return useMutation({
    mutationFn: async ({ 
      conversationId, 
      priority,
      intent,
    }: { 
      conversationId: string; 
      priority?: "high" | "medium" | "low" | null | undefined;
      intent?: "support" | "sales" | "question" | "follow_up" | "complaint" | "other" | null | undefined;
    }) => {
      const updates: Record<string, unknown> = {};
      if (priority !== undefined) updates["user_priority"] = priority;
      if (intent !== undefined) updates["user_intent"] = intent;

      const { data, error } = await workspaceClient
        .from("conversations")
        .update(updates as never)
        .eq("id", conversationId)
        .select()
        .single();

      if (error) throw error;
      return data as Conversation;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["conversations", currentWorkspace?.id] });
      queryClient.invalidateQueries({ queryKey: ["conversation", data.id] });
    },
  });
}
