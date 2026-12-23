import { useState } from "react";
import { useNavigate } from "@/lib/router-compat";
import { Bell, UserPlus, Check, CheckCheck, ShoppingBag, AlertTriangle, Info, StickyNote, AtSign, Timer, ListTodo, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAdminNotifications } from "@/hooks/useAdminNotifications";
import { useUserNotificationPreferences } from "@/hooks/useUserNotificationPreferences";
import { formatDistanceToNow } from "date-fns";
import { pt } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useTaskReminders } from "@/hooks/useTaskReminders";
import { summaryText } from "@/lib/tasks/taskReminders";
import { lisbonTodayYmd } from "@/lib/dates/lisbonDays";

const typeIcons: Record<string, React.ComponentType<{ className?: string | undefined }>> = {
  lead: UserPlus,
  new_order: ShoppingBag,
  low_stock: AlertTriangle,
  team_note: StickyNote,
  team_mention: AtSign,
  rfq_deadline: Timer,
  trial_expiring: Timer,
  alert: AlertTriangle,
  task_due: ListTodo,
};

const typeColors: Record<string, string> = {
  lead: "text-primary bg-primary/10",
  new_order: "text-success bg-success/10",
  low_stock: "text-warning bg-warning/10",
  team_note: "text-blue-500 bg-blue-500/10",
  team_mention: "text-orange-500 bg-orange-500/10",
  rfq_deadline: "text-red-500 bg-red-500/10",
  trial_expiring: "text-amber-600 bg-amber-500/10",
  alert: "text-red-500 bg-red-500/10",
  task_due: "text-emerald-600 bg-emerald-500/10",
};

export function NotificationBell() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, isLoading } = useAdminNotifications();
  const { preferences } = useUserNotificationPreferences();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const inAppEnabled = (preferences as any).channel_in_app ?? true;
  // Tarefas de hoje e atrasadas da pessoa (src/lib/tasks/taskReminders.ts).
  const { summary: taskSummary, now } = useTaskReminders();
  const badgeCount = unreadCount + taskSummary.total;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {inAppEnabled && badgeCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full h-5 min-w-[20px] flex items-center justify-center px-1">
              {badgeCount > 99 ? "99+" : badgeCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[380px] p-0" align="end">
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <h4 className="font-semibold text-sm">Notificações</h4>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-7 gap-1"
              onClick={() => markAllAsRead.mutate()}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Marcar tudo como lido
            </Button>
          )}
        </div>
        {inAppEnabled && taskSummary.total > 0 && (
          <button
            type="button"
            className="flex w-full items-center gap-3 border-b px-4 py-3 text-left hover:bg-muted/50 transition-colors"
            onClick={() => {
              setOpen(false);
              navigate(`/dashboard/tasks?vista=agenda&dia=${lisbonTodayYmd(now)}`);
            }}
          >
            <div className={cn(
              "h-8 w-8 rounded-full flex items-center justify-center shrink-0",
              taskSummary.overdue.length ? "text-red-500 bg-red-500/10" : "text-emerald-500 bg-emerald-500/10",
            )}>
              <ListTodo className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">Tarefas</p>
              <p className="text-xs text-muted-foreground truncate">{summaryText(taskSummary)}</p>
              {[...taskSummary.overdue, ...taskSummary.today][0] && (
                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                  Primeira: {[...taskSummary.overdue, ...taskSummary.today][0]!.title}
                </p>
              )}
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        )}
        <ScrollArea className="max-h-[400px]">
          {!inAppEnabled ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Notificações na app desativadas
            </div>
          ) : isLoading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">A carregar...</div>
          ) : notifications.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              Sem notificações
            </div>
          ) : (
            <div className="divide-y">
              {notifications.map((n) => {
                const Icon = typeIcons[n.type] || Info;
                const colorClass = typeColors[n.type] || "text-muted-foreground bg-muted";
                return (
                  <div
                    key={n.id}
                    className={cn(
                      "flex gap-3 px-4 py-3 hover:bg-muted/50 transition-colors cursor-pointer",
                      !n.is_read && "bg-primary/5"
                    )}
                    onClick={() => {
                      if (!n.is_read) markAsRead.mutate(n.id);
                      const meta = (n.metadata ?? null) as { lead_id?: string | undefined; link?: string | undefined } | null;
                      const leadId = meta?.lead_id;
                      if (n.type === "lead") {
                        setOpen(false);
                        navigate(leadId ? `/dashboard/leads/${leadId}` : "/dashboard/leads");
                      } else if (typeof meta?.link === "string" && meta.link.startsWith("/")) {
                        setOpen(false);
                        navigate(meta.link);
                      }
                    }}
                  >
                    <div className={cn("h-8 w-8 rounded-full flex items-center justify-center shrink-0", colorClass)}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className={cn("text-sm font-medium truncate", !n.is_read && "text-foreground")}>
                          {n.title}
                        </p>
                        {!n.is_read && (
                          <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{n.message}</p>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: pt })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
