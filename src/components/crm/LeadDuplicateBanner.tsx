import { useQuery } from "@tanstack/react-query";
import { Link } from "@/lib/router-compat";
import { Copy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Duplicate {
  kind: "contact" | "company" | "lead";
  id: string;
  name: string | null;
  created_at: string;
  detail: string | null;
  match: "email" | "telefone";
}

const KIND_LABEL: Record<Duplicate["kind"], string> = { contact: "contacto", company: "empresa", lead: "outra lead" };
const HREF: Record<Duplicate["kind"], string> = {
  contact: "/dashboard/contacts/",
  company: "/dashboard/companies/",
  lead: "/dashboard/leads/",
};
const DETAIL_LABEL: Record<string, string> = {
  customer: "cliente",
  client: "cliente",
  lead: "lead",
  prospect: "prospeto",
  new: "nova",
  in_progress: "em progresso",
  completed: "fechada",
};

/** Aviso no topo da ficha: a mesma pessoa já existe como contacto, empresa ou outra lead (mesmo email ou telefone). */
export function LeadDuplicateBanner({ leadId, email, phone }: { leadId: string; email?: string | null | undefined; phone?: string | null | undefined }) {
  const { data = [] } = useQuery({
    queryKey: ["lead-duplicates", leadId, email ?? "", phone ?? ""],
    enabled: !!leadId && !!(email || phone),
    staleTime: 5 * 60_000,
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any).rpc("lead_possible_duplicates", { p_lead: leadId });
      if (error) return [] as Duplicate[]; // função ainda não publicada ou sem acesso: sem aviso
      return (data ?? []) as Duplicate[];
    },
  });

  if (data.length === 0) return null;
  const shown = data.slice(0, 3);
  const since = (iso: string) => new Date(iso).toLocaleDateString("pt-PT", { month: "short", year: "numeric" });

  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/5 px-4 py-3">
      <Copy className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <div className="min-w-0 space-y-1 text-sm">
        <p className="font-medium">Esta pessoa já existe no CRM — veja antes de contactar.</p>
        <ul className="space-y-0.5">
          {shown.map((d) => (
            <li key={`${d.kind}-${d.id}`} className="text-xs text-muted-foreground">
              <Link to={`${HREF[d.kind]}${d.id}`} className="font-medium text-foreground underline-offset-2 hover:underline">
                {d.name || "Sem nome"}
              </Link>{" "}
              · {KIND_LABEL[d.kind]}
              {d.detail ? ` (${DETAIL_LABEL[d.detail] ?? d.detail})` : ""} · mesmo {d.match} · desde {since(d.created_at)}
            </li>
          ))}
        </ul>
        {data.length > shown.length && (
          <p className="text-xs text-muted-foreground">e mais {data.length - shown.length}.</p>
        )}
      </div>
    </div>
  );
}
