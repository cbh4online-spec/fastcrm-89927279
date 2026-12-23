import type { CSSProperties, ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { useLocation } from "@/lib/router-compat";
import { Button } from "@/components/ui/button";
import { useProductPageConfig } from "@/hooks/store/useProductPageConfig";
import { trackCommunityClick } from "@/lib/ecommerceTracking";
import { trackStoreEvent } from "@/lib/storeTracking";
import {
  communityAppearsAt,
  type CommunityConfig,
  type CommunityLocation,
} from "@/lib/store/community";
import { readableTextColor } from "@/lib/store/templates/storeTemplates";
import { cn } from "@/lib/utils";

interface Props {
  workspaceId: string | null | undefined;
}

export function useStoreCommunity(
  workspaceId: string | null | undefined,
  location: CommunityLocation,
): CommunityConfig | null {
  const { data } = useProductPageConfig(workspaceId || undefined);
  return data && communityAppearsAt(data.community, location)
    ? data.community
    : null;
}

export function TelegramIcon({
  className,
}: {
  className?: string | undefined;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn("shrink-0", className)}
    >
      <path d="M21.94 4.6 18.9 18.93c-.23 1.01-.83 1.26-1.68.79l-4.64-3.42-2.24 2.15c-.25.25-.46.46-.93.46l.33-4.72 8.6-7.77c.37-.33-.08-.52-.58-.19L7.13 12.92l-4.57-1.43c-1-.31-1.01-1 .21-1.47l17.87-6.89c.83-.31 1.55.19 1.3 1.47Z" />
    </svg>
  );
}

/** Ligação direta ao Telegram; o clique só é medido com o consentimento do visitante. */
function CommunityLink({
  config,
  workspaceId,
  location,
  className,
  style,
  children,
  ...rest
}: Props & {
  config: CommunityConfig;
  location: CommunityLocation;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  children: ReactNode;
}) {
  return (
    <a
      {...rest}
      href={config.url}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      style={style}
      data-community-location={location}
      onClick={() => {
        trackCommunityClick(location);
        if (workspaceId)
          trackStoreEvent(workspaceId, "telegram_community_click", {
            button_location: location,
          });
      }}
    >
      {children}
      <span className="sr-only"> (abre o Telegram noutra janela)</span>
    </a>
  );
}

function CommunityCta(
  props: Props & { config: CommunityConfig; location: CommunityLocation },
) {
  const { config } = props;
  return (
    <CommunityLink
      {...props}
      className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-[filter] hover:brightness-110 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 sm:w-auto"
      style={{
        backgroundColor: config.accent_color,
        color: readableTextColor(config.accent_color),
      }}
    >
      <TelegramIcon className="h-5 w-5" />
      {config.cta}
    </CommunityLink>
  );
}

/** Página inicial: faixa larga com o sinal a partir do Telegram. */
export function StoreCommunityBanner({ workspaceId }: Props) {
  const config = useStoreCommunity(workspaceId, "home_banner");
  if (!config) return null;
  return (
    <section
      aria-label={config.name || config.headline}
      data-testid="store-community-banner"
      className="container mx-auto px-4 py-6"
    >
      <div
        className="relative isolate overflow-clip rounded-2xl"
        style={{
          backgroundColor: config.background_color,
          color: readableTextColor(config.background_color),
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 -z-10 h-48 w-48 md:-right-16 md:top-1/2 md:h-96 md:w-96 md:-translate-y-1/2 lg:right-4"
          style={{ color: config.accent_color }}
        >
          {[100, 74, 48].map((size, i) => (
            <span
              key={size}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-current"
              style={{
                width: `${size}%`,
                height: `${size}%`,
                opacity: 0.35 + i * 0.25,
              }}
            />
          ))}
          <span
            className="absolute left-1/2 top-1/2 hidden h-24 w-24 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full md:flex"
            style={{
              backgroundColor: config.accent_color,
              color: readableTextColor(config.accent_color),
            }}
          >
            <TelegramIcon className="h-12 w-12" />
          </span>
        </div>
        <div className="flex flex-col items-start gap-5 p-6 sm:p-8 md:max-w-[58%] md:py-10 lg:pl-12">
          <div className="space-y-2">
            {config.name && (
              <p className="text-sm font-semibold tracking-wide opacity-80">
                {config.name}
              </p>
            )}
            <h2 className="text-balance text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
              {config.headline}
            </h2>
            <p className="max-w-prose text-pretty text-sm leading-relaxed opacity-85 sm:text-base">
              {config.message}
            </p>
          </div>
          <CommunityCta
            config={config}
            workspaceId={workspaceId}
            location="home_banner"
          />
        </div>
      </div>
    </section>
  );
}

/** Convite discreto: ficha de produto (longe da caixa de compra) e confirmação de encomenda. */
export function StoreCommunityInvite({
  workspaceId,
  location,
  className,
}: Props & {
  location: "product_page" | "order_confirmation";
  className?: string | undefined;
}) {
  const config = useStoreCommunity(workspaceId, location);
  if (!config) return null;
  return (
    <aside
      aria-label={config.name || config.headline}
      data-testid="store-community-invite"
      className={cn(
        "@container rounded-xl border bg-card p-4 text-left text-card-foreground sm:p-5",
        className,
      )}
    >
      <div className="flex flex-col gap-4 @xl:flex-row @xl:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
            style={{
              backgroundColor: config.background_color,
              color: readableTextColor(config.background_color),
            }}
          >
            <TelegramIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0 space-y-1">
            {config.name && (
              <p className="text-xs font-semibold tracking-wide text-muted-foreground">
                {config.name}
              </p>
            )}
            <p className="font-semibold leading-snug">{config.headline}</p>
            <p className="text-pretty text-sm text-muted-foreground">
              {config.message}
            </p>
          </div>
        </div>
        <CommunityCta
          config={config}
          workspaceId={workspaceId}
          location={location}
        />
      </div>
    </aside>
  );
}

/** Menu principal. Não aparece no checkout, para não desviar quem está a pagar. */
export function StoreCommunityMenuButton({ workspaceId }: Props) {
  const config = useStoreCommunity(workspaceId, "main_menu");
  const { pathname } = useLocation();
  if (!config || /\/checkout(\/|$)/.test(pathname)) return null;
  return (
    <Button
      asChild
      variant="ghost"
      size="sm"
      className="h-9 w-9 gap-1.5 px-0 text-sm max-[350px]:hidden lg:w-auto lg:px-3"
    >
      <CommunityLink
        config={config}
        workspaceId={workspaceId}
        location="main_menu"
      >
        <TelegramIcon className="h-5 w-5 lg:h-4 lg:w-4" />
        <span className="sr-only lg:not-sr-only">Comunidade</span>
      </CommunityLink>
    </Button>
  );
}

export function StoreCommunityFooterLink({ workspaceId }: Props) {
  const config = useStoreCommunity(workspaceId, "footer");
  if (!config) return null;
  return (
    <div className="mt-4 text-sm" data-testid="store-community-footer">
      <p className="mb-1 font-semibold text-foreground">
        {config.name || "Comunidade"}
      </p>
      <CommunityLink
        config={config}
        workspaceId={workspaceId}
        location="footer"
        className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
      >
        <TelegramIcon className="h-4 w-4" />
        {config.cta}
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </CommunityLink>
    </div>
  );
}
