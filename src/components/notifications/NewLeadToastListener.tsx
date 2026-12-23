import { useEffect, useRef } from "react";
import { useNavigate } from "@/lib/router-compat";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAuth } from "@/contexts/AuthContext";
import {
  desktopAlertsState,
  emitLeadsChanged,
  enableDesktopAlerts,
  playArrivalChime,
  showDesktopAlert,
} from "@/lib/leads/arrival";

type LeadNotification = {
  type?: string | undefined;
  user_id?: string | null | undefined;
  title?: string | undefined;
  message?: string | null | undefined;
  metadata?: { lead_id?: string | null | undefined } | null | undefined;
};

/**
 * Aviso de lead nova: fica no ecrã até ser fechado, toca um som curto e, com o separador
 * em segundo plano, mostra uma notificação do sistema (se a pessoa autorizou).
 * Também avisa das leads paradas há mais de 15 minutos.
 */
export function NewLeadToastListener() {
  const { currentWorkspace } = useWorkspace();
  const { user } = useAuth();
  const navigate = useNavigate();
  const wsId = currentWorkspace?.id;
  const uid = user?.id;
  const recent = useRef(new Map<string, number>());

  useEffect(() => {
    if (!wsId) return;
    const channel = supabase
      .channel(`new-lead-toast-${wsId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "admin_notifications", filter: `workspace_id=eq.${wsId}` },
        (payload) => {
          const n = payload.new as LeadNotification;
          if (n.type !== "lead" && n.type !== "lead_stale") return;
          if (n.user_id && n.user_id !== uid) return; // aviso dirigido a outra pessoa
          const leadId = n.metadata?.lead_id ?? null;

          // A mesma lead pode gerar o aviso geral e o aviso ao responsável: mostra só um.
          const key = `${n.type}:${leadId ?? n.title}`;
          const now = Date.now();
          const last = recent.current.get(key);
          if (last && now - last < 60_000) return;
          recent.current.set(key, now);

          const open = () => navigate(leadId ? `/dashboard/leads/${leadId}` : "/dashboard/leads");
          const stale = n.type === "lead_stale";
          const title = n.title || (stale ? "Lead à espera de contacto" : "Nova lead");
          const show = stale ? toast.warning : toast.success;
          show(title, {
            id: key,
            description: n.message ?? undefined,
            duration: Infinity,
            closeButton: true,
            action: { label: "Abrir lead", onClick: open },
            cancel: !stale && desktopAlertsState() === "default"
              ? { label: "Avisar no computador", onClick: () => void enableDesktopAlerts() }
              : undefined,
          });
          if (!stale) playArrivalChime();
          showDesktopAlert(title, n.message ?? undefined, open);
          emitLeadsChanged();
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [wsId, uid, navigate]);

  return null;
}
