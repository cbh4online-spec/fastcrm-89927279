import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { computePurchaseCadence, cadenceAlert } from '@/lib/companies/purchaseCadence';
import { collapseIntegrationNotices } from '@/lib/alerts/alertRules';
import { isTaskOverdue } from '@/lib/tasks/taskDue';

export interface UnifiedItem {
  id: string;
  category: 'alert' | 'notification' | 'task' | 'followup' | 'deal' | 'purchase' | 'call_lead';
  title: string;
  message: string | null;
  severity: 'critical' | 'warning' | 'info' | 'success';
  status: string;
  priority?: string | null | undefined;
  created_at: string;
  due_at?: string | null | undefined;
  assigned_to?: string | null | undefined;
  assigned_name?: string | null | undefined;
  related_type?: string | null | undefined;
  related_id?: string | null | undefined;
  related_name?: string | null | undefined;
  metadata?: Record<string, unknown> | undefined;
  source_table: string;
  actionUrl?: string | undefined;
}

export function useProductivityHub() {
  const { currentWorkspace } = useWorkspace();
  const wsId = currentWorkspace?.id;

  return useQuery({
    queryKey: ['productivity-hub', wsId],
    queryFn: async (): Promise<UnifiedItem[]> => {
      if (!wsId) return [];
      const items: UnifiedItem[] = [];

      // 1. Context alerts (unread/read)
      const { data: ctxAlerts } = await supabase
        .from('context_alerts')
        .select('id, title, message, severity, status, created_at')
        .eq('workspace_id', wsId)
        .in('status', ['unread', 'read'])
        .order('created_at', { ascending: false })
        .limit(20);

      ctxAlerts?.forEach(a => items.push({
        id: a.id,
        category: 'alert',
        title: a.title,
        message: a.message,
        severity: a.severity === 'critical' ? 'critical' : a.severity === 'risk' ? 'warning' : a.severity === 'warn' ? 'warning' : 'info',
        status: a.status,
        created_at: a.created_at,
        source_table: 'context_alerts',
      }));

      // 2. Admin notifications (unread)
      const { data: adminNotifs } = await supabase
        .from('admin_notifications')
        .select('id, title, message, type, is_read, created_at, metadata')
        .eq('workspace_id', wsId)
        .eq('is_read', false)
        .order('created_at', { ascending: false })
        .limit(20);

      // Avisos de ligação às Páginas: só o estado atual (falhas já repostas saem da lista).
      // O estado decide-se pelos avisos mais recentes, lidos ou não.
      const { data: healthHistory } = await supabase
        .from('admin_notifications')
        .select('created_at, metadata')
        .eq('workspace_id', wsId)
        .eq('metadata->>source', 'meta_lead_ads_health')
        .order('created_at', { ascending: false })
        .limit(50);

      collapseIntegrationNotices(adminNotifs ?? [], healthHistory ?? []).forEach(n => items.push({
        id: n.id,
        category: 'notification',
        title: n.title,
        message: n.message,
        severity: n.type?.includes('error') || n.type?.includes('fail') ? 'critical' : 'info',
        status: n.is_read ? 'read' : 'unread',
        created_at: n.created_at,
        metadata: n.metadata as Record<string, unknown>,
        source_table: 'admin_notifications',
      }));

      // 3. Pending tasks — with assigned user name.
      // Vêm todas as tarefas pendentes; a página decide quais mostrar conforme o período escolhido
      // (por omissão só as atrasadas e as de hoje — taskMatchesPeriod em alertRules.ts).
      // Lidas por páginas, porque a API devolve no máximo 1000 linhas por pedido e os filtros
      // por data e as contagens têm de ver todas as tarefas pendentes.
      const TASK_PAGE = 1000;
      const TASK_MAX_PAGES = 10;
      const tasks: {
        id: string; title: string; description: string | null; status: string; priority: string | null;
        due_at: string | null; created_at: string; assigned_to: string | null;
        related_id: string | null; related_type: string | null;
      }[] = [];
      for (let pageIndex = 0; pageIndex < TASK_MAX_PAGES; pageIndex++) {
        const { data: pageRows, error: pageError } = await supabase
          .from('tasks')
          .select('id, title, description, status, priority, due_at, created_at, assigned_to, related_id, related_type')
          .eq('workspace_id', wsId)
          .in('status', ['pending', 'in_progress', 'open'])
          .order('due_at', { ascending: true, nullsFirst: false })
          .order('id', { ascending: true })
          .range(pageIndex * TASK_PAGE, (pageIndex + 1) * TASK_PAGE - 1);
        if (pageError || !pageRows) break;
        tasks.push(...(pageRows as typeof tasks));
        if (pageRows.length < TASK_PAGE) break;
      }

      // Resolve assigned user names
      const assigneeIds = [...new Set(tasks?.map(t => t.assigned_to).filter(Boolean) as string[])];
      let profileMap: Record<string, string> = {};
      if (assigneeIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, full_name')
          .in('user_id', assigneeIds);
        profiles?.forEach(p => { profileMap[p.user_id] = p.full_name || 'Sem nome'; });
      }

      // Resolve related entity names (contacts, companies, leads)
      const relatedGroups: Record<string, string[]> = {};
      tasks?.forEach(t => {
        if (t.related_id && t.related_type) {
          if (!relatedGroups[t.related_type]) relatedGroups[t.related_type] = [];
          if (!relatedGroups[t.related_type]!.includes(t.related_id)) {
            relatedGroups[t.related_type]!.push(t.related_id);
          }
        }
      });

      const relatedNameMap: Record<string, string> = {};
      const tableNameField: Record<string, { table: string; field: string }> = {
        contact: { table: 'contacts', field: 'name' },
        company: { table: 'companies', field: 'name' },
        lead: { table: 'leads', field: 'name' },
        opportunity: { table: 'opportunities', field: 'title' },
      };

      await Promise.all(
        Object.entries(relatedGroups).map(async ([type, ids]) => {
          const cfg = tableNameField[type];
          if (!cfg || ids.length === 0) return;
          const { data } = await supabase
            .from(cfg.table as any)
            .select(`id, ${cfg.field}`)
            .in('id', ids);
          data?.forEach((d: any) => { relatedNameMap[d.id] = d[cfg.field] || type; });
        })
      );

      // Build action URL for tasks based on related_type
      const taskActionUrl = (t: { related_type: string; related_id: string }) => {
        const routes: Record<string, string> = {
          contact: `/dashboard/contacts/${t.related_id}`,
          company: `/dashboard/companies/${t.related_id}`,
          lead: `/dashboard/leads/${t.related_id}`,
          opportunity: `/dashboard/opportunities/${t.related_id}`,
        };
        return routes[t.related_type] || `/dashboard/tasks`;
      };

      tasks?.forEach(t => {
        const isOverdue = isTaskOverdue({ due_at: t.due_at });
        items.push({
          id: t.id,
          category: 'task',
          title: t.title,
          message: t.description,
          severity: isOverdue ? 'critical' : t.priority === 'high' ? 'warning' : 'info',
          status: t.status,
          priority: t.priority,
          created_at: t.created_at,
          due_at: t.due_at,
          assigned_to: t.assigned_to,
          assigned_name: t.assigned_to ? profileMap[t.assigned_to] || null : null,
          related_type: t.related_type,
          related_id: t.related_id,
          related_name: t.related_id ? relatedNameMap[t.related_id] || null : null,
          source_table: 'tasks',
          actionUrl: t.related_id && t.related_type ? taskActionUrl(t as any) : '/dashboard/tasks',
        });
      });

      // 4. Pending followups — with lead/contact name
      const { data: followups } = await supabase
        .from('conversation_followups')
        .select('id, prepared_message, status, suggested_at, hours_since_last_reply, created_at, lead_id, conversation_id')
        .eq('workspace_id', wsId)
        .eq('status', 'pending')
        .order('suggested_at', { ascending: false })
        .limit(15);

      // Resolve lead names for followups
      const followupLeadIds = [...new Set(followups?.map(f => f.lead_id).filter(Boolean) as string[])];
      let followupLeadMap: Record<string, string> = {};
      if (followupLeadIds.length > 0) {
        const { data: leads } = await supabase
          .from('leads')
          .select('id, name')
          .in('id', followupLeadIds);
        leads?.forEach(l => { followupLeadMap[l.id] = l.name; });
      }

      // If no lead, try to get contact name from conversation
      const convIdsWithoutLead = followups
        ?.filter(f => !f.lead_id && f.conversation_id)
        .map(f => f.conversation_id) ?? [];
      let convContactMap: Record<string, { name: string; type: string; id: string }> = {};
      if (convIdsWithoutLead.length > 0) {
        const { data: convs } = await supabase
          .from('conversations')
          .select('id, lead_id, contact_id')
          .in('id', convIdsWithoutLead as never);
        
        const extraLeadIds = convs?.map(c => c.lead_id).filter(Boolean) as string[];
        const contactIds = convs?.map(c => c.contact_id).filter(Boolean) as string[];
        
        const [leadsRes, contactsRes] = await Promise.all([
          extraLeadIds.length > 0
            ? supabase.from('leads').select('id, name').in('id', extraLeadIds)
            : { data: [] },
          contactIds.length > 0
            ? supabase.from('contacts').select('id, name').in('id', contactIds)
            : { data: [] },
        ]);

        convs?.forEach(c => {
          const lead = leadsRes.data?.find(l => l.id === c.lead_id);
          const contact = contactsRes.data?.find(ct => ct.id === c.contact_id);
          if (lead) {
            convContactMap[c.id] = { name: lead.name, type: 'lead', id: lead.id };
          } else if (contact) {
            convContactMap[c.id] = { name: contact.name, type: 'contact', id: contact.id };
          }
        });
      }

      followups?.forEach(f => {
        let entityName: string | null = null;
        let actionUrl = '/dashboard/inbox';
        let relatedType: string | null = null;
        let relatedId: string | null = null;

        if (f.lead_id && followupLeadMap[f.lead_id]) {
          entityName = followupLeadMap[f.lead_id]!;
          actionUrl = `/dashboard/leads/${f.lead_id}`;
          relatedType = 'lead';
          relatedId = f.lead_id;
        } else if (f.conversation_id && convContactMap[f.conversation_id]) {
          const info = convContactMap[f.conversation_id];
          entityName = info!.name;
          relatedType = info!.type;
          relatedId = info!.id;
          actionUrl = relatedType === 'lead' ? `/dashboard/leads/${relatedId}` : `/dashboard/contacts/${relatedId}`;
        }

        items.push({
          id: f.id,
          category: 'followup',
          title: entityName
            ? `${entityName} — ${f.hours_since_last_reply}h sem resposta`
            : `Follow-up pendente (${f.hours_since_last_reply}h sem resposta)`,
          message: f.prepared_message?.substring(0, 120) || null,
          severity: f.hours_since_last_reply! > 48 ? 'critical' : f.hours_since_last_reply! > 24 ? 'warning' : 'info',
          status: f.status,
          created_at: f.created_at,
          source_table: 'conversation_followups',
          actionUrl,
          related_type: relatedType,
          related_id: relatedId,
          related_name: entityName,
        });
      });

      // 4b. Leads novas que valem uma ligação (encaixe com o cliente ideal ≥ 70, últimos 14 dias)
      const fourteenDaysAgo = new Date(Date.now() - 14 * 86400000).toISOString();
      const { data: callLeads } = await supabase
        .from('leads')
        .select('id, name, company_name, icp_fit_score, icp_summary, icp_scored_at, created_at')
        .eq('workspace_id', wsId)
        .eq('call_worthy', true)
        .is('archived_at', null)
        .in('status', ['new', 'in_progress'])
        .gte('created_at', fourteenDaysAgo)
        .order('icp_fit_score', { ascending: false })
        .limit(20);
      callLeads?.forEach(l => items.push({
        id: `call-${l.id}`,
        category: 'call_lead',
        title: `${l.name}${l.company_name ? ` (${l.company_name})` : ''} — encaixe ${l.icp_fit_score}/100`,
        message: l.icp_summary,
        severity: (l.icp_fit_score ?? 0) >= 85 ? 'critical' : 'warning',
        status: 'open',
        created_at: l.icp_scored_at || l.created_at,
        source_table: 'leads',
        actionUrl: `/dashboard/leads/${l.id}`,
        related_type: 'lead',
        related_id: l.id,
        related_name: l.name,
      }));

      // 5. Stalled deals (>5 days no update)
      const fiveDaysAgo = new Date();
      fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);

      const { data: stalledDeals } = await supabase
        .from('opportunities')
        .select('id, title, value, status, updated_at, created_at')
        .eq('workspace_id', wsId)
        .not('status', 'in', '("won","lost")')
        .lt('updated_at', fiveDaysAgo.toISOString())
        .order('updated_at', { ascending: true })
        .limit(10);

      stalledDeals?.forEach(d => {
        const daysStalled = Math.floor((Date.now() - new Date(d.updated_at).getTime()) / 86400000);
        items.push({
          id: d.id,
          category: 'deal',
          title: `${d.title} — ${d.value ? d.value.toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' }) : '€0'}`,
          message: `Parado há ${daysStalled} dias (status: "${d.status}")`,
          severity: daysStalled > 10 ? 'critical' : 'warning',
          status: 'stalled',
          created_at: d.updated_at,
          source_table: 'opportunities',
          actionUrl: `/dashboard/opportunities/${d.id}`,
        });
      });

      // 6. Account Brief change alerts (unread)
      const { data: briefAlerts } = await supabase
        .from('account_brief_change_alerts')
        .select('id, title, summary, severity, is_read, created_at')
        .eq('workspace_id', wsId)
        .eq('is_read', false)
        .order('created_at', { ascending: false })
        .limit(10);

      briefAlerts?.forEach(b => items.push({
        id: b.id,
        category: 'alert',
        title: b.title,
        message: b.summary,
        severity: b.severity === 'critical' ? 'critical' : b.severity === 'high' ? 'warning' : 'info',
        status: 'unread',
        created_at: b.created_at,
        source_table: 'account_brief_change_alerts',
        actionUrl: '/dashboard/account-brief',
      }));

      // 7. Purchase cadence deviations (companies out of their buying profile)
      try {
        const { data: fin } = await supabase.rpc('get_companies_financials', { _workspace_id: wsId });
        const rows = ((fin ?? []) as Record<string, unknown>[]);
        const candidates: { id: string; cad: ReturnType<typeof computePurchaseCadence>; last: string }[] = [];
        for (const r of rows) {
          const cad = computePurchaseCadence({
            first: (r["first_invoice_date"] as string) ?? null,
            last: (r["last_invoice_date"] as string) ?? null,
            purchaseDays: Number(r["purchase_days"]) || 0,
            netTotal: Number(r["net_total"]) || 0,
            lastValue: r["last_invoice_net"] == null ? null : Number(r["last_invoice_net"]),
          });
          if (cad.status === 'late' || cad.status === 'due' || cad.valueDrop) {
            candidates.push({ id: String(r["company_id"]), cad, last: String(r["last_invoice_date"]) });
          }
        }
        const ids = candidates.map(c => c.id);
        const names = new Map<string, string>();
        for (let i = 0; i < ids.length; i += 200) {
          const { data: comps } = await supabase
            .from('companies').select('id, name')
            .in('id', ids.slice(i, i + 200))
            .is('archived_at', null).is('deleted_at', null);
          comps?.forEach(c => names.set(c.id, c.name));
        }
        candidates
          .filter(c => names.has(c.id))
          .map(c => ({ c, a: cadenceAlert(names.get(c.id)!, c.cad)! }))
          .filter(x => x.a)
          .sort((x, y) => y.a.rank - x.a.rank)
          .slice(0, 50)
          .forEach(({ c, a }) => items.push({
            id: `purchase-${c.id}`,
            category: 'purchase',
            title: a.title,
            message: a.message,
            severity: a.severity,
            status: c.cad.status,
            created_at: c.last,
            source_table: 'companies',
            related_type: 'company',
            related_id: c.id,
            actionUrl: `/dashboard/companies/${c.id}`,
          }));
      } catch (e) {
        console.warn('purchase cadence alerts unavailable', e);
      }

      // Sort: critical first, then by date
      items.sort((a, b) => {
        const sevOrder = { critical: 0, warning: 1, info: 2, success: 3 };
        const diff = sevOrder[a.severity] - sevOrder[b.severity];
        if (diff !== 0) return diff;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });

      return items;
    },
    enabled: !!wsId,
    refetchInterval: 60_000,
  });
}
