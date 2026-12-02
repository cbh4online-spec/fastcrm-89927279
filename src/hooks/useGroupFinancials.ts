import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { GroupInvoice } from "@/lib/group/groupFinancials";

/**
 * Faturas emitidas de vários workspaces, para a Visão de grupo.
 * Só lê o que as regras de acesso já permitem ao utilizador (workspaces onde é membro); nada é copiado.
 * A API devolve no máximo 1000 linhas por pedido, por isso as páginas seguintes são pedidas em paralelo.
 */
const PAGE_SIZE = 1000;
const MAX_PAGES = 60;
const SELECT = "id,workspace_id,status,document_type,client_name,client_tax_id,client_email,subtotal,total,amount_paid,issue_date,currency,invoice_number,atcud,saft_atcud,saft_hash";
const ISSUED_STATUSES = ["sent", "paid", "partially_paid", "overdue"];

export interface GroupInvoicesResult {
  invoices: GroupInvoice[];
  /** Verdadeiro quando existem mais faturas do que as que foi possível ler. */
  truncated: boolean;
}

export function useGroupInvoices(workspaceIds: string[], from: string | null, to: string | null) {
  const ids = [...workspaceIds].sort();
  return useQuery({
    queryKey: ["group-invoices", ids, from, to],
    enabled: ids.length > 0,
    staleTime: 60_000,
    queryFn: async (): Promise<GroupInvoicesResult> => {
      const fetchPage = (page: number, withCount = false) => {
        let q = supabase
          .from("invoices")
          .select(SELECT, withCount ? { count: "exact" } : undefined)
          .in("workspace_id", ids)
          .in("status", ISSUED_STATUSES);
        if (from) q = q.gte("issue_date", from);
        if (to) q = q.lte("issue_date", to);
        return q
          .order("issue_date", { ascending: false })
          .order("id", { ascending: true })
          .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
      };

      const first = await fetchPage(0, true);
      if (first.error) throw first.error;
      const invoices = [...((first.data || []) as unknown as GroupInvoice[])];
      const total = first.count ?? invoices.length;
      const pages = Math.min(MAX_PAGES, Math.ceil(total / PAGE_SIZE));
      if (pages > 1) {
        const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, i) => fetchPage(i + 1)));
        for (const r of rest) {
          if (r.error) throw r.error;
          invoices.push(...((r.data || []) as unknown as GroupInvoice[]));
        }
      }
      return { invoices, truncated: total > invoices.length };
    },
  });
}

/**
 * NIF de cada workspace incluído: reconhece faturação entre empresas do grupo
 * e a mesma fatura importada em workspaces da mesma empresa.
 */
export function useGroupWorkspaceTaxIds(workspaceIds: string[]) {
  const ids = [...workspaceIds].sort();
  return useQuery({
    queryKey: ["group-workspace-tax-ids", ids],
    enabled: ids.length > 0,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<Record<string, string | null>> => {
      const { data, error } = await supabase.from("workspaces").select("id, tax_id").in("id", ids);
      if (error) throw error;
      return Object.fromEntries((data || []).map((w) => [w.id, w.tax_id ?? null]));
    },
  });
}
