import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface PageHeaderTab {
  id: string;
  label: string;
  icon?: ReactNode | undefined;
  count?: number | undefined;
}

interface PageHeaderAction {
  label: string;
  icon?: ReactNode | undefined;
  onClick: () => void;
  variant?: "default" | "outline" | "ghost" | undefined;
  disabled?: boolean | undefined;
  className?: string | undefined;
}

interface PageHeaderProps {
  title: string;
  description?: string | undefined;
  count?: number | undefined;
  tabs?: PageHeaderTab[] | undefined;
  activeTab?: string | undefined;
  onTabChange?: ((tabId: string) => void) | undefined;
  actions?: PageHeaderAction[] | undefined;
  children?: ReactNode | undefined;
  className?: string | undefined;
}

export function PageHeader({
  title,
  description,
  count,
  tabs,
  activeTab,
  onTabChange,
  actions,
  children,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn("space-y-3 sm:space-y-4", className)}>
      {/* Title Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2 sm:gap-3 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-foreground truncate">
            {title}
          </h1>
          {typeof count === "number" && (
            <span className="text-xs sm:text-sm font-medium text-muted-foreground whitespace-nowrap">
              {count.toLocaleString("pt-PT")}
            </span>
          )}
        </div>
        
        {actions && actions.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            {actions.map((action, index) => (
              <Button
                key={index}
                onClick={action.onClick}
                disabled={action.disabled}
                variant={action.variant === "outline" ? "outline" : action.variant === "ghost" ? "ghost" : "default"}
                size="sm"
                className={cn(
                  "gap-2 transition-all duration-200",
                  action.variant !== "outline" && action.variant !== "ghost" && 
                  "bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 shadow-md shadow-primary/20",
                  action.className
                )}
              >
                {action.icon}
                <span className="hidden sm:inline">{action.label}</span>
              </Button>
            ))}
          </div>
        )}
      </div>

      {description && (
        <p className="text-muted-foreground text-sm">{description}</p>
      )}

      {/* Tabs Navigation - Nexus Style Pills */}
      {tabs && tabs.length > 0 && (
        <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/50 backdrop-blur-xs border border-border/50 overflow-x-auto max-w-full flex-nowrap scrollbar-none [-webkit-overflow-scrolling:touch]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange?.(tab.id)}
              className={cn(
                "flex items-center gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all duration-200 whitespace-nowrap shrink-0",
                activeTab === tab.id
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-background/50"
              )}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span className={cn(
                  "ml-1 rounded-full px-2 py-0.5 text-xs font-medium",
                  activeTab === tab.id
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
                )}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {children}
    </div>
  );
}
