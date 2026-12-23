import type { MouseEventHandler, ReactNode } from "react";
import { Link } from "@/lib/router-compat";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

/**
 * Shared sidebar primitives — single source of truth para cor, tamanho,
 * hover e tipografia dos itens das sidebars (Watidy, Adaptive, SuperAdmin).
 *
 * Tokens canónicos:
 * - Item:   px-3 py-2 · rounded-full · text-[13.5px] · font-semibold
 * - Ativo:  bg [--sidebar-active-bg] / fg [--sidebar-active-fg] · shadow-sm
 * - Idle:   text-sidebar-foreground/80 · hover bg-sidebar-accent
 * - Ícone:  18×18 · strokeWidth 1.75 · idle text-sidebar-foreground/70
 * - Secção: 11px · font-bold · uppercase · tracking-[0.14em] · opacidade 40%
 */

export type SidebarNavItemVariant = "full" | "icon";

export interface SidebarNavItemProps {
  icon: LucideIcon;
  label: string;
  active?: boolean | undefined;
  variant?: SidebarNavItemVariant | undefined;
  indent?: boolean | undefined;
  trailing?: ReactNode | undefined;
  badge?: ReactNode | undefined;
  className?: string | undefined;
  iconClassName?: string | undefined;
  /** Override colour palette (SuperAdmin uses `text-foreground/*`). */
  palette?: "sidebar" | "foreground" | undefined;
  /** Render as `<button>` when no `to` is provided. */
  to?: string | undefined;
  onClick?: MouseEventHandler<HTMLElement> | undefined;
  style?: React.CSSProperties | undefined;
  "aria-label"?: string | undefined;
}

const BASE_FULL =
  "relative flex items-center gap-3 px-3 py-2 rounded-full text-[13.5px] font-semibold transition-colors duration-150 ease-out";
const BASE_ICON = "relative flex items-center justify-center p-2 rounded-lg transition-colors";
const ACTIVE = "bg-[hsl(var(--sidebar-active-bg))] text-[hsl(var(--sidebar-active-fg))] shadow-xs";
const IDLE_SIDEBAR = "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground";
const IDLE_FOREGROUND = "text-foreground/80 hover:bg-accent hover:text-foreground";
const ICON_IDLE_SIDEBAR = "text-sidebar-foreground/70";
const ICON_IDLE_FOREGROUND = "text-foreground/70";

export function SidebarNavItem({
  icon: Icon,
  label,
  active = false,
  variant = "full",
  indent = false,
  trailing,
  badge,
  className,
  iconClassName,
  palette = "sidebar",
  to,
  onClick,
  style,
  "aria-label": ariaLabel,
}: SidebarNavItemProps) {
  const idle = palette === "foreground" ? IDLE_FOREGROUND : IDLE_SIDEBAR;
  const iconIdle = palette === "foreground" ? ICON_IDLE_FOREGROUND : ICON_IDLE_SIDEBAR;

  const root = cn(
    variant === "icon" ? BASE_ICON : BASE_FULL,
    variant === "full" && indent && "pl-10",
    active ? ACTIVE : idle,
    className,
  );

  const iconCls = cn(
    "w-[18px] h-[18px] shrink-0 transition-colors",
    active ? "text-[hsl(var(--sidebar-active-fg))]" : iconIdle,
    iconClassName,
  );

  const content = (
    <>
      <Icon className={iconCls} strokeWidth={1.75} aria-hidden="true" />
      {variant === "full" ? (
        <>
          <span className="flex-1 truncate text-left">{label}</span>
          {trailing}
          {badge}
        </>
      ) : (
        badge
      )}
    </>
  );

  const a11yLabel = ariaLabel ?? (variant === "icon" ? label : undefined);

  if (to) {
    return (
      <Link
        to={to}
        onClick={onClick as MouseEventHandler<HTMLAnchorElement>}
        aria-current={active ? "page" : undefined}
        aria-label={a11yLabel}
        className={root}
        style={style}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick as MouseEventHandler<HTMLButtonElement>}
      aria-current={active ? "page" : undefined}
      aria-label={a11yLabel}
      className={cn(root, "w-full")}
      style={style}
    >
      {content}
    </button>
  );
}

export function SidebarSectionLabel({
  children,
  className,
  palette = "sidebar",
}: {
  children: ReactNode;
  className?: string | undefined;
  palette?: "sidebar" | "foreground" | undefined;
}) {
  return (
    <span
      className={cn(
        "text-[11px] font-bold uppercase tracking-[0.14em]",
        palette === "foreground" ? "text-muted-foreground/60" : "text-sidebar-foreground/40",
        className,
      )}
    >
      {children}
    </span>
  );
}
